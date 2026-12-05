/* Mockup interaktif aplikasi MWCNU Pondok Aren.
   Tujuan: menilai susunan layar, hierarki, dan ikon sebelum menulis kode aplikasi.
   Tidak ada data nyata, tidak ada koneksi ke Supabase. */
(function () {
  'use strict';

  var ic = window.MWCICON;

  /* ---------------------------------------------------------------- data contoh */
  var USER = {
    nama: 'Ahmad Fauzi',
    inisial: 'AF',
    nia: 'MWC-04-26-000128-3',
    ranting: 'PRNU Pondok Betung',
    wadah: "Jama'ah"
  };

  var AGENDA = [
    { d: '12', m: 'DES', t: "Lailatul Ijtima' MWCNU", s: 'Masjid Al-Hidayah · Pondok Betung' },
    { d: '20', m: 'DES', t: 'Rapat Koordinasi PRNU', s: 'Kantor MWCNU · 19.30 WIB' }
  ];

  var NEWS = [
    { k: 'BERITA', t: "Lailatul Ijtima' diikuti 400 warga Nahdliyin se-Pondok Aren", m: '2 hari lalu' },
    { k: 'ORGANISASI', t: 'GP Ansor Pondok Aren salurkan bantuan untuk 60 keluarga', m: '4 hari lalu' }
  ];

  var QUEUE = [
    { id: 1, nama: 'Siti Aminah', inisial: 'SA', ranting: 'PRNU Jurangmangu Barat', waktu: '2 jam lalu', st: 'pending' },
    { id: 2, nama: 'Muhammad Ridwan', inisial: 'MR', ranting: 'PRNU Pondok Jaya', waktu: '5 jam lalu', st: 'pending' },
    { id: 3, nama: 'Nur Hidayah', inisial: 'NH', ranting: 'PRNU Pondok Kacang Timur', waktu: 'kemarin', st: 'pending' }
  ];

  var TABS = [
    { id: 'beranda', label: 'Beranda', icon: 'home' },
    { id: 'informasi', label: 'Informasi', icon: 'news' },
    { id: 'layanan', label: 'Layanan', icon: 'bell' },
    { id: 'kta', label: 'KTA', icon: 'idcard' },
    { id: 'kelola', label: 'Kelola', icon: 'bento', pengurus: true }
  ];

  /* -------------------------------------------------------------------- state */
  var S = {
    tab: 'beranda',
    kta: 'verified',     // verified | pending | guest
    pengurus: true,
    seg: 'kabar',        // kabar | organisasi
    chip: 'Semua',
    side: 'front',       // front | back
    flash: '',
    lastTab: ''
  };

  var app = document.getElementById('app');
  var tabbar = document.getElementById('tabbar');

  /* ---------------------------------------------------------------- komponen */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  function tile(icon, label, tone, go) {
    return '<button type="button" class="tile tone-' + tone + '" data-go="' + go + '">' +
      '<span class="box">' + ic(icon) + '</span><span>' + esc(label) + '</span></button>';
  }

  function row(icon, title, sub, tone, go) {
    return '<button type="button" class="row" data-go="' + (go || '') + '">' +
      '<span class="box tone-' + (tone || 'org') + '">' + ic(icon) + '</span>' +
      '<span><b>' + esc(title) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span>' +
      ic('chevron', 'chev') + '</button>';
  }

  function appbar(title, sub, action) {
    return '<header class="appbar">' +
      '<div class="appbar-title">' + (sub ? '<span class="eyebrow">' + esc(sub) + '</span>' : '') +
      '<h1>' + esc(title) + '</h1></div>' +
      (action || '') + '</header>';
  }

  function secHead(title, link) {
    return '<div class="sec-head"><h2>' + esc(title) + '</h2>' +
      (link ? '<button type="button" class="link">' + esc(link) + '</button>' : '') + '</div>';
  }

  /* ------------------------------------------------------------------ beranda */
  function screenBeranda() {
    var pending = QUEUE.filter(function (q) { return q.st === 'pending'; }).length;
    var task = S.pengurus && pending
      ? '<button type="button" class="task" data-go="kelola">' +
          '<span class="box">' + ic('idcard') + '</span>' +
          '<span><b>' + pending + ' pengajuan KTA menunggu</b><small>Verifikasi dari HP, tanpa membuka laptop.</small></span>' +
          ic('chevron', 'chev') + '</button>'
      : '';

    return appbar('Ahmad Fauzi', 'Assalamualaikum', '<button type="button" class="iconbtn" aria-label="Notifikasi">' + ic('bell') + '<i class="dot"></i></button>') +
      '<div class="scroll">' +
        '<section class="hero">' +
          '<div class="hero-row"><span class="chip dark">Terverifikasi</span>' +
            '<img class="hero-logo" src="../../assets/img/favicon.png" alt=""></div>' +
          '<p class="hero-nia mono">' + esc(USER.nia) + '</p>' +
          '<p class="hero-sub">Nomor Induk Anggota · ' + esc(USER.ranting) + '</p>' +
          '<div class="hero-actions">' +
            '<button type="button" class="btn light" data-go="kta">Buka kartu</button>' +
            '<button type="button" class="btn ghost" data-go="kta">QR verifikasi</button>' +
          '</div>' +
        '</section>' +
        task +
        secHead('Pintasan', 'Semua fitur') +
        '<div class="grid4">' +
          tile('idcard', 'KTA', 'kta', 'kta') +
          tile('ambulance', 'Ambulans', 'dar', 'layanan') +
          tile('chat', 'Konsultasi', 'lay', 'layanan') +
          tile('wallet', 'Zakat', 'lay', 'layanan') +
          tile('calendar', 'Agenda', 'kabar', 'informasi') +
          tile('news', 'Berita', 'kabar', 'informasi') +
          tile('mosque', 'Majelis', 'lay', 'layanan') +
          tile('pin', 'Ranting', 'org', 'informasi') +
        '</div>' +
        secHead('Agenda terdekat', 'Lihat semua') +
        '<div class="list">' + AGENDA.map(agendaRow).join('') + '</div>' +
        secHead('Kabar terbaru', 'Semua kabar') +
        '<div class="list">' + NEWS.map(newsRow).join('') + '</div>' +
        secHead('Kas Jam’iyyah') +
        '<div class="cash">' + ic('chart') +
          '<span><b>Laporan Januari–Maret 2026</b><small>Diperbarui 3 hari lalu</small></span>' +
          '<span class="amt">Rp 18,4 jt</span></div>' +
        '<div style="height:16px"></div>' +
      '</div>';
  }

  function agendaRow(a) {
    return '<button type="button" class="agenda" data-go="informasi">' +
      '<span class="date"><b>' + a.d + '</b><small>' + a.m + '</small></span>' +
      '<span><b>' + esc(a.t) + '</b><small>' + esc(a.s) + '</small></span></button>';
  }

  function newsRow(n) {
    return '<button type="button" class="news" data-go="informasi">' +
      '<span class="thumb"></span>' +
      '<span><span class="kicker">' + esc(n.k) + '</span>' +
      '<b>' + esc(n.t) + '</b><small>' + esc(n.m) + '</small></span></button>';
  }

  /* ---------------------------------------------------------------- informasi */
  function screenInformasi() {
    var seg = '<div class="seg" role="tablist" aria-label="Jenis informasi">' +
      '<button type="button" role="tab" data-seg="kabar" aria-selected="' + (S.seg === 'kabar') + '">Kabar</button>' +
      '<button type="button" role="tab" data-seg="organisasi" aria-selected="' + (S.seg === 'organisasi') + '">Organisasi</button>' +
      '</div>';

    var body = S.seg === 'kabar' ? kabarBody() : organisasiBody();

    return appbar('Informasi', 'Kabar & profil organisasi',
        '<button type="button" class="iconbtn" aria-label="Cari">' + ic('search') + '</button>') +
      '<div class="scroll">' + seg + body + '<div style="height:16px"></div></div>';
  }

  function kabarBody() {
    var chips = ['Semua', 'Berita', 'Agenda', 'Galeri', 'Video'];
    return '<label class="search">' + ic('search') +
        '<input type="search" placeholder="Cari berita, agenda, kegiatan" aria-label="Cari informasi"></label>' +
      '<div class="chipbar">' + chips.map(function (c) {
        return '<button type="button" class="fchip" data-chip="' + c + '" aria-pressed="' + (S.chip === c) + '">' + c + '</button>';
      }).join('') + '</div>' +
      '<button type="button" class="featured" data-go="informasi">' +
        '<span class="cover"></span>' +
        '<span class="body"><span class="kicker">Berita pilihan</span>' +
        '<b>MWCNU Pondok Aren gelar Lailatul Ijtima’ dan pengajian akbar</b>' +
        '<small>12 November 2026 · 3 menit baca</small></span></button>' +
      '<div class="sec-head"><h2>Kabar lainnya</h2></div>' +
      '<div class="list">' +
        '<button type="button" class="news"><span class="thumb g2"></span><span><span class="kicker">AGENDA</span><b>Haul dan doa bersama di Pondok Betung</b><small>18 November 2026</small></span></button>' +
        '<button type="button" class="news"><span class="thumb"></span><span><span class="kicker">GALERI</span><b>60 foto kegiatan Halal Bi Halal 1447 H</b><small>24 foto baru</small></span></button>' +
        '<button type="button" class="news"><span class="thumb"></span><span><span class="kicker">VIDEO</span><b>Kajian Aswaja: peran NU di tingkat kecamatan</b><small>TVNU Pondok Aren</small></span></button>' +
      '</div>' +
      '<div class="sec-head"><h2>Agenda mendatang</h2></div>' +
      '<div class="list">' + AGENDA.map(agendaRow).join('') + '</div>';
  }

  function organisasiBody() {
    var items = [
      ['speech', 'Sambutan Ketua'], ['book', 'Sejarah'], ['compass', 'Visi & Misi'],
      ['users', 'Struktur Pengurus'], ['sitemap', 'Struktur Organisasi'], ['sprout', 'Program Khidmat'],
      ['network', 'Badan Otonom'], ['pin', 'Direktori Ranting']
    ];
    return '<div class="grid3">' + items.map(function (it) {
        return tile(it[0], it[1], 'org', 'informasi');
      }).join('') + '</div>' +
      '<div class="note"><b>11 PRNU</b> di Kecamatan Pondok Aren, 5 badan otonom, dan satu program khidmat per bidang. ' +
      'Semua isi mengikuti data CMS — tidak perlu rilis ulang aplikasi.</div>' +
      '<div class="list">' +
        row('users', 'Susunan pengurus 2025–2030', 'Rois Syuriyah, Tanfidziyah, dan lembaga', 'org', 'informasi') +
        row('network', 'GP Ansor · Fatayat · IPNU · IPPNU', 'Profil dan kegiatan badan otonom', 'org', 'informasi') +
      '</div>';
  }

  /* ------------------------------------------------------------------ layanan */
  function screenLayanan() {
    return appbar('Layanan', 'Pelayanan warga Pondok Aren',
        '<button type="button" class="iconbtn" aria-label="Semua layanan">' + ic('filter') + '</button>') +
      '<div class="scroll">' +
        '<section class="emergency">' +
          '<div class="top"><span class="box">' + ic('ambulance') + '</span>' +
            '<span><b>Ambulans 24 jam</b><small>Gratis untuk warga NU Pondok Aren</small></span></div>' +
          '<div class="acts">' +
            '<button type="button" class="btn danger">' + ic('phone') + 'Telepon</button>' +
            '<button type="button" class="btn out">' + ic('chat') + 'WhatsApp</button>' +
          '</div>' +
        '</section>' +
        secHead('Layanan cepat') +
        '<div class="grid3">' +
          tile('chat', 'Konsultasi', 'lay', 'layanan') +
          tile('wallet', 'Zakat & Infaq', 'lay', 'layanan') +
          tile('mosque', 'Majelis Taklim', 'lay', 'layanan') +
          tile('mic', 'Undang Ustadz', 'lay', 'layanan') +
          tile('clipboard', 'Daftar Majelis', 'lay', 'layanan') +
          tile('bell', 'Layanan Jam’iyyah', 'lay', 'layanan') +
          tile('chart', 'Laporan Kas', 'lay', 'layanan') +
          tile('phone', 'Kontak', 'lay', 'layanan') +
          tile('qa', 'Tanya Jawab', 'lay', 'layanan') +
        '</div>' +
        secHead('Semua layanan', '13 layanan') +
        '<div class="list">' +
          row('ticket', 'Cek status tiket konsultasi', 'Nomor tiket dan kode akses', 'lay') +
          row('ambulance', 'Riwayat permintaan ambulans', 'Menunggu petugas', 'dar') +
          row('calculator', 'Kalkulator zakat', 'Penghasilan, maal, dagang, fitrah', 'lay') +
        '</div>' +
        '<div class="note">Formulir layanan mengirim pesan lewat <b>WhatsApp sekretariat</b>. ' +
        'Data tidak disimpan di aplikasi, sama seperti di situs web.</div>' +
        '<div style="height:16px"></div>' +
      '</div>';
  }

  /* ---------------------------------------------------------------------- KTA */
  function screenKta() {
    if (S.kta === 'guest') return ktaGuest();

    var pending = S.kta === 'pending';
    var steps = pending
      ? ['Buat akun', 'Lengkapi data', 'Verifikasi']
      : ['Buat akun', 'Lengkapi data', 'Verifikasi'];

    var card = S.side === 'front' ? ktaFront(pending) : ktaBack(pending);

    var tools = pending
      ? '<div class="card-tools">' +
          '<button type="button" class="btn out" disabled>' + ic('filedown') + 'PDF</button>' +
          '<button type="button" class="btn out" disabled>' + ic('gallery') + 'Gambar</button>' +
          '<button type="button" class="btn out" disabled>' + ic('share') + 'Bagikan</button>' +
        '</div>'
      : '<div class="card-tools">' +
          '<button type="button" class="btn out">' + ic('filedown') + 'PDF</button>' +
          '<button type="button" class="btn out">' + ic('gallery') + 'Gambar</button>' +
          '<button type="button" class="btn out">' + ic('share') + 'Bagikan</button>' +
        '</div>';

    var statusBox = pending
      ? '<div class="pending-box"><b>Menunggu verifikasi pengurus.</b> Kartu baru sah dan QR diterbitkan setelah ' +
        'pengurus ranting atau sekretariat menyetujui. Nomor induk diterbitkan otomatis oleh sistem.</div>' +
        '<div class="pad" style="margin-top:12px"><button type="button" class="btn gold block">' +
        ic('chat') + 'Ajukan verifikasi lewat WhatsApp</button></div>'
      : '';

    return appbar('Kartu Anggota', 'Keanggotaan digital MWCNU',
        '<button type="button" class="iconbtn" aria-label="Bantuan">' + ic('qa') + '</button>') +
      '<div class="scroll">' +
        '<div class="kta-wrap">' +
          card +
          '<div class="side-toggle">' +
            '<button type="button" data-side="front" aria-pressed="' + (S.side === 'front') + '">Depan</button>' +
            '<button type="button" data-side="back" aria-pressed="' + (S.side === 'back') + '">Belakang</button>' +
          '</div>' +
          tools +
        '</div>' +
        statusBox +
        '<div class="steps">' +
          steps.map(function (s, i) {
            var cls = pending ? (i < 2 ? 'done' : 'now') : 'done';
            return '<div class="step ' + cls + '"><span class="dot">' + (cls === 'done' ? ic('check') : (i + 1)) + '</span><span>' + s + '</span></div>';
          }).join('') +
        '</div>' +
        secHead('Pengaturan akun') +
        '<div class="list">' +
          row('idcard', 'Profil Saya', 'Data diri dan keanggotaan', 'kta') +
          row('key', 'Keamanan Akun', 'Kata sandi dan email', 'sys') +
          row('shieldlock', 'Privasi Data', 'Perbaikan atau penghapusan data', 'sys') +
        '</div>' +
        '<div class="pad" style="margin-top:10px"><button type="button" class="btn out block">' + ic('lock') + 'Keluar</button></div>' +
        '<div style="height:16px"></div>' +
      '</div>';
  }

  function ktaFront(pending) {
    return '<div class="kta-card">' +
      (pending ? '<div class="watermark">BELUM TERVERIFIKASI</div>' : '') +
      '<div class="kta-head"><img src="../../assets/img/favicon.png" alt="">' +
        '<span class="kta-org">MWCNU<br>PONDOK AREN</span>' +
        '<span class="kta-tag">KARTU ANGGOTA</span></div>' +
      '<div class="kta-main">' +
        '<div class="kta-photo">' + esc(USER.inisial) + '</div>' +
        '<div class="kta-id">' +
          '<small>Nama</small><b>' + esc(USER.nama) + '</b>' +
          '<small style="margin-top:5px">Nomor Induk</small>' +
          '<b class="nia mono">' + (pending ? 'BELUM DITERBITKAN' : esc(USER.nia)) + '</b>' +
          '<span class="place">' + esc(USER.wadah) + ' · ' + esc(USER.ranting) + '</span>' +
        '</div>' +
        '<div class="kta-qr' + (pending ? ' locked' : '') + '">' + ic(pending ? 'lock' : 'qr') + '</div>' +
      '</div>' +
      '<div class="kta-foot"><span>Masa khidmat 2025–2030</span><span>mwcnupondokaren.or.id</span></div>' +
    '</div>';
  }

  function ktaBack(pending) {
    return '<div class="kta-card back">' +
      '<div class="kta-head"><img src="../../assets/img/favicon.png" alt="">' +
        '<span class="kta-org">MWCNU<br>PONDOK AREN</span>' +
        '<span class="kta-tag">KETENTUAN</span></div>' +
      '<div class="kta-back">' +
        '<p>Kartu ini adalah bukti keanggotaan Nahdlatul Ulama di lingkungan MWCNU Pondok Aren. ' +
        'Tunjukkan kartu atau QR verifikasi saat mengikuti kegiatan resmi jam’iyyah.</p>' +
        '<p style="margin-top:6px">Keabsahan kartu dapat diperiksa di halaman verifikasi publik tanpa perlu masuk.</p>' +
        '<div class="kta-sign">' +
          '<div class="sig">Ketua Tanfidziyah<br><b style="color:#F1F7F3;font-size:10px">H. Fathur Rahman</b></div>' +
          '<div class="stamp">STEMPEL<br>RESMI<br>MWCNU</div>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function ktaGuest() {
    return appbar('Kartu Anggota', 'Keanggotaan digital MWCNU',
        '<button type="button" class="iconbtn" aria-label="Bantuan">' + ic('qa') + '</button>') +
      '<div class="scroll">' +
        '<div class="guest">' +
          '<div class="box">' + ic('idcard') + '</div>' +
          '<h3>Masuk untuk membuka KTA</h3>' +
          '<p>Kartu anggota berisi data pribadi. Masuk atau buat akun untuk melihat kartu, mengunduh PDF, dan memantau verifikasi.</p>' +
          '<div class="acts">' +
            '<button type="button" class="btn block">' + ic('login') + 'Masuk</button>' +
            '<button type="button" class="btn out block">' + ic('userplus') + 'Buat akun</button>' +
          '</div>' +
        '</div>' +
        secHead('Yang Anda dapat') +
        '<div class="list">' +
          row('idcard', 'Kartu anggota resmi', 'PDF ukuran kartu dan A4 siap potong', 'kta') +
          row('qr', 'QR verifikasi', 'Diperiksa siapa pun lewat tautan publik', 'kta') +
          row('camera', 'Foto dari kamera', 'Unggah dan atur potongan foto', 'kta') +
          row('badge', 'Status verifikasi', 'Dipantau sampai disetujui pengurus', 'kta') +
        '</div>' +
        '<div style="height:16px"></div>' +
      '</div>';
  }

  /* ------------------------------------------------------------------- kelola */
  function screenKelola() {
    var pending = QUEUE.filter(function (q) { return q.st === 'pending'; });
    var flash = S.flash
      ? '<div class="flash">' + ic('check') + '<span>' + esc(S.flash) + '</span></div>'
      : '';

    var list = pending.length
      ? pending.map(function (q) {
          return '<div class="qcard">' +
            '<div class="qtop"><span class="avatar">' + esc(q.inisial) + '</span>' +
              '<span><b>' + esc(q.nama) + '</b><small>' + esc(q.ranting) + ' · ' + esc(q.waktu) + '</small></span>' +
              '<span class="chip warn">Menunggu</span></div>' +
            '<div class="qacts">' +
              '<button type="button" class="btn sm" data-approve="' + q.id + '">' + ic('check') + 'Setujui</button>' +
              '<button type="button" class="btn sm danger" data-reject="' + q.id + '">Tolak</button>' +
            '</div></div>';
        }).join('')
      : '<div class="note"><b>Tidak ada pengajuan menunggu.</b> Semua pengajuan KTA di wilayah Anda sudah diproses.</div>';

    return appbar('Kelola', 'Wilayah PRNU Anda',
        '<button type="button" class="iconbtn" aria-label="Riwayat">' + ic('clock') + '</button>') +
      '<div class="scroll">' +
        flash +
        '<div class="statrow">' +
          '<div class="stat gold"><b>' + pending.length + '</b><small>Menunggu</small></div>' +
          '<div class="stat"><b>128</b><small>Terverifikasi</small></div>' +
          '<div class="stat"><b>11</b><small>Ranting</small></div>' +
        '</div>' +
        secHead('Menunggu verifikasi') +
        '<div class="queue">' + list + '</div>' +
        '<div class="note" style="margin-top:16px"><b>Menulis berita, mengubah pengaturan situs, dan mengelola pengurus tetap di CMS web.</b> ' +
        'Aplikasi hanya untuk tugas lapangan: verifikasi KTA, cek data anggota, dan terbitkan nomor induk.</div>' +
        '<div class="pad"><button type="button" class="btn out block">' + ic('share') + 'Buka CMS di browser</button></div>' +
        '<div style="height:16px"></div>' +
      '</div>';
  }

  /* -------------------------------------------------------------------- render */
  function screen() {
    switch (S.tab) {
      case 'informasi': return screenInformasi();
      case 'layanan': return screenLayanan();
      case 'kta': return screenKta();
      case 'kelola': return screenKelola();
      default: return screenBeranda();
    }
  }

  function renderTabs() {
    var tabs = TABS.filter(function (t) { return !t.pengurus || S.pengurus; });
    if (S.tab === 'kelola' && !S.pengurus) S.tab = 'beranda';

    tabbar.innerHTML = tabs.map(function (t) {
      var on = S.tab === t.id;
      return '<button type="button" class="tab" role="tab" data-go="' + t.id + '" aria-selected="' + on + '"' +
        (on ? ' aria-current="page"' : '') + '>' +
        '<span class="glow">' + ic(t.icon) + '</span><span>' + t.label + '</span></button>';
    }).join('');
  }

  function render() {
    var changed = S.lastTab !== S.tab;
    app.innerHTML = screen();
    renderTabs();
    if (changed) {
      var sc = app.querySelector('.scroll');
      if (sc) sc.scrollTop = 0;
      S.lastTab = S.tab;
    }
    syncDemo();
  }

  function syncDemo() {
    var demo = document.getElementById('demo');
    if (!demo) return;
    [].forEach.call(demo.querySelectorAll('[data-kta]'), function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-kta') === S.kta));
    });
    [].forEach.call(demo.querySelectorAll('[data-role]'), function (b) {
      b.setAttribute('aria-pressed', String((b.getAttribute('data-role') === 'pengurus') === S.pengurus));
    });
  }

  /* -------------------------------------------------------------------- events */
  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-go],[data-seg],[data-chip],[data-side],[data-approve],[data-reject],[data-kta],[data-role]');
    if (!el) return;

    if (el.hasAttribute('data-kta')) {
      S.kta = el.getAttribute('data-kta');
      S.side = 'front';
      if (S.tab !== 'kta') S.tab = 'kta';
      return render();
    }
    if (el.hasAttribute('data-role')) {
      S.pengurus = el.getAttribute('data-role') === 'pengurus';
      return render();
    }
    if (el.hasAttribute('data-approve') || el.hasAttribute('data-reject')) {
      var id = Number(el.getAttribute('data-approve') || el.getAttribute('data-reject'));
      var q = QUEUE.filter(function (x) { return x.id === id; })[0];
      if (!q) return;
      if (el.hasAttribute('data-approve')) {
        q.st = 'approved';
        S.flash = q.nama + ' disetujui. Nomor induk diterbitkan otomatis oleh sistem.';
      } else {
        q.st = 'rejected';
        S.flash = q.nama + ' dikembalikan. Pengurus dapat memberi catatan lewat WhatsApp.';
      }
      return render();
    }
    if (el.hasAttribute('data-side')) {
      S.side = el.getAttribute('data-side');
      return render();
    }
    if (el.hasAttribute('data-seg')) {
      S.seg = el.getAttribute('data-seg');
      return render();
    }
    if (el.hasAttribute('data-chip')) {
      S.chip = el.getAttribute('data-chip');
      return render();
    }
    var go = el.getAttribute('data-go');
    if (go) {
      S.tab = go;
      S.flash = '';
      render();
    }
  });

  render();
})();
