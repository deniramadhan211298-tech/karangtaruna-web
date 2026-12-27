/**
 * KasTaruna — app.js
 * Kontroler utama SPA (tanpa build tool, tanpa data dummy, anti nested template literal).
 * Seluruh aksi dinamis menggunakan event delegation data-action / data-id.
 */
(function () {
  var Api = window.KTApi;
  var State = window.KTState;
  var Utils = window.KTUtils;
  var Ui = window.KTUi;
  var Charts = window.KTCharts;
  var esc = Utils.escapeHtml;
  var rp = Utils.formatRupiah;
  var I = Ui.ICONS;

  // Filter lokal per halaman (dikirim ke backend untuk search/filter/pagination murni)
  var uiFilters = {
    transaksi: { search: '', jenis: '', kategori: '', dateFrom: '', dateTo: '', page: 1, limit: 25 },
    cicilan: { search: '', status: '', page: 1, limit: 30, tab: 'tracker' },
    lomba: { search: '', idLomba: '', tab: 'rekap' },
    album: { search: '', page: 1, limit: 24 },
    laporan: { dateFrom: '', dateTo: '' },
    pengaturan: { tab: 'metode' }
  };

  // Simpan referensi item terakhir untuk aksi edit/hapus/lightbox berdasarkan ID
  var viewData = {
    transaksiItems: [],
    cicilanItems: [],
    wargaItems: [],
    lombaItems: [],
    pesertaItems: [],
    albumItems: [],
    laporanData: null,
    usersItems: []
  };

  // ========================================================================
  // DOM ELEMENTS & INITIALIZATION
  // ========================================================================
  function $(id) {
    return document.getElementById(id);
  }

  var LAST_ROUTE_KEY = 'kastaruna_last_route';
  var VALID_ROUTES = ['dashboard', 'transaksi', 'cicilan', 'lomba', 'album', 'laporan', 'pengaturan'];

  function saveLastRoute(route) {
    try {
      if (route && VALID_ROUTES.indexOf(route) !== -1) {
        sessionStorage.setItem(LAST_ROUTE_KEY, route);
      } else {
        sessionStorage.removeItem(LAST_ROUTE_KEY);
      }
    } catch (e) {
      // ignore storage errors
    }
  }

  function getLastRoute() {
    try {
      var saved = sessionStorage.getItem(LAST_ROUTE_KEY) || '';
      return VALID_ROUTES.indexOf(saved) !== -1 ? saved : 'dashboard';
    } catch (e) {
      return 'dashboard';
    }
  }

  function showBootSplash(errorMsg) {
    var splash = $('bootSplash');
    var loadBox = $('bootLoadingBox');
    var errBox = $('bootErrorBox');
    var errTxt = $('bootErrorText');
    if (splash) splash.classList.remove('hidden');
    $('loginView').classList.add('hidden');
    $('appShell').classList.add('hidden');
    if (errorMsg) {
      if (loadBox) loadBox.classList.add('hidden');
      if (errBox) errBox.classList.remove('hidden');
      if (errTxt) errTxt.textContent = errorMsg;
    } else {
      if (loadBox) loadBox.classList.remove('hidden');
      if (errBox) errBox.classList.add('hidden');
      if (errTxt) errTxt.textContent = '';
    }
  }

  function hideBootSplash() {
    var splash = $('bootSplash');
    if (splash) splash.classList.add('hidden');
  }

  function showLoginView(message) {
    hideBootSplash();
    $('appShell').classList.add('hidden');
    $('loginView').classList.remove('hidden');
    var url = Api.getApiUrl();
    var apiInput = $('apiUrlInput');
    var apiAlert = $('apiSetupAlert');
    var apiPanel = $('apiConfigPanel');
    if (apiInput) apiInput.value = url;
    updateApiStatusIndicator(!!url);
    if (apiAlert) {
      apiAlert.classList.toggle('hidden', !!url);
    }
    if (!url && apiPanel) {
      apiPanel.classList.remove('hidden');
    }
    if (message) {
      showLoginError(message);
    } else {
      hideLoginError();
    }
  }

  function showAppShell() {
    hideBootSplash();
    $('loginView').classList.add('hidden');
    $('appShell').classList.remove('hidden');
    applyBrandingAndUser();
    renderEventDropdown();
  }

  function showLoginError(msg) {
    var box = $('loginErrorBox');
    box.textContent = msg;
    box.classList.remove('hidden');
  }

  function hideLoginError() {
    $('loginErrorBox').classList.add('hidden');
    $('loginErrorBox').textContent = '';
  }

  function updateApiStatusIndicator(configured) {
    var dot = $('apiStatusDot');
    if (!dot) return;
    dot.className = 'w-2 h-2 rounded-full ' + (configured ? 'bg-[#34D399]' : 'bg-[#FBBF24]');
  }

  function defaultLogoSvg(size) {
    return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M12 2L2 7l10 5 10-5-10-5z"></path>' +
      '<path d="M2 17l10 5 10-5"></path>' +
      '<path d="M2 12l10 5 10-5"></path>' +
    '</svg>';
  }

  function applyLogoSlot(el, logoUrl, svgSize) {
    if (!el) return;
    if (logoUrl && /^https?:\/\//i.test(logoUrl)) {
      el.classList.remove('bg-[#8B80F9]', 'text-[#0D0D14]');
      el.classList.add('bg-[#1C1C24]', 'border', 'border-[#2E2E3A]');
      el.innerHTML = '';
      var img = document.createElement('img');
      img.src = logoUrl;
      img.alt = 'Logo Aplikasi';
      img.className = 'w-full h-full object-contain p-0.5';
      img.addEventListener('error', function () {
        el.classList.remove('bg-[#1C1C24]', 'border', 'border-[#2E2E3A]');
        el.classList.add('bg-[#8B80F9]', 'text-[#0D0D14]');
        el.innerHTML = defaultLogoSvg(svgSize);
      });
      el.appendChild(img);
    } else {
      el.classList.remove('bg-[#1C1C24]', 'border', 'border-[#2E2E3A]');
      el.classList.add('bg-[#8B80F9]', 'text-[#0D0D14]');
      el.innerHTML = defaultLogoSvg(svgSize);
    }
  }

  function applyBrandingAndUser() {
    var cfg = State.data.config || {};
    var appName = cfg.appName || 'KasTaruna';
    var orgName = cfg.orgName || 'Karang Taruna';
    var logoUrl = cfg.logoUrl || '';
    var u = State.data.user || { nama: 'Pengurus', role: 'Bendahara' };

    document.title = appName + ' — ' + orgName;
    $('loginAppName').textContent = appName;
    $('loginOrgName').textContent = orgName;
    $('sidebarAppName').textContent = appName;
    $('sidebarOrgName').textContent = orgName;
    $('sidebarUserName').textContent = u.nama;
    $('sidebarUserRole').textContent = u.role;
    $('sidebarUserAvatar').textContent = Utils.initials(u.nama);
    $('drawerUserName').textContent = u.nama;
    $('drawerUserRole').textContent = u.role + ' • ' + orgName;

    applyLogoSlot($('loginLogoBox'), logoUrl, 24);
    applyLogoSlot($('sidebarLogoBox'), logoUrl, 20);
    applyLogoSlot($('mobileHeaderLogoBox'), logoUrl, 17);

    var fav = $('appFavicon');
    if (fav) {
      fav.href = (logoUrl && /^https?:\/\//i.test(logoUrl)) ? logoUrl : '';
    }
  }

  function renderEventDropdown() {
    var sel = $('globalEventSelect');
    var events = State.data.events || [];
    if (events.length === 0) {
      sel.innerHTML = '<option value="">Belum ada Event</option>';
      return;
    }
    var activeOnes = events.filter(function (e) { return e.status === 'Aktif'; });
    var archiveOnes = events.filter(function (e) { return e.status !== 'Aktif'; });
    var html = '';

    if (activeOnes.length > 0) {
      html += '<optgroup label="Kantong / Event Aktif">';
      activeOnes.forEach(function (e) {
        var selected = e.id === State.data.activeEventId ? ' selected' : '';
        html += '<option value="' + esc(e.id) + '"' + selected + '>' + esc(e.nama) + ' (' + esc(e.periode) + ')</option>';
      });
      html += '</optgroup>';
    }
    if (archiveOnes.length > 0) {
      html += '<optgroup label="Arsip Event Lama">';
      archiveOnes.forEach(function (e) {
        var selected = e.id === State.data.activeEventId ? ' selected' : '';
        html += '<option value="' + esc(e.id) + '"' + selected + '>[Arsip] ' + esc(e.nama) + ' (' + esc(e.periode) + ')</option>';
      });
      html += '</optgroup>';
    }
    sel.innerHTML = html;
  }

  window.onKTAuthExpired = function (msg) {
    State.invalidate('all');
    showLoginView(msg || 'Sesi Anda berakhir. Silakan login kembali.');
  };

  function bindGlobalListeners() {
    // Login password toggle
    $('toggleLoginPwd').addEventListener('click', function () {
      var input = $('loginPassword');
      input.type = input.type === 'password' ? 'text' : 'password';
    });

    // Toggle server API config panel (hanya aktif jika elemen tersedia)
    var toggleApiBtn = $('toggleApiConfigBtn');
    var apiConfigPanelEl = $('apiConfigPanel');
    if (toggleApiBtn && apiConfigPanelEl) {
      toggleApiBtn.addEventListener('click', function () {
        apiConfigPanelEl.classList.toggle('hidden');
      });
    }

    // Save & Test GAS API URL (hanya aktif jika elemen tersedia)
    var saveApiBtn = $('saveApiUrlBtn');
    if (saveApiBtn) {
      saveApiBtn.addEventListener('click', function () {
        var btn = saveApiBtn;
        var apiInput = $('apiUrlInput');
        var url = apiInput ? apiInput.value.trim() : '';
        var status = $('apiTestStatus');
        if (!Api.isValidGasUrl(url)) {
          if (status) {
            status.className = 'text-[11px] text-[#FCA5A5]';
            status.textContent = 'Format URL harus berawalan https://script.google.com/macros/s/ dan diakhiri /exec';
          }
          return;
        }
        Ui.setButtonLoading(btn, true, 'Simpan & Tes Koneksi');
        if (status) {
          status.className = 'text-[11px] text-[#A6A6B8]';
          status.textContent = 'Menguji koneksi ke Google Apps Script...';
        }
        Api.ping(url)
          .then(function (res) {
            Api.setApiUrl(url);
            updateApiStatusIndicator(true);
            var alertEl = $('apiSetupAlert');
            if (alertEl) alertEl.classList.add('hidden');
            if (status) {
              status.className = 'text-[11px] text-[#6EE7B7]';
              status.textContent = 'Terhubung! Waktu server: ' + (res.time || 'OK');
            }
            Ui.toast('Koneksi ke server berhasil.', 'success');
            fetchPublicBranding();
          })
          .catch(function (err) {
            if (status) {
              status.className = 'text-[11px] text-[#FCA5A5]';
              status.textContent = err.message || 'Gagal menghubungi server.';
            }
          })
          .finally(function () {
            Ui.setButtonLoading(btn, false, 'Simpan & Tes Koneksi');
          });
      });
    }

    var resetApiBtn = $('resetApiUrlBtn');
    if (resetApiBtn) {
      resetApiBtn.addEventListener('click', function () {
        Api.setApiUrl('');
        var apiInput = $('apiUrlInput');
        var status = $('apiTestStatus');
        var alertEl = $('apiSetupAlert');
        if (apiInput) apiInput.value = '';
        if (status) status.textContent = 'URL direset.';
        updateApiStatusIndicator(!!Api.getApiUrl());
        if (!Api.getApiUrl() && alertEl) alertEl.classList.remove('hidden');
      });
    }

    // Login Submit
    $('loginForm').addEventListener('submit', function (ev) {
      ev.preventDefault();
      hideLoginError();
      var username = $('loginUsername').value.trim();
      var password = $('loginPassword').value;
      if (!Api.getApiUrl()) {
        if (apiConfigPanelEl) apiConfigPanelEl.classList.remove('hidden');
        showLoginError('Koneksi server API belum dikonfigurasi.');
        return;
      }
      if (!username || !password) {
        showLoginError('Username dan PIN/Password wajib diisi.');
        return;
      }
      var btn = $('loginSubmitBtn');
      Ui.setButtonLoading(btn, true, '<span>Masuk ke Dashboard</span>');
      Api.call('login', { username: username, password: password }, { skipAuth: true })
        .then(function (res) {
          Api.setSession(res.data.token, res.data.user);
          $('loginPassword').value = '';
          return loadBootstrap();
        })
        .then(function () {
          showAppShell();
          navigate('dashboard');
          Ui.toast('Selamat datang, ' + State.data.user.nama + '.', 'success');
        })
        .catch(function (err) {
          showLoginError(err.message || 'Login gagal.');
        })
        .finally(function () {
          Ui.setButtonLoading(btn, false, '<span>Masuk ke Dashboard</span>');
        });
    });

    // Route Navigation (Sidebar, Bottom Nav, Drawer)
    document.querySelectorAll('[data-route]').forEach(function (el) {
      el.addEventListener('click', function () {
        var route = el.getAttribute('data-route');
        if (el.getAttribute('data-close-drawer') === '1') closeMobileDrawer();
        navigate(route);
      });
    });

    // Mobile drawer
    $('mobileMoreBtn').addEventListener('click', openMobileDrawer);
    $('closeDrawerBtn').addEventListener('click', closeMobileDrawer);
    $('mobileDrawerBackdrop').addEventListener('click', function (ev) {
      if (ev.target === $('mobileDrawerBackdrop')) closeMobileDrawer();
    });

    // Global Event Dropdown change
    $('globalEventSelect').addEventListener('change', function () {
      var val = $('globalEventSelect').value;
      State.setActiveEventId(val);
      // Reset halaman pagination ketika ganti event
      uiFilters.transaksi.page = 1;
      uiFilters.cicilan.page = 1;
      uiFilters.album.page = 1;
      navigate(State.data.activeRoute, true);
    });

    // Manual Refresh button (invalidasi cache & paksa fetch terbaru)
    $('refreshBtn').addEventListener('click', function () {
      var btn = $('refreshBtn');
      btn.disabled = true;
      loadBootstrap()
        .then(function () {
          State.invalidate('all');
          renderEventDropdown();
          applyBrandingAndUser();
          return navigate(State.data.activeRoute, true);
        })
        .then(function () {
          Ui.toast('Data berhasil disegarkan.', 'success');
        })
        .catch(function (err) {
          Ui.toast(err.message || 'Gagal menyegarkan data.', 'error');
        })
        .finally(function () {
          btn.disabled = false;
        });
    });

    // Logout
    $('logoutBtnDesktop').addEventListener('click', handleLogout);
    $('logoutBtnMobile').addEventListener('click', handleLogout);

    // Boot splash recovery buttons
    var retryBtn = $('bootRetryBtn');
    if (retryBtn) {
      retryBtn.addEventListener('click', function () {
        restoreSessionOnBoot();
      });
    }
    var toLoginBtn = $('bootToLoginBtn');
    if (toLoginBtn) {
      toLoginBtn.addEventListener('click', function () {
        Api.clearSession();
        saveLastRoute('');
        State.invalidate('all');
        showLoginView('');
        fetchPublicBranding();
      });
    }

    // Event delegation utama di viewContainer
    $('viewContainer').addEventListener('click', handleViewClick);
    $('viewContainer').addEventListener('change', handleViewChange);
  }

  function openMobileDrawer() {
    $('mobileDrawerBackdrop').classList.remove('hidden');
    $('mobileMoreBtn').setAttribute('aria-expanded', 'true');
  }

  function closeMobileDrawer() {
    $('mobileDrawerBackdrop').classList.add('hidden');
    $('mobileMoreBtn').setAttribute('aria-expanded', 'false');
  }

  function handleLogout() {
    closeMobileDrawer();
    Ui.confirmDialog({
      title: 'Keluar dari Aplikasi',
      message: 'Apakah Anda yakin ingin keluar dari sesi akun ini?',
      confirmText: 'Ya, Keluar',
      danger: true
    }).then(function (ok) {
      if (!ok) return;
      Api.clearSession();
      saveLastRoute('');
      State.invalidate('all');
      showLoginView('');
      fetchPublicBranding();
    });
  }

  function fetchPublicBranding() {
    if (!Api.getApiUrl()) return;
    Api.call('publicConfig', {}, { skipAuth: true, timeoutMs: 10000 })
      .then(function (res) {
        if (res.data) {
          State.data.config = res.data;
          $('loginAppName').textContent = res.data.appName || 'KasTaruna';
          $('loginOrgName').textContent = res.data.orgName || 'Karang Taruna';
          applyLogoSlot($('loginLogoBox'), res.data.logoUrl || '', 24);
          var fav = $('appFavicon');
          if (fav && res.data.logoUrl && /^https?:\/\//i.test(res.data.logoUrl)) {
            fav.href = res.data.logoUrl;
          }
        }
      })
      .catch(function () {
        // silent fail on public branding fetch
      });
  }

  function loadBootstrap() {
    return Api.call('bootstrap', {}).then(function (res) {
      State.setBootstrap(res.data);
      return res.data;
    });
  }

  function updateNavHighlight(route) {
    document.querySelectorAll('.kt-nav-item[data-route]').forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-route') === route);
    });
    document.querySelectorAll('.kt-bottom-item[data-route]').forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-route') === route);
    });
    var moreBtn = $('mobileMoreBtn');
    if (moreBtn) {
      moreBtn.classList.toggle('active', route === 'album' || route === 'pengaturan');
    }
  }

  function setHeaderTitle(title, subtitle) {
    $('pageTitle').textContent = title;
    $('pageSubtitle').textContent = subtitle || '';
  }

  function navigate(route, forceRefresh) {
    State.data.activeRoute = route;
    saveLastRoute(route);
    updateNavHighlight(route);
    window.scrollTo({ top: 0, behavior: 'auto' });

    if (route === 'dashboard') {
      setHeaderTitle('Dashboard', 'Ringkasan keuangan & aktivitas kantong dana aktif');
      return renderDashboard(forceRefresh);
    }
    if (route === 'transaksi') {
      setHeaderTitle('Transaksi Kas', 'Pencatatan pemasukan, pengeluaran & saldo berjalan');
      return renderTransaksi(forceRefresh);
    }
    if (route === 'cicilan') {
      setHeaderTitle('Cicilan Warga', 'Pelacak iuran otomatis tersinkronisasi ke kas transaksi');
      return renderCicilan(forceRefresh);
    }
    if (route === 'lomba') {
      setHeaderTitle('Lomba Anak', 'Pendaftaran peserta, klasifikasi umur & absen siap cetak');
      return renderLomba(forceRefresh);
    }
    if (route === 'album') {
      setHeaderTitle('Album Foto', 'Dokumentasi kegiatan panitia (kompresi otomatis ImgBB)');
      return renderAlbum(forceRefresh);
    }
    if (route === 'laporan') {
      setHeaderTitle('Laporan & LPJ', 'Laporan pertanggungjawaban siap cetak & export CSV');
      return renderLaporan(forceRefresh);
    }
    if (route === 'pengaturan') {
      setHeaderTitle('Pengaturan', 'Kelola metode pembayaran, event, warga, user & API foto');
      return renderPengaturan(forceRefresh);
    }
    return renderDashboard(forceRefresh);
  }

  // ========================================================================
  // DASHBOARD VIEW
  // ========================================================================
  function renderDashboard(forceRefresh) {
    var evId = State.data.activeEventId;
    var activeEv = State.getActiveEvent();
    var container = $('viewContainer');

    if (!evId) {
      container.innerHTML = Ui.emptyState(
        'Belum Ada Kantong Kas / Event',
        'Admin dapat menambahkan event baru (misal Kas Rutin atau HUT RI) melalui menu Pengaturan.',
        State.isAdmin() ? '<button type="button" class="kt-btn kt-btn-primary" data-action="go-pengaturan-event">' + I.plus + '<span>Tambah Event</span></button>' : ''
      );
      return Promise.resolve();
    }

    var cached = State.data.cache.dashboard[evId];
    if (cached && !forceRefresh) {
      paintDashboard(cached, activeEv);
      return Promise.resolve();
    }

    container.innerHTML = Ui.skeletonCards();
    return Api.call('getDashboard', { eventId: evId })
      .then(function (res) {
        State.data.cache.dashboard[evId] = res.data;
        if (State.data.activeRoute === 'dashboard' && State.data.activeEventId === evId) {
          paintDashboard(res.data, activeEv);
        }
      })
      .catch(function (err) {
        container.innerHTML = Ui.emptyState('Gagal Memuat Dashboard', err.message || 'Terjadi gangguan koneksi.');
      });
  }

  function paintDashboard(data, activeEv) {
    var kpi = data.kpi || { totalPemasukan: 0, totalPengeluaran: 0, saldoSaatIni: 0, jumlahTransaksi: 0 };
    var stats = data.cicilanStats || { totalWarga: 0, lunas: 0, cicil: 0, belum: 0 };
    var recent = data.recentTransaksi || [];
    var evLabel = activeEv ? activeEv.nama : 'Event Aktif';
    var evPeriode = activeEv ? activeEv.periode : '';

    var recentHtml = '';
    if (recent.length === 0) {
      recentHtml = '<div class="py-8 text-center text-xs text-[#8E8EA1]">Belum ada transaksi pada event ini.</div>';
    } else {
      recent.forEach(function (t) {
        var isIn = t.jenis === 'Pemasukan';
        var amtVal = isIn ? t.pemasukan : t.pengeluaran;
        var amtStr = (isIn ? '+' : '-') + rp(amtVal);
        var amtCls = isIn ? 'text-[#34D399]' : 'text-[#F87171]';
        var badgeBg = isIn ? 'bg-[#34D399]/12 text-[#34D399]' : 'bg-[#F87171]/12 text-[#F87171]';
        recentHtml +=
          '<div class="flex items-center justify-between gap-3 py-3 border-b border-[#24242E] last:border-0">' +
            '<div class="flex items-center gap-3 min-w-0">' +
              '<div class="w-9 h-9 rounded-xl ' + badgeBg + ' flex items-center justify-center flex-shrink-0">' + (isIn ? I.arrowDownLeft : I.arrowUpRight) + '</div>' +
              '<div class="min-w-0">' +
                '<div class="text-xs sm:text-sm font-semibold text-white leading-snug break-words">' + esc(t.keterangan) + '</div>' +
                '<div class="text-[11px] text-[#8E8EA1] mt-0.5">' + esc(t.kategori) + ' • ' + esc(Utils.formatTanggalIndo(t.tanggal)) + '</div>' +
              '</div>' +
            '</div>' +
            '<div class="text-right flex-shrink-0">' +
              '<div class="text-xs sm:text-sm font-bold tabular-nums ' + amtCls + '">' + esc(amtStr) + '</div>' +
              '<div class="text-[10px] text-[#8E8EA1]">' + esc(t.pembayaran) + '</div>' +
            '</div>' +
          '</div>';
      });
    }

    var pctLunas = stats.totalWarga > 0 ? Math.round((stats.lunas / stats.totalWarga) * 100) : 0;

    $('viewContainer').innerHTML =
      // Greeting strip
      '<div class="flex flex-wrap items-center justify-between gap-2 mb-4">' +
        '<div>' +
          '<p class="text-xs text-[#8E8EA1]">Kantong Dana Aktif</p>' +
          '<h3 class="text-lg sm:text-xl font-bold text-white flex items-center gap-2 flex-wrap">' +
            '<span>' + esc(evLabel) + '</span>' +
            (evPeriode ? '<span class="kt-badge kt-badge-accent">' + esc(evPeriode) + '</span>' : '') +
            (activeEv && activeEv.status === 'Arsip' ? '<span class="kt-badge kt-badge-amber">Arsip</span>' : '') +
          '</h3>' +
        '</div>' +
        '<div class="text-xs text-[#A6A6B8]">Progres Iuran Lunas: <strong class="text-white tabular-nums">' + stats.lunas + '/' + stats.totalWarga + ' (' + pctLunas + '%)</strong></div>' +
      '</div>' +

      // 4 KPI Cards (Grid 2 cols HP, 4 cols PC) — Hero Saldo Lavender seperti referensi!
      '<div class="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-4">' +
        '<div class="kt-hero-card p-4 sm:p-5 col-span-2 sm:col-span-1 flex flex-col justify-between">' +
          '<div class="flex items-center justify-between gap-2">' +
            '<span class="text-xs font-semibold opacity-80">Saldo Saat Ini</span>' +
            '<span class="w-8 h-8 rounded-lg bg-[#0D0D14]/15 flex items-center justify-center">' + I.wallet + '</span>' +
          '</div>' +
          '<div class="mt-3 text-xl sm:text-2xl font-extrabold tabular-nums tracking-tight break-words">' + esc(rp(kpi.saldoSaatIni)) + '</div>' +
          '<div class="mt-1 text-[11px] font-medium opacity-75">Kas bersih event aktif</div>' +
        '</div>' +

        '<div class="kt-card p-4 sm:p-5 flex flex-col justify-between">' +
          '<div class="flex items-center justify-between gap-2">' +
            '<span class="text-xs font-medium text-[#A6A6B8]">Total Pemasukan</span>' +
            '<span class="w-8 h-8 rounded-lg bg-[#34D399]/14 text-[#34D399] flex items-center justify-center">' + I.arrowDownLeft + '</span>' +
          '</div>' +
          '<div class="mt-3 text-lg sm:text-xl font-bold text-white tabular-nums break-words">' + esc(rp(kpi.totalPemasukan)) + '</div>' +
          '<div class="mt-1 text-[11px] text-[#34D399] font-medium">Iuran &amp; Donasi</div>' +
        '</div>' +

        '<div class="kt-card p-4 sm:p-5 flex flex-col justify-between">' +
          '<div class="flex items-center justify-between gap-2">' +
            '<span class="text-xs font-medium text-[#A6A6B8]">Total Pengeluaran</span>' +
            '<span class="w-8 h-8 rounded-lg bg-[#F87171]/14 text-[#F87171] flex items-center justify-center">' + I.arrowUpRight + '</span>' +
          '</div>' +
          '<div class="mt-3 text-lg sm:text-xl font-bold text-white tabular-nums break-words">' + esc(rp(kpi.totalPengeluaran)) + '</div>' +
          '<div class="mt-1 text-[11px] text-[#F87171] font-medium">Operasional &amp; Event</div>' +
        '</div>' +

        '<div class="kt-card p-4 sm:p-5 flex flex-col justify-between col-span-2 sm:col-span-1">' +
          '<div class="flex items-center justify-between gap-2">' +
            '<span class="text-xs font-medium text-[#A6A6B8]">Jumlah Transaksi</span>' +
            '<span class="w-8 h-8 rounded-lg bg-[#60A5FA]/14 text-[#60A5FA] flex items-center justify-center">' + I.receipt + '</span>' +
          '</div>' +
          '<div class="mt-3 text-lg sm:text-xl font-bold text-white tabular-nums">' + esc(kpi.jumlahTransaksi) + '</div>' +
          '<div class="mt-1 text-[11px] text-[#8E8EA1]">Baris tercatat</div>' +
        '</div>' +
      '</div>' +

      // Quick Actions Strip (inspired by uploaded screenshot)
      '<div class="kt-card p-4 sm:p-5 mb-4">' +
        '<div class="text-sm font-bold text-white mb-3">Aksi Cepat</div>' +
        '<div class="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">' +
          '<button type="button" class="kt-quick-action" data-action="quick-add-trx">' +
            '<span class="kt-quick-icon bg-[#60A5FA] text-[#0B1120]">' + I.plus + '</span>' +
            '<span class="min-w-0"><span class="block text-xs sm:text-sm font-semibold text-white">Catat Transaksi</span><span class="block text-[11px] text-[#8E8EA1] truncate">Masuk / keluar kas</span></span>' +
          '</button>' +
          '<button type="button" class="kt-quick-action" data-action="quick-add-cicilan">' +
            '<span class="kt-quick-icon bg-[#34D399] text-[#052E16]">' + I.users + '</span>' +
            '<span class="min-w-0"><span class="block text-xs sm:text-sm font-semibold text-white">Input Cicilan</span><span class="block text-[11px] text-[#8E8EA1] truncate">Auto-sync ke kas</span></span>' +
          '</button>' +
          '<button type="button" class="kt-quick-action" data-action="quick-upload-foto">' +
            '<span class="kt-quick-icon bg-[#A78BFA] text-[#1E1033]">' + I.image + '</span>' +
            '<span class="min-w-0"><span class="block text-xs sm:text-sm font-semibold text-white">Upload Foto</span><span class="block text-[11px] text-[#8E8EA1] truncate">Album kenangan</span></span>' +
          '</button>' +
          '<button type="button" class="kt-quick-action" data-action="quick-go-laporan">' +
            '<span class="kt-quick-icon bg-[#FBBF24] text-[#291800]">' + I.printer + '</span>' +
            '<span class="min-w-0"><span class="block text-xs sm:text-sm font-semibold text-white">Cetak LPJ</span><span class="block text-[11px] text-[#8E8EA1] truncate">PDF &amp; Export CSV</span></span>' +
          '</button>' +
        '</div>' +
      '</div>' +

      // 2 Interactive Chart.js Graphs
      '<div class="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-4">' +
        '<div class="kt-card p-4 sm:p-5 lg:col-span-2">' +
          '<div class="flex items-center justify-between gap-2 mb-3">' +
            '<div>' +
              '<h4 class="text-sm font-bold text-white">Perbandingan Arus Kas</h4>' +
              '<p class="text-[11px] text-[#8E8EA1]">Pemasukan vs Pengeluaran vs Saldo Akhir</p>' +
            '</div>' +
          '</div>' +
          '<div class="relative h-[260px] sm:h-[290px] w-full">' +
            '<canvas id="dashBarChart"></canvas>' +
          '</div>' +
        '</div>' +

        '<div class="kt-card p-4 sm:p-5">' +
          '<div class="mb-3">' +
            '<h4 class="text-sm font-bold text-white">Komposisi Kategori</h4>' +
            '<p class="text-[11px] text-[#8E8EA1]">Distribusi nilai seluruh kategori aktif</p>' +
          '</div>' +
          '<div class="relative h-[260px] sm:h-[290px] w-full">' +
            '<canvas id="dashDoughnutChart"></canvas>' +
          '</div>' +
        '</div>' +
      '</div>' +

      // Recent Transactions + Cicilan Snapshot
      '<div class="grid grid-cols-1 lg:grid-cols-3 gap-4">' +
        '<div class="kt-card p-4 sm:p-5 lg:col-span-2">' +
          '<div class="flex items-center justify-between mb-2">' +
            '<h4 class="text-sm font-bold text-white">Transaksi Terbaru</h4>' +
            '<button type="button" class="text-xs font-semibold text-[#8B80F9] hover:text-[#A9A1FF]" data-action="go-transaksi">Lihat Semua</button>' +
          '</div>' +
          recentHtml +
        '</div>' +

        '<div class="kt-card p-4 sm:p-5 flex flex-col justify-between">' +
          '<div>' +
            '<div class="flex items-center justify-between mb-3">' +
              '<h4 class="text-sm font-bold text-white">Status Iuran Warga</h4>' +
              '<button type="button" class="text-xs font-semibold text-[#8B80F9] hover:text-[#A9A1FF]" data-action="go-cicilan">Detail</button>' +
            '</div>' +
            '<div class="space-y-2.5">' +
              '<div class="flex items-center justify-between p-3 rounded-xl bg-[#34D399]/10 border border-[#34D399]/20">' +
                '<span class="text-xs font-semibold text-[#6EE7B7]">Lunas</span>' +
                '<span class="text-sm font-bold text-white tabular-nums">' + stats.lunas + ' warga</span>' +
              '</div>' +
              '<div class="flex items-center justify-between p-3 rounded-xl bg-[#FBBF24]/10 border border-[#FBBF24]/20">' +
                '<span class="text-xs font-semibold text-[#FDE68A]">Sedang Cicil</span>' +
                '<span class="text-sm font-bold text-white tabular-nums">' + stats.cicil + ' warga</span>' +
              '</div>' +
              '<div class="flex items-center justify-between p-3 rounded-xl bg-[#F87171]/10 border border-[#F87171]/20">' +
                '<span class="text-xs font-semibold text-[#FCA5A5]">Belum Bayar</span>' +
                '<span class="text-sm font-bold text-white tabular-nums">' + stats.belum + ' warga</span>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="mt-4">' +
            '<div class="flex justify-between text-[11px] text-[#A6A6B8] mb-1.5"><span>Persentase Lunas</span><span class="tabular-nums font-semibold">' + pctLunas + '%</span></div>' +
            '<div class="w-full h-2.5 rounded-full bg-[#24242E] overflow-hidden">' +
              '<div class="h-full rounded-full bg-[#8B80F9]" style="width:' + pctLunas + '%;"></div>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';

    // Render Chart.js instances
    Charts.renderComparisonBar('dashBarChart', kpi, { light: false });
    Charts.renderCategoryDoughnut('dashDoughnutChart', data.kategoriBreakdown || [], { light: false });
  }

  // ========================================================================
  // TRANSAKSI KAS & EVENT VIEW
  // ========================================================================
  function getTransaksiCacheKey() {
    var f = uiFilters.transaksi;
    return [State.data.activeEventId, f.search, f.jenis, f.kategori, f.dateFrom, f.dateTo, f.page].join('|');
  }

  function renderTransaksi(forceRefresh) {
    var evId = State.data.activeEventId;
    var container = $('viewContainer');
    if (!evId) {
      container.innerHTML = Ui.emptyState('Pilih Event Terlebih Dahulu', 'Belum ada kantong dana aktif untuk dicatat.');
      return Promise.resolve();
    }

    var key = getTransaksiCacheKey();
    var cached = State.data.cache.transaksi[key];
    if (cached && !forceRefresh) {
      paintTransaksi(cached);
      return Promise.resolve();
    }

    var f = uiFilters.transaksi;
    if (!container.querySelector('#trxTableCard')) {
      container.innerHTML = Ui.skeletonCards();
    }

    return Api.call('listTransaksi', {
      eventId: evId,
      search: f.search,
      jenis: f.jenis,
      kategori: f.kategori,
      dateFrom: f.dateFrom,
      dateTo: f.dateTo,
      page: f.page,
      limit: f.limit
    })
      .then(function (res) {
        State.data.cache.transaksi[key] = res.data;
        if (State.data.activeRoute === 'transaksi') paintTransaksi(res.data);
      })
      .catch(function (err) {
        container.innerHTML = Ui.emptyState('Gagal Memuat Transaksi', err.message || 'Coba lagi beberapa saat.');
      });
  }

  function paintTransaksi(data) {
    var f = uiFilters.transaksi;
    var items = data.items || [];
    var sum = data.summary || { pemasukan: 0, pengeluaran: 0, selisih: 0 };
    viewData.transaksiItems = items;

    var allCats = [].concat(State.data.kategori.Pemasukan || [], State.data.kategori.Pengeluaran || []);
    var catOpts = '<option value="">Semua Kategori</option>';
    allCats.forEach(function (c) {
      catOpts += '<option value="' + esc(c) + '"' + (f.kategori === c ? ' selected' : '') + '>' + esc(c) + '</option>';
    });

    var rowsHtml = '';
    if (items.length === 0) {
      rowsHtml = '<tr><td colspan="9" class="text-center py-8 text-[#8E8EA1]">Tidak ada transaksi yang cocok dengan filter saat ini.</td></tr>';
    } else {
      items.forEach(function (t) {
        var isIn = t.jenis === 'Pemasukan';
        var lockBadge = t.fromCicilan
          ? '<span class="kt-badge kt-badge-accent mt-1" title="Dikelola dari menu Cicilan Warga">' + I.lock + '<span>Cicilan</span></span>'
          : '';
        var actionBtns = t.fromCicilan
          ? '<button type="button" class="kt-btn kt-btn-secondary text-[11px] px-2.5 py-1" data-action="go-cicilan">Kelola</button>'
          : '<div class="flex items-center justify-end gap-1.5">' +
              '<button type="button" class="kt-icon-btn w-8 h-8" data-action="edit-trx" data-id="' + esc(t.id) + '" title="Edit transaksi">' + I.edit + '</button>' +
              '<button type="button" class="kt-icon-btn w-8 h-8 text-[#FCA5A5] hover:bg-[#F87171]/15" data-action="del-trx" data-id="' + esc(t.id) + '" title="Hapus transaksi">' + I.trash + '</button>' +
            '</div>';

        rowsHtml +=
          '<tr>' +
            '<td class="tabular-nums font-semibold text-[#A6A6B8] whitespace-nowrap">' + esc(t.noUrut) + '<div class="text-[10px] text-[#8E8EA1] font-normal whitespace-nowrap">' + esc(t.id) + '</div></td>' +
            '<td><div class="font-medium text-white whitespace-nowrap">' + esc(Utils.formatTanggalIndo(t.tanggal)) + '</div><div class="text-[10px] text-[#8E8EA1]">' + esc(t.hari) + '</div></td>' +
            '<td class="min-w-[160px]"><div class="font-medium text-white">' + esc(t.keterangan) + '</div>' + lockBadge + '</td>' +
            '<td><span class="kt-badge ' + (isIn ? 'kt-badge-emerald' : 'kt-badge-rose') + '">' + esc(t.kategori) + '</span></td>' +
            '<td class="text-right tabular-nums font-semibold text-[#34D399] whitespace-nowrap">' + (t.pemasukan > 0 ? esc(rp(t.pemasukan)) : '-') + '</td>' +
            '<td class="text-right tabular-nums font-semibold text-[#F87171] whitespace-nowrap">' + (t.pengeluaran > 0 ? esc(rp(t.pengeluaran)) : '-') + '</td>' +
            '<td class="text-right tabular-nums font-bold text-white whitespace-nowrap">' + esc(rp(t.sisaSaldo)) + '</td>' +
            '<td><span class="kt-badge kt-badge-neutral">' + esc(t.pembayaran) + '</span></td>' +
            '<td class="text-right">' + actionBtns + '</td>' +
          '</tr>';
      });
    }

    $('viewContainer').innerHTML =
      // Toolbar actions (mobile stack bersih, desktop berdampingan)
      '<div class="flex flex-col lg:flex-row lg:items-center justify-between gap-3 mb-4">' +
        '<div class="grid grid-cols-2 sm:grid-cols-3 gap-2.5 w-full lg:w-auto lg:min-w-[460px]">' +
          '<div class="kt-card px-3.5 py-2.5 min-w-0"><div class="text-[10px] text-[#8E8EA1]">Pemasukan Filter</div><div class="text-sm font-bold text-[#34D399] tabular-nums mt-0.5 break-words">' + esc(rp(sum.pemasukan)) + '</div></div>' +
          '<div class="kt-card px-3.5 py-2.5 min-w-0"><div class="text-[10px] text-[#8E8EA1]">Pengeluaran Filter</div><div class="text-sm font-bold text-[#F87171] tabular-nums mt-0.5 break-words">' + esc(rp(sum.pengeluaran)) + '</div></div>' +
          '<div class="kt-card px-3.5 py-2.5 min-w-0 col-span-2 sm:col-span-1"><div class="text-[10px] text-[#8E8EA1]">Selisih</div><div class="text-sm font-bold text-white tabular-nums mt-0.5 break-words">' + esc(rp(sum.selisih)) + '</div></div>' +
        '</div>' +
        '<div class="flex items-center gap-2 w-full lg:w-auto">' +
          '<button type="button" class="kt-btn kt-btn-secondary flex-1 lg:flex-initial" data-action="export-trx-csv">' + I.download + '<span>CSV</span></button>' +
          '<button type="button" class="kt-btn kt-btn-primary flex-[2] lg:flex-initial" data-action="add-trx">' + I.plus + '<span>Tambah Transaksi</span></button>' +
        '</div>' +
      '</div>' +

      // Filter Bar (dengan label tanggal jelas untuk iOS Safari)
      '<div class="kt-card p-3.5 sm:p-4 mb-4">' +
        '<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 lg:items-end">' +
          '<div class="min-w-0 lg:col-span-3">' +
            '<label for="trxSearchInput" class="block text-[11px] font-semibold text-[#8E8EA1] mb-1">Pencarian</label>' +
            '<input id="trxSearchInput" type="search" class="kt-input text-xs sm:text-sm" placeholder="Cari keterangan / ID / metode..." value="' + esc(f.search) + '" />' +
          '</div>' +
          '<div class="min-w-0 lg:col-span-2">' +
            '<label for="trxJenisFilter" class="block text-[11px] font-semibold text-[#8E8EA1] mb-1">Jenis</label>' +
            '<select id="trxJenisFilter" class="kt-select text-xs sm:text-sm">' +
              '<option value="">Semua Jenis</option>' +
              '<option value="Pemasukan"' + (f.jenis === 'Pemasukan' ? ' selected' : '') + '>Pemasukan</option>' +
              '<option value="Pengeluaran"' + (f.jenis === 'Pengeluaran' ? ' selected' : '') + '>Pengeluaran</option>' +
            '</select>' +
          '</div>' +
          '<div class="min-w-0 lg:col-span-2">' +
            '<label for="trxKatFilter" class="block text-[11px] font-semibold text-[#8E8EA1] mb-1">Kategori</label>' +
            '<select id="trxKatFilter" class="kt-select text-xs sm:text-sm">' + catOpts + '</select>' +
          '</div>' +
          '<div class="min-w-0 lg:col-span-2">' +
            '<label for="trxDateFrom" class="block text-[11px] font-semibold text-[#8E8EA1] mb-1">Dari Tanggal</label>' +
            '<input id="trxDateFrom" type="date" class="kt-input text-xs sm:text-sm" value="' + esc(f.dateFrom) + '" />' +
          '</div>' +
          '<div class="min-w-0 lg:col-span-2">' +
            '<label for="trxDateTo" class="block text-[11px] font-semibold text-[#8E8EA1] mb-1">Sampai Tanggal</label>' +
            '<input id="trxDateTo" type="date" class="kt-input text-xs sm:text-sm" value="' + esc(f.dateTo) + '" />' +
          '</div>' +
          '<div class="min-w-0 sm:col-span-2 lg:col-span-1">' +
            '<button type="button" class="kt-btn kt-btn-secondary w-full px-3 py-2.5 text-xs" data-action="reset-trx-filter" title="Reset filter">Reset</button>' +
          '</div>' +
        '</div>' +
      '</div>' +

      // Table Card
      '<div id="trxTableCard" class="kt-card overflow-hidden">' +
        '<div class="kt-table-wrap">' +
          '<table class="kt-table">' +
            '<thead><tr>' +
              '<th>No / ID</th>' +
              '<th>Tanggal / Hari</th>' +
              '<th>Keterangan</th>' +
              '<th>Kategori</th>' +
              '<th class="text-right">Pemasukan</th>' +
              '<th class="text-right">Pengeluaran</th>' +
              '<th class="text-right">Sisa Saldo</th>' +
              '<th>Pembayaran</th>' +
              '<th class="text-right">Aksi</th>' +
            '</tr></thead>' +
            '<tbody>' + rowsHtml + '</tbody>' +
          '</table>' +
        '</div>' +
        renderPaginationBar('trx', data.page, data.totalPages, data.total) +
      '</div>';

    // Bind live search debounce
    var searchEl = $('trxSearchInput');
    searchEl.addEventListener('input', Utils.debounce(function () {
      uiFilters.transaksi.search = searchEl.value.trim();
      uiFilters.transaksi.page = 1;
      renderTransaksi(false);
    }, 380));
  }

  function openTransaksiModal(existing) {
    var isEdit = !!(existing && existing.id);
    var jenis = isEdit ? existing.jenis : 'Pemasukan';
    var tanggal = isEdit ? existing.tanggal : Utils.todayIso();
    var nominal = isEdit ? (existing.jenis === 'Pemasukan' ? existing.pemasukan : existing.pengeluaran) : '';
    var metodeNames = State.getActiveMetodeNames();
    if (isEdit && existing.pembayaran && metodeNames.indexOf(existing.pembayaran) === -1) {
      metodeNames.unshift(existing.pembayaran);
    }

    function buildCatOptions(j, selectedCat) {
      var list = (State.data.kategori && State.data.kategori[j]) || [];
      return list.map(function (c) {
        return '<option value="' + esc(c) + '"' + (c === selectedCat ? ' selected' : '') + '>' + esc(c) + '</option>';
      }).join('');
    }

    var metodeOpts = metodeNames.map(function (m) {
      var sel = (isEdit && existing.pembayaran === m) ? ' selected' : '';
      return '<option value="' + esc(m) + '"' + sel + '>' + esc(m) + '</option>';
    }).join('');

    var body =
      '<form id="trxForm" class="space-y-3.5" novalidate>' +
        '<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">' +
          '<div>' +
            '<label class="block text-xs font-semibold text-[#A6A6B8] mb-1">Tanggal</label>' +
            '<input id="fTrxTanggal" type="date" class="kt-input" value="' + esc(tanggal) + '" required />' +
          '</div>' +
          '<div>' +
            '<label class="block text-xs font-semibold text-[#A6A6B8] mb-1">Hari (Otomatis)</label>' +
            '<input id="fTrxHari" type="text" class="kt-input opacity-80" value="' + esc(Utils.getHariIndo(tanggal)) + '" readonly />' +
          '</div>' +
        '</div>' +
        '<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">' +
          '<div>' +
            '<label class="block text-xs font-semibold text-[#A6A6B8] mb-1">Jenis Transaksi</label>' +
            '<select id="fTrxJenis" class="kt-select">' +
              '<option value="Pemasukan"' + (jenis === 'Pemasukan' ? ' selected' : '') + '>Pemasukan</option>' +
              '<option value="Pengeluaran"' + (jenis === 'Pengeluaran' ? ' selected' : '') + '>Pengeluaran</option>' +
            '</select>' +
          '</div>' +
          '<div>' +
            '<label class="block text-xs font-semibold text-[#A6A6B8] mb-1">Kategori</label>' +
            '<select id="fTrxKategori" class="kt-select">' + buildCatOptions(jenis, isEdit ? existing.kategori : '') + '</select>' +
          '</div>' +
        '</div>' +
        '<div>' +
          '<label class="block text-xs font-semibold text-[#A6A6B8] mb-1">Keterangan</label>' +
          '<textarea id="fTrxKet" rows="2" class="kt-textarea" placeholder="Contoh: Pembelian konsumsi rapat / Donasi 2 dus air mineral" required>' + esc(isEdit ? existing.keterangan : '') + '</textarea>' +
        '</div>' +
        '<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">' +
          '<div>' +
            '<label class="block text-xs font-semibold text-[#A6A6B8] mb-1">Nominal (Rp)</label>' +
            '<input id="fTrxNominal" type="number" min="0" step="500" class="kt-input tabular-nums" value="' + esc(nominal) + '" placeholder="0" required />' +
            '<p class="text-[10px] text-[#8E8EA1] mt-1">Donasi Barang boleh bernilai 0.</p>' +
          '</div>' +
          '<div>' +
            '<label class="block text-xs font-semibold text-[#A6A6B8] mb-1">Metode Pembayaran</label>' +
            '<select id="fTrxMetode" class="kt-select">' + metodeOpts + '</select>' +
          '</div>' +
        '</div>' +
        '<div id="fTrxErr" class="hidden p-2.5 rounded-xl bg-[#F87171]/10 border border-[#F87171]/30 text-[#FCA5A5] text-xs"></div>' +
      '</form>';

    var modal = Ui.openModal({
      title: isEdit ? 'Edit Transaksi (' + existing.id + ')' : 'Catat Transaksi Baru',
      maxWidth: '540px',
      bodyHtml: body,
      footerHtml:
        '<button type="button" class="kt-btn kt-btn-secondary" data-m="cancel">Batal</button>' +
        '<button type="submit" form="trxForm" id="fTrxSubmit" class="kt-btn kt-btn-primary">' + (isEdit ? 'Simpan Perubahan' : 'Simpan Transaksi') + '</button>'
    });

    modal.el.querySelector('[data-m="cancel"]').addEventListener('click', modal.close);

    var tglEl = modal.el.querySelector('#fTrxTanggal');
    var hariEl = modal.el.querySelector('#fTrxHari');
    var jenisEl = modal.el.querySelector('#fTrxJenis');
    var katEl = modal.el.querySelector('#fTrxKategori');
    var errEl = modal.el.querySelector('#fTrxErr');

    tglEl.addEventListener('change', function () {
      hariEl.value = Utils.getHariIndo(tglEl.value);
    });
    jenisEl.addEventListener('change', function () {
      katEl.innerHTML = buildCatOptions(jenisEl.value, '');
    });

    modal.el.querySelector('#trxForm').addEventListener('submit', function (ev) {
      ev.preventDefault();
      errEl.classList.add('hidden');
      var payload = {
        id: isEdit ? existing.id : '',
        eventId: State.data.activeEventId,
        tanggal: tglEl.value,
        jenis: jenisEl.value,
        kategori: katEl.value,
        keterangan: modal.el.querySelector('#fTrxKet').value.trim(),
        nominal: Number(modal.el.querySelector('#fTrxNominal').value || 0),
        pembayaran: modal.el.querySelector('#fTrxMetode').value
      };
      if (!payload.keterangan || !payload.tanggal || !payload.pembayaran) {
        errEl.textContent = 'Lengkapi Tanggal, Keterangan, dan Metode Pembayaran.';
        errEl.classList.remove('hidden');
        return;
      }
      var btn = modal.el.querySelector('#fTrxSubmit');
      Ui.setButtonLoading(btn, true);
      Api.call('saveTransaksi', payload)
        .then(function (res) {
          Ui.toast(res.message || 'Transaksi disimpan.', 'success');
          State.invalidate(['transaksi', 'dashboard', 'laporan']);
          modal.close();
          if (State.data.activeRoute === 'dashboard') renderDashboard(true);
          else renderTransaksi(true);
        })
        .catch(function (err) {
          errEl.textContent = err.message || 'Gagal menyimpan transaksi.';
          errEl.classList.remove('hidden');
        })
        .finally(function () {
          Ui.setButtonLoading(btn, false, isEdit ? 'Simpan Perubahan' : 'Simpan Transaksi');
        });
    });
  }

  function exportTransaksiCsv() {
    var evId = State.data.activeEventId;
    var activeEv = State.getActiveEvent();
    var f = uiFilters.transaksi;
    Ui.toast('Menyiapkan file CSV...', 'info');
    Api.call('listTransaksi', {
      eventId: evId,
      search: f.search,
      jenis: f.jenis,
      kategori: f.kategori,
      dateFrom: f.dateFrom,
      dateTo: f.dateTo,
      page: 1,
      limit: 200
    })
      .then(function (res) {
        var rows = (res.data.items || []).slice().reverse().map(function (t) {
          return [t.noUrut, t.id, t.hari, t.tanggal, t.keterangan, t.kategori, t.jenis, t.pemasukan, t.pengeluaran, t.sisaSaldo, t.pembayaran, t.inputBy];
        });
        var slug = (activeEv ? activeEv.nama : 'event').toLowerCase().replace(/[^a-z0-9]+/g, '-');
        Utils.downloadCsv(
          'transaksi-' + slug + '-' + Utils.todayIso() + '.csv',
          ['No', 'ID Transaksi', 'Hari', 'Tanggal', 'Keterangan', 'Kategori', 'Jenis', 'Pemasukan', 'Pengeluaran', 'Sisa Saldo', 'Pembayaran', 'Input By'],
          rows
        );
        Ui.toast('CSV berhasil diunduh.', 'success');
      })
      .catch(function (err) {
        Ui.toast(err.message || 'Gagal export CSV.', 'error');
      });
  }

  // ========================================================================
  // CICILAN WARGA & MASTER WARGA VIEW
  // ========================================================================
  function renderCicilan(forceRefresh) {
    var evId = State.data.activeEventId;
    var container = $('viewContainer');
    if (!evId) {
      container.innerHTML = Ui.emptyState('Pilih Event Terlebih Dahulu', 'Tracker cicilan warga mengikuti event aktif.');
      return Promise.resolve();
    }

    if (uiFilters.cicilan.tab === 'warga') {
      return renderMasterWargaTab(forceRefresh);
    }

    var f = uiFilters.cicilan;
    var key = [evId, f.search, f.status, f.page].join('|');
    var cached = State.data.cache.cicilan[key];
    if (cached && !forceRefresh) {
      paintCicilan(cached);
      return Promise.resolve();
    }

    if (!container.querySelector('#cicilanTableCard')) {
      container.innerHTML = Ui.skeletonCards();
    }

    return Api.call('listCicilanSummary', {
      eventId: evId,
      search: f.search,
      status: f.status,
      page: f.page,
      limit: f.limit
    })
      .then(function (res) {
        State.data.cache.cicilan[key] = res.data;
        if (State.data.activeRoute === 'cicilan' && uiFilters.cicilan.tab === 'tracker') {
          paintCicilan(res.data);
        }
      })
      .catch(function (err) {
        container.innerHTML = Ui.emptyState('Gagal Memuat Cicilan', err.message || 'Coba lagi nanti.');
      });
  }

  function paintCicilan(data) {
    var f = uiFilters.cicilan;
    var stats = data.stats || { totalWarga: 0, lunas: 0, cicil: 0, belum: 0, totalTarget: 0, totalTerkumpul: 0, totalSisa: 0 };
    var items = data.items || [];
    viewData.cicilanItems = items;

    var rowsHtml = '';
    if (items.length === 0) {
      rowsHtml = '<tr><td colspan="7" class="text-center py-8 text-[#8E8EA1]">Belum ada data warga yang cocok.</td></tr>';
    } else {
      items.forEach(function (w) {
        var badgeCls = w.status === 'Lunas'
          ? 'kt-badge-emerald'
          : (w.status === 'Cicil' ? 'kt-badge-amber' : 'kt-badge-rose');
        var waMsg = buildWaMessage(w);
        var waHref = Utils.buildWhatsAppUrl(w.noWa, waMsg);
        var pct = w.targetIuran > 0 ? Math.min(100, Math.round((w.totalTerbayar / w.targetIuran) * 100)) : 0;

        rowsHtml +=
          '<tr>' +
            '<td><div class="font-semibold text-white">' + esc(w.namaWarga) + '</div><div class="text-[11px] text-[#8E8EA1]">' + esc(w.noRumah || '-') + '</div></td>' +
            '<td class="text-right tabular-nums text-[#A6A6B8] whitespace-nowrap">' + esc(rp(w.targetIuran)) + '</td>' +
            '<td class="text-right tabular-nums font-semibold text-[#34D399] whitespace-nowrap">' + esc(rp(w.totalTerbayar)) +
              '<div class="w-20 ml-auto h-1.5 rounded-full bg-[#24242E] mt-1 overflow-hidden"><div class="h-full bg-[#34D399]" style="width:' + pct + '%;"></div></div>' +
            '</td>' +
            '<td class="text-right tabular-nums font-semibold text-white whitespace-nowrap">' + esc(rp(w.sisaTagihan)) + '</td>' +
            '<td><span class="kt-badge ' + badgeCls + '">' + esc(w.status) + '</span></td>' +
            '<td class="text-[11px] text-[#8E8EA1] whitespace-nowrap">' + (w.terakhirBayar ? esc(Utils.formatTanggalIndo(w.terakhirBayar)) : '-') + '</td>' +
            '<td class="text-right">' +
              '<div class="flex items-center justify-end gap-1.5 flex-wrap">' +
                '<button type="button" class="kt-btn kt-btn-primary text-[11px] px-2.5 py-1.5" data-action="pay-cicilan" data-id="' + esc(w.idWarga) + '">' + I.plus + '<span>Bayar</span></button>' +
                '<button type="button" class="kt-icon-btn w-8 h-8" data-action="hist-cicilan" data-id="' + esc(w.idWarga) + '" title="Riwayat cicilan">' + I.history + '</button>' +
                '<a href="' + esc(waHref) + '" target="_blank" rel="noopener noreferrer" class="kt-icon-btn w-8 h-8 text-[#34D399] hover:bg-[#34D399]/15" title="Kirim Bukti / Reminder WhatsApp">' + I.wa + '</a>' +
              '</div>' +
            '</td>' +
          '</tr>';
      });
    }

    $('viewContainer').innerHTML =
      // Sub-tab switcher + action
      '<div class="flex flex-wrap items-center justify-between gap-2.5 mb-4">' +
        '<div class="inline-flex p-1 rounded-xl bg-[#141419] border border-[#24242E]">' +
          '<button type="button" class="kt-tab-btn active" data-action="cicilan-tab" data-tab="tracker">Tracker Cicilan</button>' +
          '<button type="button" class="kt-tab-btn" data-action="cicilan-tab" data-tab="warga">Master Warga</button>' +
        '</div>' +
        '<div class="flex items-center gap-2">' +
          '<button type="button" class="kt-btn kt-btn-secondary" data-action="export-cicilan-csv">' + I.download + '<span>CSV</span></button>' +
          '<button type="button" class="kt-btn kt-btn-primary" data-action="add-cicilan-any">' + I.plus + '<span>Input Cicilan</span></button>' +
        '</div>' +
      '</div>' +

      // 4 Summary KPI
      '<div class="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">' +
        '<div class="kt-card p-3.5"><div class="text-[11px] text-[#8E8EA1]">Total Terkumpul</div><div class="text-base sm:text-lg font-bold text-[#34D399] tabular-nums mt-0.5">' + esc(rp(stats.totalTerkumpul)) + '</div><div class="text-[10px] text-[#8E8EA1]">Target: ' + esc(rp(stats.totalTarget)) + '</div></div>' +
        '<div class="kt-card p-3.5"><div class="text-[11px] text-[#8E8EA1]">Sisa Belum Tertagih</div><div class="text-base sm:text-lg font-bold text-white tabular-nums mt-0.5">' + esc(rp(stats.totalSisa)) + '</div></div>' +
        '<div class="kt-card p-3.5"><div class="text-[11px] text-[#8E8EA1]">Lunas / Cicil</div><div class="text-base sm:text-lg font-bold text-white tabular-nums mt-0.5"><span class="text-[#34D399]">' + stats.lunas + '</span> / <span class="text-[#FBBF24]">' + stats.cicil + '</span></div></div>' +
        '<div class="kt-card p-3.5"><div class="text-[11px] text-[#8E8EA1]">Belum Bayar</div><div class="text-base sm:text-lg font-bold text-[#F87171] tabular-nums mt-0.5">' + stats.belum + ' warga</div></div>' +
      '</div>' +

      // Filter Bar
      '<div class="kt-card p-3.5 mb-4">' +
        '<div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">' +
          '<input id="cclSearchInput" type="search" class="kt-input text-xs sm:text-sm sm:col-span-2" placeholder="Cari nama warga atau nomor rumah/gang..." value="' + esc(f.search) + '" />' +
          '<select id="cclStatusFilter" class="kt-select text-xs sm:text-sm">' +
            '<option value="">Semua Status</option>' +
            '<option value="Lunas"' + (f.status === 'Lunas' ? ' selected' : '') + '>Lunas</option>' +
            '<option value="Cicil"' + (f.status === 'Cicil' ? ' selected' : '') + '>Cicil</option>' +
            '<option value="Belum Bayar"' + (f.status === 'Belum Bayar' ? ' selected' : '') + '>Belum Bayar</option>' +
          '</select>' +
        '</div>' +
      '</div>' +

      // Table
      '<div id="cicilanTableCard" class="kt-card overflow-hidden">' +
        '<div class="kt-table-wrap">' +
          '<table class="kt-table">' +
            '<thead><tr>' +
              '<th>Warga / Rumah</th>' +
              '<th class="text-right">Target</th>' +
              '<th class="text-right">Terbayar</th>' +
              '<th class="text-right">Sisa</th>' +
              '<th>Status</th>' +
              '<th>Terakhir Bayar</th>' +
              '<th class="text-right">Aksi</th>' +
            '</tr></thead>' +
            '<tbody>' + rowsHtml + '</tbody>' +
          '</table>' +
        '</div>' +
        renderPaginationBar('ccl', data.page, data.totalPages, data.total) +
      '</div>';

    var sEl = $('cclSearchInput');
    sEl.addEventListener('input', Utils.debounce(function () {
      uiFilters.cicilan.search = sEl.value.trim();
      uiFilters.cicilan.page = 1;
      renderCicilan(false);
    }, 380));
  }

  function buildWaMessage(w) {
    var ev = State.getActiveEvent();
    var evName = ev ? ev.nama : 'Kas Karang Taruna';
    var org = (State.data.config && State.data.config.orgName) || 'Karang Taruna';
    if (w.status === 'Lunas') {
      return 'Assalamualaikum / Halo ' + w.namaWarga + '.\n\nTerima kasih, iuran Anda untuk *' + evName + '* (' + org + ') telah *LUNAS*.\nTotal terbayar: ' + rp(w.totalTerbayar) + '.\n\nSemoga berkah selalu.';
    }
    if (w.status === 'Cicil') {
      return 'Assalamualaikum / Halo ' + w.namaWarga + '.\n\nBerikut rincian iuran *' + evName + '* (' + org + '):\n• Target Iuran: ' + rp(w.targetIuran) + '\n• Sudah Terbayar: ' + rp(w.totalTerbayar) + '\n• Sisa Tagihan: ' + rp(w.sisaTagihan) + '\n• Status: Cicil\n\nTerima kasih atas partisipasinya.';
    }
    return 'Assalamualaikum / Halo ' + w.namaWarga + '.\n\nMengingatkan dengan hormat iuran *' + evName + '* (' + org + ') sebesar ' + rp(w.targetIuran) + ' (dapat dicicil). Saat ini status masih *Belum Bayar*.\n\nTerima kasih banyak.';
  }

  function renderMasterWargaTab(forceRefresh) {
    var container = $('viewContainer');
    var cached = State.data.cache.warga;
    if (cached && !forceRefresh) {
      paintMasterWarga(cached);
      return Promise.resolve();
    }
    container.innerHTML = Ui.skeletonCards();
    return Api.call('listWarga', {})
      .then(function (res) {
        State.data.cache.warga = res.data.items || [];
        if (State.data.activeRoute === 'cicilan' && uiFilters.cicilan.tab === 'warga') {
          paintMasterWarga(State.data.cache.warga);
        }
      })
      .catch(function (err) {
        container.innerHTML = Ui.emptyState('Gagal Memuat Data Warga', err.message || 'Coba lagi.');
      });
  }

  function paintMasterWarga(items) {
    viewData.wargaItems = items;
    var rows = '';
    if (items.length === 0) {
      rows = '<tr><td colspan="5" class="text-center py-8 text-[#8E8EA1]">Belum ada master data warga.</td></tr>';
    } else {
      items.forEach(function (w) {
        var stCls = w.status === 'Aktif' ? 'kt-badge-emerald' : 'kt-badge-neutral';
        rows +=
          '<tr>' +
            '<td class="text-[#A6A6B8] font-mono text-[11px]">' + esc(w.id) + '</td>' +
            '<td class="font-semibold text-white">' + esc(w.nama) + '</td>' +
            '<td>' + esc(w.noRumah || '-') + '</td>' +
            '<td class="tabular-nums text-[#A6A6B8]">' + esc(w.noWa || '-') + '</td>' +
            '<td><span class="kt-badge ' + stCls + '">' + esc(w.status) + '</span></td>' +
            '<td class="text-right">' +
              '<div class="flex items-center justify-end gap-1.5">' +
                '<button type="button" class="kt-icon-btn w-8 h-8" data-action="edit-warga" data-id="' + esc(w.id) + '" title="Edit warga">' + I.edit + '</button>' +
                '<button type="button" class="kt-btn kt-btn-secondary text-[11px] px-2.5 py-1" data-action="toggle-warga" data-id="' + esc(w.id) + '">' + (w.status === 'Aktif' ? 'Nonaktifkan' : 'Aktifkan') + '</button>' +
              '</div>' +
            '</td>' +
          '</tr>';
      });
    }

    $('viewContainer').innerHTML =
      '<div class="flex flex-wrap items-center justify-between gap-2.5 mb-4">' +
        '<div class="inline-flex p-1 rounded-xl bg-[#141419] border border-[#24242E]">' +
          '<button type="button" class="kt-tab-btn" data-action="cicilan-tab" data-tab="tracker">Tracker Cicilan</button>' +
          '<button type="button" class="kt-tab-btn active" data-action="cicilan-tab" data-tab="warga">Master Warga</button>' +
        '</div>' +
        '<button type="button" class="kt-btn kt-btn-primary" data-action="add-warga">' + I.plus + '<span>Tambah Warga</span></button>' +
      '</div>' +
      '<div class="kt-card overflow-hidden">' +
        '<div class="kt-table-wrap">' +
          '<table class="kt-table">' +
            '<thead><tr>' +
              '<th>ID</th><th>Nama Warga</th><th>No. Rumah / Gang</th><th>No. WhatsApp</th><th>Status</th><th class="text-right">Aksi</th>' +
            '</tr></thead>' +
            '<tbody>' + rows + '</tbody>' +
          '</table>' +
        '</div>' +
      '</div>';
  }

  function openWargaModal(existing) {
    var isEdit = !!(existing && existing.id);
    var modal = Ui.openModal({
      title: isEdit ? 'Edit Data Warga' : 'Tambah Warga Baru',
      maxWidth: '460px',
      bodyHtml:
        '<form id="wargaForm" class="space-y-3.5" novalidate>' +
          '<div><label class="block text-xs font-semibold text-[#A6A6B8] mb-1">Nama Warga</label><input id="fWargaNama" class="kt-input" value="' + esc(isEdit ? existing.nama : '') + '" placeholder="Contoh: Bpk. M. Lutfi" required /></div>' +
          '<div><label class="block text-xs font-semibold text-[#A6A6B8] mb-1">No. Rumah / Gang</label><input id="fWargaRumah" class="kt-input" value="' + esc(isEdit ? existing.noRumah : '') + '" placeholder="Contoh: Gang Mawar No. 04" /></div>' +
          '<div><label class="block text-xs font-semibold text-[#A6A6B8] mb-1">No. WhatsApp (Opsional)</label><input id="fWargaWa" class="kt-input" value="' + esc(isEdit ? existing.noWa : '') + '" placeholder="08123456789 atau 628123456789" /></div>' +
          '<div id="fWargaErr" class="hidden p-2.5 rounded-xl bg-[#F87171]/10 border border-[#F87171]/30 text-[#FCA5A5] text-xs"></div>' +
        '</form>',
      footerHtml:
        '<button type="button" class="kt-btn kt-btn-secondary" data-m="cancel">Batal</button>' +
        '<button type="submit" form="wargaForm" id="fWargaSubmit" class="kt-btn kt-btn-primary">Simpan</button>'
    });
    modal.el.querySelector('[data-m="cancel"]').addEventListener('click', modal.close);
    modal.el.querySelector('#wargaForm').addEventListener('submit', function (ev) {
      ev.preventDefault();
      var errEl = modal.el.querySelector('#fWargaErr');
      errEl.classList.add('hidden');
      var nama = modal.el.querySelector('#fWargaNama').value.trim();
      if (!nama) {
        errEl.textContent = 'Nama warga wajib diisi.';
        errEl.classList.remove('hidden');
        return;
      }
      var btn = modal.el.querySelector('#fWargaSubmit');
      Ui.setButtonLoading(btn, true);
      Api.call('saveWarga', {
        id: isEdit ? existing.id : '',
        nama: nama,
        noRumah: modal.el.querySelector('#fWargaRumah').value.trim(),
        noWa: modal.el.querySelector('#fWargaWa').value.trim(),
        status: isEdit ? existing.status : 'Aktif'
      })
        .then(function (res) {
          Ui.toast(res.message || 'Data warga disimpan.', 'success');
          State.invalidate(['warga', 'cicilan', 'dashboard']);
          modal.close();
          renderCicilan(true);
        })
        .catch(function (err) {
          errEl.textContent = err.message || 'Gagal menyimpan warga.';
          errEl.classList.remove('hidden');
        })
        .finally(function () { Ui.setButtonLoading(btn, false, 'Simpan'); });
    });
  }

  function openCicilanModal(wargaSummary, existingHistoryRow) {
    var isEdit = !!(existingHistoryRow && existingHistoryRow.id);
    var activeEv = State.getActiveEvent();
    var defaultTarget = (wargaSummary && wargaSummary.targetIuran) || (activeEv ? activeEv.targetDefault : 0);
    var metodeNames = State.getActiveMetodeNames();

    // Jika dibuka dari Quick Action tanpa pilih warga, ambil daftar warga terlebih dahulu
    var wargaListPromise = wargaSummary
      ? Promise.resolve([wargaSummary])
      : (State.data.cache.warga
          ? Promise.resolve(State.data.cache.warga.filter(function (w) { return w.status === 'Aktif'; }))
          : Api.call('listWarga', { status: 'Aktif' }).then(function (r) {
              State.data.cache.warga = r.data.items || [];
              return State.data.cache.warga;
            }));

    wargaListPromise.then(function (wargaOptions) {
      if (!wargaOptions || wargaOptions.length === 0) {
        Ui.toast('Belum ada warga aktif. Tambahkan warga di tab Master Warga.', 'warning');
        return;
      }

      var wargaFieldHtml = wargaSummary
        ? '<input type="hidden" id="fCclWargaId" value="' + esc(wargaSummary.idWarga) + '" />' +
          '<div class="p-3 rounded-xl bg-[#1C1C24] border border-[#2E2E3A]">' +
            '<div class="text-sm font-bold text-white">' + esc(wargaSummary.namaWarga) + '</div>' +
            '<div class="text-xs text-[#8E8EA1] mt-0.5">' + esc(wargaSummary.noRumah || '-') + ' • Terbayar saat ini: <strong class="text-[#34D399]">' + esc(rp(wargaSummary.totalTerbayar)) + '</strong> / Sisa: <strong class="text-white">' + esc(rp(wargaSummary.sisaTagihan)) + '</strong></div>' +
          '</div>'
        : '<div><label class="block text-xs font-semibold text-[#A6A6B8] mb-1">Pilih Warga</label><select id="fCclWargaId" class="kt-select">' +
            wargaOptions.map(function (w) {
              var wid = w.idWarga || w.id;
              var wname = w.namaWarga || w.nama;
              return '<option value="' + esc(wid) + '">' + esc(wname) + (w.noRumah ? ' (' + esc(w.noRumah) + ')' : '') + '</option>';
            }).join('') +
          '</select></div>';

      var metodeOpts = metodeNames.map(function (m) {
        var sel = (isEdit && existingHistoryRow.metode === m) ? ' selected' : '';
        return '<option value="' + esc(m) + '"' + sel + '>' + esc(m) + '</option>';
      }).join('');

      var initNom = isEdit ? existingHistoryRow.nominal : (wargaSummary && wargaSummary.sisaTagihan > 0 ? wargaSummary.sisaTagihan : '');
      var initTarget = isEdit ? existingHistoryRow.target : defaultTarget;
      var initTgl = isEdit ? existingHistoryRow.tanggal : Utils.todayIso();

      var modal = Ui.openModal({
        title: isEdit ? 'Edit Cicilan (' + existingHistoryRow.id + ')' : 'Input Cicilan Iuran Warga',
        maxWidth: '540px',
        bodyHtml:
          '<form id="cclForm" class="space-y-3.5" novalidate>' +
            wargaFieldHtml +
            '<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">' +
              '<div><label class="block text-xs font-semibold text-[#A6A6B8] mb-1">Tanggal Bayar</label><input id="fCclTanggal" type="date" class="kt-input" value="' + esc(initTgl) + '" required /></div>' +
              '<div><label class="block text-xs font-semibold text-[#A6A6B8] mb-1">Metode</label><select id="fCclMetode" class="kt-select">' + metodeOpts + '</select></div>' +
            '</div>' +
            '<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">' +
              '<div><label class="block text-xs font-semibold text-[#A6A6B8] mb-1">Nominal Bayar (Rp)</label><input id="fCclNominal" type="number" min="1" step="500" class="kt-input tabular-nums" value="' + esc(initNom) + '" placeholder="contoh: 15000" required /></div>' +
              '<div><label class="block text-xs font-semibold text-[#A6A6B8] mb-1">Target Iuran Event</label><input id="fCclTarget" type="number" min="0" step="1000" class="kt-input tabular-nums" value="' + esc(initTarget) + '" required /></div>' +
            '</div>' +
            '<div><label class="block text-xs font-semibold text-[#A6A6B8] mb-1">Catatan (Opsional)</label><input id="fCclCatatan" class="kt-input" value="' + esc(isEdit ? existingHistoryRow.catatan : '') + '" placeholder="Contoh: Cicilan tahap 1" /></div>' +
            (!isEdit
              ? '<div class="p-3.5 rounded-xl bg-[#1C1C24] border border-[#2E2E3A] space-y-3">' +
                  '<label class="flex items-center gap-2.5 cursor-pointer select-none">' +
                    '<input id="fCclLombaToggle" type="checkbox" class="w-4 h-4 accent-[#8B80F9] rounded" />' +
                    '<span class="text-xs font-semibold text-white">+ Daftarkan Anak ke Lomba (Opsional)</span>' +
                  '</label>' +
                  '<div id="fCclLombaSection" class="hidden space-y-2.5 pt-2 border-t border-[#2E2E3A]">' +
                    '<p class="text-[11px] text-[#8E8EA1]">1 anak = 1 lomba. Pilihan lomba otomatis tersaring sesuai umur. Warga berstatus <strong>Cicil</strong> tetap bisa mendaftar.</p>' +
                    '<div id="fCclAnakRows" class="space-y-2.5"></div>' +
                    '<button type="button" id="fCclAddAnakBtn" class="kt-btn kt-btn-secondary w-full text-xs py-2">' + I.plus + '<span>Tambah Anak Lain</span></button>' +
                  '</div>' +
                '</div>'
              : '') +
            '<div class="p-2.5 rounded-xl bg-[#8B80F9]/10 border border-[#8B80F9]/25 text-[11px] text-[#C8C2FF]">Sistem otomatis membuat / memperbarui baris <strong>Pemasukan (Iuran Warga)</strong> di sheet <strong>Transaksi</strong> dan menghitung ulang status &amp; saldo berjalan.</div>' +
            '<div id="fCclErr" class="hidden p-2.5 rounded-xl bg-[#F87171]/10 border border-[#F87171]/30 text-[#FCA5A5] text-xs"></div>' +
          '</form>',
        footerHtml:
          '<button type="button" class="kt-btn kt-btn-secondary" data-m="cancel">Batal</button>' +
          '<button type="submit" form="cclForm" id="fCclSubmit" class="kt-btn kt-btn-primary">Simpan &amp; Sinkronkan</button>'
      });

      var anakCtrl = null;
      var lombaToggle = modal.el.querySelector('#fCclLombaToggle');
      var lombaSection = modal.el.querySelector('#fCclLombaSection');
      var lombaLoaded = false;

      if (lombaToggle && lombaSection) {
        lombaToggle.addEventListener('change', function () {
          if (lombaToggle.checked) {
            lombaSection.classList.remove('hidden');
            if (!lombaLoaded) {
              lombaLoaded = true;
              var rowsBox = modal.el.querySelector('#fCclAnakRows');
              rowsBox.innerHTML = '<div class="text-[11px] text-[#8E8EA1]">Memuat daftar lomba event...</div>';
              fetchLombaForEvent(State.data.activeEventId, false)
                .then(function (lombaList) {
                  rowsBox.innerHTML = '';
                  anakCtrl = createAnakRowsController(
                    rowsBox,
                    lombaList,
                    modal.el.querySelector('#fCclAddAnakBtn')
                  );
                  anakCtrl.addRow();
                })
                .catch(function (err) {
                  lombaLoaded = false;
                  rowsBox.innerHTML = '<div class="text-[11px] text-[#FCA5A5]">' + esc(err.message || 'Gagal memuat daftar lomba.') + '</div>';
                });
            }
          } else {
            lombaSection.classList.add('hidden');
          }
        });
      }

      modal.el.querySelector('[data-m="cancel"]').addEventListener('click', modal.close);
      modal.el.querySelector('#cclForm').addEventListener('submit', function (ev) {
        ev.preventDefault();
        var errEl = modal.el.querySelector('#fCclErr');
        errEl.classList.add('hidden');
        var nom = Number(modal.el.querySelector('#fCclNominal').value || 0);
        if (nom <= 0) {
          errEl.textContent = 'Nominal bayar harus lebih dari 0.';
          errEl.classList.remove('hidden');
          return;
        }

        var pesertaBatch = [];
        if (lombaToggle && lombaToggle.checked) {
          if (!anakCtrl) {
            errEl.textContent = 'Tunggu daftar jenis lomba selesai dimuat.';
            errEl.classList.remove('hidden');
            return;
          }
          var check = anakCtrl.collectAndValidate();
          if (!check.ok) {
            errEl.textContent = check.message;
            errEl.classList.remove('hidden');
            return;
          }
          pesertaBatch = check.items;
        }

        var btn = modal.el.querySelector('#fCclSubmit');
        Ui.setButtonLoading(btn, true);
        Api.call('saveCicilan', {
          id: isEdit ? existingHistoryRow.id : '',
          eventId: State.data.activeEventId,
          idWarga: modal.el.querySelector('#fCclWargaId').value,
          tanggal: modal.el.querySelector('#fCclTanggal').value,
          nominal: nom,
          targetIuran: Number(modal.el.querySelector('#fCclTarget').value || 0),
          metode: modal.el.querySelector('#fCclMetode').value,
          catatan: modal.el.querySelector('#fCclCatatan').value.trim(),
          pesertaLomba: pesertaBatch
        })
          .then(function (res) {
            Ui.toast(res.message || 'Cicilan berhasil dicatat.', 'success');
            State.invalidate(['cicilan', 'transaksi', 'dashboard', 'laporan', 'lomba', 'pesertaLomba']);
            modal.close();
            if (State.data.activeRoute === 'dashboard') renderDashboard(true);
            else renderCicilan(true);
          })
          .catch(function (err) {
            errEl.textContent = err.message || 'Gagal mencatat cicilan.';
            errEl.classList.remove('hidden');
          })
          .finally(function () { Ui.setButtonLoading(btn, false, 'Simpan & Sinkronkan'); });
      });
    }).catch(function (err) {
      Ui.toast(err.message || 'Gagal memuat daftar warga.', 'error');
    });
  }

  function openCicilanHistoryModal(wargaSummary) {
    var riwayat = wargaSummary.riwayat || [];
    var html = '';
    if (riwayat.length === 0) {
      html = '<div class="py-6 text-center text-xs text-[#8E8EA1]">Belum ada riwayat pembayaran untuk event ini.</div>';
    } else {
      riwayat.forEach(function (r) {
        html +=
          '<div class="p-3 rounded-xl bg-[#1C1C24] border border-[#2A2A36] flex items-center justify-between gap-3 mb-2">' +
            '<div>' +
              '<div class="text-sm font-bold text-[#34D399] tabular-nums">' + esc(rp(r.nominal)) + '</div>' +
              '<div class="text-[11px] text-[#A6A6B8]">' + esc(Utils.formatTanggalIndo(r.tanggal)) + ' • ' + esc(r.metode) + (r.catatan ? ' • ' + esc(r.catatan) : '') + '</div>' +
              '<div class="text-[10px] text-[#8E8EA1] font-mono mt-0.5">' + esc(r.id) + ' → ' + esc(r.idTransaksi) + '</div>' +
            '</div>' +
            '<div class="flex items-center gap-1.5">' +
              '<button type="button" class="kt-icon-btn w-8 h-8" data-hact="edit" data-hid="' + esc(r.id) + '" title="Edit cicilan">' + I.edit + '</button>' +
              '<button type="button" class="kt-icon-btn w-8 h-8 text-[#FCA5A5]" data-hact="del" data-hid="' + esc(r.id) + '" title="Hapus cicilan">' + I.trash + '</button>' +
            '</div>' +
          '</div>';
      });
    }

    var modal = Ui.openModal({
      title: 'Riwayat Cicilan — ' + wargaSummary.namaWarga,
      maxWidth: '520px',
      bodyHtml:
        '<div class="mb-3 text-xs text-[#A6A6B8]">Total Terbayar: <strong class="text-[#34D399]">' + esc(rp(wargaSummary.totalTerbayar)) + '</strong> / Target: <strong class="text-white">' + esc(rp(wargaSummary.targetIuran)) + '</strong></div>' +
        html,
      footerHtml:
        '<button type="button" class="kt-btn kt-btn-secondary" data-m="close">Tutup</button>' +
        '<button type="button" class="kt-btn kt-btn-primary" data-m="add">' + I.plus + '<span>Tambah Cicilan</span></button>'
    });

    modal.el.querySelector('[data-m="close"]').addEventListener('click', modal.close);
    modal.el.querySelector('[data-m="add"]').addEventListener('click', function () {
      modal.close();
      openCicilanModal(wargaSummary, null);
    });
    modal.el.querySelectorAll('[data-hact]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var act = btn.getAttribute('data-hact');
        var hid = btn.getAttribute('data-hid');
        var row = riwayat.find(function (x) { return x.id === hid; });
        if (!row) return;
        if (act === 'edit') {
          modal.close();
          openCicilanModal(wargaSummary, row);
        } else if (act === 'del') {
          Ui.confirmDialog({
            title: 'Hapus Cicilan & Transaksi Terkait',
            message: 'Cicilan ' + rp(row.nominal) + ' (' + row.id + ') dan baris transaksi otomatis (' + row.idTransaksi + ') akan dihapus. Lanjutkan?',
            confirmText: 'Ya, Hapus',
            danger: true
          }).then(function (ok) {
            if (!ok) return;
            Api.call('deleteCicilan', { id: row.id })
              .then(function (res) {
                Ui.toast(res.message || 'Cicilan dihapus.', 'success');
                State.invalidate(['cicilan', 'transaksi', 'dashboard', 'laporan', 'lomba', 'pesertaLomba']);
                modal.close();
                renderCicilan(true);
              })
              .catch(function (err) { Ui.toast(err.message || 'Gagal menghapus.', 'error'); });
          });
        }
      });
    });
  }

  function exportCicilanCsv() {
    var evId = State.data.activeEventId;
    var activeEv = State.getActiveEvent();
    Api.call('listCicilanSummary', { eventId: evId, page: 1, limit: 200 })
      .then(function (res) {
        var rows = (res.data.items || []).map(function (w) {
          return [w.idWarga, w.namaWarga, w.noRumah, w.noWa, w.targetIuran, w.totalTerbayar, w.sisaTagihan, w.status, w.terakhirBayar];
        });
        var slug = (activeEv ? activeEv.nama : 'event').toLowerCase().replace(/[^a-z0-9]+/g, '-');
        Utils.downloadCsv(
          'cicilan-warga-' + slug + '-' + Utils.todayIso() + '.csv',
          ['ID Warga', 'Nama Warga', 'No Rumah/Gang', 'No WA', 'Target Iuran', 'Total Terbayar', 'Sisa Tagihan', 'Status', 'Terakhir Bayar'],
          rows
        );
        Ui.toast('CSV cicilan diunduh.', 'success');
      })
      .catch(function (err) { Ui.toast(err.message || 'Gagal export.', 'error'); });
  }

  // ========================================================================
  // MODUL LOMBA ANAK 17 AGUSTUSAN (REKAP PESERTA + CRUD MASTER LOMBA)
  // ========================================================================
  function fetchLombaForEvent(eventId, forceRefresh) {
    if (!eventId) return Promise.resolve([]);
    var cached = State.data.cache.lomba[eventId];
    if (cached && !forceRefresh) return Promise.resolve(cached);
    return Api.call('getLomba', { eventId: eventId }).then(function (res) {
      var list = (res.data && res.data.items) || [];
      State.data.cache.lomba[eventId] = list;
      return list;
    });
  }

  function createAnakRowsController(containerEl, lombaList, addBtnEl) {
    var activeLomba = (lombaList || []).filter(function (l) { return l.status === 'Aktif'; });
    var rowCounter = 0;

    function buildLombaOptionsForAge(ageVal) {
      var age = parseInt(ageVal, 10);
      if (isNaN(age) || age <= 0) {
        return {
          html: '<option value="">Isi umur anak terlebih dahulu</option>',
          hint: activeLomba.length === 0
            ? 'Belum ada jenis lomba aktif di event ini. Tambahkan di menu Lomba > Kelola Jenis Lomba.'
            : 'Dropdown otomatis menyaring lomba sesuai umur.'
        };
      }
      var matching = activeLomba.filter(function (l) {
        return age >= Number(l.umurMin) && age <= Number(l.umurMax);
      });
      if (matching.length === 0) {
        return {
          html: '<option value="">Tidak ada lomba cocok</option>',
          hint: 'Tidak ada jenis lomba aktif untuk umur ' + age + ' tahun.'
        };
      }
      var opts = '<option value="">Pilih jenis lomba...</option>';
      matching.forEach(function (l) {
        opts += '<option value="' + esc(l.id) + '">' + esc(l.namaLomba) + ' — ' + esc(l.kategoriUmur) + ' (' + esc(l.umurMin) + '–' + esc(l.umurMax) + ' thn)</option>';
      });
      return {
        html: opts,
        hint: matching.length + ' lomba aktif cocok untuk umur ' + age + ' tahun.'
      };
    }

    function updateRemoveVisibility() {
      var cards = containerEl.querySelectorAll('.kt-anak-row');
      cards.forEach(function (card) {
        var rm = card.querySelector('.kt-anak-remove');
        if (rm) rm.classList.toggle('hidden', cards.length <= 1);
      });
    }

    function addRow() {
      rowCounter += 1;
      var card = document.createElement('div');
      card.className = 'kt-anak-row p-3 rounded-xl bg-[#14141A] border border-[#2A2A36] space-y-2.5';
      var initOpts = buildLombaOptionsForAge('');
      card.innerHTML =
        '<div class="flex items-center justify-between gap-2">' +
          '<span class="text-[11px] font-bold text-[#B4ABFF]">Data Anak #' + rowCounter + '</span>' +
          '<button type="button" class="kt-anak-remove text-[11px] text-[#FCA5A5] hover:text-[#F87171] font-semibold">Hapus</button>' +
        '</div>' +
        '<div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">' +
          '<div class="sm:col-span-2 min-w-0">' +
            '<label class="block text-[10px] font-semibold text-[#8E8EA1] mb-1">Nama Anak</label>' +
            '<input type="text" class="kt-input text-xs kt-anak-nama" placeholder="Contoh: Riski" />' +
          '</div>' +
          '<div class="min-w-0">' +
            '<label class="block text-[10px] font-semibold text-[#8E8EA1] mb-1">Umur (thn)</label>' +
            '<input type="number" min="1" max="25" class="kt-input text-xs tabular-nums kt-anak-umur" placeholder="6" />' +
          '</div>' +
        '</div>' +
        '<div class="min-w-0">' +
          '<label class="block text-[10px] font-semibold text-[#8E8EA1] mb-1">Jenis Lomba (1 Anak = 1 Lomba)</label>' +
          '<select class="kt-select text-xs kt-anak-lomba">' + initOpts.html + '</select>' +
          '<p class="text-[10px] text-[#8E8EA1] mt-1 kt-anak-hint">' + esc(initOpts.hint) + '</p>' +
        '</div>';

      var umurInput = card.querySelector('.kt-anak-umur');
      var lombaSelect = card.querySelector('.kt-anak-lomba');
      var hintEl = card.querySelector('.kt-anak-hint');

      function refreshOptions() {
        var res = buildLombaOptionsForAge(umurInput.value);
        lombaSelect.innerHTML = res.html;
        hintEl.textContent = res.hint;
        var isEmptyMatch = umurInput.value && res.html.indexOf('Tidak ada lomba') !== -1;
        hintEl.className = 'text-[10px] mt-1 kt-anak-hint ' + (isEmptyMatch ? 'text-[#FBBF24]' : 'text-[#8E8EA1]');
      }
      umurInput.addEventListener('input', refreshOptions);
      umurInput.addEventListener('change', refreshOptions);

      card.querySelector('.kt-anak-remove').addEventListener('click', function () {
        if (card.parentNode) card.parentNode.removeChild(card);
        updateRemoveVisibility();
      });

      containerEl.appendChild(card);
      updateRemoveVisibility();
    }

    function collectAndValidate() {
      var cards = containerEl.querySelectorAll('.kt-anak-row');
      var items = [];
      var seen = {};
      for (var i = 0; i < cards.length; i++) {
        var nama = cards[i].querySelector('.kt-anak-nama').value.trim();
        var umur = parseInt(cards[i].querySelector('.kt-anak-umur').value, 10);
        var idLomba = cards[i].querySelector('.kt-anak-lomba').value;

        if (!nama) {
          return { ok: false, message: 'Nama anak pada baris #' + (i + 1) + ' wajib diisi.' };
        }
        if (isNaN(umur) || umur <= 0) {
          return { ok: false, message: 'Umur anak "' + nama + '" harus diisi angka lebih dari 0.' };
        }
        if (!idLomba) {
          return { ok: false, message: 'Pilih jenis lomba yang sesuai umur untuk "' + nama + '".' };
        }
        var norm = nama.toLowerCase();
        if (seen[norm]) {
          return { ok: false, message: 'Nama anak "' + nama + '" tidak boleh ganda (aturan: 1 anak = 1 lomba).' };
        }
        seen[norm] = true;
        items.push({ namaAnak: nama, umur: umur, idLomba: idLomba });
      }
      if (items.length === 0) {
        return { ok: false, message: 'Tambahkan minimal 1 anak.' };
      }
      return { ok: true, items: items };
    }

    if (addBtnEl) {
      addBtnEl.addEventListener('click', function () {
        addRow();
      });
    }

    return { addRow: addRow, collectAndValidate: collectAndValidate };
  }

  function renderLomba(forceRefresh) {
    var evId = State.data.activeEventId;
    var container = $('viewContainer');
    if (!evId) {
      container.innerHTML = Ui.emptyState('Pilih Event Terlebih Dahulu', 'Modul Lomba Anak terhubung dengan kantong / event aktif.');
      return Promise.resolve();
    }

    var tab = uiFilters.lomba.tab || 'rekap';
    if (!container.querySelector('#lombaViewMarker')) {
      container.innerHTML = Ui.skeletonCards();
    }

    if (tab === 'master') {
      return fetchLombaForEvent(evId, forceRefresh)
        .then(function (list) {
          if (State.data.activeRoute === 'lomba' && uiFilters.lomba.tab === 'master') {
            paintLombaMaster(list);
          }
        })
        .catch(function (err) {
          container.innerHTML = Ui.emptyState('Gagal Memuat Jenis Lomba', err.message || 'Coba lagi.');
        });
    }

    // Tab Rekap Peserta
    var fl = uiFilters.lomba;
    var pKey = [evId, fl.idLomba, fl.search].join('|');
    var cachedLomba = State.data.cache.lomba[evId];
    var cachedPeserta = State.data.cache.pesertaLomba[pKey];
    if (cachedLomba && cachedPeserta && !forceRefresh) {
      paintLombaRekap(cachedLomba, cachedPeserta);
      return Promise.resolve();
    }

    return Promise.all([
      fetchLombaForEvent(evId, forceRefresh),
      Api.call('getPesertaLomba', { eventId: evId, idLomba: fl.idLomba, search: fl.search }).then(function (res) {
        var list = (res.data && res.data.items) || [];
        State.data.cache.pesertaLomba[pKey] = list;
        return list;
      })
    ])
      .then(function (pair) {
        if (State.data.activeRoute === 'lomba' && uiFilters.lomba.tab === 'rekap') {
          paintLombaRekap(pair[0], pair[1]);
        }
      })
      .catch(function (err) {
        container.innerHTML = Ui.emptyState('Gagal Memuat Peserta Lomba', err.message || 'Coba lagi.');
      });
  }

  function paintLombaRekap(lombaList, pesertaList) {
    viewData.lombaItems = lombaList || [];
    viewData.pesertaItems = pesertaList || [];
    var fl = uiFilters.lomba;
    var activeEv = State.getActiveEvent() || { nama: 'Event Aktif', periode: '' };
    var cfg = State.data.config || {};
    var selectedLombaObj = fl.idLomba
      ? viewData.lombaItems.find(function (l) { return l.id === fl.idLomba; })
      : null;

    var lombaAktifCount = viewData.lombaItems.filter(function (l) { return l.status === 'Aktif'; }).length;
    var lunasCount = 0;
    var cicilCount = 0;
    viewData.pesertaItems.forEach(function (p) {
      if (p.statusIuranOrtu === 'Lunas') lunasCount++;
      else if (p.statusIuranOrtu === 'Cicil') cicilCount++;
    });

    var lombaOpts = '<option value="">Semua Jenis Lomba</option>';
    viewData.lombaItems.forEach(function (l) {
      var sel = fl.idLomba === l.id ? ' selected' : '';
      var tag = l.status === 'Nonaktif' ? ' [Tutup]' : '';
      lombaOpts += '<option value="' + esc(l.id) + '"' + sel + '>' + esc(l.namaLomba) + ' (' + esc(l.umurMin) + '–' + esc(l.umurMax) + ' thn)' + tag + '</option>';
    });

    var screenRows = '';
    var printRows = '';
    if (viewData.pesertaItems.length === 0) {
      screenRows = '<tr><td colspan="8" class="text-center py-8 text-[#8E8EA1]">Belum ada peserta lomba pada filter ini.</td></tr>';
      printRows = '<tr><td colspan="7" style="text-align:center;padding:12px;">Belum ada peserta terdaftar.</td></tr>';
    } else {
      viewData.pesertaItems.forEach(function (p, idx) {
        var stCls = p.statusIuranOrtu === 'Lunas'
          ? 'kt-badge-emerald'
          : (p.statusIuranOrtu === 'Cicil' ? 'kt-badge-amber' : 'kt-badge-rose');
        screenRows +=
          '<tr>' +
            '<td class="tabular-nums font-semibold text-[#A6A6B8]">' + (idx + 1) + '</td>' +
            '<td><div class="font-semibold text-white">' + esc(p.namaAnak) + '</div><div class="text-[10px] text-[#8E8EA1] whitespace-nowrap">' + esc(p.id) + '</div></td>' +
            '<td class="tabular-nums whitespace-nowrap">' + esc(p.umur) + ' thn</td>' +
            '<td><div class="font-medium text-white">' + esc(p.namaOrtu) + '</div><div class="text-[11px] text-[#8E8EA1]">' + esc(p.noRumah || '-') + '</div></td>' +
            '<td><div class="font-medium text-white">' + esc(p.namaLomba) + '</div><div class="text-[10px] text-[#B4ABFF]">' + esc(p.kategoriUmur) + '</div></td>' +
            '<td><span class="kt-badge ' + stCls + '">' + esc(p.statusIuranOrtu) + '</span></td>' +
            '<td class="text-center text-[11px] text-[#8E8EA1] whitespace-nowrap"><span class="inline-block w-3.5 h-3.5 border border-[#4B4B5E] rounded align-middle mr-1"></span>Hadir / <span class="inline-block w-3.5 h-3.5 border border-[#4B4B5E] rounded align-middle mx-1"></span>Absen</td>' +
            '<td class="text-right"><button type="button" class="kt-icon-btn w-8 h-8 text-[#FCA5A5] hover:bg-[#F87171]/15" data-action="del-peserta" data-id="' + esc(p.id) + '" title="Hapus peserta">' + I.trash + '</button></td>' +
          '</tr>';

        printRows +=
          '<tr>' +
            '<td style="text-align:center;">' + (idx + 1) + '</td>' +
            '<td style="font-weight:600;">' + esc(p.namaAnak) + '</td>' +
            '<td style="text-align:center;white-space:nowrap;">' + esc(p.umur) + ' thn</td>' +
            '<td>' + esc(p.namaOrtu) + (p.noRumah ? '<br /><span style="font-size:8.5px;color:#475569;">' + esc(p.noRumah) + '</span>' : '') + '</td>' +
            '<td>' + esc(p.namaLomba) + '<br /><span style="font-size:8.5px;color:#475569;">' + esc(p.kategoriUmur) + '</span></td>' +
            '<td style="text-align:center;font-weight:600;">' + esc(p.statusIuranOrtu) + '</td>' +
            '<td style="text-align:center;white-space:nowrap;font-size:8.5px;">' +
              '<span class="kt-print-check"></span>Hadir &nbsp;&nbsp; <span class="kt-print-check"></span>Absen' +
            '</td>' +
          '</tr>';
      });
    }

    var nowPrint = new Date();
    var printedShort = nowPrint.getFullYear() + '-' +
      ('0' + (nowPrint.getMonth() + 1)).slice(-2) + '-' +
      ('0' + nowPrint.getDate()).slice(-2) + ' ' +
      ('0' + nowPrint.getHours()).slice(-2) + ':' +
      ('0' + nowPrint.getMinutes()).slice(-2);

    var lombaSubtitle = selectedLombaObj
      ? (selectedLombaObj.namaLomba + ' (' + selectedLombaObj.kategoriUmur + ', ' + selectedLombaObj.umurMin + '–' + selectedLombaObj.umurMax + ' thn)')
      : 'Semua Jenis Lomba';

    $('viewContainer').innerHTML =
      '<div id="lombaViewMarker" class="kt-no-print">' +
        '<div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 mb-4">' +
          '<div class="inline-flex p-1 rounded-xl bg-[#141419] border border-[#24242E] self-start">' +
            '<button type="button" class="kt-tab-btn active" data-action="lomba-tab" data-tab="rekap">Rekap Peserta</button>' +
            '<button type="button" class="kt-tab-btn" data-action="lomba-tab" data-tab="master">Kelola Jenis Lomba</button>' +
          '</div>' +
          '<div class="flex items-center gap-2">' +
            '<button type="button" class="kt-btn kt-btn-secondary flex-1 sm:flex-initial" data-action="print-lomba">' + I.printer + '<span>Cetak Absen</span></button>' +
            '<button type="button" class="kt-btn kt-btn-primary flex-1 sm:flex-initial" data-action="add-peserta-modal">' + I.plus + '<span>Tambah Peserta Susulan</span></button>' +
          '</div>' +
        '</div>' +

        '<div class="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">' +
          '<div class="kt-card p-3.5"><div class="text-[11px] text-[#8E8EA1]">Total Peserta</div><div class="text-base sm:text-lg font-bold text-white tabular-nums mt-0.5">' + viewData.pesertaItems.length + ' anak</div></div>' +
          '<div class="kt-card p-3.5"><div class="text-[11px] text-[#8E8EA1]">Iuran Ortu Lunas</div><div class="text-base sm:text-lg font-bold text-[#34D399] tabular-nums mt-0.5">' + lunasCount + ' anak</div></div>' +
          '<div class="kt-card p-3.5"><div class="text-[11px] text-[#8E8EA1]">Iuran Ortu Cicil</div><div class="text-base sm:text-lg font-bold text-[#FBBF24] tabular-nums mt-0.5">' + cicilCount + ' anak</div></div>' +
          '<div class="kt-card p-3.5"><div class="text-[11px] text-[#8E8EA1]">Lomba Aktif</div><div class="text-base sm:text-lg font-bold text-[#B4ABFF] tabular-nums mt-0.5">' + lombaAktifCount + ' jenis</div></div>' +
        '</div>' +

        '<div class="kt-card p-3.5 mb-4">' +
          '<div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">' +
            '<div class="min-w-0">' +
              '<label for="lombaSearchInput" class="block text-[11px] font-semibold text-[#8E8EA1] mb-1">Pencarian</label>' +
              '<input id="lombaSearchInput" type="search" class="kt-input text-xs sm:text-sm" placeholder="Cari nama anak, orang tua, atau no. rumah..." value="' + esc(fl.search) + '" />' +
            '</div>' +
            '<div class="min-w-0">' +
              '<label for="lombaJenisFilter" class="block text-[11px] font-semibold text-[#8E8EA1] mb-1">Filter Jenis Lomba</label>' +
              '<select id="lombaJenisFilter" class="kt-select text-xs sm:text-sm">' + lombaOpts + '</select>' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="kt-card overflow-hidden">' +
          '<div class="kt-table-wrap">' +
            '<table class="kt-table">' +
              '<thead><tr>' +
                '<th>No</th>' +
                '<th>Nama Anak</th>' +
                '<th>Umur</th>' +
                '<th>Orang Tua / No. Rumah</th>' +
                '<th>Jenis Lomba</th>' +
                '<th>Status Iuran</th>' +
                '<th class="text-center">Checklist Hadir</th>' +
                '<th class="text-right">Aksi</th>' +
              '</tr></thead>' +
              '<tbody>' + screenRows + '</tbody>' +
            '</table>' +
          '</div>' +
        '</div>' +
      '</div>' +

      // PRINT-ONLY A4 ATTENDANCE SHEET
      '<div class="kt-print-only kt-print-sheet">' +
        '<div style="display:flex;align-items:center;justify-content:center;gap:12px;border-bottom:2px solid #111827;padding-bottom:10px;margin-bottom:14px;">' +
          (cfg.logoUrl && /^https?:\/\//i.test(cfg.logoUrl)
            ? '<img src="' + esc(cfg.logoUrl) + '" alt="Logo" style="width:48px;height:48px;object-fit:contain;flex-shrink:0;" />'
            : '') +
          '<div style="text-align:center;">' +
            '<div style="font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#334155;">' + esc(cfg.orgName || 'Karang Taruna') + '</div>' +
            (cfg.orgSubtitle ? '<div style="font-size:9.5px;color:#475569;margin-top:1px;">' + esc(cfg.orgSubtitle) + '</div>' : '') +
            '<div style="font-size:15px;font-weight:800;color:#0f172a;margin-top:5px;">DAFTAR PESERTA &amp; ABSENSI LOMBA ANAK</div>' +
            '<div style="font-size:11.5px;font-weight:600;color:#1e293b;margin-top:2px;">' + esc(activeEv.nama) + ' — ' + esc(lombaSubtitle) + '</div>' +
          '</div>' +
        '</div>' +
        '<div style="font-size:10px;color:#334155;margin-bottom:8px;">Total Peserta: <strong>' + viewData.pesertaItems.length + ' anak</strong> (Lunas: ' + lunasCount + ' • Cicil: ' + cicilCount + ')</div>' +
        '<table class="kt-print-table">' +
          '<thead><tr><th style="width:28px;text-align:center;white-space:nowrap;">No</th><th style="width:16%;">Nama Anak</th><th style="width:48px;text-align:center;white-space:nowrap;">Umur</th><th style="width:22%;">Orang Tua / No. Rumah</th><th style="width:19%;">Jenis Lomba / Kategori</th><th style="width:68px;text-align:center;white-space:nowrap;">Iuran Ortu</th><th style="width:112px;text-align:center;white-space:nowrap;">Hadir / Absen</th></tr></thead>' +
          '<tbody>' + printRows + '</tbody>' +
        '</table>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:24px;margin-top:28px;text-align:center;" class="kt-avoid-break">' +
          '<div><div style="font-size:10px;color:#334155;">Mengetahui,</div><div style="font-size:10.5px;font-weight:700;">Ketua Panitia</div><div style="height:50px;"></div><div style="border-top:1px solid #111827;width:65%;margin:0 auto;padding-top:4px;font-size:10px;">( ................................ )</div></div>' +
          '<div><div style="font-size:10px;color:#334155;">Koordinator Lomba,</div><div style="font-size:10.5px;font-weight:700;">Panitia Lapangan</div><div style="height:50px;"></div><div style="border-top:1px solid #111827;width:65%;margin:0 auto;padding-top:4px;font-size:10px;">( ................................ )</div></div>' +
        '</div>' +
        '<div class="kt-print-footer">Dicetak pada: ' + esc(printedShort) + ' • Oleh: ' + esc((State.data.user && State.data.user.nama) || '-') + '</div>' +
      '</div>';

    var sEl = $('lombaSearchInput');
    if (sEl) {
      sEl.addEventListener('input', Utils.debounce(function () {
        uiFilters.lomba.search = sEl.value.trim();
        renderLomba(false);
      }, 360));
    }
  }

  function paintLombaMaster(lombaList) {
    viewData.lombaItems = lombaList || [];
    var rows = '';
    if (viewData.lombaItems.length === 0) {
      rows = '<tr><td colspan="6" class="text-center py-8 text-[#8E8EA1]">Belum ada jenis lomba untuk event ini. Klik <strong>+ Tambah Lomba</strong> untuk mulai.</td></tr>';
    } else {
      viewData.lombaItems.forEach(function (l) {
        var stCls = l.status === 'Aktif' ? 'kt-badge-emerald' : 'kt-badge-neutral';
        rows +=
          '<tr>' +
            '<td class="font-mono text-[11px] text-[#A6A6B8] whitespace-nowrap">' + esc(l.id) + '</td>' +
            '<td class="font-semibold text-white">' + esc(l.namaLomba) + '</td>' +
            '<td><span class="kt-badge kt-badge-accent">' + esc(l.kategoriUmur) + '</span></td>' +
            '<td class="tabular-nums whitespace-nowrap">' + esc(l.umurMin) + ' – ' + esc(l.umurMax) + ' thn</td>' +
            '<td class="tabular-nums font-semibold">' + esc(l.jumlahPeserta || 0) + ' anak</td>' +
            '<td><span class="kt-badge ' + stCls + '">' + esc(l.status) + '</span></td>' +
            '<td class="text-right">' +
              '<div class="flex items-center justify-end gap-1.5">' +
                '<button type="button" class="kt-icon-btn w-8 h-8" data-action="edit-lomba" data-id="' + esc(l.id) + '" title="Edit jenis lomba">' + I.edit + '</button>' +
                '<button type="button" class="kt-icon-btn w-8 h-8 text-[#FCA5A5] hover:bg-[#F87171]/15" data-action="del-lomba" data-id="' + esc(l.id) + '" title="' + ((l.jumlahPeserta || 0) > 0 ? 'Tutup / Nonaktifkan' : 'Hapus permanen') + '">' + I.trash + '</button>' +
              '</div>' +
            '</td>' +
          '</tr>';
      });
    }

    $('viewContainer').innerHTML =
      '<div id="lombaViewMarker">' +
        '<div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 mb-4">' +
          '<div class="inline-flex p-1 rounded-xl bg-[#141419] border border-[#24242E] self-start">' +
            '<button type="button" class="kt-tab-btn" data-action="lomba-tab" data-tab="rekap">Rekap Peserta</button>' +
            '<button type="button" class="kt-tab-btn active" data-action="lomba-tab" data-tab="master">Kelola Jenis Lomba</button>' +
          '</div>' +
          '<button type="button" class="kt-btn kt-btn-primary self-start sm:self-auto" data-action="add-lomba-modal">' + I.plus + '<span>Tambah Lomba</span></button>' +
        '</div>' +
        '<div class="kt-card overflow-hidden">' +
          '<div class="p-4 border-b border-[#24242E]">' +
            '<h4 class="text-sm font-bold text-white">Master Jenis Lomba</h4>' +
            '<p class="text-[11px] text-[#8E8EA1] mt-0.5">Jika lomba belum memiliki peserta maka akan dihapus permanen. Jika sudah ada peserta, status otomatis diubah menjadi <strong>Nonaktif</strong> agar data peserta aman.</p>' +
          '</div>' +
          '<div class="kt-table-wrap">' +
            '<table class="kt-table">' +
              '<thead><tr>' +
                '<th>ID Lomba</th><th>Nama Lomba</th><th>Kategori Umur</th><th>Rentang Umur</th><th>Peserta</th><th>Status</th><th class="text-right">Aksi</th>' +
              '</tr></thead>' +
              '<tbody>' + rows + '</tbody>' +
            '</table>' +
          '</div>' +
        '</div>' +
      '</div>';
  }

  function openLombaModal(existing) {
    var isEdit = !!(existing && existing.id);
    var modal = Ui.openModal({
      title: isEdit ? 'Edit Jenis Lomba (' + existing.id + ')' : 'Tambah Jenis Lomba Baru',
      maxWidth: '480px',
      bodyHtml:
        '<form id="lombaForm" class="space-y-3.5" novalidate>' +
          '<div><label class="block text-xs font-semibold text-[#A6A6B8] mb-1">Nama Lomba</label><input id="fLmbNama" class="kt-input" value="' + esc(isEdit ? existing.namaLomba : '') + '" placeholder="Contoh: Makan Kerupuk Mini" required /></div>' +
          '<div><label class="block text-xs font-semibold text-[#A6A6B8] mb-1">Kategori Umur</label><input id="fLmbKat" class="kt-input" value="' + esc(isEdit ? existing.kategoriUmur : '') + '" placeholder="Contoh: Balita / Anak-anak A" required /></div>' +
          '<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">' +
            '<div><label class="block text-xs font-semibold text-[#A6A6B8] mb-1">Umur Minimal (thn)</label><input id="fLmbMin" type="number" min="0" max="99" class="kt-input tabular-nums" value="' + esc(isEdit ? existing.umurMin : 3) + '" required /></div>' +
            '<div><label class="block text-xs font-semibold text-[#A6A6B8] mb-1">Umur Maksimal (thn)</label><input id="fLmbMax" type="number" min="0" max="99" class="kt-input tabular-nums" value="' + esc(isEdit ? existing.umurMax : 5) + '" required /></div>' +
          '</div>' +
          '<div><label class="block text-xs font-semibold text-[#A6A6B8] mb-1">Status</label><select id="fLmbStatus" class="kt-select"><option value="Aktif"' + (!isEdit || existing.status === 'Aktif' ? ' selected' : '') + '>Aktif</option><option value="Nonaktif"' + (isEdit && existing.status === 'Nonaktif' ? ' selected' : '') + '>Nonaktif / Tutup</option></select></div>' +
          '<div id="fLmbErr" class="hidden p-2.5 rounded-xl bg-[#F87171]/10 border border-[#F87171]/30 text-[#FCA5A5] text-xs"></div>' +
        '</form>',
      footerHtml:
        '<button type="button" class="kt-btn kt-btn-secondary" data-m="cancel">Batal</button>' +
        '<button type="submit" form="lombaForm" id="fLmbSubmit" class="kt-btn kt-btn-primary">Simpan Lomba</button>'
    });
    modal.el.querySelector('[data-m="cancel"]').addEventListener('click', modal.close);
    modal.el.querySelector('#lombaForm').addEventListener('submit', function (ev) {
      ev.preventDefault();
      var errEl = modal.el.querySelector('#fLmbErr');
      errEl.classList.add('hidden');
      var payload = {
        id: isEdit ? existing.id : '',
        eventId: State.data.activeEventId,
        namaLomba: modal.el.querySelector('#fLmbNama').value.trim(),
        kategoriUmur: modal.el.querySelector('#fLmbKat').value.trim(),
        umurMin: Number(modal.el.querySelector('#fLmbMin').value || 0),
        umurMax: Number(modal.el.querySelector('#fLmbMax').value || 0),
        status: modal.el.querySelector('#fLmbStatus').value
      };
      if (!payload.namaLomba || !payload.kategoriUmur) {
        errEl.textContent = 'Nama Lomba dan Kategori Umur wajib diisi.';
        errEl.classList.remove('hidden');
        return;
      }
      if (payload.umurMax < payload.umurMin) {
        errEl.textContent = 'Umur Maksimal harus lebih besar atau sama dengan Umur Minimal.';
        errEl.classList.remove('hidden');
        return;
      }
      var btn = modal.el.querySelector('#fLmbSubmit');
      Ui.setButtonLoading(btn, true);
      Api.call(isEdit ? 'updateLomba' : 'addLomba', payload)
        .then(function (res) {
          Ui.toast(res.message || 'Jenis lomba disimpan.', 'success');
          State.invalidate(['lomba', 'pesertaLomba']);
          modal.close();
          renderLomba(true);
        })
        .catch(function (err) {
          errEl.textContent = err.message || 'Gagal menyimpan lomba.';
          errEl.classList.remove('hidden');
        })
        .finally(function () { Ui.setButtonLoading(btn, false, 'Simpan Lomba'); });
    });
  }

  function openAddPesertaSusulanModal() {
    var evId = State.data.activeEventId;
    var wargaPromise = State.data.cache.warga
      ? Promise.resolve(State.data.cache.warga.filter(function (w) { return w.status === 'Aktif'; }))
      : Api.call('listWarga', { status: 'Aktif' }).then(function (r) {
          State.data.cache.warga = r.data.items || [];
          return State.data.cache.warga;
        });

    Promise.all([wargaPromise, fetchLombaForEvent(evId, false)])
      .then(function (pair) {
        var wargaList = pair[0] || [];
        var lombaList = pair[1] || [];
        if (wargaList.length === 0) {
          Ui.toast('Belum ada warga aktif. Tambahkan di menu Cicilan > Master Warga.', 'warning');
          return;
        }
        var activeLombaCount = lombaList.filter(function (l) { return l.status === 'Aktif'; }).length;
        if (activeLombaCount === 0) {
          Ui.toast('Belum ada jenis lomba aktif di event ini. Tambahkan di tab Kelola Jenis Lomba.', 'warning');
          return;
        }

        var wargaOpts = wargaList.map(function (w) {
          return '<option value="' + esc(w.id) + '">' + esc(w.nama) + (w.noRumah ? ' (' + esc(w.noRumah) + ')' : '') + '</option>';
        }).join('');

        var modal = Ui.openModal({
          title: 'Daftar Peserta Lomba Susulan',
          maxWidth: '540px',
          bodyHtml:
            '<form id="pesertaForm" class="space-y-3.5" novalidate>' +
              '<div><label class="block text-xs font-semibold text-[#A6A6B8] mb-1">Orang Tua / Warga</label><select id="fPstWargaId" class="kt-select">' + wargaOpts + '</select></div>' +
              '<p class="text-[11px] text-[#8E8EA1]">1 anak hanya boleh terdaftar di 1 lomba sesuai rentang umurnya. Status iuran orang tua ditarik otomatis.</p>' +
              '<div id="fPstAnakRows" class="space-y-2.5"></div>' +
              '<button type="button" id="fPstAddAnakBtn" class="kt-btn kt-btn-secondary w-full text-xs py-2">' + I.plus + '<span>Tambah Anak Lain</span></button>' +
              '<div id="fPstErr" class="hidden p-2.5 rounded-xl bg-[#F87171]/10 border border-[#F87171]/30 text-[#FCA5A5] text-xs"></div>' +
            '</form>',
          footerHtml:
            '<button type="button" class="kt-btn kt-btn-secondary" data-m="cancel">Batal</button>' +
            '<button type="submit" form="pesertaForm" id="fPstSubmit" class="kt-btn kt-btn-primary">Simpan Pendaftaran</button>'
        });

        var anakCtrl = createAnakRowsController(
          modal.el.querySelector('#fPstAnakRows'),
          lombaList,
          modal.el.querySelector('#fPstAddAnakBtn')
        );
        anakCtrl.addRow();

        modal.el.querySelector('[data-m="cancel"]').addEventListener('click', modal.close);
        modal.el.querySelector('#pesertaForm').addEventListener('submit', function (ev) {
          ev.preventDefault();
          var errEl = modal.el.querySelector('#fPstErr');
          errEl.classList.add('hidden');
          var check = anakCtrl.collectAndValidate();
          if (!check.ok) {
            errEl.textContent = check.message;
            errEl.classList.remove('hidden');
            return;
          }
          var btn = modal.el.querySelector('#fPstSubmit');
          Ui.setButtonLoading(btn, true);
          Api.call('addPesertaLomba', {
            eventId: evId,
            idWarga: modal.el.querySelector('#fPstWargaId').value,
            pesertaLomba: check.items
          })
            .then(function (res) {
              Ui.toast(res.message || 'Peserta didaftarkan.', 'success');
              State.invalidate(['lomba', 'pesertaLomba']);
              modal.close();
              renderLomba(true);
            })
            .catch(function (err) {
              errEl.textContent = err.message || 'Gagal mendaftarkan peserta.';
              errEl.classList.remove('hidden');
            })
            .finally(function () { Ui.setButtonLoading(btn, false, 'Simpan Pendaftaran'); });
        });
      })
      .catch(function (err) {
        Ui.toast(err.message || 'Gagal membuka form pendaftaran.', 'error');
      });
  }

  function triggerPrintLomba() {
    var originalTitle = document.title;
    var restored = false;
    function restoreTitle() {
      if (restored) return;
      restored = true;
      document.title = originalTitle;
      window.removeEventListener('afterprint', restoreTitle);
    }
    window.addEventListener('afterprint', restoreTitle);
    document.title = '';
    setTimeout(function () {
      window.print();
      setTimeout(restoreTitle, 1500);
    }, 100);
  }

  // ========================================================================
  // ALBUM FOTO PANITIA VIEW (ImgBB + CANVAS COMPRESSION)
  // ========================================================================
  function renderAlbum(forceRefresh) {
    var evId = State.data.activeEventId;
    var container = $('viewContainer');
    if (!evId) {
      container.innerHTML = Ui.emptyState('Pilih Event Terlebih Dahulu', 'Album foto dipisahkan per event.');
      return Promise.resolve();
    }

    var f = uiFilters.album;
    var key = [evId, f.search, f.page].join('|');
    var cached = State.data.cache.album[key];
    if (cached && !forceRefresh) {
      paintAlbum(cached);
      return Promise.resolve();
    }

    container.innerHTML = Ui.skeletonCards();
    return Api.call('listAlbum', { eventId: evId, search: f.search, page: f.page, limit: f.limit })
      .then(function (res) {
        State.data.cache.album[key] = res.data;
        if (State.data.activeRoute === 'album') paintAlbum(res.data);
      })
      .catch(function (err) {
        container.innerHTML = Ui.emptyState('Gagal Memuat Album', err.message || 'Coba lagi.');
      });
  }

  function paintAlbum(data) {
    var items = data.items || [];
    viewData.albumItems = items;
    var warnHtml = !State.data.hasImgbbKey
      ? '<div class="mb-4 p-3.5 rounded-xl bg-[#FBBF24]/10 border border-[#FBBF24]/30 text-[#FDE68A] text-xs flex flex-wrap items-center justify-between gap-2">' +
          '<span><strong>API Key ImgBB belum dikonfigurasi.</strong> Upload foto membutuhkan API Key gratis dari api.imgbb.com yang disimpan Admin di menu Pengaturan &gt; Aplikasi &amp; API Foto.</span>' +
          (State.isAdmin() ? '<button type="button" class="kt-btn kt-btn-secondary text-xs py-1.5" data-action="go-pengaturan-api">Isi API Key</button>' : '') +
        '</div>'
      : '';

    var gridHtml = '';
    if (items.length === 0) {
      gridHtml = Ui.emptyState(
        'Belum Ada Dokumentasi Foto',
        'Unggah foto kegiatan panitia. Sistem otomatis mengompres ukuran foto ke 100–250 KB sebelum dikirim ke ImgBB.',
        '<button type="button" class="kt-btn kt-btn-primary" data-action="upload-foto">' + I.upload + '<span>Upload Foto Pertama</span></button>'
      );
    } else {
      gridHtml = '<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">';
      items.forEach(function (f) {
        gridHtml +=
          '<div class="kt-card kt-card-interactive overflow-hidden flex flex-col">' +
            '<button type="button" class="block w-full text-left overflow-hidden cursor-pointer border-0 p-0 bg-transparent" data-action="lightbox-foto" data-id="' + esc(f.id) + '">' +
              '<img src="' + esc(f.thumbUrl || f.imageUrl) + '" alt="' + esc(f.judul) + '" loading="lazy" class="kt-album-thumb hover:scale-[1.03] transition duration-200" />' +
            '</button>' +
            '<div class="p-3.5 flex-1 flex flex-col justify-between gap-2">' +
              '<div>' +
                '<div class="text-sm font-bold text-white leading-snug">' + esc(f.judul) + '</div>' +
                (f.deskripsi ? '<div class="text-xs text-[#A6A6B8] mt-1 leading-relaxed">' + esc(f.deskripsi) + '</div>' : '') +
              '</div>' +
              '<div class="flex items-center justify-between pt-2 border-t border-[#24242E] text-[11px] text-[#8E8EA1]">' +
                '<span>' + esc(f.ukuranKb || '-') + ' KB • ' + esc(f.uploadBy || '-') + '</span>' +
                '<button type="button" class="text-[#FCA5A5] hover:text-[#F87171] font-semibold inline-flex items-center gap-1" data-action="del-foto" data-id="' + esc(f.id) + '">' + I.trash + '<span>Hapus</span></button>' +
              '</div>' +
            '</div>' +
          '</div>';
      });
      gridHtml += '</div>';
    }

    $('viewContainer').innerHTML =
      warnHtml +
      '<div class="flex flex-wrap items-center justify-between gap-2.5 mb-4">' +
        '<input id="albumSearchInput" type="search" class="kt-input text-xs sm:text-sm max-w-xs" placeholder="Cari judul atau deskripsi foto..." value="' + esc(uiFilters.album.search) + '" />' +
        '<button type="button" class="kt-btn kt-btn-primary" data-action="upload-foto">' + I.upload + '<span>Upload Foto</span></button>' +
      '</div>' +
      gridHtml +
      (data.totalPages > 1 ? '<div class="kt-card mt-4">' + renderPaginationBar('alb', data.page, data.totalPages, data.total) + '</div>' : '');

    var sEl = $('albumSearchInput');
    sEl.addEventListener('input', Utils.debounce(function () {
      uiFilters.album.search = sEl.value.trim();
      uiFilters.album.page = 1;
      renderAlbum(false);
    }, 380));
  }

  function openUploadFotoModal() {
    var compressedResult = null;
    var modal = Ui.openModal({
      title: 'Upload Foto Kenang-Kenangan',
      maxWidth: '500px',
      bodyHtml:
        '<form id="fotoForm" class="space-y-3.5" novalidate>' +
          '<div>' +
            '<label class="block text-xs font-semibold text-[#A6A6B8] mb-1">Pilih Foto (Kamera / Galeri)</label>' +
            '<input id="fFotoFile" type="file" accept="image/*" class="kt-input text-xs" required />' +
            '<p class="text-[11px] text-[#8E8EA1] mt-1">Otomatis dikompres via Canvas: maks lebar 1200px, kualitas 75% (WebP/JPG).</p>' +
          '</div>' +
          '<div id="fFotoPreviewWrap" class="hidden p-3 rounded-xl bg-[#1C1C24] border border-[#2E2E3A] space-y-2">' +
            '<img id="fFotoPreviewImg" src="" alt="Pratinjau foto" class="w-full max-h-56 object-contain rounded-lg bg-black" />' +
            '<div id="fFotoInfo" class="text-[11px] text-[#34D399] font-medium"></div>' +
          '</div>' +
          '<div><label class="block text-xs font-semibold text-[#A6A6B8] mb-1">Judul Foto</label><input id="fFotoJudul" class="kt-input" placeholder="Contoh: Lomba Tarik Tambang RT 05" required /></div>' +
          '<div><label class="block text-xs font-semibold text-[#A6A6B8] mb-1">Deskripsi (Opsional)</label><textarea id="fFotoDesc" rows="2" class="kt-textarea" placeholder="Cerita singkat di balik foto..."></textarea></div>' +
          '<div id="fFotoErr" class="hidden p-2.5 rounded-xl bg-[#F87171]/10 border border-[#F87171]/30 text-[#FCA5A5] text-xs"></div>' +
        '</form>',
      footerHtml:
        '<button type="button" class="kt-btn kt-btn-secondary" data-m="cancel">Batal</button>' +
        '<button type="submit" form="fotoForm" id="fFotoSubmit" class="kt-btn kt-btn-primary" disabled>Upload ke ImgBB</button>'
    });

    modal.el.querySelector('[data-m="cancel"]').addEventListener('click', modal.close);
    var fileEl = modal.el.querySelector('#fFotoFile');
    var prevWrap = modal.el.querySelector('#fFotoPreviewWrap');
    var prevImg = modal.el.querySelector('#fFotoPreviewImg');
    var infoEl = modal.el.querySelector('#fFotoInfo');
    var errEl = modal.el.querySelector('#fFotoErr');
    var submitBtn = modal.el.querySelector('#fFotoSubmit');

    fileEl.addEventListener('change', function () {
      errEl.classList.add('hidden');
      compressedResult = null;
      submitBtn.disabled = true;
      var file = fileEl.files && fileEl.files[0];
      if (!file) {
        prevWrap.classList.add('hidden');
        return;
      }
      infoEl.textContent = 'Mengompres foto...';
      prevWrap.classList.remove('hidden');

      Utils.compressImageFile(file)
        .then(function (res) {
          compressedResult = res;
          prevImg.src = res.dataUrl;
          infoEl.textContent = 'Siap diunggah: ' + res.originalKb + ' KB → ' + res.compressedKb + ' KB (' + res.width + 'x' + res.height + ' px, ' + res.mimeType.replace('image/', '').toUpperCase() + ')';
          submitBtn.disabled = false;
          var judulEl = modal.el.querySelector('#fFotoJudul');
          if (!judulEl.value.trim()) {
            judulEl.value = file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ');
          }
        })
        .catch(function (err) {
          prevWrap.classList.add('hidden');
          errEl.textContent = err.message || 'Gagal mengompres gambar.';
          errEl.classList.remove('hidden');
        });
    });

    modal.el.querySelector('#fotoForm').addEventListener('submit', function (ev) {
      ev.preventDefault();
      errEl.classList.add('hidden');
      if (!compressedResult) {
        errEl.textContent = 'Pilih dan tunggu proses kompresi foto selesai.';
        errEl.classList.remove('hidden');
        return;
      }
      var judul = modal.el.querySelector('#fFotoJudul').value.trim();
      if (!judul) {
        errEl.textContent = 'Judul foto wajib diisi.';
        errEl.classList.remove('hidden');
        return;
      }
      Ui.setButtonLoading(submitBtn, true, 'Upload ke ImgBB');
      Api.call('uploadFoto', {
        eventId: State.data.activeEventId,
        judul: judul,
        deskripsi: modal.el.querySelector('#fFotoDesc').value.trim(),
        imageBase64: compressedResult.dataUrl,
        mimeType: compressedResult.mimeType,
        ukuranKb: compressedResult.compressedKb
      }, { timeoutMs: 45000 })
        .then(function (res) {
          Ui.toast(res.message || 'Foto diunggah.', 'success');
          State.invalidate('album');
          modal.close();
          renderAlbum(true);
        })
        .catch(function (err) {
          errEl.textContent = err.message || 'Gagal upload foto.';
          errEl.classList.remove('hidden');
        })
        .finally(function () { Ui.setButtonLoading(submitBtn, false, 'Upload ke ImgBB'); });
    });
  }

  // ========================================================================
  // LAPORAN & LPJ SIAP CETAK VIEW (@media print)
  // ========================================================================
  function renderLaporan(forceRefresh) {
    var evId = State.data.activeEventId;
    var container = $('viewContainer');
    if (!evId) {
      container.innerHTML = Ui.emptyState('Pilih Event Terlebih Dahulu', 'Laporan LPJ dibuat per kantong dana / event.');
      return Promise.resolve();
    }

    var f = uiFilters.laporan;
    var key = [evId, f.dateFrom, f.dateTo].join('|');
    var cached = State.data.cache.laporan[key];
    if (cached && !forceRefresh) {
      paintLaporan(cached);
      return Promise.resolve();
    }

    container.innerHTML = Ui.skeletonCards();
    return Api.call('getLaporanData', {
      eventId: evId,
      dateFrom: f.dateFrom,
      dateTo: f.dateTo
    })
      .then(function (res) {
        State.data.cache.laporan[key] = res.data;
        if (State.data.activeRoute === 'laporan') paintLaporan(res.data);
      })
      .catch(function (err) {
        container.innerHTML = Ui.emptyState('Gagal Memuat Laporan', err.message || 'Coba lagi.');
      });
  }

  function paintLaporan(data) {
    viewData.laporanData = data;
    var cfg = data.config || State.data.config || {};
    var ev = data.event || State.getActiveEvent() || { nama: '-', periode: '-' };
    var kpi = data.kpi || { totalPemasukan: 0, totalPengeluaran: 0, saldoSaatIni: 0, jumlahTransaksi: 0 };
    var rows = data.rows || [];
    var f = uiFilters.laporan;
    var periodeText = (f.dateFrom || f.dateTo)
      ? (f.dateFrom ? Utils.formatTanggalIndo(f.dateFrom) : 'Awal') + ' s/d ' + (f.dateTo ? Utils.formatTanggalIndo(f.dateTo) : 'Sekarang')
      : ('Periode ' + (ev.periode || '-'));
    var printedAtShort = String(data.printedAt || Utils.todayIso()).replace(/^(\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}):\d{2}$/, '$1');

    var screenRows = '';
    var printRows = '';
    if (rows.length === 0) {
      screenRows = '<tr><td colspan="8" class="text-center py-8 text-[#8E8EA1]">Belum ada transaksi pada rentang periode ini.</td></tr>';
      printRows = '<tr><td colspan="8" style="text-align:center;padding:12px;">Belum ada transaksi.</td></tr>';
    } else {
      rows.forEach(function (t, idx) {
        screenRows +=
          '<tr>' +
            '<td class="tabular-nums">' + (idx + 1) + '</td>' +
            '<td class="whitespace-nowrap">' + esc(Utils.formatTanggalIndo(t.tanggal)) + '<div class="text-[10px] text-[#8E8EA1]">' + esc(t.hari) + '</div></td>' +
            '<td>' + esc(t.keterangan) + '</td>' +
            '<td>' + esc(t.kategori) + '</td>' +
            '<td class="text-right tabular-nums text-[#34D399] whitespace-nowrap">' + (t.pemasukan > 0 ? esc(rp(t.pemasukan)) : '-') + '</td>' +
            '<td class="text-right tabular-nums text-[#F87171] whitespace-nowrap">' + (t.pengeluaran > 0 ? esc(rp(t.pengeluaran)) : '-') + '</td>' +
            '<td class="text-right tabular-nums font-bold text-white whitespace-nowrap">' + esc(rp(t.sisaSaldo)) + '</td>' +
            '<td>' + esc(t.pembayaran) + '</td>' +
          '</tr>';

        printRows +=
          '<tr>' +
            '<td style="text-align:center;">' + (idx + 1) + '</td>' +
            '<td style="white-space:nowrap;">' + esc(t.hari) + ', ' + esc(Utils.formatTanggalIndo(t.tanggal)) + '</td>' +
            '<td>' + esc(t.keterangan) + '</td>' +
            '<td>' + esc(t.kategori) + '</td>' +
            '<td style="text-align:right;white-space:nowrap;">' + (t.pemasukan > 0 ? esc(rp(t.pemasukan)) : '-') + '</td>' +
            '<td style="text-align:right;white-space:nowrap;">' + (t.pengeluaran > 0 ? esc(rp(t.pengeluaran)) : '-') + '</td>' +
            '<td style="text-align:right;font-weight:700;white-space:nowrap;">' + esc(rp(t.sisaSaldo)) + '</td>' +
            '<td>' + esc(t.pembayaran) + '</td>' +
          '</tr>';
      });
    }

    $('viewContainer').innerHTML =
      // ON-SCREEN CONTROLS (Hidden on print)
      '<div class="kt-no-print">' +
        '<div class="kt-card p-4 mb-4 flex flex-col lg:flex-row lg:items-end justify-between gap-3">' +
          '<div class="grid grid-cols-1 sm:grid-cols-2 lg:flex lg:items-end gap-2.5 w-full lg:w-auto">' +
            '<div class="min-w-0"><label class="block text-[11px] font-semibold text-[#A6A6B8] mb-1">Dari Tanggal</label><input id="lapDateFrom" type="date" class="kt-input text-xs" value="' + esc(f.dateFrom) + '" /></div>' +
            '<div class="min-w-0"><label class="block text-[11px] font-semibold text-[#A6A6B8] mb-1">Sampai Tanggal</label><input id="lapDateTo" type="date" class="kt-input text-xs" value="' + esc(f.dateTo) + '" /></div>' +
            '<div class="flex gap-2 sm:col-span-2 lg:col-span-1">' +
              '<button type="button" class="kt-btn kt-btn-secondary text-xs py-2.5 flex-1 lg:flex-initial" data-action="apply-lap-filter">Terapkan</button>' +
              '<button type="button" class="kt-btn kt-btn-secondary text-xs py-2.5 flex-1 lg:flex-initial" data-action="reset-lap-filter">Reset</button>' +
            '</div>' +
          '</div>' +
          '<div class="flex items-center gap-2">' +
            '<button type="button" class="kt-btn kt-btn-secondary flex-1 sm:flex-initial" data-action="export-lap-csv">' + I.download + '<span>Export CSV</span></button>' +
            '<button type="button" class="kt-btn kt-btn-primary flex-1 sm:flex-initial" data-action="print-lpj">' + I.printer + '<span>Cetak / Simpan PDF</span></button>' +
          '</div>' +
        '</div>' +

        // On-screen preview card
        '<div class="kt-card p-5 mb-4">' +
          '<div class="text-center border-b border-[#24242E] pb-4 mb-4">' +
            (cfg.logoUrl && /^https?:\/\//i.test(cfg.logoUrl)
              ? '<img src="' + esc(cfg.logoUrl) + '" alt="Logo" class="w-12 h-12 object-contain mx-auto mb-2 rounded-lg" />'
              : '') +
            '<div class="text-xs uppercase tracking-widest text-[#8B80F9] font-bold">Laporan Pertanggungjawaban Keuangan</div>' +
            '<h3 class="text-xl font-extrabold text-white mt-1">' + esc(ev.nama) + '</h3>' +
            '<p class="text-xs text-[#A6A6B8] mt-0.5">' + esc(cfg.orgName || '') + (cfg.orgSubtitle ? ' • ' + esc(cfg.orgSubtitle) : '') + ' • ' + esc(periodeText) + '</p>' +
          '</div>' +

          '<div class="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">' +
            '<div class="kt-card p-3.5 bg-[#1C1C24]"><div class="text-[11px] text-[#8E8EA1]">Total Pemasukan</div><div class="text-base font-bold text-[#34D399] tabular-nums mt-0.5">' + esc(rp(kpi.totalPemasukan)) + '</div></div>' +
            '<div class="kt-card p-3.5 bg-[#1C1C24]"><div class="text-[11px] text-[#8E8EA1]">Total Pengeluaran</div><div class="text-base font-bold text-[#F87171] tabular-nums mt-0.5">' + esc(rp(kpi.totalPengeluaran)) + '</div></div>' +
            '<div class="kt-hero-card p-3.5"><div class="text-[11px] font-semibold opacity-80">Saldo Akhir</div><div class="text-base font-extrabold tabular-nums mt-0.5">' + esc(rp(kpi.saldoSaatIni)) + '</div></div>' +
            '<div class="kt-card p-3.5 bg-[#1C1C24]"><div class="text-[11px] text-[#8E8EA1]">Jumlah Transaksi</div><div class="text-base font-bold text-white tabular-nums mt-0.5">' + esc(kpi.jumlahTransaksi) + '</div></div>' +
          '</div>' +

          '<div class="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-5">' +
            '<div class="kt-card p-4 bg-[#111116]"><div class="text-xs font-bold text-white mb-2">Pemasukan vs Pengeluaran vs Saldo</div><div class="relative h-[230px]"><canvas id="lapBarChart"></canvas></div></div>' +
            '<div class="kt-card p-4 bg-[#111116]"><div class="text-xs font-bold text-white mb-2">Komposisi Kategori</div><div class="relative h-[230px]"><canvas id="lapDoughnutChart"></canvas></div></div>' +
          '</div>' +

          '<div class="kt-table-wrap">' +
            '<table class="kt-table">' +
              '<thead><tr><th>No</th><th>Tanggal</th><th>Keterangan</th><th>Kategori</th><th class="text-right">Pemasukan</th><th class="text-right">Pengeluaran</th><th class="text-right">Sisa Saldo</th><th>Metode</th></tr></thead>' +
              '<tbody>' + screenRows + '</tbody>' +
            '</table>' +
          '</div>' +
        '</div>' +
      '</div>' +

      // PRINT-ONLY OFFICIAL WHITE LPJ SHEET
      '<div class="kt-print-only kt-print-sheet">' +
        '<div style="display:flex;align-items:center;justify-content:center;gap:12px;border-bottom:2px solid #111827;padding-bottom:10px;margin-bottom:14px;">' +
          (cfg.logoUrl && /^https?:\/\//i.test(cfg.logoUrl)
            ? '<img src="' + esc(cfg.logoUrl) + '" alt="Logo" style="width:52px;height:52px;object-fit:contain;flex-shrink:0;" />'
            : '') +
          '<div style="text-align:center;">' +
            '<div style="font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#334155;">' + esc(cfg.orgName || 'Karang Taruna') + '</div>' +
            (cfg.orgSubtitle ? '<div style="font-size:10px;color:#475569;margin-top:2px;">' + esc(cfg.orgSubtitle) + '</div>' : '') +
            '<div style="font-size:16px;font-weight:800;color:#0f172a;margin-top:5px;">LAPORAN PERTANGGUNGJAWABAN KEUANGAN</div>' +
            '<div style="font-size:12px;font-weight:600;color:#1e293b;margin-top:2px;">' + esc(ev.nama) + ' — ' + esc(periodeText) + '</div>' +
          '</div>' +
        '</div>' +

        '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:14px;" class="kt-avoid-break">' +
          '<div class="kt-print-kpi"><div style="font-size:9px;color:#475569;text-transform:uppercase;">Total Pemasukan</div><div style="font-size:13px;font-weight:800;color:#059669;margin-top:2px;">' + esc(rp(kpi.totalPemasukan)) + '</div></div>' +
          '<div class="kt-print-kpi"><div style="font-size:9px;color:#475569;text-transform:uppercase;">Total Pengeluaran</div><div style="font-size:13px;font-weight:800;color:#dc2626;margin-top:2px;">' + esc(rp(kpi.totalPengeluaran)) + '</div></div>' +
          '<div class="kt-print-kpi"><div style="font-size:9px;color:#475569;text-transform:uppercase;">Saldo Akhir</div><div style="font-size:13px;font-weight:800;color:#111827;margin-top:2px;">' + esc(rp(kpi.saldoSaatIni)) + '</div></div>' +
          '<div class="kt-print-kpi"><div style="font-size:9px;color:#475569;text-transform:uppercase;">Jumlah Transaksi</div><div style="font-size:13px;font-weight:800;color:#111827;margin-top:2px;">' + esc(kpi.jumlahTransaksi) + '</div></div>' +
        '</div>' +

        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:14px;" class="kt-avoid-break">' +
          '<div class="kt-print-chart-box"><div style="font-size:10px;font-weight:700;margin-bottom:4px;color:#111827;">Pemasukan vs Pengeluaran vs Saldo</div><img id="printBarImg" src="" style="width:100%;height:auto;display:block;" alt="Grafik Perbandingan" /></div>' +
          '<div class="kt-print-chart-box"><div style="font-size:10px;font-weight:700;margin-bottom:4px;color:#111827;">Komposisi Kategori</div><img id="printDoughnutImg" src="" style="width:100%;height:auto;display:block;" alt="Grafik Komposisi" /></div>' +
        '</div>' +

        '<table class="kt-print-table">' +
          '<thead><tr><th>No</th><th>Hari / Tanggal</th><th>Keterangan</th><th>Kategori</th><th style="text-align:right;">Pemasukan</th><th style="text-align:right;">Pengeluaran</th><th style="text-align:right;">Sisa Saldo</th><th>Metode</th></tr></thead>' +
          '<tbody>' + printRows + '</tbody>' +
        '</table>' +

        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:24px;margin-top:28px;text-align:center;" class="kt-avoid-break">' +
          '<div><div style="font-size:10px;color:#334155;">Mengetahui,</div><div style="font-size:10.5px;font-weight:700;">Ketua Karang Taruna</div><div style="height:56px;"></div><div style="border-top:1px solid #111827;width:65%;margin:0 auto;padding-top:4px;font-size:10px;">( ................................ )</div></div>' +
          '<div><div style="font-size:10px;color:#334155;">Dibuat Oleh,</div><div style="font-size:10.5px;font-weight:700;">Bendahara</div><div style="height:56px;"></div><div style="border-top:1px solid #111827;width:65%;margin:0 auto;padding-top:4px;font-size:10px;">( ' + esc((State.data.user && State.data.user.nama) || '................................') + ' )</div></div>' +
        '</div>' +

        '<div class="kt-print-footer">Dicetak pada: ' + esc(printedAtShort) + ' • Oleh: ' + esc((State.data.user && State.data.user.nama) || '-') + '</div>' +
      '</div>';

    Charts.renderComparisonBar('lapBarChart', kpi, { light: false });
    Charts.renderCategoryDoughnut('lapDoughnutChart', data.kategoriBreakdown || [], { light: false });
  }

  function triggerPrintLpj() {
    var d = viewData.laporanData;
    if (!d) return;
    var barImg = $('printBarImg');
    var doughImg = $('printDoughnutImg');
    if (barImg) barImg.src = Charts.makeLightChartSnapshot('bar', d.kpi || {});
    if (doughImg) doughImg.src = Charts.makeLightChartSnapshot('doughnut', d.kategoriBreakdown || []);

    // Kosongkan sementara document.title agar browser tidak mencetak "appName — orgName" di atas kop surat
    var originalTitle = document.title;
    var restored = false;
    function restoreTitle() {
      if (restored) return;
      restored = true;
      document.title = originalTitle;
      window.removeEventListener('afterprint', restoreTitle);
    }
    window.addEventListener('afterprint', restoreTitle);
    document.title = '';

    setTimeout(function () {
      window.print();
      setTimeout(restoreTitle, 1500);
    }, 180);
  }

  // ========================================================================
  // PENGATURAN VIEW (ROLE-AWARE)
  // ========================================================================
  function renderPengaturan(forceRefresh) {
    var isAdmin = State.isAdmin();
    var tab = uiFilters.pengaturan.tab;
    if (!isAdmin && (tab === 'event' || tab === 'user' || tab === 'api')) {
      tab = 'metode';
      uiFilters.pengaturan.tab = 'metode';
    }

    var tabsHtml =
      '<div class="flex flex-wrap gap-1.5 p-1.5 rounded-2xl bg-[#141419] border border-[#24242E] mb-4">' +
        '<button type="button" class="kt-tab-btn ' + (tab === 'metode' ? 'active' : '') + '" data-action="set-tab" data-tab="metode">Metode Pembayaran</button>' +
        (isAdmin ? '<button type="button" class="kt-tab-btn ' + (tab === 'event' ? 'active' : '') + '" data-action="set-tab" data-tab="event">Kantong / Event</button>' : '') +
        (isAdmin ? '<button type="button" class="kt-tab-btn ' + (tab === 'user' ? 'active' : '') + '" data-action="set-tab" data-tab="user">Kelola User</button>' : '') +
        (isAdmin ? '<button type="button" class="kt-tab-btn ' + (tab === 'api' ? 'active' : '') + '" data-action="set-tab" data-tab="api">Aplikasi &amp; API Foto</button>' : '') +
        '<button type="button" class="kt-tab-btn ' + (tab === 'pin' ? 'active' : '') + '" data-action="set-tab" data-tab="pin">Ganti PIN Saya</button>' +
      '</div>';

    if (tab === 'metode') {
      paintSettingsMetode(tabsHtml);
      return Promise.resolve();
    }
    if (tab === 'event') {
      paintSettingsEvents(tabsHtml);
      return Promise.resolve();
    }
    if (tab === 'pin') {
      paintSettingsOwnPin(tabsHtml);
      return Promise.resolve();
    }
    if (tab === 'user') {
      var cachedU = State.data.cache.users;
      if (cachedU && !forceRefresh) {
        paintSettingsUsers(tabsHtml, cachedU);
        return Promise.resolve();
      }
      $('viewContainer').innerHTML = tabsHtml + Ui.skeletonCards();
      return Api.call('listUsers', {})
        .then(function (res) {
          State.data.cache.users = res.data.items || [];
          paintSettingsUsers(tabsHtml, State.data.cache.users);
        })
        .catch(function (err) {
          $('viewContainer').innerHTML = tabsHtml + Ui.emptyState('Gagal Memuat User', err.message || 'Coba lagi.');
        });
    }
    if (tab === 'api') {
      var cachedS = State.data.cache.adminSettings;
      if (cachedS && !forceRefresh) {
        paintSettingsApi(tabsHtml, cachedS);
        return Promise.resolve();
      }
      $('viewContainer').innerHTML = tabsHtml + Ui.skeletonCards();
      return Api.call('getAdminSettings', {})
        .then(function (res) {
          State.data.cache.adminSettings = res.data;
          paintSettingsApi(tabsHtml, res.data);
        })
        .catch(function (err) {
          $('viewContainer').innerHTML = tabsHtml + Ui.emptyState('Gagal Memuat Pengaturan', err.message || 'Coba lagi.');
        });
    }
    return Promise.resolve();
  }

  function paintSettingsMetode(tabsHtml) {
    var items = State.data.metode || [];
    var rows = items.map(function (m) {
      var cls = m.status === 'Aktif' ? 'kt-badge-emerald' : 'kt-badge-neutral';
      return '<tr>' +
        '<td class="font-mono text-[11px] text-[#A6A6B8]">' + esc(m.id) + '</td>' +
        '<td class="font-semibold text-white">' + esc(m.nama) + '</td>' +
        '<td><span class="kt-badge ' + cls + '">' + esc(m.status) + '</span></td>' +
        '<td class="text-right"><div class="flex justify-end gap-1.5">' +
          '<button type="button" class="kt-icon-btn w-8 h-8" data-action="edit-metode" data-id="' + esc(m.id) + '">' + I.edit + '</button>' +
          '<button type="button" class="kt-btn kt-btn-secondary text-[11px] px-2.5 py-1" data-action="toggle-metode" data-id="' + esc(m.id) + '">' + (m.status === 'Aktif' ? 'Nonaktifkan' : 'Aktifkan') + '</button>' +
        '</div></td></tr>';
    }).join('');

    $('viewContainer').innerHTML = tabsHtml +
      '<div class="kt-card overflow-hidden">' +
        '<div class="p-4 border-b border-[#24242E] flex flex-wrap items-center justify-between gap-2">' +
          '<div><h4 class="text-sm font-bold text-white">Metode Pembayaran Dinamis</h4><p class="text-[11px] text-[#8E8EA1]">Muncul pada dropdown input Transaksi dan Cicilan Warga.</p></div>' +
          '<button type="button" class="kt-btn kt-btn-primary text-xs" data-action="add-metode">' + I.plus + '<span>Tambah Metode</span></button>' +
        '</div>' +
        '<div class="kt-table-wrap"><table class="kt-table"><thead><tr><th>ID</th><th>Nama Metode</th><th>Status</th><th class="text-right">Aksi</th></tr></thead><tbody>' + (rows || '<tr><td colspan="4" class="text-center py-6 text-[#8E8EA1]">Kosong.</td></tr>') + '</tbody></table></div>' +
      '</div>';
  }

  function paintSettingsEvents(tabsHtml) {
    var items = State.data.events || [];
    var rows = items.map(function (e) {
      var stCls = e.status === 'Aktif' ? 'kt-badge-emerald' : 'kt-badge-amber';
      return '<tr>' +
        '<td class="font-mono text-[11px] text-[#A6A6B8]">' + esc(e.id) + '</td>' +
        '<td class="font-semibold text-white">' + esc(e.nama) + '<div class="text-[10px] text-[#8E8EA1]">' + esc(e.tipe) + ' • ' + esc(e.periode) + '</div></td>' +
        '<td class="text-right tabular-nums">' + esc(rp(e.targetDefault)) + '</td>' +
        '<td><span class="kt-badge ' + stCls + '">' + esc(e.status) + '</span></td>' +
        '<td class="text-right"><div class="flex justify-end gap-1.5">' +
          '<button type="button" class="kt-icon-btn w-8 h-8" data-action="edit-event" data-id="' + esc(e.id) + '">' + I.edit + '</button>' +
          '<button type="button" class="kt-btn kt-btn-secondary text-[11px] px-2.5 py-1" data-action="toggle-event" data-id="' + esc(e.id) + '">' + (e.status === 'Aktif' ? 'Arsipkan' : 'Aktifkan') + '</button>' +
        '</div></td></tr>';
    }).join('');

    $('viewContainer').innerHTML = tabsHtml +
      '<div class="kt-card overflow-hidden">' +
        '<div class="p-4 border-b border-[#24242E] flex flex-wrap items-center justify-between gap-2">' +
          '<div><h4 class="text-sm font-bold text-white">Kelola Kantong Kas / Event</h4><p class="text-[11px] text-[#8E8EA1]">Event baru tidak menimpa atau menghapus arsip event sebelumnya.</p></div>' +
          '<button type="button" class="kt-btn kt-btn-primary text-xs" data-action="add-event">' + I.plus + '<span>Tambah Event</span></button>' +
        '</div>' +
        '<div class="kt-table-wrap"><table class="kt-table"><thead><tr><th>ID</th><th>Nama Event / Periode</th><th class="text-right">Target Iuran Default</th><th>Status</th><th class="text-right">Aksi</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '</div>';
  }

  function paintSettingsUsers(tabsHtml, items) {
    viewData.usersItems = items;
    var rows = items.map(function (u) {
      var stCls = u.status === 'Aktif' ? 'kt-badge-emerald' : 'kt-badge-neutral';
      var rCls = u.role === 'Admin' ? 'kt-badge-accent' : 'kt-badge-neutral';
      return '<tr>' +
        '<td class="font-mono text-[11px] text-[#A6A6B8]">' + esc(u.id) + '</td>' +
        '<td class="font-semibold text-white">' + esc(u.nama) + '<div class="text-[11px] text-[#8E8EA1]">@' + esc(u.username) + '</div></td>' +
        '<td><span class="kt-badge ' + rCls + '">' + esc(u.role) + '</span></td>' +
        '<td><span class="kt-badge ' + stCls + '">' + esc(u.status) + '</span></td>' +
        '<td class="text-right"><div class="flex justify-end gap-1.5">' +
          '<button type="button" class="kt-icon-btn w-8 h-8" data-action="edit-user" data-id="' + esc(u.id) + '">' + I.edit + '</button>' +
          '<button type="button" class="kt-btn kt-btn-secondary text-[11px] px-2.5 py-1" data-action="toggle-user" data-id="' + esc(u.id) + '">' + (u.status === 'Aktif' ? 'Nonaktifkan' : 'Aktifkan') + '</button>' +
        '</div></td></tr>';
    }).join('');

    $('viewContainer').innerHTML = tabsHtml +
      '<div class="kt-card overflow-hidden">' +
        '<div class="p-4 border-b border-[#24242E] flex flex-wrap items-center justify-between gap-2">' +
          '<div><h4 class="text-sm font-bold text-white">Manajemen Akun Pengurus</h4><p class="text-[11px] text-[#8E8EA1]">Password/PIN disimpan aman dengan SHA-256 salted hash di backend.</p></div>' +
          '<button type="button" class="kt-btn kt-btn-primary text-xs" data-action="add-user">' + I.plus + '<span>Tambah User</span></button>' +
        '</div>' +
        '<div class="kt-table-wrap"><table class="kt-table"><thead><tr><th>ID</th><th>Nama / Username</th><th>Role</th><th>Status</th><th class="text-right">Aksi</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '</div>';
  }

  function paintSettingsApi(tabsHtml, s) {
    var hasLogo = !!(s.logoUrl && /^https?:\/\//i.test(s.logoUrl));
    var logoPreviewHtml = hasLogo
      ? '<img src="' + esc(s.logoUrl) + '" alt="Logo saat ini" class="w-full h-full object-contain p-1" />'
      : defaultLogoSvg(28);

    $('viewContainer').innerHTML = tabsHtml +
      '<div class="kt-card p-5 max-w-2xl space-y-5">' +
        // Bagian Logo Aplikasi
        '<div>' +
          '<h4 class="text-sm font-bold text-white mb-1">Logo Aplikasi</h4>' +
          '<p class="text-xs text-[#8E8EA1] mb-3">Tampil di halaman Login, Sidebar, Header HP, Favicon tab, dan Kop Surat LPJ.</p>' +
          '<div class="flex flex-col sm:flex-row sm:items-center gap-4 p-4 rounded-xl bg-[#1C1C24] border border-[#2E2E3A]">' +
            '<div id="settingsLogoPreview" class="w-16 h-16 rounded-2xl ' + (hasLogo ? 'bg-[#141419] border border-[#323240]' : 'bg-[#8B80F9] text-[#0D0D14]') + ' flex items-center justify-center overflow-hidden flex-shrink-0">' +
              logoPreviewHtml +
            '</div>' +
            '<div class="flex-1 min-w-0 space-y-2">' +
              '<div class="flex flex-wrap gap-2">' +
                '<label for="fLogoFileInput" class="kt-btn kt-btn-secondary text-xs cursor-pointer">' + I.upload + '<span>Upload File Logo</span></label>' +
                '<input id="fLogoFileInput" type="file" accept="image/*" class="hidden" />' +
                (hasLogo ? '<button type="button" id="fResetLogoBtn" class="kt-btn kt-btn-danger text-xs">Reset Default</button>' : '') +
              '</div>' +
              '<p id="fLogoStatus" class="text-[11px] text-[#8E8EA1]">Upload PNG/WebP transparan (dikompres otomatis maks 256px ke ImgBB) atau isi URL HTTPS di bawah.</p>' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="border-t border-[#24242E] pt-5">' +
          '<h4 class="text-sm font-bold text-white mb-1">Identitas Organisasi &amp; API Key ImgBB</h4>' +
          '<p class="text-xs text-[#8E8EA1] mb-4">Disimpan aman di <code class="px-1 py-0.5 rounded bg-black/40 text-[#A6A6B8]">PropertiesService</code> backend Google Apps Script (tidak terekspos ke browser).</p>' +
          '<form id="adminSettingsForm" class="space-y-4">' +
            '<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">' +
              '<div><label class="block text-xs font-semibold text-[#A6A6B8] mb-1">Nama Aplikasi</label><input id="fSetAppName" class="kt-input" value="' + esc(s.appName || '') + '" required /></div>' +
              '<div><label class="block text-xs font-semibold text-[#A6A6B8] mb-1">Nama Karang Taruna</label><input id="fSetOrgName" class="kt-input" value="' + esc(s.orgName || '') + '" required /></div>' +
            '</div>' +
            '<div><label class="block text-xs font-semibold text-[#A6A6B8] mb-1">Subjudul / Alamat Kop LPJ</label><input id="fSetSubtitle" class="kt-input" value="' + esc(s.orgSubtitle || '') + '" placeholder="Contoh: Sekretariat RT 05 / RW 02" /></div>' +
            '<div><label class="block text-xs font-semibold text-[#A6A6B8] mb-1">URL Logo Aplikasi (Opsional / Hasil Upload)</label><input id="fSetLogoUrl" type="url" class="kt-input text-xs" value="' + esc(s.logoUrl || '') + '" placeholder="https://i.ibb.co/.../logo.png" /></div>' +
            '<div class="pt-3 border-t border-[#24242E]">' +
              '<label class="block text-xs font-semibold text-[#A6A6B8] mb-1">ImgBB API Key (Free Tier)</label>' +
              '<div class="text-[11px] mb-2 ' + (s.hasImgbbKey ? 'text-[#34D399]' : 'text-[#FBBF24]') + '">' +
                (s.hasImgbbKey ? 'Tersimpan aktif: ' + esc(s.imgbbKeyMask) : 'Belum diatur — dapatkan gratis di https://api.imgbb.com/') +
              '</div>' +
              '<input id="fSetImgbb" type="password" class="kt-input" placeholder="Kosongkan jika tidak ingin mengubah API Key" autocomplete="off" />' +
            '</div>' +
            '<div class="flex flex-wrap gap-2 pt-2">' +
              '<button type="submit" id="fSetSubmit" class="kt-btn kt-btn-primary">Simpan Pengaturan</button>' +
              (s.hasImgbbKey ? '<button type="button" id="fSetClearImgbb" class="kt-btn kt-btn-danger">Hapus API Key</button>' : '') +
            '</div>' +
          '</form>' +
        '</div>' +
      '</div>';

    // Upload logo langsung via Canvas -> ImgBB backend
    var logoInput = $('fLogoFileInput');
    var logoStatus = $('fLogoStatus');
    logoInput.addEventListener('change', function () {
      var file = logoInput.files && logoInput.files[0];
      if (!file) return;
      logoStatus.className = 'text-[11px] text-[#A6A6B8]';
      logoStatus.textContent = 'Mengompres & mengunggah logo...';
      Utils.compressLogoFile(file)
        .then(function (comp) {
          return Api.call('uploadAppLogo', {
            imageBase64: comp.dataUrl,
            mimeType: comp.mimeType
          }, { timeoutMs: 35000 }).then(function (res) {
            return { res: res, comp: comp };
          });
        })
        .then(function (pack) {
          var data = pack.res.data;
          State.data.cache.adminSettings = data;
          State.data.config = {
            appName: data.appName,
            orgName: data.orgName,
            orgSubtitle: data.orgSubtitle,
            logoUrl: data.logoUrl || ''
          };
          State.invalidate('laporan');
          applyBrandingAndUser();
          Ui.toast('Logo berhasil diperbarui (' + pack.comp.originalKb + ' KB → ' + pack.comp.compressedKb + ' KB).', 'success');
          paintSettingsApi(tabsHtml, data);
        })
        .catch(function (err) {
          logoStatus.className = 'text-[11px] text-[#FCA5A5]';
          logoStatus.textContent = err.message || 'Gagal upload logo.';
          Ui.toast(err.message || 'Gagal upload logo.', 'error');
        });
    });

    var resetLogoBtn = $('fResetLogoBtn');
    if (resetLogoBtn) {
      resetLogoBtn.addEventListener('click', function () {
        Ui.confirmDialog({
          title: 'Reset Logo Default',
          message: 'Kembalikan logo aplikasi ke ikon bawaan KasTaruna?',
          confirmText: 'Ya, Reset',
          danger: true
        }).then(function (ok) {
          if (!ok) return;
          Api.call('saveAdminSettings', { clearLogo: true })
            .then(function (res) {
              State.data.cache.adminSettings = res.data;
              State.data.config = {
                appName: res.data.appName,
                orgName: res.data.orgName,
                orgSubtitle: res.data.orgSubtitle,
                logoUrl: ''
              };
              State.invalidate('laporan');
              applyBrandingAndUser();
              Ui.toast('Logo dikembalikan ke default.', 'info');
              paintSettingsApi(tabsHtml, res.data);
            })
            .catch(function (err) { Ui.toast(err.message, 'error'); });
        });
      });
    }

    $('adminSettingsForm').addEventListener('submit', function (ev) {
      ev.preventDefault();
      var btn = $('fSetSubmit');
      Ui.setButtonLoading(btn, true);
      Api.call('saveAdminSettings', {
        appName: $('fSetAppName').value.trim(),
        orgName: $('fSetOrgName').value.trim(),
        orgSubtitle: $('fSetSubtitle').value.trim(),
        logoUrl: $('fSetLogoUrl').value.trim(),
        imgbbApiKey: $('fSetImgbb').value.trim()
      })
        .then(function (res) {
          State.data.cache.adminSettings = res.data;
          State.data.hasImgbbKey = !!res.data.hasImgbbKey;
          State.data.config = {
            appName: res.data.appName,
            orgName: res.data.orgName,
            orgSubtitle: res.data.orgSubtitle,
            logoUrl: res.data.logoUrl || ''
          };
          State.invalidate('laporan');
          applyBrandingAndUser();
          Ui.toast(res.message || 'Pengaturan disimpan.', 'success');
          paintSettingsApi(tabsHtml, res.data);
        })
        .catch(function (err) { Ui.toast(err.message || 'Gagal menyimpan.', 'error'); })
        .finally(function () { Ui.setButtonLoading(btn, false, 'Simpan Pengaturan'); });
    });

    var clrBtn = $('fSetClearImgbb');
    if (clrBtn) {
      clrBtn.addEventListener('click', function () {
        Ui.confirmDialog({
          title: 'Hapus API Key ImgBB',
          message: 'Upload foto baru tidak akan berjalan sampai API Key baru diisi. Lanjutkan?',
          confirmText: 'Ya, Hapus',
          danger: true
        }).then(function (ok) {
          if (!ok) return;
          Api.call('saveAdminSettings', { clearImgbbKey: true })
            .then(function (res) {
              State.data.cache.adminSettings = res.data;
              State.data.hasImgbbKey = false;
              Ui.toast('API Key ImgBB dihapus.', 'info');
              paintSettingsApi(tabsHtml, res.data);
            })
            .catch(function (err) { Ui.toast(err.message, 'error'); });
        });
      });
    }
  }

  function paintSettingsOwnPin(tabsHtml) {
    $('viewContainer').innerHTML = tabsHtml +
      '<div class="kt-card p-5 max-w-md">' +
        '<h4 class="text-sm font-bold text-white mb-1">Ganti PIN / Password Anda</h4>' +
        '<p class="text-xs text-[#8E8EA1] mb-4">Segera ganti PIN bawaan demi keamanan data kas Karang Taruna.</p>' +
        '<form id="ownPinForm" class="space-y-3.5">' +
          '<div><label class="block text-xs font-semibold text-[#A6A6B8] mb-1">PIN / Password Lama</label><input id="fOwnOld" type="password" class="kt-input" required /></div>' +
          '<div><label class="block text-xs font-semibold text-[#A6A6B8] mb-1">PIN / Password Baru (min. 4 karakter)</label><input id="fOwnNew" type="password" class="kt-input" required /></div>' +
          '<button type="submit" id="fOwnSubmit" class="kt-btn kt-btn-primary">Perbarui PIN</button>' +
        '</form>' +
      '</div>';

    $('ownPinForm').addEventListener('submit', function (ev) {
      ev.preventDefault();
      var btn = $('fOwnSubmit');
      Ui.setButtonLoading(btn, true);
      Api.call('changeOwnPin', {
        oldPin: $('fOwnOld').value,
        newPin: $('fOwnNew').value
      })
        .then(function (res) {
          Ui.toast(res.message || 'PIN diperbarui.', 'success');
          $('fOwnOld').value = '';
          $('fOwnNew').value = '';
        })
        .catch(function (err) { Ui.toast(err.message || 'Gagal memperbarui PIN.', 'error'); })
        .finally(function () { Ui.setButtonLoading(btn, false, 'Perbarui PIN'); });
    });
  }

  // Modals for Metode / Event / User
  function openMetodeModal(existing) {
    var isEdit = !!(existing && existing.id);
    var modal = Ui.openModal({
      title: isEdit ? 'Edit Metode Pembayaran' : 'Tambah Metode Pembayaran',
      maxWidth: '400px',
      bodyHtml:
        '<form id="metodeForm" class="space-y-3">' +
          '<div><label class="block text-xs font-semibold text-[#A6A6B8] mb-1">Nama Metode</label><input id="fMetNama" class="kt-input" value="' + esc(isEdit ? existing.nama : '') + '" placeholder="Contoh: Dana / GoPay / QRIS" required /></div>' +
        '</form>',
      footerHtml:
        '<button type="button" class="kt-btn kt-btn-secondary" data-m="cancel">Batal</button>' +
        '<button type="submit" form="metodeForm" id="fMetSubmit" class="kt-btn kt-btn-primary">Simpan</button>'
    });
    modal.el.querySelector('[data-m="cancel"]').addEventListener('click', modal.close);
    modal.el.querySelector('#metodeForm').addEventListener('submit', function (ev) {
      ev.preventDefault();
      var btn = modal.el.querySelector('#fMetSubmit');
      Ui.setButtonLoading(btn, true);
      Api.call('saveMetode', {
        id: isEdit ? existing.id : '',
        nama: modal.el.querySelector('#fMetNama').value.trim(),
        status: isEdit ? existing.status : 'Aktif'
      })
        .then(function (res) {
          Ui.toast(res.message || 'Metode disimpan.', 'success');
          modal.close();
          return loadBootstrap();
        })
        .then(function () { renderPengaturan(true); })
        .catch(function (err) { Ui.toast(err.message || 'Gagal.', 'error'); })
        .finally(function () { Ui.setButtonLoading(btn, false, 'Simpan'); });
    });
  }

  function openEventModal(existing) {
    var isEdit = !!(existing && existing.id);
    var modal = Ui.openModal({
      title: isEdit ? 'Edit Kantong / Event' : 'Tambah Event Baru',
      maxWidth: '460px',
      bodyHtml:
        '<form id="eventForm" class="space-y-3">' +
          '<div><label class="block text-xs font-semibold text-[#A6A6B8] mb-1">Nama Event / Kantong Kas</label><input id="fEvNama" class="kt-input" value="' + esc(isEdit ? existing.nama : '') + '" placeholder="Contoh: HUT RI Ke-82 2027" required /></div>' +
          '<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">' +
            '<div><label class="block text-xs font-semibold text-[#A6A6B8] mb-1">Tipe</label><select id="fEvTipe" class="kt-select"><option value="Event"' + (isEdit && existing.tipe === 'Event' ? ' selected' : '') + '>Event</option><option value="Rutin"' + (isEdit && existing.tipe === 'Rutin' ? ' selected' : '') + '>Rutin</option></select></div>' +
            '<div><label class="block text-xs font-semibold text-[#A6A6B8] mb-1">Periode</label><input id="fEvPeriode" class="kt-input" value="' + esc(isEdit ? existing.periode : '') + '" placeholder="Agustus 2027" required /></div>' +
          '</div>' +
          '<div><label class="block text-xs font-semibold text-[#A6A6B8] mb-1">Target Iuran Default per Warga (Rp)</label><input id="fEvTarget" type="number" min="0" step="1000" class="kt-input tabular-nums" value="' + esc(isEdit ? existing.targetDefault : 50000) + '" required /></div>' +
        '</form>',
      footerHtml:
        '<button type="button" class="kt-btn kt-btn-secondary" data-m="cancel">Batal</button>' +
        '<button type="submit" form="eventForm" id="fEvSubmit" class="kt-btn kt-btn-primary">Simpan Event</button>'
    });
    modal.el.querySelector('[data-m="cancel"]').addEventListener('click', modal.close);
    modal.el.querySelector('#eventForm').addEventListener('submit', function (ev) {
      ev.preventDefault();
      var btn = modal.el.querySelector('#fEvSubmit');
      Ui.setButtonLoading(btn, true);
      Api.call('saveEvent', {
        id: isEdit ? existing.id : '',
        nama: modal.el.querySelector('#fEvNama').value.trim(),
        tipe: modal.el.querySelector('#fEvTipe').value,
        periode: modal.el.querySelector('#fEvPeriode').value.trim(),
        targetDefault: Number(modal.el.querySelector('#fEvTarget').value || 0),
        status: isEdit ? existing.status : 'Aktif'
      })
        .then(function (res) {
          Ui.toast(res.message || 'Event disimpan.', 'success');
          if (!isEdit && res.data && res.data.id) State.setActiveEventId(res.data.id);
          modal.close();
          return loadBootstrap();
        })
        .then(function () {
          State.invalidate('all');
          renderEventDropdown();
          renderPengaturan(true);
        })
        .catch(function (err) { Ui.toast(err.message || 'Gagal.', 'error'); })
        .finally(function () { Ui.setButtonLoading(btn, false, 'Simpan Event'); });
    });
  }

  function openUserModal(existing) {
    var isEdit = !!(existing && existing.id);
    var modal = Ui.openModal({
      title: isEdit ? 'Edit User Pengurus' : 'Tambah User Baru',
      maxWidth: '460px',
      bodyHtml:
        '<form id="userForm" class="space-y-3">' +
          '<div><label class="block text-xs font-semibold text-[#A6A6B8] mb-1">Nama Lengkap</label><input id="fUsrNama" class="kt-input" value="' + esc(isEdit ? existing.nama : '') + '" required /></div>' +
          '<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">' +
            '<div><label class="block text-xs font-semibold text-[#A6A6B8] mb-1">Username</label><input id="fUsrName" class="kt-input" value="' + esc(isEdit ? existing.username : '') + '" placeholder="tanpa spasi" required /></div>' +
            '<div><label class="block text-xs font-semibold text-[#A6A6B8] mb-1">Role</label><select id="fUsrRole" class="kt-select"><option value="Bendahara"' + (isEdit && existing.role === 'Bendahara' ? ' selected' : '') + '>Bendahara</option><option value="Admin"' + (isEdit && existing.role === 'Admin' ? ' selected' : '') + '>Admin</option></select></div>' +
          '</div>' +
          '<div><label class="block text-xs font-semibold text-[#A6A6B8] mb-1">' + (isEdit ? 'PIN/Password Baru (Kosongkan jika tetap)' : 'PIN/Password Awal (min. 4 karakter)') + '</label><input id="fUsrPin" type="password" class="kt-input" ' + (isEdit ? '' : 'required') + ' /></div>' +
        '</form>',
      footerHtml:
        '<button type="button" class="kt-btn kt-btn-secondary" data-m="cancel">Batal</button>' +
        '<button type="submit" form="userForm" id="fUsrSubmit" class="kt-btn kt-btn-primary">Simpan User</button>'
    });
    modal.el.querySelector('[data-m="cancel"]').addEventListener('click', modal.close);
    modal.el.querySelector('#userForm').addEventListener('submit', function (ev) {
      ev.preventDefault();
      var btn = modal.el.querySelector('#fUsrSubmit');
      Ui.setButtonLoading(btn, true);
      Api.call('saveUser', {
        id: isEdit ? existing.id : '',
        nama: modal.el.querySelector('#fUsrNama').value.trim(),
        username: modal.el.querySelector('#fUsrName').value.trim(),
        role: modal.el.querySelector('#fUsrRole').value,
        password: modal.el.querySelector('#fUsrPin').value,
        status: isEdit ? existing.status : 'Aktif'
      })
        .then(function (res) {
          Ui.toast(res.message || 'User disimpan.', 'success');
          State.invalidate('users');
          modal.close();
          renderPengaturan(true);
        })
        .catch(function (err) { Ui.toast(err.message || 'Gagal.', 'error'); })
        .finally(function () { Ui.setButtonLoading(btn, false, 'Simpan User'); });
    });
  }

  // ========================================================================
  // PAGINATION HELPER
  // ========================================================================
  function renderPaginationBar(prefix, page, totalPages, total) {
    return (
      '<div class="px-4 py-3 border-t border-[#24242E] flex items-center justify-between gap-2 text-xs text-[#A6A6B8]">' +
        '<span>Total <strong class="text-white tabular-nums">' + esc(total) + '</strong> data • Halaman <strong class="text-white tabular-nums">' + esc(page) + '</strong> / ' + esc(totalPages) + '</span>' +
        '<div class="flex items-center gap-1.5">' +
          '<button type="button" class="kt-btn kt-btn-secondary text-xs py-1 px-2.5" data-page-target="' + prefix + '" data-page="' + (page - 1) + '"' + (page <= 1 ? ' disabled' : '') + '>Sebelumnya</button>' +
          '<button type="button" class="kt-btn kt-btn-secondary text-xs py-1 px-2.5" data-page-target="' + prefix + '" data-page="' + (page + 1) + '"' + (page >= totalPages ? ' disabled' : '') + '>Berikutnya</button>' +
        '</div>' +
      '</div>'
    );
  }

  // ========================================================================
  // EVENT DELEGATION HANDLERS (Anti inline onclick!)
  // ========================================================================
  function handleViewClick(ev) {
    var pageBtn = ev.target.closest('[data-page-target]');
    if (pageBtn && !pageBtn.disabled) {
      var target = pageBtn.getAttribute('data-page-target');
      var nextPage = parseInt(pageBtn.getAttribute('data-page'), 10) || 1;
      if (target === 'trx') { uiFilters.transaksi.page = nextPage; renderTransaksi(false); }
      if (target === 'ccl') { uiFilters.cicilan.page = nextPage; renderCicilan(false); }
      if (target === 'alb') { uiFilters.album.page = nextPage; renderAlbum(false); }
      return;
    }

    var el = ev.target.closest('[data-action]');
    if (!el) return;
    var action = el.getAttribute('data-action');
    var id = el.getAttribute('data-id');

    switch (action) {
      case 'quick-add-trx':
      case 'add-trx':
        openTransaksiModal(null);
        break;
      case 'quick-add-cicilan':
      case 'add-cicilan-any':
        openCicilanModal(null, null);
        break;
      case 'quick-upload-foto':
      case 'upload-foto':
        openUploadFotoModal();
        break;
      case 'quick-go-laporan':
        navigate('laporan');
        break;
      case 'go-transaksi':
        navigate('transaksi');
        break;
      case 'go-cicilan':
        navigate('cicilan');
        break;
      case 'go-pengaturan-event':
        uiFilters.pengaturan.tab = 'event';
        navigate('pengaturan');
        break;
      case 'go-pengaturan-api':
        uiFilters.pengaturan.tab = 'api';
        navigate('pengaturan');
        break;
      case 'edit-trx': {
        var trx = viewData.transaksiItems.find(function (x) { return x.id === id; });
        if (trx) openTransaksiModal(trx);
        break;
      }
      case 'del-trx': {
        var delT = viewData.transaksiItems.find(function (x) { return x.id === id; });
        if (!delT) break;
        Ui.confirmDialog({
          title: 'Hapus Transaksi',
          message: 'Hapus "' + delT.keterangan + '" (' + delT.id + ')? Saldo berjalan event akan dihitung ulang otomatis.',
          confirmText: 'Ya, Hapus',
          danger: true
        }).then(function (ok) {
          if (!ok) return;
          Api.call('deleteTransaksi', { id: id })
            .then(function (res) {
              Ui.toast(res.message || 'Transaksi dihapus.', 'success');
              State.invalidate(['transaksi', 'dashboard', 'laporan']);
              renderTransaksi(true);
            })
            .catch(function (err) { Ui.toast(err.message || 'Gagal menghapus.', 'error'); });
        });
        break;
      }
      case 'reset-trx-filter':
        uiFilters.transaksi = { search: '', jenis: '', kategori: '', dateFrom: '', dateTo: '', page: 1, limit: 25 };
        renderTransaksi(false);
        break;
      case 'export-trx-csv':
        exportTransaksiCsv();
        break;
      case 'cicilan-tab':
        uiFilters.cicilan.tab = el.getAttribute('data-tab') || 'tracker';
        renderCicilan(false);
        break;
      case 'pay-cicilan': {
        var wPay = viewData.cicilanItems.find(function (x) { return x.idWarga === id; });
        if (wPay) openCicilanModal(wPay, null);
        break;
      }
      case 'hist-cicilan': {
        var wHist = viewData.cicilanItems.find(function (x) { return x.idWarga === id; });
        if (wHist) openCicilanHistoryModal(wHist);
        break;
      }
      case 'export-cicilan-csv':
        exportCicilanCsv();
        break;
      case 'lomba-tab':
        uiFilters.lomba.tab = el.getAttribute('data-tab') || 'rekap';
        renderLomba(false);
        break;
      case 'add-lomba-modal':
        openLombaModal(null);
        break;
      case 'edit-lomba': {
        var lmb = viewData.lombaItems.find(function (x) { return x.id === id; });
        if (lmb) openLombaModal(lmb);
        break;
      }
      case 'del-lomba': {
        var dl = viewData.lombaItems.find(function (x) { return x.id === id; });
        if (!dl) break;
        var hasP = (dl.jumlahPeserta || 0) > 0;
        Ui.confirmDialog({
          title: hasP ? 'Tutup / Nonaktifkan Lomba' : 'Hapus Jenis Lomba',
          message: hasP
            ? ('Lomba "' + dl.namaLomba + '" sudah memiliki ' + dl.jumlahPeserta + ' peserta. Status akan diubah menjadi Nonaktif agar data peserta lama tetap aman. Lanjutkan?')
            : ('Lomba "' + dl.namaLomba + '" belum memiliki peserta dan akan dihapus permanen. Lanjutkan?'),
          confirmText: hasP ? 'Ya, Nonaktifkan' : 'Ya, Hapus Permanen',
          danger: true
        }).then(function (ok) {
          if (!ok) return;
          Api.call('deleteLomba', { id: id })
            .then(function (res) {
              Ui.toast(res.message || 'Lomba diperbarui.', 'success');
              State.invalidate(['lomba', 'pesertaLomba']);
              renderLomba(true);
            })
            .catch(function (err) { Ui.toast(err.message || 'Gagal memproses.', 'error'); });
        });
        break;
      }
      case 'add-peserta-modal':
        openAddPesertaSusulanModal();
        break;
      case 'del-peserta': {
        var dp = viewData.pesertaItems.find(function (x) { return x.id === id; });
        if (!dp) break;
        Ui.confirmDialog({
          title: 'Hapus Peserta Lomba',
          message: 'Hapus "' + dp.namaAnak + '" dari lomba "' + dp.namaLomba + '"?',
          confirmText: 'Ya, Hapus',
          danger: true
        }).then(function (ok) {
          if (!ok) return;
          Api.call('deletePesertaLomba', { id: id })
            .then(function (res) {
              Ui.toast(res.message || 'Peserta dihapus.', 'success');
              State.invalidate(['lomba', 'pesertaLomba']);
              renderLomba(true);
            })
            .catch(function (err) { Ui.toast(err.message || 'Gagal menghapus peserta.', 'error'); });
        });
        break;
      }
      case 'print-lomba':
        triggerPrintLomba();
        break;
      case 'add-warga':
        openWargaModal(null);
        break;
      case 'edit-warga': {
        var wg = viewData.wargaItems.find(function (x) { return x.id === id; });
        if (wg) openWargaModal(wg);
        break;
      }
      case 'toggle-warga': {
        var wt = viewData.wargaItems.find(function (x) { return x.id === id; });
        if (!wt) break;
        var nextStW = wt.status === 'Aktif' ? 'Nonaktif' : 'Aktif';
        Api.call('toggleWargaStatus', { id: id, status: nextStW })
          .then(function (res) {
            Ui.toast(res.message, 'success');
            State.invalidate(['warga', 'cicilan', 'dashboard']);
            renderCicilan(true);
          })
          .catch(function (err) { Ui.toast(err.message, 'error'); });
        break;
      }
      case 'lightbox-foto': {
        var ft = viewData.albumItems.find(function (x) { return x.id === id; });
        if (ft) Ui.openLightbox(ft);
        break;
      }
      case 'del-foto': {
        var fd = viewData.albumItems.find(function (x) { return x.id === id; });
        if (!fd) break;
        Ui.confirmDialog({
          title: 'Hapus Foto Album',
          message: 'Hapus foto "' + fd.judul + '" dari Album? Sistem juga akan memanggil delete_url ImgBB.',
          confirmText: 'Ya, Hapus',
          danger: true
        }).then(function (ok) {
          if (!ok) return;
          Api.call('deleteFoto', { id: id })
            .then(function (res) {
              Ui.toast(res.message || 'Foto dihapus.', 'success');
              State.invalidate('album');
              renderAlbum(true);
            })
            .catch(function (err) { Ui.toast(err.message || 'Gagal menghapus foto.', 'error'); });
        });
        break;
      }
      case 'apply-lap-filter':
        uiFilters.laporan.dateFrom = ($('lapDateFrom') && $('lapDateFrom').value) || '';
        uiFilters.laporan.dateTo = ($('lapDateTo') && $('lapDateTo').value) || '';
        renderLaporan(false);
        break;
      case 'reset-lap-filter':
        uiFilters.laporan.dateFrom = '';
        uiFilters.laporan.dateTo = '';
        renderLaporan(false);
        break;
      case 'print-lpj':
        triggerPrintLpj();
        break;
      case 'export-lap-csv': {
        var ld = viewData.laporanData;
        if (!ld) break;
        var lrows = (ld.rows || []).map(function (t, i) {
          return [i + 1, t.id, t.hari, t.tanggal, t.keterangan, t.kategori, t.jenis, t.pemasukan, t.pengeluaran, t.sisaSaldo, t.pembayaran];
        });
        var slugL = ((ld.event && ld.event.nama) || 'lpj').toLowerCase().replace(/[^a-z0-9]+/g, '-');
        Utils.downloadCsv(
          'lpj-' + slugL + '-' + Utils.todayIso() + '.csv',
          ['No', 'ID', 'Hari', 'Tanggal', 'Keterangan', 'Kategori', 'Jenis', 'Pemasukan', 'Pengeluaran', 'Sisa Saldo', 'Metode'],
          lrows
        );
        Ui.toast('CSV LPJ berhasil diunduh.', 'success');
        break;
      }
      case 'set-tab':
        uiFilters.pengaturan.tab = el.getAttribute('data-tab') || 'metode';
        renderPengaturan(false);
        break;
      case 'add-metode':
        openMetodeModal(null);
        break;
      case 'edit-metode': {
        var met = State.data.metode.find(function (x) { return x.id === id; });
        if (met) openMetodeModal(met);
        break;
      }
      case 'toggle-metode': {
        var mt = State.data.metode.find(function (x) { return x.id === id; });
        if (!mt) break;
        var nextStM = mt.status === 'Aktif' ? 'Nonaktif' : 'Aktif';
        Api.call('toggleMetodeStatus', { id: id, status: nextStM })
          .then(function (res) {
            Ui.toast(res.message, 'success');
            return loadBootstrap();
          })
          .then(function () { renderPengaturan(true); })
          .catch(function (err) { Ui.toast(err.message, 'error'); });
        break;
      }
      case 'add-event':
        openEventModal(null);
        break;
      case 'edit-event': {
        var evObj = State.data.events.find(function (x) { return x.id === id; });
        if (evObj) openEventModal(evObj);
        break;
      }
      case 'toggle-event': {
        var evt = State.data.events.find(function (x) { return x.id === id; });
        if (!evt) break;
        var nextStE = evt.status === 'Aktif' ? 'Arsip' : 'Aktif';
        Api.call('toggleEventStatus', { id: id, status: nextStE })
          .then(function (res) {
            Ui.toast(res.message, 'success');
            return loadBootstrap();
          })
          .then(function () { renderEventDropdown(); renderPengaturan(true); })
          .catch(function (err) { Ui.toast(err.message, 'error'); });
        break;
      }
      case 'add-user':
        openUserModal(null);
        break;
      case 'edit-user': {
        var us = viewData.usersItems.find(function (x) { return x.id === id; });
        if (us) openUserModal(us);
        break;
      }
      case 'toggle-user': {
        var ut = viewData.usersItems.find(function (x) { return x.id === id; });
        if (!ut) break;
        var nextStU = ut.status === 'Aktif' ? 'Nonaktif' : 'Aktif';
        Api.call('toggleUserStatus', { id: id, status: nextStU })
          .then(function (res) {
            Ui.toast(res.message, 'success');
            State.invalidate('users');
            renderPengaturan(true);
          })
          .catch(function (err) { Ui.toast(err.message, 'error'); });
        break;
      }
    }
  }

  function handleViewChange(ev) {
    var id = ev.target.id;
    if (id === 'trxJenisFilter') {
      uiFilters.transaksi.jenis = ev.target.value;
      uiFilters.transaksi.page = 1;
      renderTransaksi(false);
    } else if (id === 'trxKatFilter') {
      uiFilters.transaksi.kategori = ev.target.value;
      uiFilters.transaksi.page = 1;
      renderTransaksi(false);
    } else if (id === 'trxDateFrom') {
      uiFilters.transaksi.dateFrom = ev.target.value;
      uiFilters.transaksi.page = 1;
      renderTransaksi(false);
    } else if (id === 'trxDateTo') {
      uiFilters.transaksi.dateTo = ev.target.value;
      uiFilters.transaksi.page = 1;
      renderTransaksi(false);
    } else if (id === 'cclStatusFilter') {
      uiFilters.cicilan.status = ev.target.value;
      uiFilters.cicilan.page = 1;
      renderCicilan(false);
    } else if (id === 'lombaJenisFilter') {
      uiFilters.lomba.idLomba = ev.target.value;
      renderLomba(false);
    }
  }

  // ========================================================================
  // BOOT
  // ========================================================================
  function restoreSessionOnBoot() {
    showBootSplash('');
    loadBootstrap()
      .then(function () {
        showAppShell();
        navigate(getLastRoute());
      })
      .catch(function (err) {
        var code = (err && err.code) || '';
        if (code === 'UNAUTHORIZED' || code === 'TOKEN_EXPIRED' || code === 'USER_INACTIVE') {
          Api.clearSession();
          saveLastRoute('');
          showLoginView(err.message || '');
          fetchPublicBranding();
        } else {
          showBootSplash((err && err.message) || 'Tidak dapat terhubung ke server. Periksa koneksi internet Anda lalu coba lagi.');
        }
      });
  }

  function boot() {
    bindGlobalListeners();

    var token = Api.getToken();
    var apiUrl = Api.getApiUrl();
    if (token && apiUrl) {
      restoreSessionOnBoot();
    } else {
      showLoginView('');
      fetchPublicBranding();
    }
  }

  document.addEventListener('DOMContentLoaded', boot);
})();
