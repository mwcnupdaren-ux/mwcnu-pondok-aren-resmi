/* Titik masuk aplikasi: status bar, navigasi global, dan pemuatan data. */
(function (global) {
  'use strict';

  var started = false;
  var bootedReady = false;
  var cacheAtBoot = false;
  var lastRefresh = 0;

  function plugins() {
    return (global.Capacitor && global.Capacitor.Plugins) || {};
  }

  function nativeChrome() {
    var P = plugins();
    try {
      if (P.StatusBar) {
        P.StatusBar.setOverlaysWebView({ overlay: false });
        P.StatusBar.setBackgroundColor({ color: '#F4F8F5' });
        P.StatusBar.setStyle({ style: 'LIGHT' });
      }
    } catch (e) {}
    try { if (P.SplashScreen) P.SplashScreen.hide(); } catch (e) {}
  }

  function boot() {
    if (started) return;
    started = true;
    bootedReady = ST.ready;
    cacheAtBoot = ST.fromCache;
    R.bindBackButton();
    R.start();
    nativeChrome();
  }

  /* ------------------------------------------------------------- interaksi */
  document.addEventListener('click', function (e) {
    var close = e.target.closest('[data-sheet-close]');
    if (close) { U.closeSheet(); return; }

    var back = e.target.closest('[data-back]');
    if (back) { e.preventDefault(); R.back(); return; }

    var go = e.target.closest('[data-go]');
    if (go) {
      e.preventDefault();
      var sheet = document.getElementById('sheet');
      if (sheet && !sheet.hidden) U.closeSheet();
      R.go(go.getAttribute('data-go'));
      return;
    }

    var ext = e.target.closest('[data-ext]');
    if (ext) { e.preventDefault(); U.openExternal(ext.getAttribute('data-ext')); return; }

    var a = e.target.closest('a[href]');
    if (a) {
      var href = a.getAttribute('href') || '';
      if (/^(https?:|tel:|mailto:|sms:)/i.test(href)) {
        e.preventDefault();
        U.openExternal(href);
      }
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') U.closeSheet();
  });

  /* ---------------------------------------------------------------- jaringan */
  var errorShown = false;

  function netNotice() {
    if (!ST.error) { errorShown = false; return; }
    if (errorShown) return;
    errorShown = true;
    U.toast(ST.fromCache ? 'Menampilkan konten tersimpan.' : 'Konten belum dapat dimuat. Periksa koneksi.');
  }

  function canRefreshView() {
    var tag = (document.activeElement && document.activeElement.tagName) || '';
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(tag)) return false;
    var sheet = document.getElementById('sheet');
    return !(sheet && !sheet.hidden);
  }

  function refresh(force) {
    ST.init().then(function () {
      R.syncTabs();
      if (force && canRefreshView()) R.rerender();
      netNotice();
    });
  }

  global.addEventListener('offline', function () { U.toast('Tidak ada koneksi internet.'); });
  global.addEventListener('online', function () {
    U.toast('Koneksi pulih. Memuat pembaruan…');
    refresh(true);
  });

  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState !== 'visible') return;
    if (Date.now() - lastRefresh < 60000) return;
    lastRefresh = Date.now();
    if (!ST.ready) return;
    refresh(false);
  });

  /* --------------------------------------------------------------- mulai */
  ST.on(function () {
    if (!started) {
      if (ST.ready) boot();
      return;
    }
    R.syncTabs();
  });

  lastRefresh = Date.now();
  ST.init().then(function () {
    if (!started) { boot(); return; }
    if (!bootedReady || cacheAtBoot) {
      bootedReady = true;
      cacheAtBoot = false;
      R.rerender();
    }
    netNotice();
  }).catch(boot);
  setTimeout(boot, 4000);
})(window);
