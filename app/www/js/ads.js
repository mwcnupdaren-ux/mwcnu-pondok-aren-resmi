/* Iklan banner AdMob native untuk APK Android (ID produksi akun MWCNU Pondok Aren).
   - Di peramban biasa modul ini tidak melakukan apa pun.
   - Alur UMP: requestConsentInfo -> tampilkan formulir bila tersedia ->
     initialize sekali bila canRequestAds -> muat banner adaptif.
   - Banner hanya tampil di Beranda dan akhir artikel (bukan di layar privat,
     KTA, konsultasi, zakat, formulir, QR, login, atau sampul).
   - Banner native digambar di tepi bawah WebView; tinggi banner diteruskan
     ke CSS (--ad-banner-h) agar tab bar dan konten tidak tertutup. */
(function (global) {
  'use strict';

  var state = {
    started: false,
    initPromise: null,
    sdkPromise: null,
    sdkReady: false,
    eventsBound: false,
    observersBound: false,
    canRequestAds: false,
    privacyRequired: false,
    info: null,
    opening: false,
    route: '',
    banner: 'none', /* none | loading | visible | hidden | failed */
    inset: 0,
    busy: false,
    pending: false,
    syncTimer: null
  };

  function cfg() { return global.MWC_APP || {}; }

  function plugin() {
    var C = global.Capacitor;
    return C && C.Plugins && C.Plugins.AdMob;
  }

  function platform() {
    var C = global.Capacitor;
    if (!C) return '';
    try {
      if (typeof C.getPlatform === 'function') return C.getPlatform();
      if (typeof C.isNativePlatform === 'function') return C.isNativePlatform() ? 'native' : 'web';
    } catch (e) {}
    return '';
  }

  function isNative() {
    var p = platform();
    var A = plugin();
    return (p === 'android' || p === 'ios') && !!A &&
      typeof A.requestConsentInfo === 'function' &&
      typeof A.showBanner === 'function';
  }

  function adsEnabled() {
    return cfg().adsEnabled !== false && !!cfg().adsBannerUnitId;
  }

  function warn(err) {
    try {
      var msg = err && err.message ? err.message : String(err || '');
      if (msg && global.console && global.console.warn) global.console.warn('AdMob:', msg);
    } catch (e) {}
  }

  /* ------------------------------------------------------------ posisi layar */
  function readPath() {
    if (global.R && typeof global.R.currentPath === 'function') {
      try { return global.R.currentPath(); } catch (e) {}
    }
    var h = String(global.location.hash || '').replace(/^#/, '');
    if (!h) return '/beranda';
    if (h.charAt(0) !== '/') h = '/' + h;
    return h.split('?')[0];
  }

  function routeEligible(path) {
    path = path || state.route || readPath();
    return path === '/beranda' || /^\/berita\/[^/]+$/.test(path);
  }

  function coverOpen() {
    var body = document.body;
    if (body && body.classList.contains('cover-open')) return true;
    var cover = document.getElementById('cover');
    return !!(cover && !cover.hidden);
  }

  function sheetOpen() {
    var sheet = document.getElementById('sheet');
    return !!(sheet && !sheet.hidden);
  }

  function computeWant() {
    return adsEnabled() && isNative() && state.sdkReady && state.canRequestAds &&
      routeEligible() && !coverOpen() && !sheetOpen();
  }

  /* ---------------------------------------------------------------- inset UI */
  function setInset(height) {
    var v = Math.max(0, Math.round(Number(height) || 0));
    if (v === state.inset) return;
    state.inset = v;
    var body = document.body;
    if (!body) return;
    if (v > 0) {
      body.style.setProperty('--ad-banner-h', v + 'px');
      body.classList.add('ad-banner-on');
    } else {
      body.style.removeProperty('--ad-banner-h');
      body.classList.remove('ad-banner-on');
    }
  }

  /* -------------------------------------------------------------- native ops */
  function estimateHeight() {
    var p = plugin();
    if (!p || typeof p.getAdaptiveBannerSize !== 'function') return Promise.resolve();
    return Promise.resolve().then(function () {
      return p.getAdaptiveBannerSize();
    }).then(function (size) {
      var h = size && Number(size.height);
      if (h > 0 && state.banner === 'loading' && computeWant()) setInset(h);
    }).catch(function () {});
  }

  function showNative() {
    var p = plugin();
    state.banner = 'loading';
    return estimateHeight().then(function () {
      if (!computeWant()) {
        state.banner = 'none';
        setInset(0);
        return false;
      }
      return p.showBanner({
        adId: cfg().adsBannerUnitId,
        adSize: 'ADAPTIVE_BANNER',
        position: 'BOTTOM_CENTER',
        margin: 0,
        isTesting: cfg().adsTestMode !== false
      }).then(function () {
        if (state.banner === 'loading') state.banner = 'visible';
        return true;
      });
    }).catch(function (err) {
      warn(err);
      state.banner = 'failed';
      setInset(0);
    });
  }

  function resumeNative() {
    var p = plugin();
    return Promise.resolve().then(function () {
      return p.resumeBanner();
    }).then(function () {
      state.banner = 'visible';
    }).catch(function (err) {
      warn(err);
      state.banner = 'failed';
      setInset(0);
    });
  }

  function hideNative() {
    var p = plugin();
    return Promise.resolve().then(function () {
      return p.hideBanner();
    }).then(function () {
      state.banner = 'hidden';
      setInset(0);
    }, function () {
      /* Banner mungkin sudah dilepas SDK (mis. gagal muat). Pakai showBanner
         lagi pada kesempatan berikutnya, bukan resumeBanner. */
      state.banner = 'none';
      setInset(0);
    });
  }

  function requestSync() {
    if (state.syncTimer) return;
    state.syncTimer = setTimeout(function () {
      state.syncTimer = null;
      stepSync();
    }, 0);
  }

  function stepSync() {
    if (state.busy) { state.pending = true; return; }
    var want = computeWant();
    var action = '';
    if (want) {
      if (state.banner === 'none') action = 'show';
      else if (state.banner === 'hidden') action = 'resume';
    } else if (state.banner === 'visible') {
      action = 'hide';
    }
    if (!action) {
      if (state.banner !== 'loading' && state.banner !== 'visible') setInset(0);
      return;
    }
    state.busy = true;
    state.pending = false;
    var p = action === 'show' ? showNative() : action === 'resume' ? resumeNative() : hideNative();
    Promise.resolve(p).catch(function () {}).then(function () {
      state.busy = false;
      if (state.pending) state.pending = false;
      requestSync();
    });
  }

  /* ---------------------------------------------------------------- listeners */
  function bindEvents() {
    var p = plugin();
    if (!p || state.eventsBound || typeof p.addListener !== 'function') return;
    state.eventsBound = true;

    function listen(name, cb) {
      try {
        var handle = p.addListener(name, cb);
        if (handle && typeof handle.then === 'function') {
          handle.then(function (h) {
            if (h && typeof h.remove === 'function') state.handles.push(h);
          }, function () {});
        } else if (handle && typeof handle.remove === 'function') {
          state.handles.push(handle);
        }
      } catch (e) {}
    }

    state.handles = [];
    listen('bannerAdSizeChanged', function (info) {
      var h = info && Number(info.height);
      if (h > 0 && (computeWant() || state.banner === 'loading' || state.banner === 'visible')) {
        setInset(h);
      } else {
        setInset(0);
      }
    });
    listen('bannerAdLoaded', function () {
      if (state.banner !== 'visible' || !computeWant()) return;
      if (typeof p.getBannerSize === 'function') {
        Promise.resolve().then(function () { return p.getBannerSize(); }).then(function (size) {
          var h = size && Number(size.height);
          if (h > 0 && state.banner === 'visible' && computeWant()) setInset(h);
        }).catch(function () {});
      }
    });
    listen('bannerAdFailedToLoad', function (err) {
      warn(err);
      state.banner = 'failed';
      setInset(0);
    });
  }

  function bindObservers() {
    if (state.observersBound) return;
    state.observersBound = true;
    if (!global.MutationObserver) return;
    var obs = new MutationObserver(function () { requestSync(); });
    var cover = document.getElementById('cover');
    if (cover) obs.observe(cover, { attributes: true, attributeFilter: ['hidden', 'class'] });
    var sheet = document.getElementById('sheet');
    if (sheet) obs.observe(sheet, { attributes: true, attributeFilter: ['hidden', 'class'] });
    if (document.body) obs.observe(document.body, { attributes: true, attributeFilter: ['class'] });
  }

  function applyConsent(info) {
    state.info = info || {};
    state.canRequestAds = !!(info && info.canRequestAds);
    state.privacyRequired = !!(info && info.privacyOptionsRequirementStatus === 'REQUIRED');
    try {
      document.dispatchEvent(new CustomEvent('mwc:ads-status', {
        detail: { canRequestAds: state.canRequestAds, privacyRequired: state.privacyRequired }
      }));
    } catch (e) {}
    requestSync();
  }

  function initSdk() {
    if (state.sdkReady) return Promise.resolve(true);
    if (state.sdkPromise) return state.sdkPromise;
    var p = plugin();
    state.sdkPromise = Promise.resolve().then(function () {
      return p.initialize({});
    }).then(function () {
      state.sdkReady = true;
      return true;
    }, function (err) {
      warn(err);
      return false;
    });
    return state.sdkPromise;
  }

  /* -------------------------------------------------------------------- API */
  function init() {
    if (state.initPromise) return state.initPromise;
    if (!adsEnabled() || !isNative()) {
      state.initPromise = Promise.resolve();
      return state.initPromise;
    }
    state.route = readPath();
    state.started = true;
    bindEvents();
    bindObservers();
    var p = plugin();

    state.initPromise = Promise.resolve().then(function () {
      return p.requestConsentInfo({});
    }).then(function (info) {
      applyConsent(info);
      if (info && info.isConsentFormAvailable && info.status === 'REQUIRED' && typeof p.showConsentForm === 'function') {
        return Promise.resolve().then(function () {
          return p.showConsentForm();
        }).then(function (res) {
          if (!res) return;
          var merged = {};
          Object.keys(info).forEach(function (k) { merged[k] = info[k]; });
          Object.keys(res).forEach(function (k) { merged[k] = res[k]; });
          applyConsent(merged);
        }, function () {});
      }
    }).then(function () {
      if (!state.canRequestAds) return;
      return initSdk();
    }).then(function () {
      requestSync();
    }).catch(function (err) {
      warn(err);
      requestSync();
    });
    return state.initPromise;
  }

  function openPrivacyOptions() {
    if (!isNative()) return Promise.resolve({ ok: false, reason: 'native-only' });
    if (!adsEnabled()) return Promise.resolve({ ok: false, reason: 'unavailable' });
    if (state.opening) return Promise.resolve({ ok: false, reason: 'busy' });
    var p = plugin();
    state.opening = true;
    return Promise.resolve().then(function () {
      return p.requestConsentInfo({});
    }).then(function (info) {
      applyConsent(info);
      if (!info || info.privacyOptionsRequirementStatus !== 'REQUIRED') {
        return { ok: false, reason: 'not-required' };
      }
      return Promise.resolve().then(function () {
        return p.showPrivacyOptionsForm();
      }).then(function () {
        return p.requestConsentInfo({});
      }).then(function (fresh) {
        applyConsent(fresh);
        var chain = Promise.resolve();
        if (state.canRequestAds && !state.sdkReady) chain = initSdk();
        return chain.then(function () {
          requestSync();
          return { ok: true };
        });
      });
    }).catch(function (err) {
      warn(err);
      return { ok: false, reason: 'error' };
    }).then(function (res) {
      state.opening = false;
      return res;
    });
  }

  function status() {
    return {
      available: isNative(),
      enabled: adsEnabled(),
      route: state.route,
      canRequestAds: state.canRequestAds,
      privacyOptionsRequired: state.privacyRequired,
      sdkReady: state.sdkReady,
      banner: state.banner
    };
  }

  document.addEventListener('mwc:route', function (e) {
    var path = e && e.detail && e.detail.path;
    var next = path || readPath();
    if (state.banner === 'failed' && next !== state.route) state.banner = 'none';
    state.route = next;
    requestSync();
  });
  document.addEventListener('mwc:cover', requestSync);

  global.MWC_ADS = {
    init: init,
    openPrivacyOptions: openPrivacyOptions,
    status: status
  };
})(window);
