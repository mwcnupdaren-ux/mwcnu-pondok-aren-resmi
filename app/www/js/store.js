/* Keadaan aplikasi: konten CMS, profil anggota, peran pengurus. */
(function (global) {
  'use strict';

  var listeners = [];

  function byDateDesc(a, b) {
    var da = U.dateOf(a.tanggal), db = U.dateOf(b.tanggal);
    return (db ? db.getTime() : 0) - (da ? da.getTime() : 0);
  }

  var ST = {
    ready: false,
    content: null,
    settings: {},
    profile: null,
    staff: null,
    pending: 0,
    error: '',
    online: true,
    fromCache: false,

    on: function (fn) { listeners.push(fn); return fn; },
    off: function (fn) { listeners = listeners.filter(function (x) { return x !== fn; }); },
    emit: function () { listeners.forEach(function (fn) { try { fn(ST); } catch (e) {} }); },

    items: function (type) {
      var c = ST.content;
      return c && c.items && Array.isArray(c.items[type]) ? c.items[type] : [];
    },

    setting: function (key, fallback) {
      var v = ST.settings ? ST.settings[key] : null;
      return v == null ? (fallback === undefined ? null : fallback) : v;
    },

    news: function () { return ST.items('berita').slice().sort(byDateDesc); },

    agenda: function () {
      var now = new Date();
      var start = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
      var a = ST.items('agenda').slice();
      var up = a.filter(function (x) { var d = U.dateOf(x.tanggal); return d && d.getTime() >= start; })
        .sort(function (x, y) { return U.dateOf(x.tanggal) - U.dateOf(y.tanggal); });
      var past = a.filter(function (x) { var d = U.dateOf(x.tanggal); return !d || d.getTime() < start; }).sort(byDateDesc);
      return up.concat(past);
    },

    activities: function () {
      return ST.items('kegiatan').slice().sort(function (a, b) { return U.dateOf(b.tanggal) - U.dateOf(a.tanggal); });
    },

    gallery: function () { return ST.items('galeri').slice(); },

    videos: function () {
      return ST.items('video').slice().sort(function (a, b) { return U.dateOf(b.tanggal) - U.dateOf(a.tanggal); });
    },

    findNews: function (slug) {
      var s = decodeURIComponent(slug || '');
      return ST.news().filter(function (n) { return String(n.slug || '') === s; })[0] || null;
    },

    isLoggedIn: function () { return !!(global.MWC && MWC.api && MWC.api.hasSession()); },

    isPengurus: function () {
      var r = ST.staff && ST.staff.role;
      return r === 'super_admin' || r === 'pengurus';
    },

    /* Pemindai QR kartu hanya untuk staf berwenang, sama dengan halaman
       Anggota & Verifikasi di CMS: Super Admin (termasuk admin legacy),
       Pengurus, dan Editor. Warga tetap dapat memeriksa nomor secara manual. */
    canScan: function () {
      var r = ST.staff && ST.staff.role;
      return r === 'super_admin' || r === 'admin' || r === 'pengurus' || r === 'editor';
    },

    ktaState: function () {
      if (!ST.isLoggedIn()) return 'guest';
      var p = ST.profile;
      if (!p) return 'pending';
      if (p.status === 'verified' && p.nia) return 'verified';
      if (p.status === 'rejected') return 'rejected';
      return 'pending';
    },

    displayName: function () {
      if (ST.profile && ST.profile.nama) return ST.profile.nama;
      var s = global.MWC && MWC.api && MWC.api.session();
      if (s && s.user && s.user.email) return String(s.user.email).split('@')[0];
      return '';
    },

    email: function () {
      var s = global.MWC && MWC.api && MWC.api.session();
      return (s && s.user && s.user.email) || (ST.profile && ST.profile.email) || '';
    },

    /* Muat konten lebih dulu (cache langsung tampil), lalu profil & peran. */
    init: async function (force) {
      var cached = MWC.api.cachedContent();
      if (cached) {
        ST.content = cached;
        ST.settings = cached.set || {};
        ST.ready = true;
        ST.fromCache = true;
        ST.emit();
      }

      var tasks = [MWC.api.loadContent().then(function (d) {
        ST.content = d;
        ST.settings = d.set || {};
        ST.ready = true;
        ST.fromCache = false;
        ST.online = !!(d && d.at);
        ST.error = '';
      }).catch(function () {
        ST.error = 'Konten belum dapat dimuat.';
      })];

      if (ST.isLoggedIn()) {
        tasks.push(ST.loadProfile());
        tasks.push(ST.loadStaff());
      } else {
        ST.profile = null;
        ST.staff = null;
        ST.pending = 0;
      }

      await Promise.all(tasks);
      if (ST.isPengurus()) await ST.loadPending();
      ST.ready = true;
      ST.emit();
      return ST;
    },

    loadProfile: async function () {
      try {
        ST.profile = await MWC.api.myProfile();
      } catch (e) {
        ST.profile = MWC.api.cachedProfile();
      }
      return ST.profile;
    },

    loadStaff: async function () {
      try {
        ST.staff = await MWC.api.myStaff();
      } catch (e) {
        ST.staff = null;
      }
      return ST.staff;
    },

    loadPending: async function () {
      if (!ST.isPengurus()) { ST.pending = 0; return 0; }
      try { ST.pending = await MWC.api.memberCount('pending'); } catch (e) { ST.pending = 0; }
      return ST.pending;
    },

    refreshUser: async function () {
      await Promise.all([ST.loadProfile(), ST.loadStaff()]);
      await ST.loadPending();
      if (global.MWC_PUSH) MWC_PUSH.onLogin();
      ST.emit();
      return ST.profile;
    },

    signOut: function () {
      if (global.MWC_PUSH) MWC_PUSH.onSignOut();
      MWC.api.signOut();
      ST.profile = null;
      ST.staff = null;
      ST.pending = 0;
      ST.emit();
    },

    greet: function () {
      var h = new Date().getHours();
      if (h < 11) return 'Selamat pagi';
      if (h < 15) return 'Selamat siang';
      if (h < 18) return 'Selamat sore';
      return 'Selamat malam';
    }
  };

  global.ST = ST;
})(window);
