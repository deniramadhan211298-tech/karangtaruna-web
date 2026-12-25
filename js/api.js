/**
 * KasTaruna — api.js
 * Klien API Google Apps Script Web App JSON API (CORS-friendly: text/plain POST).
 */
window.KTApi = (function () {
  var KEYS = window.KT_CONFIG.STORAGE_KEYS;

  function getApiUrl() {
    var saved = '';
    try {
      saved = localStorage.getItem(KEYS.API_URL) || '';
    } catch (e) {
      saved = '';
    }
    var url = saved || window.KT_CONFIG.DEFAULT_API_URL || '';
    return String(url).trim();
  }

  function setApiUrl(url) {
    var cleaned = String(url || '').trim();
    try {
      if (cleaned) {
        localStorage.setItem(KEYS.API_URL, cleaned);
      } else {
        localStorage.removeItem(KEYS.API_URL);
      }
    } catch (e) {
      // ignore storage errors
    }
    return cleaned;
  }

  function getToken() {
    try {
      return localStorage.getItem(KEYS.TOKEN) || '';
    } catch (e) {
      return '';
    }
  }

  function setSession(token, user) {
    try {
      if (token) localStorage.setItem(KEYS.TOKEN, token);
      else localStorage.removeItem(KEYS.TOKEN);
      if (user) localStorage.setItem(KEYS.USER, JSON.stringify(user));
      else localStorage.removeItem(KEYS.USER);
    } catch (e) {
      // ignore storage errors
    }
  }

  function getStoredUser() {
    try {
      var raw = localStorage.getItem(KEYS.USER);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function clearSession() {
    setSession('', null);
  }

  function isValidGasUrl(url) {
    return /^https:\/\/script\.google\.com\/macros\/s\/.+\/exec(\?.*)?$/i.test(String(url || '').trim());
  }

  function call(action, payload, options) {
    var apiUrl = (options && options.overrideUrl) || getApiUrl();
    if (!apiUrl) {
      return Promise.reject({
        code: 'NO_API_URL',
        message: 'URL Server Google Apps Script belum diatur.'
      });
    }

    var body = Object.assign({}, payload || {}, { action: action });
    if (!(options && options.skipAuth)) {
      body.token = getToken();
    }

    var timeoutMs = (options && options.timeoutMs) || 30000;
    var controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timer = controller
      ? setTimeout(function () { controller.abort(); }, timeoutMs)
      : null;

    var fetchOpts = {
      method: 'POST',
      // PENTING: text/plain mencegah CORS preflight OPTIONS yang diblokir GAS Web App
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(body),
      redirect: 'follow'
    };
    if (controller) fetchOpts.signal = controller.signal;

    return fetch(apiUrl, fetchOpts)
      .then(function (resp) {
        if (timer) clearTimeout(timer);
        return resp.text().then(function (txt) {
          var json;
          try {
            json = JSON.parse(txt);
          } catch (parseErr) {
            throw {
              code: 'INVALID_RESPONSE',
              message: 'Respons server bukan JSON valid. Pastikan Deployment GAS disetel "Who has access: Anyone".'
            };
          }
          if (!json || json.ok === false) {
            var errObj = {
              code: (json && json.code) || 'API_ERROR',
              message: (json && json.message) || 'Terjadi kesalahan pada server.'
            };
            if (errObj.code === 'UNAUTHORIZED' || errObj.code === 'TOKEN_EXPIRED' || errObj.code === 'USER_INACTIVE') {
              clearSession();
              if (typeof window.onKTAuthExpired === 'function') {
                window.onKTAuthExpired(errObj.message);
              }
            }
            throw errObj;
          }
          return json;
        });
      })
      .catch(function (err) {
        if (timer) clearTimeout(timer);
        if (err && err.name === 'AbortError') {
          throw { code: 'TIMEOUT', message: 'Koneksi ke server melewati batas waktu. Coba lagi.' };
        }
        if (err && err.code) throw err;
        throw {
          code: 'NETWORK_ERROR',
          message: 'Tidak dapat menghubungi server GAS. Periksa URL /exec dan koneksi internet.'
        };
      });
  }

  function ping(overrideUrl) {
    return call('ping', {}, { skipAuth: true, overrideUrl: overrideUrl, timeoutMs: 12000 });
  }

  return {
    getApiUrl: getApiUrl,
    setApiUrl: setApiUrl,
    getToken: getToken,
    setSession: setSession,
    getStoredUser: getStoredUser,
    clearSession: clearSession,
    isValidGasUrl: isValidGasUrl,
    call: call,
    ping: ping
  };
})();
