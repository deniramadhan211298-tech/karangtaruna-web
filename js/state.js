/**
 * KasTaruna — state.js
 * State global & In-Memory Client Cache (perpindahan menu instan tanpa reload berulang).
 * Invalidasi otomatis dipanggil setelah mutasi data agar selalu sinkron.
 */
window.KTState = (function () {
  var KEYS = window.KT_CONFIG.STORAGE_KEYS;

  var state = {
    user: null,
    config: {
      appName: 'KasTaruna',
      orgName: 'Karang Taruna',
      orgSubtitle: '',
      logoUrl: ''
    },
    hasImgbbKey: false,
    events: [],
    metode: [],
    kategori: {
      Pemasukan: window.KT_CONFIG.DEFAULT_KATEGORI.Pemasukan.slice(),
      Pengeluaran: window.KT_CONFIG.DEFAULT_KATEGORI.Pengeluaran.slice()
    },
    activeEventId: '',
    activeRoute: 'dashboard',
    cache: {
      dashboard: {},
      transaksi: {},
      cicilan: {},
      warga: null,
      album: {},
      laporan: {},
      lomba: {},
      pesertaLomba: {},
      users: null,
      adminSettings: null
    }
  };

  function setBootstrap(data) {
    state.user = data.user || null;
    state.config = data.config || state.config;
    state.hasImgbbKey = !!data.hasImgbbKey;
    state.events = data.events || [];
    state.metode = data.metode || [];
    if (data.kategori) {
      state.kategori = data.kategori;
    }

    var savedEvent = '';
    try {
      savedEvent = localStorage.getItem(KEYS.ACTIVE_EVENT) || '';
    } catch (e) {
      savedEvent = '';
    }
    var exists = state.events.some(function (ev) { return ev.id === savedEvent; });
    if (exists) {
      state.activeEventId = savedEvent;
    } else if (state.events.length > 0) {
      var firstAktif = state.events.find(function (ev) { return ev.status === 'Aktif'; }) || state.events[0];
      state.activeEventId = firstAktif.id;
    } else {
      state.activeEventId = '';
    }
  }

  function setActiveEventId(id) {
    state.activeEventId = id || '';
    try {
      if (state.activeEventId) {
        localStorage.setItem(KEYS.ACTIVE_EVENT, state.activeEventId);
      }
    } catch (e) {
      // ignore
    }
  }

  function getActiveEvent() {
    for (var i = 0; i < state.events.length; i++) {
      if (state.events[i].id === state.activeEventId) return state.events[i];
    }
    return null;
  }

  function getActiveMetodeNames() {
    return state.metode
      .filter(function (m) { return m.status === 'Aktif'; })
      .map(function (m) { return m.nama; });
  }

  function invalidate(modules) {
    var list = Array.isArray(modules) ? modules : [modules];
    list.forEach(function (mod) {
      if (mod === 'all') {
        state.cache.dashboard = {};
        state.cache.transaksi = {};
        state.cache.cicilan = {};
        state.cache.warga = null;
        state.cache.album = {};
        state.cache.laporan = {};
        state.cache.lomba = {};
        state.cache.pesertaLomba = {};
        state.cache.users = null;
        state.cache.adminSettings = null;
      } else if (mod === 'warga' || mod === 'users' || mod === 'adminSettings') {
        state.cache[mod] = null;
      } else if (state.cache[mod] && typeof state.cache[mod] === 'object') {
        state.cache[mod] = {};
      }
    });
  }

  function isAdmin() {
    return !!(state.user && state.user.role === 'Admin');
  }

  return {
    data: state,
    setBootstrap: setBootstrap,
    setActiveEventId: setActiveEventId,
    getActiveEvent: getActiveEvent,
    getActiveMetodeNames: getActiveMetodeNames,
    invalidate: invalidate,
    isAdmin: isAdmin
  };
})();
