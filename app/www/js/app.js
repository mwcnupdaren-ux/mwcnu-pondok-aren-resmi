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

  var cover = document.getElementById('cover');
  var coverTimer = null;

  function coverVisible() {
    return !!cover && !cover.hidden && !cover.classList.contains('out');
  }

  /* Sampul memakai latar hijau tua, jadi ikon status bar harus terang. */
  function setChrome(onCover) {
    var P = plugins();
    try {
      if (P.StatusBar) {
        P.StatusBar.setOverlaysWebView({ overlay: false });
        P.StatusBar.setBackgroundColor({ color: onCover ? '#0C3B2B' : '#F4F8F5' });
        P.StatusBar.setStyle({ style: onCover ? 'LIGHT' : 'DARK' });
      }
    } catch (e) {}
  }

  function closeCover() {
    if (!coverVisible()) return;
    cover.classList.add('out');
    document.body.classList.remove('cover-open');
    setChrome(false);
    clearTimeout(coverTimer);
    coverTimer = setTimeout(function () { if (cover) cover.hidden = true; }, 560);
  }

  function showCover() {
    if (!cover) return;
    clearTimeout(coverTimer);
    cover.hidden = false;
    cover.classList.remove('out');
    document.body.classList.add('cover-open');
    setChrome(true);
  }

  if (cover) {
    cover.addEventListener('click', function (e) {
      if (e.target.closest('#cover-enter, #cover-skip')) closeCover();
    });
  }
  global.MWC_COVER = { show: showCover, close: closeCover };

  function nativeChrome() {
    setChrome(coverVisible());
    try { if (plugins().SplashScreen) plugins().SplashScreen.hide(); } catch (e) {}
  }

  /* Sampul sudah terlihat dari HTML; sembunyikan splash native segera. */
  nativeChrome();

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
    if (e.key !== 'Escape') return;
    var qr = document.querySelector('.qr-view:not([hidden])');
    if (qr) { qr.hidden = true; return; }
    if (coverVisible()) { closeCover(); return; }
    U.closeSheet();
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
