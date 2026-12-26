/**
 * KasTaruna — utils.js
 * Utilitas format Rupiah, Hari otomatis, sanitasi HTML, CSV export, WhatsApp link,
 * dan kompresi foto otomatis menggunakan HTML5 Canvas (WebP/JPG <= 1200px, q=0.75).
 */
window.KTUtils = (function () {
  var DAYS = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

  function escapeHtml(value) {
    return String(value === null || value === undefined ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatRupiah(amount, withPrefix) {
    var num = Math.round(Number(amount) || 0);
    var neg = num < 0;
    var absStr = String(Math.abs(num)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    var prefix = withPrefix === false ? '' : 'Rp';
    return (neg ? '-' : '') + prefix + absStr;
  }

  function formatTanggalIndo(dateStr) {
    var s = String(dateStr || '').trim();
    var parts = s.split('-');
    if (parts.length !== 3) return s || '-';
    var bulan = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    var mIdx = parseInt(parts[1], 10) - 1;
    var d = parts[2];
    if (mIdx < 0 || mIdx > 11) return s;
    return d + ' ' + bulan[mIdx] + ' ' + parts[0];
  }

  function todayIso() {
    var now = new Date();
    var y = now.getFullYear();
    var m = ('0' + (now.getMonth() + 1)).slice(-2);
    var d = ('0' + now.getDate()).slice(-2);
    return y + '-' + m + '-' + d;
  }

  function getHariIndo(dateStr) {
    var parts = String(dateStr || '').trim().split('-');
    if (parts.length !== 3) return '';
    var y = parseInt(parts[0], 10);
    var m = parseInt(parts[1], 10);
    var d = parseInt(parts[2], 10);
    if (isNaN(y) || isNaN(m) || isNaN(d)) return '';
    var dt = new Date(Date.UTC(y, m - 1, d));
    return DAYS[dt.getUTCDay()] || '';
  }

  function normalizeWa(raw) {
    var digits = String(raw || '').replace(/[^\d]/g, '');
    if (!digits) return '';
    if (digits.indexOf('0') === 0) return '62' + digits.slice(1);
    if (digits.indexOf('8') === 0) return '62' + digits;
    return digits;
  }

  function buildWhatsAppUrl(phone, text) {
    var norm = normalizeWa(phone);
    var encoded = encodeURIComponent(String(text || ''));
    if (!norm) return 'https://wa.me/?text=' + encoded;
    return 'https://wa.me/' + norm + '?text=' + encoded;
  }

  function csvCell(val) {
    var s = String(val === null || val === undefined ? '' : val).replace(/"/g, '""');
    return '"' + s + '"';
  }

  function downloadCsv(filename, headers, rows) {
    var lines = [];
    lines.push(headers.map(csvCell).join(','));
    for (var i = 0; i < rows.length; i++) {
      lines.push(rows[i].map(csvCell).join(','));
    }
    // UTF-8 BOM agar Excel membuka karakter Indonesia dengan rapi
    var csvContent = '\uFEFF' + lines.join('\r\n');
    var blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    var url = URL.createObjectURL(blob);
    var link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 1000);
  }

  /**
   * Kompresi gambar menggunakan HTML5 Canvas.
   * Lebar maks 1200px, kualitas 75%, mengutamakan WebP dengan fallback JPEG.
   */
  function compressImageFile(file) {
    var maxW = (window.KT_CONFIG && window.KT_CONFIG.IMAGE_COMPRESS.MAX_WIDTH) || 1200;
    var quality = (window.KT_CONFIG && window.KT_CONFIG.IMAGE_COMPRESS.QUALITY) || 0.75;

    return new Promise(function (resolve, reject) {
      if (!file || !file.type || file.type.indexOf('image/') !== 0) {
        reject(new Error('File harus berupa gambar (JPG, PNG, WebP).'));
        return;
      }

      var originalKb = Math.max(1, Math.round(file.size / 1024));
      var reader = new FileReader();

      reader.onerror = function () {
        reject(new Error('Gagal membaca file gambar.'));
      };

      reader.onload = function (ev) {
        var img = new Image();
        img.onerror = function () {
          reject(new Error('Format gambar tidak dapat diproses browser.'));
        };
        img.onload = function () {
          var srcW = img.naturalWidth || img.width;
          var srcH = img.naturalHeight || img.height;
          var targetW = srcW;
          var targetH = srcH;

          if (srcW > maxW) {
            targetW = maxW;
            targetH = Math.round((srcH * maxW) / srcW);
          }

          var canvas = document.createElement('canvas');
          canvas.width = targetW;
          canvas.height = targetH;
          var ctx = canvas.getContext('2d');
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, targetW, targetH);
          ctx.drawImage(img, 0, 0, targetW, targetH);

          // Coba WebP dulu; jika browser tidak mendukung (data URL kembali png), fallback JPEG
          var dataUrl = canvas.toDataURL('image/webp', quality);
          var mime = 'image/webp';
          if (!dataUrl || dataUrl.indexOf('data:image/webp') !== 0) {
            dataUrl = canvas.toDataURL('image/jpeg', quality);
            mime = 'image/jpeg';
          }

          // Jika ukuran masih > 280 KB, turunkan kualitas sedikit sekali lagi (tetap tajam)
          var approxBytes = Math.round(((dataUrl.length - dataUrl.indexOf(',') - 1) * 3) / 4);
          if (approxBytes > 280 * 1024) {
            dataUrl = canvas.toDataURL(mime, 0.62);
            approxBytes = Math.round(((dataUrl.length - dataUrl.indexOf(',') - 1) * 3) / 4);
          }

          resolve({
            dataUrl: dataUrl,
            mimeType: mime,
            width: targetW,
            height: targetH,
            originalKb: originalKb,
            compressedKb: Math.max(1, Math.round(approxBytes / 1024))
          });
        };
        img.src = ev.target.result;
      };

      reader.readAsDataURL(file);
    });
  }

  /**
   * Kompresi logo aplikasi dengan mempertahankan transparansi PNG/WebP (maks 256px).
   */
  function compressLogoFile(file) {
    var maxSide = 256;
    return new Promise(function (resolve, reject) {
      if (!file || !file.type || file.type.indexOf('image/') !== 0) {
        reject(new Error('File logo harus berupa gambar (PNG, JPG, WebP).'));
        return;
      }
      var originalKb = Math.max(1, Math.round(file.size / 1024));
      var reader = new FileReader();
      reader.onerror = function () { reject(new Error('Gagal membaca file logo.')); };
      reader.onload = function (ev) {
        var img = new Image();
        img.onerror = function () { reject(new Error('Format logo tidak dapat diproses browser.')); };
        img.onload = function () {
          var srcW = img.naturalWidth || img.width;
          var srcH = img.naturalHeight || img.height;
          var scale = Math.min(1, maxSide / Math.max(srcW, srcH));
          var targetW = Math.max(1, Math.round(srcW * scale));
          var targetH = Math.max(1, Math.round(srcH * scale));

          var canvas = document.createElement('canvas');
          canvas.width = targetW;
          canvas.height = targetH;
          var ctx = canvas.getContext('2d');
          ctx.clearRect(0, 0, targetW, targetH);
          ctx.drawImage(img, 0, 0, targetW, targetH);

          var dataUrl = canvas.toDataURL('image/webp', 0.88);
          var mime = 'image/webp';
          if (!dataUrl || dataUrl.indexOf('data:image/webp') !== 0) {
            dataUrl = canvas.toDataURL('image/png');
            mime = 'image/png';
          }
          var approxBytes = Math.round(((dataUrl.length - dataUrl.indexOf(',') - 1) * 3) / 4);
          resolve({
            dataUrl: dataUrl,
            mimeType: mime,
            width: targetW,
            height: targetH,
            originalKb: originalKb,
            compressedKb: Math.max(1, Math.round(approxBytes / 1024))
          });
        };
        img.src = ev.target.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function debounce(fn, wait) {
    var timer = null;
    return function () {
      var args = arguments;
      var ctx = this;
      clearTimeout(timer);
      timer = setTimeout(function () {
        fn.apply(ctx, args);
      }, wait);
    };
  }

  function initials(name) {
    var words = String(name || 'U').trim().split(/\s+/);
    if (words.length >= 2) {
      return (words[0].charAt(0) + words[1].charAt(0)).toUpperCase();
    }
    return words[0].slice(0, 2).toUpperCase();
  }

  return {
    escapeHtml: escapeHtml,
    formatRupiah: formatRupiah,
    formatTanggalIndo: formatTanggalIndo,
    todayIso: todayIso,
    getHariIndo: getHariIndo,
    normalizeWa: normalizeWa,
    buildWhatsAppUrl: buildWhatsAppUrl,
    downloadCsv: downloadCsv,
    compressImageFile: compressImageFile,
    compressLogoFile: compressLogoFile,
    debounce: debounce,
    initials: initials
  };
})();
