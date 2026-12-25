/**
 * KasTaruna — config.js
 * Konfigurasi default aplikasi (TANPA secret/API Key dan TANPA data dummy).
 * Anda bisa menempel URL Web App GAS Deploy (/exec) langsung di sini sebelum deploy
 * ke Vercel/GitHub Pages/Netlify, atau lewat panel "Atur Server API" di halaman login.
 */
window.KT_CONFIG = {
  // Ganti string kosong ini dengan URL deploy GAS Anda, contoh:
  // 'https://script.google.com/macros/s/AKfycb.../exec'
  DEFAULT_API_URL: 'https://script.google.com/macros/s/AKfycbzRTLg8TnEafeRWl4rLvoaq2k8xH65UsKdQsAClP7ZaULxi1UsnMmNL8cLeNU-ScoKH/exec',

  STORAGE_KEYS: {
    API_URL: 'kastaruna_api_url',
    TOKEN: 'kastaruna_auth_token',
    USER: 'kastaruna_auth_user',
    ACTIVE_EVENT: 'kastaruna_active_event'
  },

  DEFAULT_KATEGORI: {
    Pemasukan: ['Iuran Warga', 'Donasi', 'Donasi Barang'],
    Pengeluaran: [
      'Hadiah', 'Doorprize', 'Konsumsi', 'Perlengkapan', 'Dekorasi',
      'Lomba', 'Dokumentasi', 'Transportasi', 'Lainnya'
    ]
  },

  IMAGE_COMPRESS: {
    MAX_WIDTH: 1200,
    QUALITY: 0.75
  }
};
