/* Layar Beranda. */
(function () {
  'use strict';

  function hero(state) {
    var p = ST.profile || {};
    var name = p.nama || ST.displayName();
    if (state === 'guest') {
      return '<section class="hero">' +
        '<div class="hero-row"><span class="chip dark">KTA digital</span>' +
          '<img class="hero-logo" src="assets/logo.png" alt=""></div>' +
        '<p class="hero-title">Kartu anggota dalam genggaman</p>' +
        '<p class="hero-sub">Masuk untuk membuka kartu, memantau verifikasi, dan mengunduh PDF.</p>' +
        '<div class="hero-actions">' +
          '<button type="button" class="btn light" data-go="/masuk">Masuk</button>' +
          '<button type="button" class="btn ghost" data-go="/daftar">Buat akun</button>' +
        '</div></section>';
    }
    if (state === 'pending') {
      return '<section class="hero">' +
        '<div class="hero-row"><span class="chip warn">Menunggu verifikasi</span>' +
          '<img class="hero-logo" src="assets/logo.png" alt=""></div>' +
        '<p class="hero-title">' + U.esc(name || 'Anggota') + '</p>' +
        '<p class="hero-sub">' + U.esc(p.ranting ? 'PRNU ' + p.ranting : 'Data keanggotaan sedang diperiksa pengurus') + '</p>' +
        '<div class="hero-actions">' +
          '<button type="button" class="btn light" data-go="/kta">Lihat status</button>' +
          '<button type="button" class="btn ghost" data-go="/profil">Lengkapi data</button>' +
        '</div></section>';
    }
    if (state === 'rejected') {
      return '<section class="hero">' +
        '<div class="hero-row"><span class="chip dark">Perlu perbaikan</span>' +
          '<img class="hero-logo" src="assets/logo.png" alt=""></div>' +
        '<p class="hero-title">' + U.esc(name || 'Anggota') + '</p>' +
        '<p class="hero-sub">Pengajuan belum disetujui. Hubungi sekretariat untuk menindaklanjuti.</p>' +
        '<div class="hero-actions">' +
          '<button type="button" class="btn light" data-go="/kta">Lihat status</button>' +
          '<button type="button" class="btn ghost" data-act="wa">Hubungi sekretariat</button>' +
        '</div></section>';
    }
    return '<section class="hero">' +
      '<div class="hero-row"><span class="chip dark">Terverifikasi</span>' +
        '<img class="hero-logo" src="assets/logo.png" alt=""></div>' +
      '<p class="hero-nia mono">' + U.esc(p.nia || '') + '</p>' +
      '<p class="hero-sub">Nomor Induk Anggota · ' + U.esc(p.ranting ? 'PRNU ' + p.ranting : 'MWCNU Pondok Aren') + '</p>' +
      '<div class="hero-actions">' +
        '<button type="button" class="btn light" data-go="/kta">Buka kartu</button>' +
        '<button type="button" class="btn ghost" data-go="/kta">QR verifikasi</button>' +
      '</div></section>';
  }

  function taskCard() {
    if (!ST.isPengurus() || !ST.pending) return '';
    return '<button type="button" class="task" data-go="/kelola">' +
      '<span class="box">' + U.ic('idcard') + '</span>' +
      '<span class="grow"><b>' + ST.pending + ' pengajuan KTA menunggu</b>' +
      '<small>Verifikasi dari HP, tanpa membuka laptop.</small></span>' +
      U.ic('chevron', 'chev') + '</button>';
  }

  function kasInfo() {
    var k = ST.setting('kas');
    if (k && typeof k === 'object' && k.tampil === true) {
      var saldo = Number(k.saldo);
      if (isFinite(saldo) && saldo >= 0) {
        return {
          judul: 'Laporan Kas' + (k.periode ? ' ' + k.periode : ''),
          sub: k.pembaruan ? 'Pembaruan ' + k.pembaruan : (k.periode || 'Data resmi CMS'),
          amount: saldo
        };
      }
    }
    var news = ST.news();
    for (var i = 0; i < news.length; i++) {
      var n = news[i];
      var label = (n.judul || '') + ' ' + (n.kategori || '');
      if (!/(laporan\s+keuangan|laporan\s+kas|kas\s+jam|keuangan)/i.test(label)) continue;
      var m = String(n.isi || '').replace(/\s+/g, ' ').match(/saldo akhir[^.]{0,120}?Rp\s?([\d.]+)/i);
      return { judul: n.judul || 'Laporan kas', sub: 'Diperbarui ' + U.rel(n.tanggal), amount: m ? Number(m[1].replace(/\./g, '')) : null };
    }
    return null;
  }

  /* Kartu kas yang sudah ada tetap dipertahankan. Tombol lonceng di
     sampingnya adalah pengingat bulanan untuk jamaah dan pengurus. */
  function kasBlock() {
    var kas = kasInfo();
    var masuk = ST.isLoggedIn();
    var aktif = !!(window.MWC_KAS_REMIND && MWC_KAS_REMIND.on());
    var bell = masuk
      ? '<button type="button" class="cash-bell' + (aktif ? ' on' : '') + '" data-act="kas-remind" ' +
        'aria-pressed="' + aktif + '" aria-label="' + (aktif ? 'Matikan pengingat kas' : 'Ingatkan saya bayar kas') + '">' +
        U.ic('bell') + '</button>'
      : '';
    if (kas) {
      var kartu = '<button type="button" class="cash" data-go="/kas">' + U.ic('chart') +
        '<span class="grow"><b>' + U.esc(kas.judul || 'Laporan kas') + '</b>' +
        '<small>' + U.esc(kas.sub || '') + '</small></span>' +
        '<span class="amt">' + (kas.amount ? U.shortMoney(kas.amount) : 'Lihat') + '</span></button>';
      if (!masuk) return kartu;
      return '<div class="cash-wrap">' + kartu + bell + '</div>';
    }
    if (!masuk) return '';
    return '<div class="cash-wrap">' +
      '<button type="button" class="cash" data-go="/kas">' + U.ic('wallet') +
        '<span class="grow"><b>Pengingat kas Jam’iyyah</b>' +
        '<small>Lihat laporan kas dan atur pengingat bulanan</small></span></button>' + bell + '</div>';
  }

  function kredKonsul() {
    try {
      var k = JSON.parse(sessionStorage.getItem('mwc_app_konsul_kred') || 'null');
      return k && /^KON-/.test(String(k.nomor || '')) && k.secret ? k : null;
    } catch (e) { return null; }
  }

  function konsulCard() {
    var k = kredKonsul();
    if (!k) return '';
    return '<button type="button" class="ticket-card" data-go="/konsultasi">' +
      '<span class="box">' + U.ic('chat') + '</span>' +
      '<span class="grow"><b>Tiket konsultasi aktif</b>' +
      '<small>' + U.esc(k.nomor) + ' · ketuk untuk membuka percakapan</small></span>' +
      U.ic('chevron', 'chev') + '</button>';
  }

  function allFeaturesSheet() {
    var groups = [
      ['Keanggotaan', [
        ['idcard', 'Kartu Anggota', 'kta', '/kta'],
        ['userplus', 'Profil Saya', 'kta', '/profil'],
        ['qr', 'Verifikasi Kartu', 'kta', '/verifikasi'],
        ['shieldlock', 'Keamanan Akun', 'sys', '/keamanan'],
        ['bell', 'Notifikasi', 'sys', '/notifikasi']
      ]],
      ['Informasi', [
        ['users', 'Linimasa Jama’ah', 'org', '/linimasa'],
        ['news', 'Berita', 'kabar', '/berita'],
        ['calendar', 'Agenda', 'kabar', '/agenda'],
        ['gallery', 'Galeri', 'kabar', '/galeri'],
        ['play', 'Video', 'kabar', '/video'],
        ['speech', 'Sambutan Ketua', 'org', '/sambutan'],
        ['book', 'Sejarah', 'org', '/halaman/sejarah'],
        ['compass', 'Visi & Misi', 'org', '/halaman/visi'],
        ['users', 'Susunan Pengurus', 'org', '/pengurus'],
        ['network', 'Badan Otonom', 'org', '/banom'],
        ['sprout', 'Program Khidmat', 'org', '/program'],
        ['pin', 'Direktori Ranting', 'org', '/ranting']
      ]],
      ['Layanan', [
        ['ambulance', 'Ambulans 24 Jam', 'dar', '/ambulans'],
        ['chat', 'Konsultasi Agama', 'lay', '/konsultasi'],
        ['wallet', 'Zakat & Infaq', 'lay', '/zakat'],
        ['mosque', 'Majelis Taklim', 'lay', '/majelis'],
        ['mic', 'Undang Ustadz', 'lay', '/undang'],
        ['clipboard', 'Daftar Majelis', 'lay', '/daftar-majelis'],
        ['chart', 'Laporan Kas', 'lay', '/kas'],
        ['qa', 'Tanya Jawab', 'lay', '/tanya'],
        ['phone', 'Kontak Sekretariat', 'lay', '/kontak'],
        ['bell', 'Layanan Jam’iyyah', 'lay', '/layanan']
      ]]
    ];
    var html = groups.map(function (g) {
      return '<h3 class="sheet-h">' + U.esc(g[0]) + '</h3><div class="grid3 sheet-grid">' +
        g[1].map(function (f) { return UI.tile(f[0], f[1], f[2], f[3]); }).join('') + '</div>';
    }).join('');
    U.sheet('Semua fitur', html);
  }

  function notifSheet() {
    var ag = ST.agenda().filter(function (a) { return !U.isPast(a.tanggal); }).slice(0, 3);
    var kk = kredKonsul();
    var html = '';
    if (ST.isLoggedIn()) {
      var pushOn = !!(window.MWC_PUSH && MWC_PUSH.active());
      html += '<button type="button" class="row" data-go="/notifikasi"><span class="box tone-sys">' + U.ic('bell') + '</span>' +
        '<span class="grow"><b>Notifikasi</b><small>' + (pushOn ? 'Push aktif · atur jenis pemberitahuan' : 'Atur notifikasi postingan, kabar, dan kas') + '</small></span>' +
        U.ic('chevron', 'chev') + '</button>';
    }
    if (ST.pending) {
      html += '<button type="button" class="row" data-go="/kelola"><span class="box tone-lay">' + U.ic('idcard') + '</span>' +
        '<span class="grow"><b>' + ST.pending + ' pengajuan menunggu</b><small>Buka antrean verifikasi</small></span>' + U.ic('chevron', 'chev') + '</button>';
    }
    if (kk) {
      html += '<h3 class="sheet-h">Konsultasi agama</h3>' +
        '<button type="button" class="row" data-go="/konsultasi"><span class="box tone-lay">' + U.ic('chat') + '</span>' +
        '<span class="grow"><b>Tiket ' + U.esc(kk.nomor) + '</b><small>Buka percakapan dan balasan terbaru</small></span>' + U.ic('chevron', 'chev') + '</button>' +
        '<div class="pad" style="margin-top:8px"><button type="button" class="btn out block" data-act="cek-tiket">' +
        U.ic('bell') + 'Periksa balasan sekarang</button></div>';
    }
    html += '<h3 class="sheet-h">Agenda terdekat</h3>';
    html += ag.length ? '<div class="list flat">' + ag.map(function (a) { return UI.agenda(a); }).join('') + '</div>'
      : '<p class="sheet-text">Belum ada agenda mendatang.</p>';
    U.sheet('Pemberitahuan', html);
    var cek = document.querySelector('#sheet-body [data-act="cek-tiket"]');
    if (cek) cek.addEventListener('click', function () {
      if (window.MWC_KONSUL_NOTIF) window.MWC_KONSUL_NOTIF.check(true);
      U.toast('Memeriksa balasan tiket…');
    });
  }

  function render() {
    var state = ST.ktaState();
    var name = ST.displayName();
    var kas = kasInfo();
    var agenda = ST.agenda().filter(function (a) { return !U.isPast(a.tanggal); }).slice(0, 2);
    if (!agenda.length) agenda = ST.agenda().slice(0, 2);
    var news = ST.news().slice(0, 3);

    var body = '<div class="scroll" id="scroll">' +
      hero(state) +
      taskCard() +
      konsulCard() +
      '<div class="sec-head"><h2>Pintasan</h2><button type="button" class="link" data-act="all">Semua fitur</button></div>' +
      '<div class="grid4">' +
        UI.tile('idcard', 'KTA', 'kta', '/kta') +
        UI.tile('ambulance', 'Ambulans', 'dar', '/ambulans') +
        UI.tile('chat', 'Konsultasi', 'lay', '/konsultasi') +
        UI.tile('wallet', 'Zakat', 'lay', '/zakat') +
        UI.tile('calendar', 'Agenda', 'kabar', '/agenda') +
        UI.tile('news', 'Berita', 'kabar', '/berita') +
        UI.tile('mosque', 'Majelis', 'lay', '/majelis') +
        UI.tile('pin', 'Ranting', 'org', '/ranting') +
      '</div>' +
      FEED.latestBlock() +
      UI.sec('Agenda terdekat', 'Lihat semua', '/agenda') +
      (agenda.length ? '<div class="list">' + agenda.map(function (a) { return UI.agenda(a); }).join('') + '</div>'
        : UI.note('Belum ada agenda yang dijadwalkan.')) +
      UI.sec('Kabar terbaru', 'Semua kabar', '/berita') +
      (news.length ? '<div class="list">' + news.map(function (n) { return UI.news(n); }).join('') + '</div>'
        : UI.note('Kabar belum tersedia. Tarik ke bawah atau periksa koneksi.')) +
      (kas || ST.isLoggedIn() ? '<div class="sec-head"><h2>Kas Jam’iyyah</h2></div>' + kasBlock() : '') +
      '<div class="pad" style="margin-top:16px">' +
        '<button type="button" class="sambutan" data-go="/sambutan">' +
          '<img src="' + U.attr(U.img((ST.setting('sambutan') || {}).foto)) + '" alt="" onerror="this.style.display=\'none\'">' +
          '<span class="grow"><small>Sambutan Ketua</small><b>' + U.esc((ST.setting('sambutan') || {}).nama || 'Ketua Tanfidziyah') + '</b>' +
          '<em>' + U.esc(ST.setting('identitas', {}).slogan || 'Tradisi, Harmoni, Masa Depan') + '</em></span>' +
          U.ic('chevron', 'chev') + '</button>' +
      '</div>' +
      '<div class="ad-slot" data-ad-slot="beranda" aria-hidden="true"></div>' +
      '<div class="foot">MWCNU Pondok Aren · <button type="button" class="foot-link" data-act="update" aria-label="Periksa pembaruan aplikasi">v' + U.esc((window.MWC_APP || {}).version || '') + '</button></div>' +
      '<div style="height:16px"></div></div>';

    return R.bar({
      eyebrow: name ? 'Assalamualaikum' : ST.greet(),
      title: name || 'MWCNU Pondok Aren',
      actions: '<button type="button" class="iconbtn" data-act="notif" aria-label="Pemberitahuan">' + U.ic('bell') +
        (ST.pending ? '<i class="dot"></i>' : '') + '</button>'
    }) + body;
  }

  function mount(el) {
    var all = el.querySelector('[data-act="all"]');
    if (all) all.addEventListener('click', allFeaturesSheet);
    var notif = el.querySelector('[data-act="notif"]');
    if (notif) notif.addEventListener('click', notifSheet);
    var wa = el.querySelector('[data-act="wa"]');
    if (wa) wa.addEventListener('click', function () {
      U.openExternal(U.waSekretariat('Assalamualaikum, saya ingin menanyakan status pengajuan kartu anggota saya di MWCNU Pondok Aren.'));
    });

    FEED.mount(el);

    el.addEventListener('click', function (e) {
      if (e.target.closest('[data-act="update"]')) {
        if (window.MWC_UPDATE) MWC_UPDATE.check();
        return;
      }
      var bell = e.target.closest('[data-act="kas-remind"]');
      if (!bell) return;
      e.preventDefault();
      if (!window.MWC_KAS_REMIND) return;
      MWC_KAS_REMIND.toggle().then(function (aktif) {
        U.toast(aktif ? 'Pengingat kas bulanan aktif.' : 'Pengingat kas dimatikan.');
        R.rerender();
      });
    });
  }

  function unmount() {
    FEED.unmount();
  }

  R.route('/beranda', { tab: 'beranda', title: 'Beranda', render: render, mount: mount, unmount: unmount });
})();
