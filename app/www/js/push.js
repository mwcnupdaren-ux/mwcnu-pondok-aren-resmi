/* Notifikasi push (Firebase Cloud Messaging) dan pengaturan notifikasi.
   Push hanya aktif bila build menyertakan google-services.json dan
   MWC_APP.pushEnabled disetel true. Tanpa itu, notifikasi lokal tetap
   berjalan (pengumuman, kabar, tiket konsultasi, pengingat kas/agenda). */
(function (global) {
  'use strict';

  var K_ON = 'mwc_app_push_on';
  var K_PREFS = 'mwc_app_push_prefs';
  var K_TOKEN = 'mwc_app_push_token';

  var state = {
    token: '',
    permission: 'unknown',
    busy: false,
    error: '',
    registering: false,
    registered: false
  };
  var waiters = [];
  var pendingUrl = '';
  var listeners = false;

  function plugin() {
    return global.Capacitor && global.Capacitor.Plugins && global.Capacitor.Plugins.PushNotifications;
  }

  function config() { return global.MWC_APP || {}; }

  function available() {
    return !!(config().pushEnabled && plugin());
  }

  function bacaPrefs() {
    var b = { post: true, berita: true, komentar: true, suka: true };
    try {
      var s = JSON.parse(global.localStorage.getItem(K_PREFS) || '{}');
      if (s && typeof s === 'object') {
        Object.keys(b).forEach(function (k) { if (s[k] === false) b[k] = false; });
      }
    } catch (e) {}
    return b;
  }

  function tulisPrefs(p) {
    try { global.localStorage.setItem(K_PREFS, JSON.stringify(p)); } catch (e) {}
  }

  function aktifPref() {
    try { return global.localStorage.getItem(K_ON) !== '0'; } catch (e) { return true; }
  }

  function simpanToken(t) {
    state.token = t || '';
    try {
      if (t) global.localStorage.setItem(K_TOKEN, t);
      else global.localStorage.removeItem(K_TOKEN);
    } catch (e) {}
  }

  function tokenTersimpan() {
    if (state.token) return state.token;
    try { state.token = global.localStorage.getItem(K_TOKEN) || ''; } catch (e) { state.token = ''; }
    return state.token;
  }

  function kabari() {
    document.dispatchEvent(new CustomEvent('mwc:push-status'));
  }

  function salinToken(t) {
    if (!t) return;
    simpanToken(t);
    try { global.localStorage.setItem(K_ON, '1'); } catch (e) {}
    if (global.MWC && MWC.api && MWC.api.hasSession()) {
      MWC.api.savePushToken(t, bacaPrefs()).catch(function () {});
    }
    kabari();
  }

  function selesaiWait(ok, pesan) {
    var arr = waiters.slice();
    waiters = [];
    arr.forEach(function (w) {
      clearTimeout(w.timer);
      if (ok) w.resolve(true);
      else w.reject(new Error(pesan || 'Push belum siap.'));
    });
  }

  function tungguToken(ms) {
    return new Promise(function (resolve, reject) {
      var w = { resolve: resolve, reject: reject, timer: null };
      w.timer = setTimeout(function () {
        waiters = waiters.filter(function (x) { return x !== w; });
        reject(new Error('Pendaftaran notifikasi terlalu lama. Coba lagi.'));
      }, ms || 15000);
      waiters.push(w);
    });
  }

  function kanal() {
    var P = plugin();
    if (!P || !P.createChannel) return Promise.resolve();
    var daftar = [
      { id: 'linimasa', name: 'Linimasa jamaah', description: 'Postingan baru di linimasa MWCNU Pondok Aren' },
      { id: 'kabar', name: 'Kabar & pengumuman', description: 'Berita dan pengumuman resmi MWCNU Pondok Aren' },
      { id: 'aktivitas', name: 'Aktivitas postingan', description: 'Suka dan komentar pada postingan Anda' }
    ];
    return Promise.all(daftar.map(function (c) {
      return P.createChannel({
        id: c.id, name: c.name, description: c.description,
        importance: 4, visibility: 1, vibration: true
      }).catch(function () {});
    }));
  }

  function dengarkan() {
    var P = plugin();
    if (!P || listeners) return;
    listeners = true;

    P.addListener('registration', function (t) {
      state.registering = false;
      state.registered = true;
      state.error = '';
      salinToken(t && t.value);
      selesaiWait(true);
    });

    P.addListener('registrationError', function (e) {
      state.registering = false;
      state.error = String((e && (e.error || e.message)) || 'Pendaftaran push gagal.');
      selesaiWait(false, state.error);
    });

    P.addListener('pushNotificationReceived', function (n) {
      var d = (n && n.data) || {};
      document.dispatchEvent(new CustomEvent('mwc:push', {
        detail: { type: String(d.type || ''), data: d }
      }));
      if (n && (n.title || n.body)) {
        U.toast(n.title ? n.title : (n.body || 'Pemberitahuan baru'));
      }
    });

    P.addListener('pushNotificationActionPerformed', function (a) {
      var d = (a && a.notification && a.notification.data) || {};
      var url = String(d.url || '');
      if (!/^\/[A-Za-z0-9/_?=&.%+-]*$/.test(url) || url.indexOf('//') === 0) return;
      pendingUrl = url;
      bukaTertunda();
    });
  }

  function bukaTertunda() {
    if (!pendingUrl) return;
    if (global.R && global.R.currentPath) {
      var u = pendingUrl;
      pendingUrl = '';
      global.R.go(u);
      return;
    }
    setTimeout(bukaTertunda, 300);
  }

  async function daftarDiam() {
    if (!available() || !aktifPref() || state.registering) return false;
    if (state.registered && tokenTersimpan()) return false;
    var P = plugin();
    try {
      var perm = await P.checkPermissions();
      state.permission = (perm && perm.receive) || 'unknown';
      if (perm && perm.receive !== 'granted') return false;
      state.registering = true;
      await kanal();
      P.register();
      setTimeout(function () { state.registering = false; }, 15000);
      return true;
    } catch (e) {
      state.registering = false;
      return false;
    }
  }

  async function enable() {
    if (!available()) return { ok: false, reason: 'unavailable' };
    var P = plugin();
    state.busy = true;
    state.error = '';
    try {
      var perm = await P.requestPermissions();
      state.permission = (perm && perm.receive) || 'unknown';
      if (!perm || perm.receive !== 'granted') {
        state.busy = false;
        return { ok: false, reason: 'denied' };
      }
      dengarkan();
      await kanal();
      var janji = tungguToken(15000);
      state.registering = true;
      P.register();
      await janji;
      state.busy = false;
      kabari();
      return { ok: true };
    } catch (e) {
      state.busy = false;
      state.registering = false;
      state.error = String((e && e.message) || 'Push belum dapat diaktifkan.');
      return { ok: false, reason: 'error', message: state.error };
    }
  }

  async function disable() {
    try { global.localStorage.setItem(K_ON, '0'); } catch (e) {}
    var t = tokenTersimpan();
    if (t && global.MWC && MWC.api && MWC.api.hasSession()) {
      try { await MWC.api.removePushToken(t); } catch (e) {}
    }
    simpanToken('');
    kabari();
    return true;
  }

  function setPref(key, value) {
    var p = bacaPrefs();
    if (!Object.prototype.hasOwnProperty.call(p, key)) return p;
    p[key] = !!value;
    tulisPrefs(p);
    var t = tokenTersimpan();
    if (t && global.MWC && MWC.api && MWC.api.hasSession()) {
      MWC.api.savePushToken(t, p).catch(function () {});
    }
    return p;
  }

  function status() {
    return {
      available: available(),
      on: aktifPref(),
      active: !!(available() && aktifPref() && tokenTersimpan()),
      permission: state.permission,
      token: !!tokenTersimpan(),
      error: state.error,
      busy: state.busy,
      prefs: bacaPrefs()
    };
  }

  function onLogin() {
    if (!available() || !aktifPref()) return;
    dengarkan();
    var t = tokenTersimpan();
    if (t && global.MWC && MWC.api && MWC.api.hasSession()) {
      MWC.api.savePushToken(t, bacaPrefs()).catch(function () {});
    }
    daftarDiam();
  }

  function onSignOut() {
    var t = tokenTersimpan();
    if (t && global.MWC && MWC.api) {
      try { MWC.api.removePushToken(t); } catch (e) {}
    }
    simpanToken('');
    kabari();
  }

  function init() {
    state.permission = 'unknown';
    if (!available()) return Promise.resolve(status());
    dengarkan();
    return daftarDiam().then(function () { return status(); });
  }

  /* ------------------------------------------------------------ layar atur */
  function baris(icon, judul, sub, chip) {
    return '<button type="button" class="row static">' +
      '<span class="box tone-sys">' + U.ic(icon) + '</span>' +
      '<span class="grow"><b>' + U.esc(judul) + '</b><small>' + U.esc(sub) + '</small></span>' +
      '<span class="chip">' + U.esc(chip || 'Aktif') + '</span></button>';
  }

  function barisPref(key, judul, sub) {
    var p = bacaPrefs();
    var on = p[key] !== false;
    return '<button type="button" class="row" data-pref="' + key + '" aria-pressed="' + on + '">' +
      '<span class="box tone-sys">' + U.ic(key === 'berita' ? 'news' : (key === 'suka' ? 'heart' : 'chat')) + '</span>' +
      '<span class="grow"><b>' + U.esc(judul) + '</b><small>' + U.esc(sub) + '</small></span>' +
      '<span class="chip' + (on ? '' : ' warn') + '">' + (on ? 'Aktif' : 'Mati') + '</span></button>';
  }

  function notifScreen() {
    if (!ST.isLoggedIn()) {
      return R.bar({ back: true, title: 'Notifikasi', eyebrow: 'Pemberitahuan aplikasi' }) +
        '<div class="scroll" id="scroll"><div class="guest small">' +
        '<div class="box">' + U.ic('bell') + '</div>' +
        '<h3>Notifikasi akun</h3>' +
        '<p>Masuk untuk mengatur notifikasi postingan, kabar, dan pengingat kas milik akun Anda.</p>' +
        '<div class="acts"><button type="button" class="btn block" data-go="/masuk">' + U.ic('login') + 'Masuk</button></div>' +
        '</div><div style="height:20px"></div></div>';
    }
    var s = status();
    var kasOn = !!(global.MWC_KAS_REMIND && MWC_KAS_REMIND.on());
    var statusText = !s.available
      ? 'Push belum disiapkan pada build ini'
      : (s.active ? 'Push aktif' : 'Push belum aktif');
    var chip = s.active ? '<span class="chip">Aktif</span>'
      : '<span class="chip warn">Belum aktif</span>';

    var html = '<div class="scroll" id="scroll">' +
      '<div class="notif-hero">' +
        '<span class="box">' + U.ic('bell') + '</span>' +
        '<div class="grow"><b>Notifikasi</b><p>' + U.esc(statusText) + '</p></div>' + chip +
      '</div>' +
      '<div class="pad" style="margin-top:12px">' +
        (s.available
          ? (s.active
            ? '<button type="button" class="btn out block" data-act="push-off">' + U.ic('bell') + 'Matikan notifikasi push</button>'
            : '<button type="button" class="btn block" data-act="push-on">' + U.ic('bell') + 'Aktifkan notifikasi push</button>')
          : '<div class="note"><b>Notifikasi push belum aktif.</b> Build aplikasi ini belum memuat berkas Firebase. ' +
            'Sementara itu, aplikasi tetap memberi tahu lewat notifikasi lokal saat dibuka: pengumuman, kabar terbaru, ' +
            'balasan konsultasi, pengingat agenda, dan pengingat kas.</div>') +
      '</div>' +
      '<div class="sec-head"><h2>Jenis pemberitahuan</h2></div>' +
      '<div class="list">' +
        barisPref('post', 'Postingan baru', 'Saat jamaah lain menulis di linimasa') +
        barisPref('berita', 'Kabar & pengumuman', 'Berita dan pengumuman resmi MWCNU') +
        barisPref('komentar', 'Komentar', 'Saat ada yang menanggapi postingan Anda') +
        barisPref('suka', 'Suka', 'Saat jamaah menyukai postingan Anda') +
      '</div>' +
      '<div class="sec-head"><h2>Pengingat lokal</h2></div>' +
      '<div class="list">' +
        '<button type="button" class="row" data-act="kas-pref" aria-pressed="' + kasOn + '">' +
          '<span class="box tone-lay">' + U.ic('wallet') + '</span>' +
          '<span class="grow"><b>Pengingat kas bulanan</b><small>Diingatkan setiap tanggal 1 pagi</small></span>' +
          '<span class="chip' + (kasOn ? '' : ' warn') + '">' + (kasOn ? 'Aktif' : 'Mati') + '</span></button>' +
        baris('calendar', 'Pengingat agenda', 'Diatur dari tombol “Ingatkan saya” pada agenda', 'Per agenda') +
        baris('chat', 'Tiket konsultasi', 'Pemberitahuan saat ada balasan baru', 'Otomatis') +
        baris('news', 'Kabar saat aplikasi dibuka', 'Selalu aktif, hemat kuota dan baterai', 'Selalu aktif') +
      '</div>' +
      UI.note('Notifikasi push memerlukan koneksi internet dan izin notifikasi dari pengaturan Android. ' +
        'Bila izin ditolak, buka Pengaturan Android → Aplikasi → MWCNU Pondok Aren → Notifikasi.') +
      '<div style="height:20px"></div></div>';

    return R.bar({ back: true, title: 'Notifikasi', eyebrow: 'Pemberitahuan aplikasi' }) + html;
  }

  function notifMount(el) {
    el.addEventListener('click', function (e) {
      var on = e.target.closest('[data-act="push-on"]');
      if (on) {
        on.disabled = true;
        U.toast('Meminta izin notifikasi…');
        MWC_PUSH.enable().then(function (r) {
          if (r && r.ok) U.toast('Notifikasi push aktif.');
          else if (r && r.reason === 'denied') U.toast('Izin notifikasi ditolak. Aktifkan dari pengaturan Android.');
          else if (r && r.reason === 'unavailable') U.toast('Push belum tersedia pada build ini.');
          else U.toast((r && r.message) || 'Notifikasi push belum aktif. Coba lagi.');
          R.rerender();
        });
        return;
      }

      var off = e.target.closest('[data-act="push-off"]');
      if (off) {
        U.confirm({
          title: 'Matikan notifikasi push?',
          text: 'Anda tidak akan menerima pemberitahuan saat aplikasi tertutup. Notifikasi lokal tetap berjalan.',
          ok: 'Matikan', danger: true
        }).then(function (ok) {
          if (!ok) return;
          MWC_PUSH.disable().then(function () {
            U.toast('Notifikasi push dimatikan.');
            R.rerender();
          });
        });
        return;
      }

      var pref = e.target.closest('[data-pref]');
      if (pref) {
        var key = pref.getAttribute('data-pref');
        var p = bacaPrefs();
        MWC_PUSH.setPref(key, p[key] === false);
        R.rerender();
        return;
      }

      var kas = e.target.closest('[data-act="kas-pref"]');
      if (kas && global.MWC_KAS_REMIND) {
        MWC_KAS_REMIND.toggle().then(function (aktif) {
          U.toast(aktif ? 'Pengingat kas bulanan aktif.' : 'Pengingat kas dimatikan.');
          R.rerender();
        });
      }
    });
  }

  R.route('/notifikasi', { title: 'Notifikasi', tabs: false, render: notifScreen, mount: notifMount });

  global.MWC_PUSH = {
    init: init,
    enable: enable,
    disable: disable,
    status: status,
    active: function () { return status().active; },
    setPref: setPref,
    prefs: bacaPrefs,
    onLogin: onLogin,
    onSignOut: onSignOut
  };
})(window);
