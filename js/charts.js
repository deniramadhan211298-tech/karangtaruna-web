/**
 * KasTaruna — charts.js
 * Kontroler Chart.js untuk Dashboard (Dark Mode) & Laporan LPJ (Light Print Snapshot).
 */
window.KTCharts = (function () {
  var instances = {};

  var PALETTE = [
    '#8B80F9', '#34D399', '#F87171', '#FBBF24', '#60A5FA',
    '#A78BFA', '#2DD4BF', '#FB7185', '#F59E0B', '#38BDF8', '#C084FC'
  ];

  function destroy(key) {
    if (instances[key]) {
      try { instances[key].destroy(); } catch (e) {}
      delete instances[key];
    }
  }

  function formatShortRp(val) {
    var n = Number(val) || 0;
    if (Math.abs(n) >= 1000000) return 'Rp' + (n / 1000000).toFixed(1) + 'jt';
    if (Math.abs(n) >= 1000) return 'Rp' + Math.round(n / 1000) + 'rb';
    return 'Rp' + n;
  }

  function renderComparisonBar(canvasId, kpi, options) {
    var el = document.getElementById(canvasId);
    if (!el || typeof Chart === 'undefined') return null;
    destroy(canvasId);

    var light = !!(options && options.light);
    var gridColor = light ? 'rgba(15, 23, 42, 0.10)' : 'rgba(255, 255, 255, 0.06)';
    var tickColor = light ? '#334155' : '#A6A6B8';
    var saldoVal = Number(kpi.saldoSaatIni) || 0;

    var chart = new Chart(el.getContext('2d'), {
      type: 'bar',
      data: {
        labels: ['Pemasukan', 'Pengeluaran', 'Saldo Akhir'],
        datasets: [{
          label: 'Nominal (Rp)',
          data: [
            Number(kpi.totalPemasukan) || 0,
            Number(kpi.totalPengeluaran) || 0,
            saldoVal
          ],
          backgroundColor: light
            ? ['#059669', '#dc2626', saldoVal >= 0 ? '#4f46e5' : '#b91c1c']
            : ['#34D399', '#F87171', saldoVal >= 0 ? '#8B80F9' : '#FB7185'],
          borderRadius: 10,
          borderSkipped: false,
          maxBarThickness: 62
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: light ? false : { duration: 450 },
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: '#1C1C24',
            borderColor: '#323240',
            borderWidth: 1,
            titleColor: '#F4F4F8',
            bodyColor: '#F4F4F8',
            padding: 10,
            callbacks: {
              label: function (ctx) {
                return ' ' + window.KTUtils.formatRupiah(ctx.parsed.y);
              }
            }
          }
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: tickColor, font: { family: 'Plus Jakarta Sans', size: 12, weight: '600' } }
          },
          y: {
            grid: { color: gridColor },
            ticks: {
              color: tickColor,
              font: { family: 'Plus Jakarta Sans', size: 11 },
              callback: function (v) { return formatShortRp(v); }
            }
          }
        }
      }
    });

    instances[canvasId] = chart;
    return chart;
  }

  function renderCategoryDoughnut(canvasId, breakdown, options) {
    var el = document.getElementById(canvasId);
    if (!el || typeof Chart === 'undefined') return null;
    destroy(canvasId);

    var light = !!(options && options.light);
    var legendColor = light ? '#1f2937' : '#A6A6B8';
    var items = Array.isArray(breakdown) ? breakdown.filter(function (b) { return Number(b.total) > 0; }) : [];
    var hasData = items.length > 0;

    var labels = hasData
      ? items.map(function (b) { return b.kategori; })
      : ['Belum ada data'];
    var values = hasData
      ? items.map(function (b) { return Number(b.total) || 0; })
      : [1];
    var colors = hasData
      ? items.map(function (_, idx) { return PALETTE[idx % PALETTE.length]; })
      : [light ? '#e2e8f0' : '#24242E'];

    var chart = new Chart(el.getContext('2d'), {
      type: 'doughnut',
      data: {
        labels: labels,
        datasets: [{
          data: values,
          backgroundColor: colors,
          borderColor: light ? '#ffffff' : '#141419',
          borderWidth: 2,
          hoverOffset: hasData ? 6 : 0
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '64%',
        animation: light ? false : { duration: 450 },
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              color: legendColor,
              boxWidth: 10,
              boxHeight: 10,
              usePointStyle: true,
              pointStyle: 'circle',
              padding: 12,
              font: { family: 'Plus Jakarta Sans', size: 11, weight: '500' }
            }
          },
          tooltip: {
            enabled: hasData,
            backgroundColor: '#1C1C24',
            borderColor: '#323240',
            borderWidth: 1,
            titleColor: '#F4F4F8',
            bodyColor: '#F4F4F8',
            padding: 10,
            callbacks: {
              label: function (ctx) {
                var total = ctx.dataset.data.reduce(function (a, b) { return a + b; }, 0) || 1;
                var pct = Math.round((ctx.parsed / total) * 100);
                return ' ' + ctx.label + ': ' + window.KTUtils.formatRupiah(ctx.parsed) + ' (' + pct + '%)';
              }
            }
          }
        }
      }
    });

    instances[canvasId] = chart;
    return chart;
  }

  /**
   * Menghasilkan snapshot PNG versi latar putih untuk dicetak pada LPJ PDF.
   */
  function makeLightChartSnapshot(type, payload) {
    if (typeof Chart === 'undefined') return '';
    var canvas = document.createElement('canvas');
    canvas.width = 640;
    canvas.height = 320;
    var ctx = canvas.getContext('2d');
    var chart;

    if (type === 'bar') {
      var saldoVal = Number(payload.saldoSaatIni) || 0;
      chart = new Chart(ctx, {
        type: 'bar',
        data: {
          labels: ['Pemasukan', 'Pengeluaran', 'Saldo Akhir'],
          datasets: [{
            data: [Number(payload.totalPemasukan) || 0, Number(payload.totalPengeluaran) || 0, saldoVal],
            backgroundColor: ['#059669', '#dc2626', saldoVal >= 0 ? '#4f46e5' : '#b91c1c'],
            borderRadius: 8,
            maxBarThickness: 72
          }]
        },
        options: {
          responsive: false,
          animation: false,
          plugins: { legend: { display: false } },
          scales: {
            x: { grid: { display: false }, ticks: { color: '#111827', font: { size: 13, weight: 'bold' } } },
            y: {
              grid: { color: '#e2e8f0' },
              ticks: { color: '#334155', font: { size: 11 }, callback: function (v) { return formatShortRp(v); } }
            }
          }
        }
      });
    } else {
      var items = Array.isArray(payload) ? payload.filter(function (b) { return Number(b.total) > 0; }) : [];
      var hasData = items.length > 0;
      chart = new Chart(ctx, {
        type: 'doughnut',
        data: {
          labels: hasData ? items.map(function (b) { return b.kategori; }) : ['Kosong'],
          datasets: [{
            data: hasData ? items.map(function (b) { return Number(b.total) || 0; }) : [1],
            backgroundColor: hasData ? items.map(function (_, i) { return PALETTE[i % PALETTE.length]; }) : ['#e2e8f0'],
            borderColor: '#ffffff',
            borderWidth: 2
          }]
        },
        options: {
          responsive: false,
          animation: false,
          cutout: '58%',
          plugins: {
            legend: {
              position: 'right',
              labels: { color: '#111827', font: { size: 11 }, boxWidth: 10, padding: 8 }
            }
          }
        }
      });
    }

    var imgUrl = canvas.toDataURL('image/png');
    chart.destroy();
    return imgUrl;
  }

  return {
    destroy: destroy,
    renderComparisonBar: renderComparisonBar,
    renderCategoryDoughnut: renderCategoryDoughnut,
    makeLightChartSnapshot: makeLightChartSnapshot
  };
})();
