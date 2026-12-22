/* Router hash sederhana + kerangka layar (app bar, tab bar, riwayat gulir). */
(function (global) {
  'use strict';

  var routes = [];
  var current = null;
  var currentMatch = null;
  var scrollMemo = {};
  var exiting = 0;

  var TABS = [
    { id: 'beranda', label: 'Beranda', icon: 'home', path: '/beranda' },
    { id: 'informasi', label: 'Informasi', icon: 'news', path: '/informasi' },
    { id: 'layanan', label: 'Layanan', icon: 'bell', path: '/layanan' },
    { id: 'kta', label: 'KTA', icon: 'idcard', path: '/kta' },
    { id: 'kelola', label: 'Kelola', icon: 'bento', path: '/kelola', pengurus: true }
  ];

  /* Anchor lama situs (#zis, #struktur) bisa muncul di tautan artikel
     atau konten CMS. Arahkan ke rute aplikasi yang setara agar tidak 404.
     Catatan: /daftar sengaja tidak dialihkan karena rute itu dipakai
     layar "Buat Akun" di aplikasi. */
  var ALIASES = {
    '/zis': '/zakat',
    '/struktur': '/pengurus',
    '/struktur-organisasi': '/pengurus',
    '/majelis/daftar': '/daftar-majelis',
    '/sejarah': '/halaman/sejarah',
    '/visi': '/halaman/visi'
  };

  function parse(hash) {
    var h = String(hash || '').replace(/^#/, '');
    if (!h) return '/beranda';
    if (h.charAt(0) !== '/') h = '/' + h;
    return h;
  }

  function match(path) {
    for (var i = 0; i < routes.length; i++) {
      var r = routes[i];
      var pp = r.path.split('/'), sp = path.split('/');
      if (pp.length !== sp.length) continue;
      var params = {}, ok = true;
      for (var j = 0; j < pp.length; j++) {
        if (pp[j].charAt(0) === ':') params[pp[j].slice(1)] = decodeURIComponent(sp[j] || '');
        else if (pp[j] !== sp[j]) { ok = false; break; }
      }
      if (ok) return { route: r, params: params, path: path };
    }
    return null;
  }

  function isRoot(path) {
    return TABS.some(function (t) { return t.path === path; });
  }

  function route(path, opts) {
    routes.push(Object.assign({ path: path }, opts));
  }

  function bar(opts) {
    opts = opts || {};
    var actions = opts.actions || '';
    var lead = opts.back
      ? '<button type="button" class="iconbtn" data-back aria-label="Kembali">' + U.ic('arrowleft') + '</button>'
      : (opts.lead || '');
    return '<header class="appbar' + (opts.flat ? ' flat' : '') + '">' +
      lead +
      '<div class="appbar-title">' +
        (opts.eyebrow ? '<span class="eyebrow">' + U.esc(opts.eyebrow) + '</span>' : '') +
        '<h1>' + U.esc(opts.title || '') + '</h1>' +
        (opts.sub ? '<p class="sub">' + U.esc(opts.sub) + '</p>' : '') +
      '</div>' +
      actions +
      '</header>';
  }

  function tabbar() {
    var show = current && current.tabs !== false;
    var el = document.getElementById('tabbar');
    if (!el) return;
    if (!show) { el.hidden = true; return; }
    var tabs = TABS.filter(function (t) { return !t.pengurus || (global.ST && ST.isPengurus()); });
    el.hidden = false;
    el.innerHTML = tabs.map(function (t) {
      var on = current && current.tab === t.id;
      return '<button type="button" class="tab" role="tab" data-go="' + t.path + '" aria-selected="' + on + '"' +
        (on ? ' aria-current="page"' : '') + '>' +
        '<span class="glow">' + U.ic(t.icon) + '</span><span>' + U.esc(t.label) + '</span></button>';
    }).join('');
  }

  function render() {
    var path = parse(global.location.hash);
    if (ALIASES[path]) path = ALIASES[path];
    var m = match(path);
    if (!m) {
      m = {
        route: {
          title: 'Tidak ditemukan',
          tabs: false,
          render: global.MWC_NOT_FOUND || function () {
            return '<div class="scroll"><div class="note">Halaman tidak ditemukan.</div></div>';
          }
        },
        params: {},
        path: path
      };
    }

    var app = document.getElementById('app');
    if (!app) return;
    if (current && current.unmount) {
      try { current.unmount(); } catch (e) {}
    }

    var scroll = document.getElementById('scroll');
    if (scroll && currentMatch) scrollMemo[currentMatch.path] = scroll.scrollTop;

    current = m.route;
    currentMatch = m;

    var html = '';
    try {
      html = current.render(m.params) || '';
    } catch (e) {
      html = bar({ title: 'Terjadi kendala' }) +
        '<div class="scroll"><div class="note">Layar gagal dimuat. ' + U.esc(e && e.message || '') + '</div></div>';
    }
    /* Setiap layar mendapat wadah baru supaya listener milik layar lama
       ikut terbuang bersama DOM-nya (tidak menumpuk di #app). */
    var screen = document.createElement('div');
    screen.className = 'screen';
    screen.innerHTML = html;
    app.innerHTML = '';
    app.appendChild(screen);
    app.classList.remove('page-in');
    void app.offsetWidth;
    app.classList.add('page-in');
    tabbar();

    document.title = (current.title || 'MWCNU Pondok Aren') + ' · MWCNU Pondok Aren';

    var sc = document.getElementById('scroll');
    if (sc) {
      var memo = scrollMemo[path];
      sc.scrollTop = memo || 0;
      sc.addEventListener('scroll', function () { scrollMemo[path] = sc.scrollTop; }, { passive: true });
    }
    if (current.mount) {
      try { current.mount(screen, m.params); } catch (e) {
        console.error('mount', e);
        U.toast('Sebagian layar tidak dapat dimuat.');
      }
    }
    try {
      document.dispatchEvent(new CustomEvent('mwc:route', { detail: { path: path } }));
    } catch (e) {}
  }

  function go(path, opts) {
    opts = opts || {};
    var target = String(path || '/beranda');
    if (target.charAt(0) !== '/') target = '/' + target;
    if (parse(global.location.hash) === target) { render(); return; }
    if (opts.replace) {
      var url = global.location.pathname + global.location.search + '#' + target;
      global.history.replaceState(null, '', url);
      render();
    } else {
      global.location.hash = target;
    }
  }

  function back() {
    if (global.history.length > 1) global.history.back();
    else go('/beranda');
  }

  function rerender() {
    render();
  }

  function start() {
    global.addEventListener('hashchange', render);
    if (!global.location.hash) {
      try { global.history.replaceState(null, '', global.location.pathname + global.location.search + '#/beranda'); } catch (e) {}
    }
    render();
  }

  /* Tombol kembali Android: tutup dialog, kembali satu layar, lalu keluar. */
  function bindBackButton() {
    var App = global.Capacitor && global.Capacitor.Plugins && global.Capacitor.Plugins.App;
    if (!App) return;
    App.addListener('backButton', function () {
      var qr = document.querySelector('.qr-view:not([hidden])');
      if (qr) { qr.hidden = true; return; }
      var scan = document.querySelector('.scan-view:not([hidden])');
      if (scan) {
        var closeScan = scan.querySelector('[data-act="scan-close"]');
        if (closeScan) closeScan.click();
        return;
      }
      var sheet = document.getElementById('sheet');
      if (sheet && !sheet.hidden) { U.closeSheet(); return; }
      var path = parse(global.location.hash);
      if (!isRoot(path)) { back(); return; }
      if (Date.now() - exiting < 2000) { App.exitApp(); return; }
      exiting = Date.now();
      U.toast('Tekan kembali sekali lagi untuk keluar.');
    });
  }

  global.R = {
    route: route,
    start: start,
    go: go,
    back: back,
    render: render,
    rerender: rerender,
    bar: bar,
    bindBackButton: bindBackButton,
    syncTabs: tabbar,
    currentPath: function () { return parse(global.location.hash); }
  };
})(window);
