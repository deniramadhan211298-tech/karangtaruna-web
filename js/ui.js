/**
 * KasTaruna — ui.js
 * Komponen UI kustom: Toast notification, Modal Dialog, Confirm Modal (pengganti
 * alert()/confirm()), Lightbox foto, Skeleton loader, dan helper tombol loading.
 */
window.KTUi = (function () {
  var esc = window.KTUtils.escapeHtml;

  var ICONS = {
    check: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"></polyline></svg>',
    alert: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>',
    x: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>',
    plus: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>',
    edit: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>',
    trash: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path><path d="M10 11v6"></path><path d="M14 11v6"></path><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"></path></svg>',
    printer: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 6 2 18 2 18 9"></polyline><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"></path><rect x="6" y="14" width="12" height="8"></rect></svg>',
    download: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>',
    upload: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="17 8 12 3 7 8"></polyline><line x1="12" y1="3" x2="12" y2="15"></line></svg>',
    search: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>',
    wallet: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12V7H5a2 2 0 0 1 0-4h14v4"></path><path d="M3 5v14a2 2 0 0 0 2 2h16v-5"></path><path d="M18 12a2 2 0 0 0 0 4h4v-4z"></path></svg>',
    arrowDownLeft: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="17" y1="7" x2="7" y2="17"></line><polyline points="17 17 7 17 7 7"></polyline></svg>',
    arrowUpRight: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="7" y1="17" x2="17" y2="7"></line><polyline points="7 7 17 7 17 17"></polyline></svg>',
    receipt: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1z"></path><line x1="8" y1="8" x2="16" y2="8"></line><line x1="8" y1="12" x2="16" y2="12"></line><line x1="8" y1="16" x2="12" y2="16"></line></svg>',
    wa: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"></path></svg>',
    image: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"></rect><circle cx="8.5" cy="8.5" r="1.5"></circle><polyline points="21 15 16 10 5 21"></polyline></svg>',
    users: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>',
    history: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"></path><path d="M3 3v5h5"></path><path d="M12 7v5l4 2"></path></svg>',
    lock: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>'
  };

  function toast(message, type) {
    var root = document.getElementById('toastRoot');
    if (!root) return;
    var kind = type || 'info';
    var color = '#8B80F9';
    var icon = ICONS.alert;
    if (kind === 'success') { color = '#34D399'; icon = ICONS.check; }
    if (kind === 'error') { color = '#F87171'; icon = ICONS.alert; }
    if (kind === 'warning') { color = '#FBBF24'; icon = ICONS.alert; }

    var el = document.createElement('div');
    el.className = 'kt-toast';
    el.innerHTML =
      '<div style="color:' + color + ';flex-shrink:0;margin-top:1px;">' + icon + '</div>' +
      '<div style="flex:1;line-height:1.45;">' + esc(message) + '</div>' +
      '<button type="button" aria-label="Tutup notifikasi" style="background:none;border:0;color:#8E8EA1;cursor:pointer;padding:0;">' + ICONS.x + '</button>';

    var closeBtn = el.querySelector('button');
    function remove() {
      if (el.parentNode) el.parentNode.removeChild(el);
    }
    closeBtn.addEventListener('click', remove);
    root.appendChild(el);
    setTimeout(remove, kind === 'error' ? 5500 : 3600);
  }

  function openModal(options) {
    var root = document.getElementById('modalRoot');
    if (!root) return null;
    var maxW = options.maxWidth || '520px';
    var backdrop = document.createElement('div');
    backdrop.className = 'kt-modal-backdrop';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');

    var footerHtml = options.footerHtml
      ? '<div class="px-5 py-4 border-t border-[#24242E] flex items-center justify-end gap-2.5">' + options.footerHtml + '</div>'
      : '';

    backdrop.innerHTML =
      '<div class="kt-modal" style="max-width:' + maxW + ';">' +
        '<div class="px-5 py-4 border-b border-[#24242E] flex items-center justify-between gap-3 sticky top-0 bg-[#14141A] z-10">' +
          '<h3 class="text-base font-bold text-white">' + esc(options.title || '') + '</h3>' +
          '<button type="button" class="kt-icon-btn kt-modal-close" aria-label="Tutup modal">' + ICONS.x + '</button>' +
        '</div>' +
        '<div class="p-5 kt-modal-body">' + (options.bodyHtml || '') + '</div>' +
        footerHtml +
      '</div>';

    root.innerHTML = '';
    root.appendChild(backdrop);

    function close() {
      if (backdrop.parentNode) backdrop.parentNode.removeChild(backdrop);
      document.removeEventListener('keydown', onEsc);
      if (typeof options.onClose === 'function') options.onClose();
    }
    function onEsc(ev) {
      if (ev.key === 'Escape') close();
    }
    backdrop.querySelector('.kt-modal-close').addEventListener('click', close);
    backdrop.addEventListener('click', function (ev) {
      if (ev.target === backdrop) close();
    });
    document.addEventListener('keydown', onEsc);

    return { el: backdrop, close: close };
  }

  function closeModal() {
    var root = document.getElementById('modalRoot');
    if (root) root.innerHTML = '';
  }

  function confirmDialog(options) {
    return new Promise(function (resolve) {
      var settled = false;
      function finish(val) {
        if (settled) return;
        settled = true;
        resolve(val);
      }
      var btnClass = options.danger ? 'kt-btn kt-btn-danger' : 'kt-btn kt-btn-primary';
      var modal = openModal({
        title: options.title || 'Konfirmasi',
        maxWidth: '420px',
        bodyHtml: '<p class="text-sm text-[#A6A6B8] leading-relaxed">' + esc(options.message || 'Apakah Anda yakin?') + '</p>',
        footerHtml:
          '<button type="button" class="kt-btn kt-btn-secondary" data-dlg="cancel">Batal</button>' +
          '<button type="button" class="' + btnClass + '" data-dlg="ok">' + esc(options.confirmText || 'Ya, Lanjutkan') + '</button>',
        onClose: function () { finish(false); }
      });
      modal.el.querySelector('[data-dlg="cancel"]').addEventListener('click', function () {
        finish(false);
        modal.close();
      });
      modal.el.querySelector('[data-dlg="ok"]').addEventListener('click', function () {
        finish(true);
        modal.close();
      });
    });
  }

  function openLightbox(item) {
    var root = document.getElementById('lightboxRoot');
    if (!root) return;
    var wrap = document.createElement('div');
    wrap.className = 'kt-modal-backdrop';
    wrap.style.zIndex = '110';
    wrap.innerHTML =
      '<div class="relative max-w-4xl w-full flex flex-col items-center gap-3">' +
        '<button type="button" class="kt-icon-btn self-end" aria-label="Tutup pratinjau">' + ICONS.x + '</button>' +
        '<img src="' + esc(item.imageUrl) + '" alt="' + esc(item.judul) + '" class="max-h-[75vh] w-auto max-w-full rounded-2xl border border-[#2E2E3A] shadow-2xl object-contain bg-black" />' +
        '<div class="w-full max-w-2xl text-center bg-[#14141A]/90 border border-[#24242E] rounded-2xl px-4 py-3">' +
          '<div class="text-sm font-bold text-white">' + esc(item.judul) + '</div>' +
          (item.deskripsi ? '<div class="text-xs text-[#A6A6B8] mt-1">' + esc(item.deskripsi) + '</div>' : '') +
          '<div class="text-[11px] text-[#8E8EA1] mt-1.5">' + esc(item.uploadBy || '-') + ' • ' + esc(item.timestamp || '') + ' • ' + esc(item.ukuranKb || '-') + ' KB</div>' +
        '</div>' +
      '</div>';

    root.innerHTML = '';
    root.appendChild(wrap);
    function close() {
      root.innerHTML = '';
      document.removeEventListener('keydown', onEsc);
    }
    function onEsc(ev) {
      if (ev.key === 'Escape') close();
    }
    wrap.querySelector('button').addEventListener('click', close);
    wrap.addEventListener('click', function (ev) {
      if (ev.target === wrap) close();
    });
    document.addEventListener('keydown', onEsc);
  }

  function setButtonLoading(btn, loading, idleHtml) {
    if (!btn) return;
    if (loading) {
      if (!btn.dataset.idleHtml) btn.dataset.idleHtml = idleHtml || btn.innerHTML;
      btn.disabled = true;
      btn.innerHTML = '<span class="kt-spinner" aria-hidden="true"></span><span>Memproses...</span>';
    } else {
      btn.disabled = false;
      btn.innerHTML = idleHtml || btn.dataset.idleHtml || 'Simpan';
      delete btn.dataset.idleHtml;
    }
  }

  function skeletonCards() {
    return (
      '<div class="grid grid-cols-2 lg:grid-cols-4 gap-3.5">' +
        '<div class="kt-skeleton h-28"></div>' +
        '<div class="kt-skeleton h-28"></div>' +
        '<div class="kt-skeleton h-28"></div>' +
        '<div class="kt-skeleton h-28"></div>' +
      '</div>' +
      '<div class="grid grid-cols-1 lg:grid-cols-3 gap-4 mt-4">' +
        '<div class="kt-skeleton h-72 lg:col-span-2"></div>' +
        '<div class="kt-skeleton h-72"></div>' +
      '</div>'
    );
  }

  function emptyState(title, desc, actionHtml) {
    return (
      '<div class="kt-card p-10 text-center flex flex-col items-center justify-center">' +
        '<div class="w-12 h-12 rounded-2xl bg-[#1E1E28] border border-[#2E2E3A] text-[#8E8EA1] flex items-center justify-center mb-3">' + ICONS.receipt + '</div>' +
        '<div class="text-sm font-bold text-white">' + esc(title) + '</div>' +
        '<div class="text-xs text-[#8E8EA1] mt-1 max-w-sm">' + esc(desc) + '</div>' +
        (actionHtml ? '<div class="mt-4">' + actionHtml + '</div>' : '') +
      '</div>'
    );
  }

  return {
    ICONS: ICONS,
    toast: toast,
    openModal: openModal,
    closeModal: closeModal,
    confirmDialog: confirmDialog,
    openLightbox: openLightbox,
    setButtonLoading: setButtonLoading,
    skeletonCards: skeletonCards,
    emptyState: emptyState
  };
})();
