/* Layar Layanan: ambulans, konsultasi, zakat, majelis, kontak, dan formulir. */
(function () {
  'use strict';

  function layananMap(tautan) {
    var t = String(tautan || '');
    if (t.indexOf('ambulans') > -1) return '/ambulans';
    if (t.indexOf('zis') > -1) return '/zakat';
    if (t.indexOf('majelis') > -1) return '/majelis';
    if (t.indexOf('konsultasi') > -1) return '/konsultasi';
    if (t.indexOf('kontak') > -1) return '/kontak';
    if (t.indexOf('kas') > -1) return '/kas';
    if (t.indexOf('tanya') > -1) return '/tanya';
    return '/layanan';
  }

  function iconFor(name) {
    var m = { ambulans: 'ambulance', zakat: 'wallet', majelis: 'mosque', konsultasi: 'chat', kontak: 'phone', kas: 'chart', tanya: 'qa', layanan: 'bell' };
    return m[String(name || '').toLowerCase()] || 'bell';
  }

  /* ------------------------------------------------------------------ utama */
  function render() {
    var list = ST.items('layanan').filter(function (x) { return x.tampil !== false; });
    var body = '<div class="scroll" id="scroll">' +
      '<section class="emergency">' +
        '<div class="top"><span class="box">' + U.ic('ambulance') + '</span>' +
          '<span class="grow"><b>Ambulans 24 jam</b><small>Gratis untuk warga NU Pondok Aren</small></span></div>' +
        '<div class="acts">' +
          '<button type="button" class="btn danger" data-act="call">' + U.ic('phone') + 'Telepon</button>' +
          '<button type="button" class="btn out" data-act="wa-amb">' + U.ic('chat') + 'WhatsApp</button>' +
        '</div></section>' +
      UI.sec('Layanan cepat') +
      '<div class="grid3">' +
        UI.tile('chat', 'Konsultasi', 'lay', '/konsultasi') +
        UI.tile('wallet', 'Zakat & Infaq', 'lay', '/zakat') +
        UI.tile('mosque', 'Majelis Taklim', 'lay', '/majelis') +
        UI.tile('mic', 'Undang Ustadz', 'lay', '/undang') +
        UI.tile('clipboard', 'Daftar Majelis', 'lay', '/majelis') +
        UI.tile('chart', 'Laporan Kas', 'lay', '/kas') +
        UI.tile('qa', 'Tanya Jawab', 'lay', '/tanya') +
        UI.tile('phone', 'Kontak', 'lay', '/kontak') +
        UI.tile('ambulance', 'Ambulans', 'dar', '/ambulans') +
      '</div>' +
      UI.sec('Semua layanan', list.length + ' layanan') +
      (list.length ? '<div class="list">' + list.map(function (x) {
        return UI.row({
          icon: iconFor(x.ikon || x.judul),
          title: x.judul || '',
          sub: x.deskripsi || '',
          tone: /ambulans/i.test(x.judul || '') ? 'dar' : 'lay',
          path: layananMap(x.tautan)
        });
      }).join('') + '</div>' : UI.note('Daftar layanan belum tersedia.')) +
      UI.note('Formulir layanan mengirim pesan lewat <b>WhatsApp sekretariat</b>. Data tidak disimpan di aplikasi, sama seperti di situs web.') +
      '<div style="height:16px"></div></div>';

    return R.bar({
      title: 'Layanan',
      eyebrow: 'Pelayanan warga Pondok Aren',
      actions: '<button type="button" class="iconbtn" data-go="/kontak" aria-label="Kontak">' + U.ic('phone') + '</button>'
    }) + body;
  }

  function mount(el) {
    var c = U.contact();
    el.addEventListener('click', function (e) {
      if (e.target.closest('[data-act="call"]')) U.openExternal('tel:+' + String(c.wa || '').replace(/\D/g, ''));
      if (e.target.closest('[data-act="wa-amb"]')) {
        U.openExternal(U.waSekretariat('Assalamualaikum, saya membutuhkan layanan ambulans MWCNU Pondok Aren.\n\nNama:\nLokasi penjemputan:\nKondisi:\nNomor HP:'));
      }
    });
  }

  /* --------------------------------------------------------------- ambulans */
  function ambulans() {
    var c = U.contact();
    var html = '<div class="scroll" id="scroll">' +
      '<div class="emergency big">' +
        '<div class="top"><span class="box">' + U.ic('ambulance') + '</span>' +
          '<span class="grow"><b>Ambulans gratis 24 jam</b><small>Untuk warga NU Pondok Aren</small></span></div>' +
        '<p class="em-text">Hubungi langsung lewat tombol di bawah, tanpa perlu mengisi formulir. Untuk kondisi sangat mendesak, telepon lebih dahulu.</p>' +
        '<div class="acts">' +
          '<button type="button" class="btn danger" data-act="call">' + U.ic('phone') + 'Telepon</button>' +
          '<button type="button" class="btn out" data-act="wa">' + U.ic('chat') + 'WhatsApp</button>' +
        '</div></div>' +
      UI.sec('Formulir permintaan') +
      '<form class="form pad-x" id="amb-form" novalidate>' +
        '<label class="fld"><span>Nama pelapor *</span><input name="nama" required autocomplete="name" placeholder="Nama lengkap"></label>' +
        '<label class="fld"><span>Nomor HP *</span><input name="hp" type="tel" inputmode="tel" required autocomplete="tel" placeholder="08xxxxxxxxxx"></label>' +
        '<label class="fld"><span>Lokasi penjemputan *</span><textarea name="lokasi" rows="2" required placeholder="Alamat lengkap dan patokan"></textarea></label>' +
        '<label class="fld"><span>Kondisi / kebutuhan</span><textarea name="kondisi" rows="2" placeholder="Misalnya: pasien lansia, perlu oksigen"></textarea></label>' +
        '<p class="form-msg" id="amb-msg" role="status"></p>' +
        '<button type="submit" class="btn block">' + U.ic('chat') + 'Kirim lewat WhatsApp</button>' +
      '</form>' +
      UI.note('Pesan hanya berisi data yang Anda tulis dan dikirim ke WhatsApp sekretariat. Aplikasi tidak menyimpan data pasien.') +
      '<div style="height:20px"></div></div>';
    return R.bar({ back: true, title: 'Ambulans', eyebrow: 'Layanan darurat' }) + html;
  }

  function ambulansMount(el) {
    var c = U.contact();
    el.addEventListener('click', function (e) {
      if (e.target.closest('[data-act="call"]')) U.openExternal('tel:+' + String(c.wa || '').replace(/\D/g, ''));
      if (e.target.closest('[data-act="wa"]')) {
        U.openExternal(U.waSekretariat('Assalamualaikum, saya membutuhkan ambulans MWCNU Pondok Aren. Mohon dibantu.'));
      }
    });
    var f = el.querySelector('#amb-form');
    if (!f) return;
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var g = function (n) { return (f.querySelector('[name=' + n + ']').value || '').trim(); };
      var msg = el.querySelector('#amb-msg');
      if (!g('nama') || !g('hp') || !g('lokasi')) {
        msg.textContent = 'Nama, nomor HP, dan lokasi penjemputan wajib diisi.';
        msg.className = 'form-msg bad';
        return;
      }
      var t = 'Assalamualaikum, saya meminta layanan ambulans MWCNU Pondok Aren.\n\n' +
        'Nama: ' + g('nama') + '\nNo. HP: ' + g('hp') + '\nLokasi: ' + g('lokasi') +
        (g('kondisi') ? '\nKondisi: ' + g('kondisi') : '') + '\n\nMohon segera dihubungi. Terima kasih.';
      msg.textContent = 'Membuka WhatsApp…';
      msg.className = 'form-msg';
      U.openExternal(U.waSekretariat(t));
    });
  }

  /* -------------------------------------------------------------- konsultasi */
  function konsultasi() {
    var html = '<div class="scroll" id="scroll">' +
      '<div class="guest">' +
        '<div class="box">' + U.ic('chat') + '</div>' +
        '<h3>Konsultasi agama</h3>' +
        '<p>Tanyakan persoalan ibadah, keluarga, waris, muamalah, atau amaliyah NU. Pertanyaan Anda dibaca oleh ustadz yang berkompeten.</p>' +
      '</div>' +
      UI.sec('Topik yang tersedia') +
      '<div class="grid3">' +
        ['Ibadah', 'Akidah', 'Akhlak', 'Muamalah', 'Keluarga', 'Waris', 'Amaliyah NU', 'Lainnya', 'Cek tiket'].map(function (t, i) {
          return '<button type="button" class="tile tone-lay" data-act="topik" data-topik="' + U.attr(t) + '">' +
            '<span class="box">' + U.ic(i === 8 ? 'ticket' : 'qa') + '</span><span>' + U.esc(t) + '</span></button>';
        }).join('') +
      '</div>' +
      UI.note('<b>Sistem tiket konsultasi sedang disiapkan untuk aplikasi.</b> Sementara ini pertanyaan diteruskan ke sekretariat melalui WhatsApp. ' +
        'Jangan kirim data pribadi yang sensitif di kolom pertanyaan.') +
      '<div class="pad" style="margin-top:14px"><button type="button" class="btn block" data-act="wa">' + U.ic('chat') + 'Tanya lewat WhatsApp</button></div>' +
      '<div style="height:20px"></div></div>';
    return R.bar({ back: true, title: 'Konsultasi Agama', eyebrow: 'Tanya jawab keagamaan' }) + html;
  }

  function konsultasiMount(el) {
    el.addEventListener('click', function (e) {
      var topik = e.target.closest('[data-act="topik"]');
      if (topik) {
        var t = topik.getAttribute('data-topik');
        if (t === 'Cek tiket') {
          U.sheet('Cek status tiket', '<p class="sheet-text">Sistem tiket konsultasi belum tersedia di aplikasi. Simpan nomor tiket dan kode akses Anda, lalu hubungi sekretariat untuk menanyakan status.</p>' +
            '<div class="sheet-actions"><button class="btn out" data-sheet-close>Tutup</button>' +
            '<button class="btn" data-act="wa-tiket">Hubungi sekretariat</button></div>');
          return;
        }
        U.openExternal(U.waSekretariat('Assalamualaikum, saya ingin berkonsultasi tentang topik ' + t + '.\n\nPertanyaan saya:'));
        return;
      }
      if (e.target.closest('[data-act="wa"]')) {
        U.openExternal(U.waSekretariat('Assalamualaikum, saya ingin berkonsultasi tentang persoalan agama.\n\nPertanyaan saya:'));
      }
      if (e.target.closest('[data-act="wa-tiket"]')) {
        U.openExternal(U.waSekretariat('Assalamualaikum, saya ingin menanyakan status tiket konsultasi saya di MWCNU Pondok Aren.'));
      }
    });
  }

  /* ------------------------------------------------------------------- zakat */
  var Z = { tab: 'penghasilan' };

  function goldPrice() {
    var z = ST.setting('zakat') || {};
    return Number(z.harga_emas) || 2574000;
  }

  function zakatForm() {
    var gp = goldPrice();
    return '<div class="seg zseg" role="tablist">' +
        ['penghasilan', 'maal', 'dagang', 'fitrah'].map(function (t) {
          return '<button type="button" role="tab" data-ztab="' + t + '" aria-selected="' + (Z.tab === t) + '">' +
            ({ penghasilan: 'Penghasilan', maal: 'Maal', dagang: 'Dagang', fitrah: 'Fitrah' })[t] + '</button>';
        }).join('') + '</div>' +
      '<div class="zakat-pane" data-zpane="penghasilan"' + (Z.tab === 'penghasilan' ? '' : ' hidden') + '>' +
        '<label class="fld"><span>Penghasilan per bulan</span><input id="z-gaji" inputmode="numeric" placeholder="0"></label>' +
        '<label class="fld"><span>Penghasilan tambahan</span><input id="z-tambah" inputmode="numeric" placeholder="0"></label>' +
        '<label class="fld"><span>Cicilan / utang per bulan</span><input id="z-cicil" inputmode="numeric" placeholder="0"></label>' +
      '</div>' +
      '<div class="zakat-pane" data-zpane="maal"' + (Z.tab === 'maal' ? '' : ' hidden') + '>' +
        '<label class="fld"><span>Tabungan / deposito</span><input id="z-tab" inputmode="numeric" placeholder="0"></label>' +
        '<label class="fld"><span>Emas simpanan (gram)</span><input id="z-emas" inputmode="decimal" placeholder="0"></label>' +
        '<label class="fld"><span>Investasi & surat berharga</span><input id="z-inv" inputmode="numeric" placeholder="0"></label>' +
        '<label class="fld"><span>Piutang lancar</span><input id="z-piut" inputmode="numeric" placeholder="0"></label>' +
        '<label class="fld"><span>Utang jatuh tempo</span><input id="z-utang" inputmode="numeric" placeholder="0"></label>' +
      '</div>' +
      '<div class="zakat-pane" data-zpane="dagang"' + (Z.tab === 'dagang' ? '' : ' hidden') + '>' +
        '<label class="fld"><span>Modal usaha berputar</span><input id="z-modal" inputmode="numeric" placeholder="0"></label>' +
        '<label class="fld"><span>Keuntungan usaha</span><input id="z-untung" inputmode="numeric" placeholder="0"></label>' +
        '<label class="fld"><span>Piutang lancar</span><input id="z-dpiut" inputmode="numeric" placeholder="0"></label>' +
        '<label class="fld"><span>Utang jatuh tempo</span><input id="z-dutang" inputmode="numeric" placeholder="0"></label>' +
      '</div>' +
      '<div class="zakat-pane" data-zpane="fitrah"' + (Z.tab === 'fitrah' ? '' : ' hidden') + '>' +
        '<label class="fld"><span>Jumlah jiwa</span><input id="z-jiwa" inputmode="numeric" placeholder="0"></label>' +
        '<label class="fld"><span>Harga beras per kg</span><input id="z-beras" inputmode="numeric" placeholder="15000"></label>' +
      '</div>' +
      '<div class="zakat-result" id="z-result"></div>' +
      '<p class="fine">Nisab emas 85 gram. Harga acuan: ' + U.rupiah(gp) + ' per gram (' +
        U.esc((ST.setting('zakat') || {}).acuan || 'CMS MWCNU') + '). Hasil kalkulator adalah perkiraan, bukan ketetapan syar’i.</p>';
  }

  function numVal(id) {
    var el = document.getElementById(id);
    if (!el) return 0;
    var v = String(el.value || '').replace(/[^\d,.-]/g, '').replace(/\./g, '').replace(',', '.');
    return Number(v) || 0;
  }

  function zakatCalc() {
    var gp = goldPrice();
    var nisab = gp * 85;
    var total = 0, wajib = false, zakat = 0, label = '', lines = [], extra = '';
    if (Z.tab === 'penghasilan') {
      var gaji = numVal('z-gaji'), tambah = numVal('z-tambah'), cicil = numVal('z-cicil');
      total = Math.max(gaji + tambah - cicil, 0);
      var nb = nisab / 12;
      wajib = total >= nb && total > 0;
      zakat = wajib ? total * 0.025 : 0;
      label = 'Zakat Penghasilan';
      lines = [['Penghasilan bersih', total], ['Nisab per bulan', nb]];
      extra = ' per bulan';
    } else if (Z.tab === 'maal') {
      var tab = numVal('z-tab'), gram = numVal('z-emas'), inv = numVal('z-inv'), piut = numVal('z-piut'), utang = numVal('z-utang');
      total = Math.max(tab + gram * gp + inv + piut - utang, 0);
      wajib = total >= nisab && total > 0;
      zakat = wajib ? total * 0.025 : 0;
      label = 'Zakat Maal';
      lines = [['Total harta bersih', total], ['Nisab (85 g emas)', nisab]];
    } else if (Z.tab === 'dagang') {
      var modal = numVal('z-modal'), untung = numVal('z-untung'), dpiut = numVal('z-dpiut'), dutang = numVal('z-dutang');
      total = Math.max(modal + untung + dpiut - dutang, 0);
      wajib = total >= nisab && total > 0;
      zakat = wajib ? total * 0.025 : 0;
      label = 'Zakat Perdagangan';
      lines = [['Harta dagang bersih', total], ['Nisab (85 g emas)', nisab]];
    } else {
      var jiwa = Math.max(Math.floor(numVal('z-jiwa')), 0), beras = numVal('z-beras');
      var kg = jiwa * 2.5;
      zakat = kg * beras;
      wajib = jiwa > 0 && beras > 0;
      total = zakat;
      label = 'Zakat Fitrah';
      lines = [['Beras', kg + ' kg'], ['Harga beras', beras]];
    }

    var status = Z.tab === 'fitrah'
      ? (wajib ? 'Siap ditunaikan' : 'Isi jumlah jiwa dan harga beras')
      : (total <= 0 ? 'Isi harta Anda' : wajib ? 'Mencapai nisab' : 'Belum mencapai nisab');

    return '<div class="zr-head"><span>' + U.esc(label) + '</span><b class="' + (wajib ? 'ok' : '') + '">' + U.esc(status) + '</b></div>' +
      lines.map(function (l) {
        return '<div class="zr-row"><span>' + U.esc(l[0]) + '</span><b>' + (typeof l[1] === 'number' ? U.rupiah(l[1]) : U.esc(l[1])) + '</b></div>';
      }).join('') +
      '<div class="zr-total"><span>Zakat yang perlu dibayar</span><b>' + U.rupiah(zakat) + extra + '</b></div>';
  }

  function paintZakat() {
    var r = document.getElementById('z-result');
    if (r) r.innerHTML = zakatCalc();
  }

  function zakatScreen() {
    var pay = ST.setting('pay') || {};
    var banks = Array.isArray(pay.banks) ? pay.banks : [];
    var html = '<div class="scroll" id="scroll">' +
      '<div class="zakat-intro"><span class="box">' + U.ic('calculator') + '</span>' +
        '<div><b>Hitung zakat Anda</b><p>Masukkan angka tanpa titik. Hasil dihitung otomatis mengikuti nisab emas.</p></div></div>' +
      '<div class="pad-x">' + zakatForm() + '</div>' +
      UI.sec('Cara menunaikan') +
      (banks.length ? '<div class="list">' + banks.map(function (b) {
        return '<div class="bank"><span class="grow"><small>' + U.esc(b.bank || 'Bank') + '</small>' +
          '<b class="mono">' + U.esc(b.norek || '') + '</b><em>a.n. ' + U.esc(b.an || '') + '</em></span>' +
          '<button type="button" class="btn sm out" data-copy="' + U.attr(b.norek || '') + '">Salin</button></div>';
      }).join('') + '</div>' : UI.note('Nomor rekening resmi belum diisi di CMS. Minta lewat WhatsApp sekretariat.')) +
      (pay.qris ? '<div class="pad" style="margin-top:10px"><button type="button" class="btn out block" data-act="qris">' + U.ic('qr') + 'Lihat QRIS resmi</button></div>' : '') +
      '<div class="pad" style="margin-top:10px"><button type="button" class="btn block" data-act="bayar">' + U.ic('chat') + 'Konfirmasi setoran</button></div>' +
      UI.note('Setelah transfer, kirim bukti melalui WhatsApp. Cantumkan jenis zakat, nominal, dan nama penuna.') +
      '<div style="height:20px"></div></div>';
    return R.bar({ back: true, title: 'Zakat & Infaq', eyebrow: 'UPZ MWCNU Pondok Aren' }) + html;
  }

  function zakatMount(el) {
    var pay = ST.setting('pay') || {};
    paintZakat();
    el.addEventListener('click', function (e) {
      var t = e.target.closest('[data-ztab]');
      if (t) {
        Z.tab = t.getAttribute('data-ztab');
        el.querySelectorAll('[data-ztab]').forEach(function (b) { b.setAttribute('aria-selected', String(b.getAttribute('data-ztab') === Z.tab)); });
        el.querySelectorAll('[data-zpane]').forEach(function (p) { p.hidden = p.getAttribute('data-zpane') !== Z.tab; });
        paintZakat();
        return;
      }
      var copy = e.target.closest('[data-copy]');
      if (copy) {
        var v = copy.getAttribute('data-copy');
        if (navigator.clipboard) navigator.clipboard.writeText(v).then(function () { U.toast('Nomor rekening disalin.'); });
        else U.toast(v);
        return;
      }
      if (e.target.closest('[data-act="qris"]') && pay.qris) {
        U.sheet('QRIS resmi', '<figure class="lightbox"><img src="' + U.attr(U.img(pay.qris)) + '" alt="QRIS MWCNU Pondok Aren"></figure>' +
          '<p class="sheet-text">Pastikan nama penerima <b>MWC NU PONDOK AREN</b> sebelum membayar.</p>');
        return;
      }
      if (e.target.closest('[data-act="bayar"]')) {
        var res = document.getElementById('z-result');
        var amount = res ? (res.querySelector('.zr-total b') || {}).textContent : '';
        U.openExternal(U.waSekretariat('Assalamualaikum, saya ingin menunaikan zakat melalui MWCNU Pondok Aren.\n\n' +
          'Jenis: ' + Z.tab + '\nNominal: ' + (amount || '(isi sendiri)') + '\nNama:\nNo. HP:\n\nBukti transfer saya lampirkan di chat ini.'));
      }
    });
    el.addEventListener('input', function (e) {
      if (e.target.closest('.zakat-pane')) paintZakat();
    });
  }

  /* ----------------------------------------------------------------- majelis */
  function majelisScreen() {
    var rows = ST.items('majelis');
    var html = '<div class="scroll" id="scroll">' +
      '<div class="note"><b>' + rows.length + ' majelis taklim</b> terdata. Jadwal dapat berubah; hubungi pengasuh untuk memastikan.</div>' +
      (rows.length ? '<div class="list">' + rows.map(function (m) {
        return '<div class="majelis"><b>' + U.esc(m.nama || '') + '</b>' +
          (m.asuh ? '<p>Pengasuh: ' + U.esc(m.asuh) + '</p>' : '') +
          '<p>' + U.esc([m.hari, m.jam].filter(Boolean).join(' · ')) + '</p>' +
          (m.tempat ? '<p>' + U.esc(m.tempat) + '</p>' : '') +
          '<div class="mrow">' +
            (m.ranting ? '<span class="chip">PRNU ' + U.esc(m.ranting) + '</span>' : '') +
            (m.hp ? '<button type="button" class="btn sm out" data-wa="' + U.attr(m.hp) + '">' + U.ic('chat') + 'Hubungi</button>' : '') +
          '</div></div>';
      }).join('') + '</div>' : U.empty('mosque', 'Data majelis belum tersedia')) +
      '<div class="pad" style="margin-top:14px"><button type="button" class="btn block" data-go="/undang">' + U.ic('mic') + 'Undang ustadz / penceramah</button></div>' +
      '<div style="height:20px"></div></div>';
    return R.bar({ back: true, title: 'Majelis Taklim', eyebrow: 'Pengajian rutin' }) + html;
  }

  function majelisMount(el) {
    el.addEventListener('click', function (e) {
      var b = e.target.closest('[data-wa]');
      if (!b) return;
      U.openExternal(U.wa(b.getAttribute('data-wa'), 'Assalamualaikum, saya ingin bertanya tentang jadwal majelis taklim.'));
    });
  }

  /* ----------------------------------------------------------------- undang */
  function undangScreen() {
    var html = '<div class="scroll" id="scroll">' +
      '<div class="guest small"><div class="box">' + U.ic('mic') + '</div>' +
        '<h3>Undang ustadz / penceramah</h3>' +
        '<p>Ajukan permintaan penceramah untuk pengajian, majelis, atau kegiatan ranting. Sekretariat akan meneruskan ke ustadz yang sesuai.</p></div>' +
      '<form class="form pad-x" id="und-form" novalidate>' +
        '<label class="fld"><span>Nama pemohon *</span><input name="nama" required autocomplete="name" placeholder="Nama lengkap"></label>' +
        '<label class="fld"><span>Nomor HP / WhatsApp *</span><input name="hp" type="tel" inputmode="tel" required autocomplete="tel" placeholder="08xxxxxxxxxx"></label>' +
        '<label class="fld"><span>Nama kegiatan *</span><input name="acara" required placeholder="Misalnya: Pengajian rutin PRNU"></label>' +
        '<label class="fld"><span>Tanggal</span><input name="tanggal" type="date"></label>' +
        '<label class="fld"><span>Waktu</span><input name="waktu" type="time"></label>' +
        '<label class="fld"><span>Tempat *</span><textarea name="tempat" rows="2" required placeholder="Alamat lengkap"></textarea></label>' +
        '<label class="fld"><span>Tema / topik</span><input name="tema" placeholder="Misalnya: Aswaja dan tantangan digital"></label>' +
        '<label class="fld"><span>Jumlah jamaah</span><input name="jumlah" inputmode="numeric" placeholder="Perkiraan hadirin"></label>' +
        '<p class="form-msg" id="und-msg" role="status"></p>' +
        '<button type="submit" class="btn block">' + U.ic('chat') + 'Kirim permintaan</button>' +
      '</form><div style="height:20px"></div></div>';
    return R.bar({ back: true, title: 'Undang Ustadz', eyebrow: 'Permintaan penceramah' }) + html;
  }

  function undangMount(el) {
    var f = el.querySelector('#und-form');
    if (!f) return;
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var g = function (n) { return (f.querySelector('[name=' + n + ']').value || '').trim(); };
      var msg = el.querySelector('#und-msg');
      if (!g('nama') || !g('hp') || !g('acara') || !g('tempat')) {
        msg.textContent = 'Nama, nomor HP, nama kegiatan, dan tempat wajib diisi.';
        msg.className = 'form-msg bad';
        return;
      }
      var t = 'Assalamualaikum, saya ingin mengundang ustadz/penceramah MWCNU Pondok Aren.\n\n' +
        'Nama pemohon: ' + g('nama') + '\nNo. HP: ' + g('hp') + '\nKegiatan: ' + g('acara') +
        '\nTanggal: ' + (g('tanggal') || '-') + '\nWaktu: ' + (g('waktu') || '-') +
        '\nTempat: ' + g('tempat') + '\nTema: ' + (g('tema') || '-') +
        '\nPerkiraan jamaah: ' + (g('jumlah') || '-') + '\n\nMohon dibantu. Terima kasih.';
      msg.textContent = 'Membuka WhatsApp…';
      msg.className = 'form-msg';
      U.openExternal(U.waSekretariat(t));
    });
  }

  /* ------------------------------------------------------------------ tanya */
  function tanyaScreen() {
    /* Semua isi dibangun saat render, bukan saat modul dimuat: konten dari
       server belum tentu selesai diambil ketika berkas ini dieksekusi. */
    function body() {
      return '<div class="scroll" id="scroll">' +
        '<label class="search">' + U.ic('search') + '<input id="qa-q" type="search" placeholder="Cari pertanyaan" aria-label="Cari tanya jawab"></label>' +
        '<div id="qa-list">' + qaList('') + '</div>' +
        UI.note('Belum menemukan jawaban? <button type="button" class="link inline" data-go="/konsultasi">Kirim pertanyaan</button> melalui layanan konsultasi.') +
        '<div style="height:20px"></div></div>';
    }

    /* Daftar dibaca ulang setiap kali, bukan disimpan saat modul dimuat —
       saat itu konten dari server belum tentu selesai diambil. */
    function qaList(q) {
      var rows = ST.items('tanya_jawab');
      var arr = rows.filter(function (r) {
        if (!q) return true;
        return ((r.q || '') + ' ' + (r.a || '') + ' ' + (r.k || '')).toLowerCase().indexOf(q.toLowerCase()) > -1;
      });
      if (!arr.length) {
        return rows.length
          ? U.empty('qa', 'Belum ada yang cocok', 'Coba kata kunci lain.')
          : U.empty('qa', 'Belum ada tanya jawab', 'Pertanyaan yang sudah dijawab akan tampil di sini.');
      }
      return '<div class="qa-list">' + arr.map(function (r, i) {
        return '<details class="qa"' + (i === 0 ? ' open' : '') + '>' +
          '<summary><span class="chip">' + U.esc(r.k || 'Umum') + '</span><b>' + U.esc(r.q || '') + '</b></summary>' +
          '<div class="prose">' + U.rich(r.a || '') + '</div></details>';
      }).join('') + '</div>';
    }

    function mount(el) {
      el.addEventListener('input', U.debounce(function (e) {
        if (e.target.id !== 'qa-q') return;
        el.querySelector('#qa-list').innerHTML = qaList(e.target.value);
      }, 160));
    }

    return { render: function () {
      return R.bar({ back: true, title: 'Tanya Jawab', eyebrow: 'Amaliyah dan ibadah' }) + body();
    }, mount: mount };
  }

  /* ------------------------------------------------------------------- kas */
  function kasScreen() {
    var arr = ST.news().filter(function (n) {
      return /(laporan\s+keuangan|laporan\s+kas|kas\s+jam|keuangan)/i.test((n.judul || '') + ' ' + (n.kategori || ''));
    });
    var html = '<div class="scroll" id="scroll">' +
      (arr.length ? '<div class="list">' + arr.map(function (n) {
        var m = String(n.isi || '').replace(/\s+/g, ' ').match(/saldo akhir[^.]{0,140}?Rp\s?([\d.]+)/i);
        return '<button type="button" class="cash big" data-go="/berita/' + encodeURIComponent(n.slug || '') + '">' + U.ic('chart') +
          '<span class="grow"><b>' + U.esc(n.judul || 'Laporan kas') + '</b>' +
          '<small>' + U.esc(U.fmtDate(n.tanggal)) + '</small></span>' +
          (m ? '<span class="amt">' + U.shortMoney(Number(m[1].replace(/\./g, ''))) + '</span>' : '') + '</button>';
      }).join('') + '</div>' : U.empty('chart', 'Laporan kas belum tersedia', 'Laporan keuangan akan tampil di sini setelah diterbitkan.')) +
      UI.note('Laporan kas diterbitkan berkala oleh sekretariat. Ketuk laporan untuk membaca rincian penerimaan dan pengeluaran.') +
      '<div style="height:20px"></div></div>';
    return R.bar({ back: true, title: 'Laporan Kas', eyebrow: 'Transparansi keuangan' }) + html;
  }

  /* ----------------------------------------------------------------- kontak */
  function kontakScreen() {
    var c = U.contact();
    var medsos = ST.setting('medsos') || {};
    var ident = ST.setting('identitas') || {};
    var socials = [
      ['instagram', 'Instagram', medsos.instagram],
      ['play', 'YouTube', medsos.youtube],
      ['chat', 'Facebook', medsos.facebook],
      ['video', 'TikTok', medsos.tiktok]
    ].filter(function (s) { return s[2]; });
    var html = '<div class="scroll" id="scroll">' +
      '<div class="contact-card">' +
        '<img src="assets/logo.png" alt="" width="52" height="52">' +
        '<div><b>MWCNU Pondok Aren</b><p>' + U.esc(ident.slogan || 'Tradisi, Harmoni, Masa Depan') + '</p></div>' +
      '</div>' +
      '<div class="list">' +
        (c.alamat ? '<div class="row static"><span class="box tone-org">' + U.ic('pin') + '</span><span class="grow"><b>Alamat sekretariat</b><small>' + U.esc(c.alamat) + '</small></span>' +
          '<button type="button" class="btn sm out" data-act="maps">Peta</button></div>' : '') +
        '<button type="button" class="row" data-act="wa"><span class="box tone-lay">' + U.ic('chat') + '</span><span class="grow"><b>WhatsApp</b><small>' + U.esc(c.waTampil || c.wa) + '</small></span>' + U.ic('chevron', 'chev') + '</button>' +
        '<button type="button" class="row" data-act="call"><span class="box tone-lay">' + U.ic('phone') + '</span><span class="grow"><b>Telepon</b><small>' + U.esc(c.waTampil || c.wa) + '</small></span>' + U.ic('chevron', 'chev') + '</button>' +
        (c.email ? '<button type="button" class="row" data-act="mail"><span class="box tone-sys">' + U.ic('mail') + '</span><span class="grow"><b>Email</b><small>' + U.esc(c.email) + '</small></span>' + U.ic('chevron', 'chev') + '</button>' : '') +
      '</div>' +
      (socials.length ? UI.sec('Media sosial') + '<div class="grid4">' + socials.map(function (s) {
        return '<button type="button" class="tile tone-org" data-act="sos" data-url="' + U.attr(s[2]) + '"><span class="box">' + U.ic(s[0]) + '</span><span>' + U.esc(s[1]) + '</span></button>';
      }).join('') + '</div>' : '') +
      UI.sec('Identitas organisasi') +
      UI.note((ident.sk1 ? U.esc(ident.sk1) + '<br>' : '') + (ident.sk2 ? U.esc(ident.sk2) + '<br>' : '') + (ident.sk3 ? U.esc(ident.sk3) : '')) +
      '<div style="height:20px"></div></div>';
    return R.bar({ back: true, title: 'Kontak', eyebrow: 'Sekretariat MWCNU' }) + html;
  }

  function kontakMount(el) {
    var c = U.contact();
    el.addEventListener('click', function (e) {
      if (e.target.closest('[data-act="wa"]')) U.openExternal(U.waSekretariat('Assalamualaikum, saya ingin bertanya kepada sekretariat MWCNU Pondok Aren.'));
      if (e.target.closest('[data-act="call"]')) U.openExternal('tel:+' + String(c.wa || '').replace(/\D/g, ''));
      if (e.target.closest('[data-act="mail"]')) U.openExternal('mailto:' + c.email);
      if (e.target.closest('[data-act="maps"]')) U.openExternal('https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(c.alamat || 'MWCNU Pondok Aren'));
      var s = e.target.closest('[data-act="sos"]');
      if (s) U.openExternal(s.getAttribute('data-url'));
    });
  }

  R.route('/layanan', { tab: 'layanan', title: 'Layanan', render: render, mount: mount });
  R.route('/ambulans', { title: 'Ambulans', tabs: false, render: ambulans, mount: ambulansMount });
  R.route('/konsultasi', { title: 'Konsultasi Agama', tabs: false, render: konsultasi, mount: konsultasiMount });
  R.route('/zakat', { title: 'Zakat & Infaq', tabs: false, render: zakatScreen, mount: zakatMount });
  R.route('/majelis', { title: 'Majelis Taklim', tabs: false, render: majelisScreen, mount: majelisMount });
  R.route('/undang', { title: 'Undang Ustadz', tabs: false, render: undangScreen, mount: undangMount });
  R.route('/kontak', { title: 'Kontak', tabs: false, render: kontakScreen, mount: kontakMount });
  R.route('/kas', { title: 'Laporan Kas', tabs: false, render: kasScreen });

  var qa = tanyaScreen();
  R.route('/tanya', { title: 'Tanya Jawab', tabs: false, render: qa.render, mount: qa.mount });
})();
