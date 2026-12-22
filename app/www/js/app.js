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

  /* Sampul dan tema gelap memakai latar gelap, jadi ikon status bar harus
     terang (Capacitor: DARK = latar gelap/ikon terang, LIGHT = latar
     terang/ikon gelap). */
  function temaGelap() {
    return !!(global.MWC_THEME && global.MWC_THEME.dark());
  }

  function setChrome(onCover) {
    var P = plugins();
    var dark = temaGelap();
    try {
      if (P.StatusBar) {
        P.StatusBar.setOverlaysWebView({ overlay: false });
        P.StatusBar.setBackgroundColor({ color: onCover ? '#0C3B2B' : (dark ? '#0A1310' : '#F4F8F5') });
        P.StatusBar.setStyle({ style: onCover || dark ? 'DARK' : 'LIGHT' });
      }
    } catch (e) {}
  }

  document.addEventListener('mwc:theme', function () {
    setChrome(coverVisible());
  });

  function closeCover() {
    if (!cover) return;
    /* Skrip kecil di index.html bisa sudah menutup sampul lebih dulu.
       Jangan berhenti di sini: status bar tetap harus diselaraskan. */
    if (coverVisible()) {
      cover.classList.add('out');
      document.body.classList.remove('cover-open');
    }
    setChrome(false);
    clearTimeout(coverTimer);
    coverTimer = setTimeout(function () { if (cover) cover.hidden = true; }, 560);
    try { document.dispatchEvent(new CustomEvent('mwc:cover')); } catch (e) {}
  }

  function showCover() {
    if (!cover) return;
    clearTimeout(coverTimer);
    cover.hidden = false;
    cover.classList.remove('out');
    document.body.classList.add('cover-open');
    setChrome(true);
    try { document.dispatchEvent(new CustomEvent('mwc:cover')); } catch (e) {}
  }

  if (cover) {
    cover.addEventListener('click', function (e) {
      if (e.target.closest('#cover-enter')) closeCover();
    });
  }
  global.MWC_COVER = { show: showCover, close: closeCover };

  function nativeChrome() {
    setChrome(coverVisible());
    try { if (plugins().SplashScreen) plugins().SplashScreen.hide(); } catch (e) {}
  }

  /* Sampul sudah terlihat dari HTML; sembunyikan splash native segera. */
  nativeChrome();

  /* Ketukan pada notifikasi lokal membawa alamat layar di extra.url. */
  function bindLocalTap() {
    var LN = global.Capacitor && global.Capacitor.Plugins && global.Capacitor.Plugins.LocalNotifications;
    if (!LN || !LN.addListener || global.__mwcLocalTapBound) return;
    global.__mwcLocalTapBound = true;
    LN.addListener('localNotificationActionPerformed', function (a) {
      var n = (a && a.notification) || {};
      var extra = n.extra || {};
      var url = String(extra.url || '');
      if (!/^\/[A-Za-z0-9/_?=&.%+-]*$/.test(url) || url.indexOf('//') === 0) return;
      if (global.R) R.go(url);
    });
  }

  function boot() {
    if (started) return;
    started = true;
    bootedReady = ST.ready;
    cacheAtBoot = ST.fromCache;
    R.bindBackButton();
    R.start();
    nativeChrome();
    bindLocalTap();
    if (global.MWC_PUSH) MWC_PUSH.init();
    if (global.MWC_ADS) {
      try { MWC_ADS.init(); } catch (e) {}
    }
  }

  /* ------------------------------------------------------------- interaksi */
  function pad2(n) { return ('0' + n).slice(-2); }

  function gcalDate(d) {
    return d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()) + 'T090000/';
  }

  /* ------------------------------------------------------------ kalender .ics */
  function icsDay(d) {
    return d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate());
  }

  function icsEsc(s) {
    return String(s == null ? '' : s).replace(/\\/g, '\\\\').replace(/;/g, '\\;')
      .replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
  }

  function icsEvent(a) {
    var mulai = U.dateOf(a && a.tanggal);
    if (!mulai || isNaN(mulai.getTime())) return '';
    var akhir = new Date(mulai.getTime() + 86400000);
    var stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    var uid = 'agenda-' + icsDay(mulai) + '-' +
      String(a.judul || 'mwcnu').toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 28) +
      '@mwcnupondokaren.or.id';
    var lines = [
      'BEGIN:VEVENT',
      'UID:' + uid,
      'DTSTAMP:' + stamp,
      'DTSTART;VALUE=DATE:' + icsDay(mulai),
      'DTEND;VALUE=DATE:' + icsDay(akhir),
      'SUMMARY:' + icsEsc(a.judul || 'Agenda MWCNU Pondok Aren')
    ];
    if (a.lokasi) lines.push('LOCATION:' + icsEsc(a.lokasi));
    var desc = [a.waktu ? 'Pukul ' + a.waktu : '', a.ringkasan || '',
      a.kategori ? 'Kategori: ' + a.kategori : ''].filter(Boolean).join('\n');
    if (desc) lines.push('DESCRIPTION:' + icsEsc(desc));
    lines.push('END:VEVENT');
    return lines.join('\r\n');
  }

  function icsCalendar(list) {
    var events = (Array.isArray(list) ? list : []).map(icsEvent).filter(Boolean);
    if (!events.length) return '';
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//MWCNU Pondok Aren//Agenda//ID',
      'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'].concat(events)
      .concat(['END:VCALENDAR']).join('\r\n') + '\r\n';
  }

  global.MWC_ICS = { calendar: icsCalendar };

  /* ---------------------------------------------------- pengingat agenda */
  /* Pengingat lokal memakai plugin LocalNotifications saat berjalan di
     aplikasi Android. Di peramban biasa tombol memberi tahu bahwa fitur ini
     hanya tersedia di aplikasi. */
  var MWC_REMIND = (function () {
    function plugin() {
      return global.Capacitor && global.Capacitor.Plugins && global.Capacitor.Plugins.LocalNotifications;
    }

    function idOf(a) {
      var s = String(a.tanggal || '') + '|' + String(a.judul || '');
      var h = 0;
      for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 2147483000;
      return h || 1;
    }

    function when(a) {
      var d = U.dateOf(a && a.tanggal);
      if (!d || isNaN(d.getTime())) return null;
      /* Satu hari sebelumnya pukul 19.00; bila sudah lewat, pagi hari acara. */
      var at = new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1, 19, 0, 0, 0);
      if (at.getTime() <= Date.now()) at = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 7, 0, 0, 0);
      return at.getTime() > Date.now() ? at : null;
    }

    function label(a) {
      var at = when(a);
      if (!at) return '';
      var t = new Date(at);
      var hari = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'][t.getDay()];
      return hari + ', ' + t.getDate() + ' ' + ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'][t.getMonth()] + ' pukul ' + ('0' + t.getHours()).slice(-2) + '.' + ('0' + t.getMinutes()).slice(-2);
    }

    function body(a) {
      return String(a.judul || 'Agenda') + ' · ' + U.fmtDate(a.tanggal) +
        (a.waktu ? ', pukul ' + a.waktu : '') + (a.lokasi ? ' · ' + a.lokasi : '');
    }

    async function set(a) {
      var LN = plugin();
      if (!LN) { U.toast('Pengingat hanya tersedia di aplikasi Android.'); return; }
      var at = when(a);
      if (!at) { U.toast('Waktu agenda sudah lewat atau terlalu dekat.'); return; }
      try {
        var perm = await LN.checkPermissions();
        if (perm.display !== 'granted') perm = await LN.requestPermissions();
        if (perm.display !== 'granted') { U.toast('Izin notifikasi ditolak. Aktifkan lewat pengaturan aplikasi.'); return; }
        try {
          await LN.createChannel({
            id: 'agenda', name: 'Pengingat agenda',
            description: 'Pemberitahuan agenda jam’iyyah MWCNU Pondok Aren',
            importance: 4, visibility: 1, vibration: true
          });
        } catch (e) {}
        await LN.schedule({
          notifications: [{
            id: idOf(a), title: 'Agenda MWCNU Pondok Aren', body: body(a),
            channelId: 'agenda',
            extra: { url: '/agenda' },
            schedule: { at: at, allowWhileIdle: true }
          }]
        });
        U.toast('Pengingat disetel untuk ' + label(a) + '.');
      } catch (e) {
        U.toast('Pengingat gagal disetel. Coba lagi.');
      }
    }

    return { set: set, when: when };
  })();
  global.MWC_REMIND = MWC_REMIND;

  /* ------------------------------------------------- pengingat kas bulanan */
  /* Pengingat sederhana setiap tanggal 1 pukul 08.00. Tidak mengarang
     nominal tagihan: isinya hanya ajakan membuka laporan kas resmi. */
  var MWC_KAS_REMIND = (function () {
    var K = 'mwc_app_kas_reminder';
    var ID = 7301;

    function plugin() {
      return global.Capacitor && global.Capacitor.Plugins && global.Capacitor.Plugins.LocalNotifications;
    }

    function on() {
      try { return global.localStorage.getItem(K) === '1'; } catch (e) { return false; }
    }

    function izin(LN) {
      return LN.checkPermissions().then(function (p) {
        if (p && p.display === 'granted') return p;
        return LN.requestPermissions();
      });
    }

    function set(nyala) {
      var LN = plugin();
      if (!LN) {
        U.toast('Pengingat kas hanya tersedia di aplikasi Android.');
        return Promise.resolve(false);
      }
      return izin(LN).then(function (p) {
        if (!p || p.display !== 'granted') {
          U.toast('Izin notifikasi ditolak. Aktifkan dari pengaturan aplikasi.');
          return false;
        }
        return Promise.resolve().then(function () {
          return LN.createChannel({
            id: 'kas', name: 'Pengingat kas',
            description: 'Pengingat bulanan kas Jam’iyyah MWCNU Pondok Aren',
            importance: 4, visibility: 1, vibration: true
          });
        }).catch(function () {}).then(function () {
          if (!nyala) return LN.cancel({ notifications: [{ id: ID }] });
          return LN.schedule({ notifications: [{
            id: ID,
            title: 'Pengingat kas Jam’iyyah',
            body: 'Jangan lupa menunaikan kas bulan ini. Ketuk untuk melihat laporan kas.',
            channelId: 'kas',
            extra: { url: '/kas' },
            schedule: { on: { day: 1, hour: 8, minute: 0 }, repeats: true, allowWhileIdle: true }
          }] });
        }).then(function () {
          try { global.localStorage.setItem(K, nyala ? '1' : '0'); } catch (e) {}
          return nyala;
        });
      }).catch(function () {
        U.toast('Pengingat kas belum dapat diatur. Coba lagi.');
        return on();
      });
    }

    return {
      on: on,
      set: set,
      toggle: function () { return set(!on()); }
    };
  })();
  global.MWC_KAS_REMIND = MWC_KAS_REMIND;

  /* ------------------------------------------ notifikasi tiket konsultasi */
  /* Kredensial tiket disimpan di sessionStorage oleh layar Konsultasi. Saat
     aplikasi kembali dibuka, status tiket diperiksa diam-diam; bila ada
     balasan baru, pengguna diberi tahu lewat notifikasi lokal dan toast. */
  var KONSUL_KRED = 'mwc_app_konsul_kred';
  var KONSUL_SEEN = 'mwc_app_konsul_seen';
  var konsulChecked = 0;

  function kredKonsul() {
    try {
      var s = global.sessionStorage.getItem(KONSUL_KRED);
      if (!s) return null;
      var k = JSON.parse(s);
      return k && k.nomor && k.secret ? k : null;
    } catch (e) { return null; }
  }

  function notifyTiket(judul, isi) {
    var LN = global.Capacitor && global.Capacitor.Plugins && global.Capacitor.Plugins.LocalNotifications;
    if (!LN) return;
    Promise.resolve().then(function () {
      return LN.createChannel({
        id: 'konsultasi', name: 'Konsultasi agama',
        description: 'Balasan tiket konsultasi MWCNU Pondok Aren',
        importance: 4, visibility: 1, vibration: true
      });
    }).catch(function () {}).then(function () {
      return LN.schedule({ notifications: [{
        id: 7101, title: judul, body: isi, channelId: 'konsultasi',
        extra: { url: '/konsultasi' },
        schedule: { at: new Date(Date.now() + 800) }
      }] });
    }).catch(function () {});
  }

  function cekTiketKonsul(manual) {
    var k = kredKonsul();
    if (!k) return Promise.resolve();
    if (!manual && Date.now() - konsulChecked < 300000) return Promise.resolve();
    konsulChecked = Date.now();

    var cfg = global.MWC_APP || {};
    if (!cfg.supabaseUrl || !global.fetch) return Promise.resolve();
    return global.fetch(cfg.supabaseUrl + '/functions/v1/consultation-ticket-access', {
      method: 'POST',
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json', apikey: cfg.supabaseKey },
      body: JSON.stringify({ action: 'view', nomor: k.nomor, secret: k.secret })
    }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      var d = j && Object.prototype.hasOwnProperty.call(j, 'data') ? j.data : j;
      var t = d && d.ticket;
      if (!t) return;
      var key = String(t.updated_at || '') + '|' + String(t.status || '') + '|' + String((d.pesan || []).length);
      var seen = '';
      try { seen = global.localStorage.getItem(KONSUL_SEEN) || ''; } catch (e) {}
      if (!seen) {
        try { global.localStorage.setItem(KONSUL_SEEN, key); } catch (e) {}
        return;
      }
      if (key === seen) return;
      try { global.localStorage.setItem(KONSUL_SEEN, key); } catch (e) {}
      var staf = (d.pesan || []).filter(function (p) { return p && p.pengirim_jenis !== 'pemohon'; }).length;
      var isi = staf ? 'Ada balasan baru pada tiket ' + (t.nomor_tiket || k.nomor) + '.'
        : 'Status tiket ' + (t.nomor_tiket || k.nomor) + ' diperbarui menjadi ' + String(t.status || '').replace(/_/g, ' ') + '.';
      U.toast(isi);
      notifyTiket('Konsultasi diperbarui', isi);
    }).catch(function () {});
  }

  global.MWC_KONSUL_NOTIF = { check: cekTiketKonsul };

  /* ---------------------------------------------------- pengumuman terbaru
     Situs menandai pengumuman sebagai berita berkategori "Pengumuman".
     Aplikasi membandingkan daftar terakhir yang dilihat, lalu memberi tahu
     lewat notifikasi lokal saat ada pengumuman baru. */
  var PENGUMUMAN_SEEN = 'mwc_app_pengumuman_seen';

  function idPengumuman(n) {
    return String(n.slug || n.judul || '') + '|' + String(n.tanggal || '');
  }

  function notifyPengumuman(judul, isi, url) {
    var LN = global.Capacitor && global.Capacitor.Plugins && global.Capacitor.Plugins.LocalNotifications;
    if (!LN) return;
    Promise.resolve().then(function () {
      return LN.createChannel({
        id: 'pengumuman', name: 'Pengumuman',
        description: 'Pengumuman resmi MWCNU Pondok Aren',
        importance: 4, visibility: 1, vibration: true
      });
    }).catch(function () {}).then(function () {
      return LN.schedule({ notifications: [{
        id: 7201, title: judul, body: isi, channelId: 'pengumuman',
        extra: { url: url || '/' },
        schedule: { at: new Date(Date.now() + 800) }
      }] });
    }).catch(function () {});
  }

  function cekPengumuman(manual) {
    var arr = ST.news().filter(function (n) {
      return String(n.kategori || '').toLowerCase() === 'pengumuman';
    }).slice(0, 8);
    if (!arr.length) return;
    if (!manual && Date.now() - pengumumanChecked < 300000) return;
    pengumumanChecked = Date.now();

    var seen = [];
    try { seen = JSON.parse(global.localStorage.getItem(PENGUMUMAN_SEEN) || '[]'); } catch (e) { seen = []; }
    if (!Array.isArray(seen)) seen = [];
    var ids = arr.map(idPengumuman);
    try { global.localStorage.setItem(PENGUMUMAN_SEEN, JSON.stringify(ids)); } catch (e) {}
    if (!seen.length) return;

    var baru = arr.filter(function (n) { return seen.indexOf(idPengumuman(n)) < 0; });
    if (!baru.length) return;
    var judul = 'Pengumuman MWCNU';
    var isi = baru.length > 1
      ? baru.length + ' pengumuman baru dari MWCNU Pondok Aren.'
      : String(baru[0].judul || 'Pengumuman baru dari MWCNU Pondok Aren.');
    U.toast(isi);
    notifyPengumuman(judul, isi, baru.length === 1 && baru[0].slug ? '/berita/' + baru[0].slug : '/berita');
  }
  var pengumumanChecked = 0;
  global.MWC_PENGUMUMAN = { check: cekPengumuman };

  /* Berita terbaru selain pengumuman. Dipisahkan agar pengumuman tidak
     diberitahukan dua kali; pengumuman tetap ditangani MWC_PENGUMUMAN. */
  var KABAR_SEEN = 'mwc_app_kabar_seen';
  var kabarChecked = 0;

  function notifyKabar(judul, isi, url) {
    var LN = global.Capacitor && global.Capacitor.Plugins && global.Capacitor.Plugins.LocalNotifications;
    if (!LN) return;
    Promise.resolve().then(function () {
      return LN.createChannel({
        id: 'kabar', name: 'Kabar & pengumuman',
        description: 'Berita dan pengumuman resmi MWCNU Pondok Aren',
        importance: 4, visibility: 1, vibration: true
      });
    }).catch(function () {}).then(function () {
      return LN.schedule({ notifications: [{
        id: 7202, title: judul, body: isi, channelId: 'kabar',
        extra: { url: url || '/' },
        schedule: { at: new Date(Date.now() + 800) }
      }] });
    }).catch(function () {});
  }

  function cekKabar(manual) {
    var arr = ST.news().slice(0, 8);
    if (!arr.length) return;
    if (!manual && Date.now() - kabarChecked < 300000) return;
    kabarChecked = Date.now();

    var seen = [];
    try { seen = JSON.parse(global.localStorage.getItem(KABAR_SEEN) || '[]'); } catch (e) { seen = []; }
    if (!Array.isArray(seen)) seen = [];
    var ids = arr.map(idPengumuman);
    try { global.localStorage.setItem(KABAR_SEEN, JSON.stringify(ids)); } catch (e) {}
    if (!seen.length) return;

    var baru = arr.filter(function (n) {
      return seen.indexOf(idPengumuman(n)) < 0 &&
        String(n.kategori || '').toLowerCase() !== 'pengumuman';
    });
    if (!baru.length) return;
    var isi = baru.length > 1
      ? baru.length + ' kabar baru dari MWCNU Pondok Aren.'
      : String(baru[0].judul || 'Kabar baru dari MWCNU Pondok Aren.');
    U.toast(isi);
    notifyKabar('Kabar terbaru MWCNU', isi, baru.length === 1 && baru[0].slug ? '/berita/' + baru[0].slug : '/berita');
  }
  global.MWC_KABAR = { check: cekKabar };

  /* Detail agenda: situs menampilkan lokasi dan tombol kalender langsung di
     kartu. Di layar sempit, detail dibuka dalam sheet agar tidak berdesakan. */
  function openAgenda(json) {
    var a = {};
    try { a = JSON.parse(json) || {}; } catch (e) {}
    var judul = String(a.judul || 'Agenda');
    var tanggal = String(a.tanggal || '');
    var mulai = U.dateOf(tanggal);
    var sah = !isNaN(mulai.getTime());
    var selesai = new Date(mulai.getTime() + 86400000);
    var t0 = new Date(); t0.setHours(0, 0, 0, 0);
    var past = sah && mulai < t0;
    var lokasi = String(a.lokasi || '');
    var map = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(lokasi + ', Pondok Aren, Tangerang Selatan');
    var cal = 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(judul) +
      (sah ? '&dates=' + gcalDate(mulai) + gcalDate(selesai) : '') +
      (lokasi ? '&location=' + encodeURIComponent(lokasi) : '');
    var html = '<div class="agd">' +
      (a.kategori ? '<span class="chip">' + U.esc(a.kategori) + '</span>' : '') +
      '<h3 class="agd-title">' + U.esc(judul) + '</h3>' +
      (tanggal ? '<p class="agd-row">' + U.ic('calendar') + '<span>' + U.esc(U.fmtDate(tanggal)) +
        (a.waktu ? ' · ' + U.esc(a.waktu) : '') + (past ? ' · sudah berlangsung' : '') + '</span></p>' : '') +
      (lokasi ? '<p class="agd-row">' + U.ic('pin') + '<span>' + U.esc(lokasi) + '</span></p>' : '') +
      (a.ringkasan ? '<p class="sheet-text" style="margin-top:10px">' + U.esc(a.ringkasan) + '</p>' : '') +
      '</div>' +
      '<div class="sheet-actions">' +
        (lokasi ? '<button type="button" class="btn out" data-ext="' + U.attr(map) + '">' + U.ic('pin') + 'Lihat peta</button>' : '') +
        (!past ? '<button type="button" class="btn" data-ext="' + U.attr(cal) + '">' + U.ic('calendar') + 'Tambah ke kalender</button>' : '') +
      '</div>' +
      (sah ? '<button type="button" class="btn out block" data-act="ics" data-ics="' + U.attr(JSON.stringify(a)) + '" style="margin-top:8px">' +
        U.ic('download') + 'Unduh berkas .ics</button>' : '') +
      (!past ? '<button type="button" class="btn out block" data-act="remind" data-remind="' + U.attr(JSON.stringify(a)) + '" style="margin-top:8px">' +
        U.ic('bell') + 'Ingatkan saya</button>' : '') +
      '<button type="button" class="btn out block" data-sheet-close style="margin-top:8px">Tutup</button>';
    U.sheet('Agenda', html);
  }

  document.addEventListener('click', function (e) {
    var close = e.target.closest('[data-sheet-close]');
    if (close) { U.closeSheet(); return; }

    var ag = e.target.closest('[data-agenda]');
    if (ag) { e.preventDefault(); openAgenda(ag.getAttribute('data-agenda')); return; }

    var ics = e.target.closest('[data-act="ics"]');
    if (ics) {
      e.preventDefault();
      var adata = {};
      try { adata = JSON.parse(ics.getAttribute('data-ics') || '{}') || {}; } catch (err) { adata = {}; }
      var icsBody = MWC_ICS.calendar([adata]);
      if (!icsBody) { U.toast('Tanggal agenda tidak valid.'); return; }
      U.closeSheet();
      U.saveText('agenda-' + String(adata.judul || 'mwcnu').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40) + '.ics',
        icsBody, 'text/calendar;charset=utf-8');
      return;
    }

    var remind = e.target.closest('[data-act="remind"]');
    if (remind) {
      e.preventDefault();
      var rdata = {};
      try { rdata = JSON.parse(remind.getAttribute('data-remind') || '{}') || {}; } catch (err2) { rdata = {}; }
      U.closeSheet();
      MWC_REMIND.set(rdata);
      return;
    }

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
    if (ext) {
      e.preventDefault();
      var openSheet = document.getElementById('sheet');
      if (openSheet && !openSheet.hidden) U.closeSheet();
      U.openExternal(ext.getAttribute('data-ext'));
      return;
    }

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
      if (global.MWC_PENGUMUMAN) MWC_PENGUMUMAN.check(false);
      if (global.MWC_KABAR) MWC_KABAR.check(false);
      document.dispatchEvent(new CustomEvent('mwc:refresh'));
    });
  }

  global.addEventListener('offline', function () { U.toast('Tidak ada koneksi internet.'); });
  global.addEventListener('online', function () {
    U.toast('Koneksi pulih. Memuat pembaruan…');
    refresh(true);
  });

  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState !== 'visible') return;
    cekTiketKonsul(false);
    if (global.MWC_PENGUMUMAN) MWC_PENGUMUMAN.check(false);
    if (global.MWC_KABAR) MWC_KABAR.check(false);
    if (global.MWC_PUSH) MWC_PUSH.onLogin();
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
    if (global.MWC_PENGUMUMAN) MWC_PENGUMUMAN.check(false);
    if (global.MWC_KABAR) MWC_KABAR.check(false);
  }).catch(boot);
  setTimeout(boot, 4000);
})(window);
