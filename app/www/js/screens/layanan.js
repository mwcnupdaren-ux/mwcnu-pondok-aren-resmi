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

  /* ------------------------------------------------- pendaftaran layanan (server) */
  var CFG = window.MWC_APP || {};
  var FN = CFG.supabaseUrl ? String(CFG.supabaseUrl).replace(/\/+$/, '') + '/functions/v1/' : '';

  function acakRef() {
    return 'and-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
  }

  function bacaDaftar(r) {
    return r.json().catch(function () { return null; }).then(function (j) {
      if (r.status === 429) {
        var d = (j && j.details) || {};
        var t = Number(d.retry_after) || 60;
        return { err: 'Terlalu banyak permintaan dari perangkat ini. Tunggu sekitar ' + t + ' detik, lalu coba lagi.' };
      }
      if (!r.ok) return { err: (j && j.message) || 'Permintaan tidak dapat diproses. Coba lagi beberapa saat.' };
      return { ok: j && j.data ? j.data : j };
    });
  }

  function kirimPendaftaran(body) {
    if (!FN) return Promise.resolve({ err: 'Layanan pendaftaran belum tersambung. Periksa koneksi internet Anda.' });
    return fetch(FN + 'service-registration', {
      method: 'POST',
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json', apikey: CFG.supabaseKey || '' },
      body: JSON.stringify(body)
    }).then(bacaDaftar).catch(function () {
      return { err: 'Tidak dapat terhubung ke server. Periksa koneksi internet, atau gunakan tombol WhatsApp.' };
    });
  }

  function tombolSibuk(btn, on, teks) {
    if (!btn) return;
    if (on) {
      if (!btn.getAttribute('data-old')) btn.setAttribute('data-old', btn.innerHTML);
      btn.disabled = true;
      btn.innerHTML = '<span class="spin"></span>' + (teks || 'Memproses...');
    } else {
      btn.disabled = false;
      var old = btn.getAttribute('data-old');
      if (old) btn.innerHTML = old;
    }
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
        UI.tile('clipboard', 'Daftar Majelis', 'lay', '/daftar-majelis') +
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
      UI.note('Formulir layanan dapat disimpan ke sekretariat atau dikirim lewat WhatsApp. Data pribadi hanya diproses untuk menindaklanjuti permintaan Anda.') +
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
      if (e.target.closest('[data-act="call"]')) U.openExternal('tel:+' + String(c.telp || c.wa || '').replace(/\D/g, ''));
      if (e.target.closest('[data-act="wa-amb"]')) {
        U.openExternal(U.waSekretariat('Assalamualaikum, saya membutuhkan layanan ambulans MWCNU Pondok Aren.\n\nNama:\nLokasi penjemputan:\nKondisi:\nNomor HP:'));
      }
    });
  }

  /* --------------------------------------------------------------- ambulans */
  function ambulans() {
    var c = U.contact();
    var a = ST.setting('ambulans') || {};
    var telp = a.telp || a.telepon || c.telp || '';
    var telpTampil = a.telp_tampil || a.telepon_tampil || (a.telp || a.telepon || c.telpTampil || telp);
    var html = '<div class="scroll" id="scroll">' +
      '<div class="emergency big">' +
        '<div class="top"><span class="box">' + U.ic('ambulance') + '</span>' +
          '<span class="grow"><b>Ambulans gratis 24 jam</b><small>Untuk warga NU Pondok Aren</small></span></div>' +
        '<p class="em-text">Hubungi langsung lewat tombol di bawah, tanpa perlu mengisi formulir. Untuk kondisi sangat mendesak, telepon lebih dahulu.</p>' +
        '<div class="acts">' +
          '<button type="button" class="btn danger" data-act="call" data-telp="' + U.attr(telp) + '">' + U.ic('phone') + 'Telepon</button>' +
          '<button type="button" class="btn out" data-act="wa">' + U.ic('chat') + 'WhatsApp</button>' +
        '</div>' +
        '<p class="em-num">Telepon <b>' + U.esc(telpTampil) + '</b>' +
          (String(c.waTampil || c.wa) !== String(telpTampil) ? ' · WhatsApp <b>' + U.esc(c.waTampil || c.wa) + '</b>' : '') + '</p>' +
        '<p class="em-num">Darurat nasional: <button type="button" class="link inline" data-act="119">119</button></p>' +
      '</div>' +
      UI.sec('Formulir permintaan') +
      '<form class="form pad-x" id="amb-form" novalidate>' +
        '<label class="fld"><span>Nama pelapor *</span><input name="nama" required autocomplete="name" placeholder="Nama lengkap"></label>' +
        '<label class="fld"><span>Nomor HP *</span><input name="hp" type="tel" inputmode="tel" required autocomplete="tel" placeholder="08xxxxxxxxxx"></label>' +
        '<label class="fld"><span>Lokasi penjemputan *</span><textarea name="lokasi" rows="2" required placeholder="Alamat lengkap dan patokan"></textarea></label>' +
        '<label class="fld"><span>Kondisi / kebutuhan</span><textarea name="kondisi" rows="2" placeholder="Misalnya: pasien lansia, perlu oksigen"></textarea></label>' +
        '<label class="kx-chk"><input type="checkbox" name="setuju" required> <span>Saya setuju data permintaan ambulans ini disimpan dan diproses MWCNU Pondok Aren untuk menindaklanjuti permintaan.</span></label>' +
        '<div class="kx-trap" aria-hidden="true"><label>Biarkan kosong<input type="text" name="website" tabindex="-1" autocomplete="off"></label></div>' +
        '<p class="form-msg" id="amb-msg" role="status"></p>' +
        '<button type="submit" class="btn block">' + U.ic('check') + 'Simpan permintaan</button>' +
        '<button type="button" class="btn out block" data-wa-kirim>' + U.ic('chat') + 'Kirim lewat WhatsApp</button>' +
      '</form>' +
      UI.note('Permintaan yang Anda simpan tercatat di sekretariat MWCNU Pondok Aren untuk ditindaklanjuti petugas. Untuk kondisi mendesak, telepon atau WhatsApp langsung tetap diutamakan.') +
      '<div style="height:20px"></div></div>';
    return R.bar({ back: true, title: 'Ambulans', eyebrow: 'Layanan darurat' }) + html;
  }

  function ambulansMount(el) {
    el.addEventListener('click', function (e) {
      var call = e.target.closest('[data-act="call"]');
      if (call) {
        var num = String(call.getAttribute('data-telp') || '').replace(/\D/g, '');
        if (num) U.openExternal('tel:+' + num);
        return;
      }
      if (e.target.closest('[data-act="119"]')) { U.openExternal('tel:119'); return; }
      if (e.target.closest('[data-act="wa"]')) {
        U.openExternal(U.waSekretariat('Assalamualaikum, saya membutuhkan ambulans MWCNU Pondok Aren. Mohon dibantu.'));
      }
    });
    var f = el.querySelector('#amb-form');
    if (!f) return;
    var g = function (n) { var x = f.querySelector('[name=' + n + ']'); return x ? String(x.value || '').trim() : ''; };
    var msg = el.querySelector('#amb-msg');
    var setuju = f.querySelector('[name=setuju]');
    var hpValid = function () { return /^\+?[0-9]{8,15}$/.test(g('hp').replace(/[\s().-]/g, '')); };
    var lengkap = function () {
      if (!g('nama') || !g('hp') || !g('lokasi') || !(setuju && setuju.checked)) {
        msg.textContent = 'Nama, nomor HP, lokasi penjemputan wajib diisi dan persetujuan privasi dicentang.';
        msg.className = 'form-msg bad';
        return false;
      }
      if (!hpValid()) {
        msg.textContent = 'Nomor HP tidak valid. Contoh: 081234567890.';
        msg.className = 'form-msg bad';
        return false;
      }
      return true;
    };
    f.addEventListener('input', function () { f._cref = ''; });
    f.addEventListener('change', function () { f._cref = ''; });
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!lengkap()) return;
      var btn = f.querySelector('button[type=submit]');
      tombolSibuk(btn, true, 'Menyimpan...');
      msg.textContent = 'Menyimpan...';
      msg.className = 'form-msg';
      kirimPendaftaran({
        action: 'ambulans', nama: g('nama'), hp: g('hp'), lokasi: g('lokasi'), kondisi: g('kondisi'),
        sumber: 'android', persetujuan_privasi: true,
        website: (f.querySelector('[name=website]') || {}).value || '',
        client_ref: f._cref || (f._cref = acakRef())
      }).then(function (res) {
        tombolSibuk(btn, false);
        if (res.err) { msg.textContent = res.err; msg.className = 'form-msg bad'; return; }
        f._cref = '';
        msg.textContent = (res.ok && res.ok.duplikat) ? 'Permintaan ini sudah tercatat sebelumnya. Petugas akan menindaklanjuti.' : 'Tersimpan. Petugas akan menindaklanjuti permintaan Anda.';
        msg.className = 'form-msg';
      });
    });
    var waBtn = f.querySelector('[data-wa-kirim]');
    if (waBtn) waBtn.addEventListener('click', function () {
      if (!lengkap()) return;
      var t = 'Assalamualaikum, saya meminta layanan ambulans MWCNU Pondok Aren.\n\n' +
        'Nama: ' + g('nama') + '\nNo. HP: ' + g('hp') + '\nLokasi: ' + g('lokasi') +
        (g('kondisi') ? '\nKondisi: ' + g('kondisi') : '') + '\n\nMohon segera dihubungi. Terima kasih.';
      msg.textContent = 'Membuka WhatsApp…';
      msg.className = 'form-msg';
      U.openExternal(U.waSekretariat(t));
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
      '<div class="pad" style="margin-top:14px;display:flex;flex-direction:column;gap:8px">' +
        '<button type="button" class="btn block" data-go="/undang">' + U.ic('mic') + 'Undang ustadz / penceramah</button>' +
        '<button type="button" class="btn out block" data-go="/daftar-majelis">' + U.ic('clipboard') + 'Daftarkan majelis Anda</button>' +
      '</div>' +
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

  /* ----------------------------------------------------------------- daftar majelis */
  function majelisRantingField() {
    var rows = ST.items('ranting');
    if (!rows.length) return '<input name="ranting" required placeholder="Kelurahan / ranting">';
    return '<select name="ranting" required><option value="">Pilih ranting / kelurahan</option>' +
      rows.map(function (r) {
        var k = r.kelurahan || r.nama || '';
        return k ? '<option value="' + U.attr(k) + '">PRNU ' + U.esc(k) + '</option>' : '';
      }).join('') + '</select>';
  }

  function daftarMajelisScreen() {
    var p = ST.profile || {};
    var html = '<div class="scroll" id="scroll">' +
      '<div class="guest small"><div class="box">' + U.ic('clipboard') + '</div>' +
        '<h3>Daftarkan majelis taklim</h3>' +
        '<p>Pengasuh atau pengurus ranting dapat mendaftarkan majelis agar tercatat di MWCNU Pondok Aren. ' +
        'Simpan pendaftaran agar tercatat di sekretariat, atau kirim lewat WhatsApp.</p></div>' +
      '<form class="form pad-x" id="dm-form" novalidate>' +
        '<label class="fld"><span>Nama majelis taklim *</span><input name="nama" required autocomplete="off" placeholder="Nama majelis"></label>' +
        '<label class="fld"><span>Pengasuh / ustadz *</span><input name="asuh" required autocomplete="off" placeholder="Nama pengasuh"></label>' +
        '<label class="fld"><span>Ranting / kelurahan *</span>' + majelisRantingField() + '</label>' +
        '<label class="fld"><span>Alamat / tempat pengajian *</span><input name="tempat" required autocomplete="off" placeholder="Masjid / musholla / alamat"></label>' +
        '<label class="fld"><span>Hari pengajian *</span><select name="hari" required>' +
          '<option value="">Pilih hari</option>' +
          ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Ahad', 'Beberapa hari dalam sepekan'].map(function (h) {
            return '<option>' + h + '</option>';
          }).join('') + '</select></label>' +
        '<label class="fld"><span>Jam pengajian</span><input name="jam" type="time"></label>' +
        '<label class="fld"><span>Perkiraan jumlah jamaah</span><input name="jml" type="number" inputmode="numeric" placeholder="Opsional"></label>' +
        '<label class="fld"><span>Nomor HP kontak *</span><input name="hp" type="tel" inputmode="tel" required autocomplete="tel" value="' + U.attr(p.hp || '') + '" placeholder="08xxxxxxxxxx"></label>' +
        '<label class="fld"><span>Catatan</span><input name="cat" placeholder="Opsional"></label>' +
        '<label class="kx-chk"><input type="checkbox" name="setuju" required> <span>Saya setuju data pendaftaran ini disimpan dan diproses MWCNU Pondok Aren untuk menindaklanjuti pendaftaran majelis.</span></label>' +
        '<div class="kx-trap" aria-hidden="true"><label>Biarkan kosong<input type="text" name="website" tabindex="-1" autocomplete="off"></label></div>' +
        '<p class="form-msg" id="dm-msg" role="status"></p>' +
        '<button type="submit" class="btn block">' + U.ic('check') + 'Simpan pendaftaran</button>' +
        '<button type="button" class="btn out block" data-wa-kirim>' + U.ic('chat') + 'Kirim lewat WhatsApp</button>' +
      '</form>' +
      UI.note('Pendaftaran yang Anda simpan tercatat di sekretariat MWCNU Pondok Aren untuk ditindaklanjuti petugas. Tombol WhatsApp tetap tersedia sebagai cadangan.') +
      '<div style="height:20px"></div></div>';
    return R.bar({ back: true, title: 'Daftar Majelis', eyebrow: 'Pendaftaran majelis taklim' }) + html;
  }

  function daftarMajelisMount(el) {
    var f = el.querySelector('#dm-form');
    if (!f) return;
    var msg = el.querySelector('#dm-msg');
    var setuju = f.querySelector('[name=setuju]');
    var g = function (n) {
      var x = f.querySelector('[name=' + n + ']');
      return x ? String(x.value || '').trim() : '';
    };
    var hpValid = function () { return /^\+?[0-9]{8,15}$/.test(g('hp').replace(/[\s().-]/g, '')); };
    var lengkap = function () {
      var wajib = ['nama', 'asuh', 'ranting', 'tempat', 'hari', 'hp'];
      var kurang = wajib.filter(function (n) { return !g(n); });
      if (kurang.length || !(setuju && setuju.checked)) {
        msg.textContent = 'Mohon lengkapi kolom bertanda * dan centang persetujuan privasi.';
        msg.className = 'form-msg bad';
        return false;
      }
      if (!hpValid()) {
        msg.textContent = 'Nomor HP tidak valid. Contoh: 081234567890.';
        msg.className = 'form-msg bad';
        return false;
      }
      return true;
    };
    f.addEventListener('input', function () { f._cref = ''; });
    f.addEventListener('change', function () { f._cref = ''; });
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!lengkap()) return;
      var btn = f.querySelector('button[type=submit]');
      tombolSibuk(btn, true, 'Menyimpan...');
      msg.textContent = 'Menyimpan...';
      msg.className = 'form-msg';
      kirimPendaftaran({
        action: 'majelis', jenis: 'daftar', nama: g('nama'), hp: g('hp'),
        asuh: g('asuh'), ranting: g('ranting'), tempat: g('tempat'), hari: g('hari'),
        jam: g('jam'), jml: g('jml'), cat: g('cat'),
        sumber: 'android', persetujuan_privasi: true,
        website: (f.querySelector('[name=website]') || {}).value || '',
        client_ref: f._cref || (f._cref = acakRef())
      }).then(function (res) {
        tombolSibuk(btn, false);
        if (res.err) { msg.textContent = res.err; msg.className = 'form-msg bad'; return; }
        f._cref = '';
        msg.textContent = (res.ok && res.ok.duplikat) ? 'Pendaftaran ini sudah tercatat sebelumnya. Petugas akan menindaklanjuti.' : 'Tersimpan. Petugas akan menindaklanjuti pendaftaran majelis Anda.';
        msg.className = 'form-msg';
      });
    });
    var waBtn = f.querySelector('[data-wa-kirim]');
    if (waBtn) waBtn.addEventListener('click', function () {
      if (!lengkap()) return;
      var t = 'Assalamualaikum, saya ingin mendaftarkan majelis taklim ke MWCNU Pondok Aren.\n\n' +
        'Nama majelis: ' + g('nama') + '\nPengasuh / ustadz: ' + g('asuh') + '\nRanting: ' + g('ranting') +
        '\nAlamat / tempat: ' + g('tempat') + '\nJadwal: ' + g('hari') + (g('jam') ? ', pukul ' + g('jam') : '') +
        '\nPerkiraan jamaah: ' + (g('jml') || '-') + '\nKontak: ' + g('hp') + '\nCatatan: ' + (g('cat') || '-');
      msg.textContent = 'Membuka WhatsApp…';
      msg.className = 'form-msg';
      U.openExternal(U.waSekretariat(t));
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
        '<label class="kx-chk"><input type="checkbox" name="setuju" required> <span>Saya setuju data permintaan ini disimpan dan diproses MWCNU Pondok Aren untuk menindaklanjuti undangan.</span></label>' +
        '<div class="kx-trap" aria-hidden="true"><label>Biarkan kosong<input type="text" name="website" tabindex="-1" autocomplete="off"></label></div>' +
        '<p class="form-msg" id="und-msg" role="status"></p>' +
        '<button type="submit" class="btn block">' + U.ic('check') + 'Simpan permintaan</button>' +
        '<button type="button" class="btn out block" data-wa-kirim>' + U.ic('chat') + 'Kirim lewat WhatsApp</button>' +
      '</form>' + UI.note('Permintaan yang Anda simpan tercatat di sekretariat MWCNU Pondok Aren untuk ditindaklanjuti petugas. Tombol WhatsApp tetap tersedia sebagai cadangan.') +
      '<div style="height:20px"></div></div>';
    return R.bar({ back: true, title: 'Undang Ustadz', eyebrow: 'Permintaan penceramah' }) + html;
  }

  function undangMount(el) {
    var f = el.querySelector('#und-form');
    if (!f) return;
    var msg = el.querySelector('#und-msg');
    var setuju = f.querySelector('[name=setuju]');
    var g = function (n) {
      var x = f.querySelector('[name=' + n + ']');
      return x ? String(x.value || '').trim() : '';
    };
    var hpValid = function () { return /^\+?[0-9]{8,15}$/.test(g('hp').replace(/[\s().-]/g, '')); };
    var lengkap = function () {
      if (!g('nama') || !g('hp') || !g('acara') || !g('tempat') || !(setuju && setuju.checked)) {
        msg.textContent = 'Mohon lengkapi kolom bertanda * dan centang persetujuan privasi.';
        msg.className = 'form-msg bad';
        return false;
      }
      if (!hpValid()) {
        msg.textContent = 'Nomor HP tidak valid. Contoh: 081234567890.';
        msg.className = 'form-msg bad';
        return false;
      }
      if (g('jumlah') && !/^[0-9]{1,6}$/.test(g('jumlah'))) {
        msg.textContent = 'Jumlah jamaah harus berupa angka.';
        msg.className = 'form-msg bad';
        return false;
      }
      return true;
    };
    f.addEventListener('input', function () { f._cref = ''; });
    f.addEventListener('change', function () { f._cref = ''; });
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!lengkap()) return;
      var btn = f.querySelector('button[type=submit]');
      tombolSibuk(btn, true, 'Menyimpan...');
      msg.textContent = 'Menyimpan...';
      msg.className = 'form-msg';
      kirimPendaftaran({
        action: 'majelis', jenis: 'undang', nama: g('nama'), hp: g('hp'),
        acara: g('acara'), tgl: g('tanggal'), tempat: g('tempat'),
        tema: g('tema'), cat: g('cat') || '',
        sumber: 'android', persetujuan_privasi: true,
        website: (f.querySelector('[name=website]') || {}).value || '',
        client_ref: f._cref || (f._cref = acakRef())
      }).then(function (res) {
        tombolSibuk(btn, false);
        if (res.err) { msg.textContent = res.err; msg.className = 'form-msg bad'; return; }
        f._cref = '';
        msg.textContent = (res.ok && res.ok.duplikat) ? 'Permintaan ini sudah tercatat sebelumnya. Petugas akan menindaklanjuti.' : 'Tersimpan. Petugas akan menindaklanjuti permintaan Anda.';
        msg.className = 'form-msg';
      });
    });
    var waBtn = f.querySelector('[data-wa-kirim]');
    if (waBtn) waBtn.addEventListener('click', function () {
      if (!lengkap()) return;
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
    /* Hasil publikasi modul Konsultasi (consultation_publications) dimuat dari
       Edge Function consultation-public. RPC hanya mengeluarkan publikasi yang
       sudah disetujui pemohon, reviewer, dan admin — aman ditampilkan publik.
       Konten CMS `tanya_jawab` tetap sumber utama; hasil publikasi digabung
       setelahnya agar tanya jawab lama tidak hilang. */
    var PUB = [], pubState = 0;

    function semuaQa() {
      var rows = ST.items('tanya_jawab').slice();
      return PUB.length ? rows.concat(PUB) : rows;
    }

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
      var rows = semuaQa();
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

    function muatPublikasi(el) {
      if (pubState) return;
      pubState = 1;
      var cfg = window.MWC_APP || {};
      if (!cfg.supabaseUrl || !window.fetch) return;
      window.fetch(cfg.supabaseUrl + '/functions/v1/consultation-public', {
        method: 'POST',
        cache: 'no-store',
        headers: { 'Content-Type': 'application/json', apikey: cfg.supabaseKey },
        body: JSON.stringify({ action: 'list', limit: 50 })
      }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
        var items = (j && j.data && j.data.items) || [];
        PUB = items.filter(function (x) { return x && x.pertanyaan && x.jawaban; })
          .map(function (x) {
            return { k: 'Konsultasi', q: String(x.pertanyaan).trim(), a: String(x.jawaban).trim() };
          })
          .filter(function (x) { return x.q && x.a; });
        if (!PUB.length) return;
        var box = el.querySelector('#qa-list'), input = el.querySelector('#qa-q');
        if (box) box.innerHTML = qaList(input ? input.value : '');
      }).catch(function () { /* tanpa jaringan, tanya jawab CMS tetap tampil */ });
    }

    function mount(el) {
      el.addEventListener('input', U.debounce(function (e) {
        if (e.target.id !== 'qa-q') return;
        el.querySelector('#qa-list').innerHTML = qaList(e.target.value);
      }, 160));
      muatPublikasi(el);
    }

    return { render: function () {
      return R.bar({ back: true, title: 'Tanya Jawab', eyebrow: 'Amaliyah dan ibadah' }) + body();
    }, mount: mount };
  }

  /* ------------------------------------------------------------------- kas */
  /* Sumber utama: setting CMS `kas` yang terstruktur (sama dengan situs).
     Isi yang didukung: tampil, periode, pembaruan, saldo_awal, pemasukan,
     pengeluaran, saldo, arus_kas[], transaksi[], dokumen, keterangan.
     Berita lama hanya dipakai sebagai cadangan bila data resmi kosong. */
  function kasData() {
    var k = ST.setting('kas');
    return k && typeof k === 'object' ? k : null;
  }

  function kasAmount(v) {
    if (v === '' || v === null || v === undefined) return null;
    var n = Number(v);
    return isFinite(n) && n >= 0 ? n : null;
  }

  function kasFallback() {
    var arr = ST.news().filter(function (n) {
      return /(laporan\s+keuangan|laporan\s+kas|kas\s+jam|keuangan)/i.test((n.judul || '') + ' ' + (n.kategori || ''));
    });
    if (!arr.length) return '';
    return '<div class="list">' + arr.map(function (n) {
      var m = String(n.isi || '').replace(/\s+/g, ' ').match(/saldo akhir[^.]{0,140}?Rp\s?([\d.]+)/i);
      return '<button type="button" class="cash big" data-go="/berita/' + encodeURIComponent(n.slug || '') + '">' + U.ic('chart') +
        '<span class="grow"><b>' + U.esc(n.judul || 'Laporan kas') + '</b>' +
        '<small>' + U.esc(U.fmtDate(n.tanggal)) + '</small></span>' +
        (m ? '<span class="amt">' + U.shortMoney(Number(m[1].replace(/\./g, ''))) + '</span>' : '') + '</button>';
    }).join('') + '</div>';
  }

  function kasReminderBtn() {
    if (!ST.isLoggedIn() || !window.MWC_KAS_REMIND) return '';
    var aktif = MWC_KAS_REMIND.on();
    return '<div class="pad" style="margin-top:14px">' +
      '<button type="button" class="btn ' + (aktif ? 'out' : '') + ' block" data-act="kas-remind">' +
      U.ic('bell') + (aktif ? 'Matikan pengingat kas bulanan' : 'Ingatkan saya bayar kas tiap bulan') +
      '</button></div>';
  }

  function kasScreen() {
    var d = kasData() || {};
    var aktif = d.tampil === true;
    var saldo = kasAmount(d.saldo);
    var awal = kasAmount(d.saldo_awal);
    var masuk = kasAmount(d.pemasukan);
    var keluar = kasAmount(d.pengeluaran);
    var adaAngka = aktif && (saldo !== null || awal !== null || masuk !== null || keluar !== null);

    if (!adaAngka) {
      var cadangan = kasFallback();
      return R.bar({ back: true, title: 'Laporan Kas', eyebrow: 'Transparansi keuangan' }) +
        '<div class="scroll" id="scroll">' +
        (cadangan || U.empty('chart', 'Laporan kas belum dipublikasikan',
          'Sekretariat akan menampilkan laporan setelah data resmi diterbitkan.')) +
        kasReminderBtn() +
        UI.note('Laporan kas diterbitkan berkala oleh sekretariat. Angka resmi hanya tampil setelah diaktifkan di CMS.') +
        '<div style="height:20px"></div></div>';
    }

    var html = '<div class="scroll" id="scroll">' +
      '<div class="kas-hero">' +
        '<span class="kas-eyebrow">Saldo kas Jam’iyyah</span>' +
        '<b class="kas-saldo">' + (saldo !== null ? U.rupiah(saldo) : '—') + '</b>' +
        (d.periode ? '<span class="kas-period">' + U.esc(d.periode) + '</span>' : '') +
        (d.pembaruan ? '<small class="kas-updated">Pembaruan: ' + U.esc(d.pembaruan) + '</small>' : '') +
      '</div>';

    var stat = [];
    if (awal !== null) stat.push('<div class="kas-stat"><small>Saldo awal</small><b>' + U.rupiah(awal) + '</b></div>');
    if (masuk !== null) stat.push('<div class="kas-stat in"><small>Pemasukan</small><b>+ ' + U.rupiah(masuk) + '</b></div>');
    if (keluar !== null) stat.push('<div class="kas-stat out"><small>Pengeluaran</small><b>− ' + U.rupiah(keluar) + '</b></div>');
    if (stat.length) html += '<div class="kas-grid">' + stat.join('') + '</div>';

    var bulan = Array.isArray(d.arus_kas) ? d.arus_kas.filter(function (m) {
      return m && m.bulan && (Number(m.masuk) || Number(m.keluar));
    }) : [];
    if (bulan.length) {
      var max = Math.max.apply(Math, bulan.map(function (m) {
        return Math.max(Number(m.masuk) || 0, Number(m.keluar) || 0);
      }));
      html += '<div class="sec-head"><h2>Arus kas bulanan</h2></div>' +
        '<div class="kas-chart"><div class="kas-chart-legend"><span class="in">Masuk</span><span class="out">Keluar</span></div>' +
        '<div class="kas-chart-body">' + bulan.map(function (m) {
          var hi = max > 0 ? Math.round(((Number(m.masuk) || 0) / max) * 100) : 0;
          var ho = max > 0 ? Math.round(((Number(m.keluar) || 0) / max) * 100) : 0;
          return '<div class="kas-col"><div class="kas-bars">' +
            '<span class="kas-bar in" style="height:' + Math.max(hi, 3) + '%" title="Masuk: ' + U.attr(U.rupiah(m.masuk)) + '"></span>' +
            '<span class="kas-bar out" style="height:' + Math.max(ho, 3) + '%" title="Keluar: ' + U.attr(U.rupiah(m.keluar)) + '"></span>' +
            '</div><small>' + U.esc(m.bulan) + '</small></div>';
        }).join('') + '</div></div>';
    }

    var tx = Array.isArray(d.transaksi) ? d.transaksi.filter(function (t) {
      return t && t.uraian && t.jumlah;
    }) : [];
    if (tx.length) {
      html += '<div class="sec-head"><h2>Ringkasan transaksi</h2></div>' +
        '<div class="list">' + tx.slice(0, 5).map(function (t) {
          var out = t.jenis === 'keluar' || t.jenis === 'pengeluaran';
          return '<div class="kas-tx"><span class="grow"><b>' + U.esc(t.uraian) + '</b>' +
            (t.tanggal ? '<small>' + U.esc(t.tanggal) + '</small>' : '') + '</span>' +
            '<span class="kas-tx-amt ' + (out ? 'out' : 'in') + '">' + (out ? '− ' : '+ ') + U.rupiah(t.jumlah) + '</span></div>';
        }).join('') + '</div>';
    }

    if (d.keterangan) {
      html += UI.sec('Keterangan') + '<div class="prose pad-x">' + U.rich(d.keterangan) + '</div>';
    }

    var dok = String(d.dokumen || '').trim();
    if (/^https?:\/\//i.test(dok)) {
      html += '<div class="pad" style="margin-top:14px"><button type="button" class="btn out block" data-act="doc" data-url="' + U.attr(dok) + '">' +
        U.ic('download') + 'Buka dokumen laporan</button></div>';
    }

    html += kasReminderBtn() +
      UI.note('Laporan kas diterbitkan berkala oleh sekretariat. Ketuk dokumen untuk membaca rincian resmi.') +
      '<div style="height:20px"></div></div>';

    return R.bar({ back: true, title: 'Laporan Kas', eyebrow: 'Transparansi keuangan' }) + html;
  }

  function kasMount(el) {
    el.addEventListener('click', function (e) {
      var remind = e.target.closest('[data-act="kas-remind"]');
      if (remind && window.MWC_KAS_REMIND) {
        MWC_KAS_REMIND.toggle().then(function (aktif) {
          U.toast(aktif ? 'Pengingat kas bulanan aktif.' : 'Pengingat kas dimatikan.');
          R.rerender();
        });
        return;
      }
      var b = e.target.closest('[data-act="doc"]');
      if (!b) return;
      var url = b.getAttribute('data-url') || '';
      if (/^https?:\/\//i.test(url)) U.openExternal(url);
    });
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
        '<button type="button" class="row" data-act="call"><span class="box tone-lay">' + U.ic('phone') + '</span><span class="grow"><b>Telepon</b><small>' + U.esc(c.telpTampil || c.telp) + '</small></span>' + U.ic('chevron', 'chev') + '</button>' +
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
      if (e.target.closest('[data-act="call"]')) U.openExternal('tel:+' + String(c.telp || c.wa || '').replace(/\D/g, ''));
      if (e.target.closest('[data-act="mail"]')) U.openExternal('mailto:' + c.email);
      if (e.target.closest('[data-act="maps"]')) U.openExternal('https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(c.alamat || 'MWCNU Pondok Aren'));
      var s = e.target.closest('[data-act="sos"]');
      if (s) U.openExternal(s.getAttribute('data-url'));
    });
  }

  R.route('/layanan', { tab: 'layanan', title: 'Layanan', render: render, mount: mount });
  R.route('/ambulans', { title: 'Ambulans', tabs: false, render: ambulans, mount: ambulansMount });
  R.route('/konsultasi', {
    title: 'Konsultasi Agama',
    tabs: false,
    render: KonsultasiScreen.render,
    mount: KonsultasiScreen.mount,
    unmount: KonsultasiScreen.unmount
  });
  R.route('/zakat', { title: 'Zakat & Infaq', tabs: false, render: zakatScreen, mount: zakatMount });
  R.route('/majelis', { title: 'Majelis Taklim', tabs: false, render: majelisScreen, mount: majelisMount });
  R.route('/daftar-majelis', { title: 'Daftar Majelis', tabs: false, render: daftarMajelisScreen, mount: daftarMajelisMount });
  R.route('/undang', { title: 'Undang Ustadz', tabs: false, render: undangScreen, mount: undangMount });
  R.route('/kontak', { title: 'Kontak', tabs: false, render: kontakScreen, mount: kontakMount });
  R.route('/kas', { title: 'Laporan Kas', tabs: false, render: kasScreen, mount: kasMount });

  var qa = tanyaScreen();
  R.route('/tanya', { title: 'Tanya Jawab', tabs: false, render: qa.render, mount: qa.mount });
})();
