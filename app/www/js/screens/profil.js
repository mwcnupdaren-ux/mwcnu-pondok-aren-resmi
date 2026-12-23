/* Layar profil anggota, keamanan akun, dan privasi data. */
(function () {
  'use strict';

  var TINGKAT = { MWCNU: 'MWCNU Kecamatan Pondok Aren', PRNU: 'PRNU / Ranting (Kelurahan)' };
  var WADAH = ['MWCNU', "Jama'ah", 'GP Ansor', 'Fatayat NU', 'IPNU', 'IPPNU'];

  function statusChip(p) {
    if (!p) return '<span class="chip warn">Belum lengkap</span>';
    if (p.status === 'verified') return '<span class="chip">Terverifikasi</span>';
    if (p.status === 'rejected') return '<span class="chip bad">Ditolak</span>';
    return '<span class="chip warn">Menunggu verifikasi</span>';
  }

  function guest() {
    return R.bar({ back: true, title: 'Profil Saya' }) + '<div class="scroll">' +
      '<div class="guest"><div class="box">' + U.ic('idcard') + '</div>' +
      '<h3>Masuk untuk melihat profil</h3><p>Data keanggotaan hanya dapat dibuka oleh pemilik akun.</p>' +
      '<div class="acts"><button type="button" class="btn block" data-go="/masuk">' + U.ic('login') + 'Masuk</button>' +
      '<button type="button" class="btn out block" data-go="/daftar">Buat akun</button></div>' +
      '<button type="button" class="link" data-act="update">Cek pembaruan aplikasi · versi ' + U.esc((window.MWC_APP || {}).version || '') + '</button></div></div>';
  }

  function field(o) {
    return '<label class="fld"><span>' + U.esc(o.label) + (o.req ? ' *' : '') + '</span>' +
      '<input name="' + o.name + '" type="' + (o.type || 'text') + '" value="' + U.attr(o.value || '') + '"' +
      (o.req ? ' required' : '') + (o.inputmode ? ' inputmode="' + o.inputmode + '"' : '') +
      (o.ac ? ' autocomplete="' + o.ac + '"' : '') + (o.ph ? ' placeholder="' + U.attr(o.ph) + '"' : '') + '></label>';
  }

  /* Linimasa keanggotaan: empat tonggak yang mudah dipahami anggota.
     Status "done" memakai data yang benar-benar ada di profil. */
  function timeline(p) {
    var s = (window.MWC && MWC.api && MWC.api.session && MWC.api.session()) || {};
    var created = s.user && s.user.created_at ? U.fmtDate(s.user.created_at) : '';
    var adaData = !!(p.nama && p.hp);
    var verified = p.status === 'verified';
    var punyaNia = !!p.nia;
    var items = [
      { state: 'done', icon: 'userplus', title: 'Akun dibuat', sub: created ? 'Terdaftar ' + created : 'Akun aplikasi aktif' },
      { state: adaData ? 'done' : 'now', icon: 'idcard', title: 'Data keanggotaan',
        sub: adaData ? 'Nama dan nomor HP tersimpan' : 'Lengkapi nama dan nomor HP Anda' },
      { state: verified ? 'done' : 'now', icon: 'shieldcheck', title: 'Verifikasi pengurus',
        sub: verified ? 'Data telah diperiksa pengurus' : 'Menunggu pemeriksaan pengurus' },
      { state: punyaNia ? 'done' : '', icon: 'cards', title: 'Kartu anggota & NIA',
        sub: punyaNia ? 'Terbit ' + (p.issued_at ? U.fmtDate(p.issued_at) : 'dan aktif') : 'Terbit setelah verifikasi selesai' }
    ];
    return '<div class="tl">' + items.map(function (it) {
      return '<div class="tl-item ' + it.state + '">' +
        '<span class="tl-dot">' + U.ic(it.state === 'done' ? 'check' : it.icon) + '</span>' +
        '<span class="tl-body"><b>' + U.esc(it.title) + '</b><small>' + U.esc(it.sub) + '</small></span></div>';
    }).join('') + '</div>';
  }

  function temaPilihan() {
    return window.MWC_THEME ? MWC_THEME.get() : 'system';
  }

  function temaLabel() {
    return window.MWC_THEME ? MWC_THEME.label(MWC_THEME.get()) : 'Mengikuti sistem';
  }

  /* Pilihan tampilan: sistem, terang, atau gelap. Perubahan langsung
     diterapkan tanpa memuat ulang layar. */
  function temaSheet() {
    var cur = temaPilihan();
    var opts = [
      ['system', 'Mengikuti sistem', 'Menyesuaikan pengaturan perangkat'],
      ['light', 'Terang', 'Latar terang sepanjang waktu'],
      ['dark', 'Gelap', 'Latar gelap, nyaman di malam hari']
    ];
    U.sheet('Tampilan', '<div class="list flat">' + opts.map(function (o) {
      return '<button type="button" class="row" data-set-tema="' + o[0] + '">' +
        '<span class="grow"><b>' + o[1] + '</b><small>' + o[2] + '</small></span>' +
        (cur === o[0] ? '<span class="chip">Dipilih</span>' : '') + '</button>';
    }).join('') + '</div>');
    var body = document.getElementById('sheet-body');
    if (!body) return;
    body.onclick = function (e) {
      var b = e.target.closest('[data-set-tema]');
      if (!b) return;
      if (window.MWC_THEME) MWC_THEME.set(b.getAttribute('data-set-tema'));
      var sub = document.getElementById('tema-sub');
      if (sub) sub.textContent = temaLabel();
      U.closeSheet();
      U.toast('Tampilan: ' + temaLabel() + '.');
    };
  }

  function kasSub() {
    var k = ST.setting('kas');
    if (k && typeof k === 'object' && k.tampil === true) {
      var saldo = Number(k.saldo);
      return 'Laporan' + (k.periode ? ' ' + k.periode : '') +
        (isFinite(saldo) && saldo >= 0 ? ' · ' + U.shortMoney(saldo) : '');
    }
    return 'Laporan kas dan pengingat bayar';
  }

  function pushSub() {
    if (window.MWC_PUSH && MWC_PUSH.active && MWC_PUSH.active()) return 'Push aktif untuk postingan dan kabar';
    return 'Atur notifikasi postingan, kabar, dan kas';
  }

  function isEditable(p) {
    var st = (p && p.status) || 'pending';
    return !p.nia && (st === 'pending' || st === 'rejected');
  }

  function render() {
    if (!ST.isLoggedIn()) return guest();
    var p = ST.profile || {};
    var editable = isEditable(p);
    var opts = ST.items('ranting').map(function (r) { return r.kelurahan; }).filter(Boolean);
    var rt = opts.map(function (k) {
      return '<option value="' + U.attr(k) + '"' + (p.ranting === k ? ' selected' : '') + '>PRNU ' + U.esc(k) + '</option>';
    }).join('');

    var form = editable
      ? '<form class="form pad-x" id="pr-form" novalidate>' +
          ((p.status || 'pending') === 'rejected'
            ? '<p class="fine">Pendaftaran sebelumnya ditolak. Periksa dan perbaiki data Anda lalu simpan ulang, atau hubungi sekretariat.</p>'
            : '') +
          field({ name: 'nama', label: 'Nama lengkap', value: p.nama, req: true, ac: 'name' }) +
          '<div class="two">' +
            field({ name: 'tempat_lahir', label: 'Tempat lahir', value: p.tempat_lahir }) +
            field({ name: 'tanggal_lahir', label: 'Tanggal lahir', value: String(p.tanggal_lahir || '').slice(0, 10), type: 'date', req: true }) +
          '</div>' +
          '<label class="fld"><span>Jenis kelamin</span><select name="jk">' +
            '<option value="">Pilih</option>' +
            '<option' + (p.jk === 'Laki-laki' ? ' selected' : '') + '>Laki-laki</option>' +
            '<option' + (p.jk === 'Perempuan' ? ' selected' : '') + '>Perempuan</option>' +
          '</select></label>' +
          field({ name: 'hp', label: 'Nomor HP / WhatsApp', value: p.hp, type: 'tel', inputmode: 'tel', req: true, ac: 'tel', ph: '08xxxxxxxxxx' }) +
          '<label class="fld"><span>Alamat</span><textarea name="alamat" rows="2" maxlength="160" placeholder="Jalan, RT/RW, kelurahan">' + U.esc(p.alamat || '') + '</textarea></label>' +
          '<label class="fld"><span>Asal pengurus / anggota</span><select name="tingkat" id="pr-tingkat">' +
            '<option value="">Pilih</option>' +
            Object.keys(TINGKAT).map(function (k) {
              return '<option value="' + k + '"' + (p.tingkat === k ? ' selected' : '') + '>' + TINGKAT[k] + '</option>';
            }).join('') +
          '</select></label>' +
          '<label class="fld" id="pr-rt-w"' + (p.tingkat === 'PRNU' ? '' : ' hidden') + '><span>Kelurahan / ranting</span>' +
            '<select name="ranting"><option value="">Pilih kelurahan</option>' + rt + '</select></label>' +
          '<label class="fld"><span>Wadah khidmah</span><select name="wadah"><option value="">Pilih</option>' +
            WADAH.map(function (w) { return '<option' + (p.wadah === w ? ' selected' : '') + '>' + U.esc(w) + '</option>'; }).join('') +
          '</select></label>' +
          field({ name: 'pekerjaan', label: 'Pekerjaan', value: p.pekerjaan }) +
          '<p class="form-msg" id="pr-msg" role="status"></p>' +
          '<button type="submit" class="btn block">' + U.ic('check') + 'Simpan data</button>' +
          '<p class="fine">Nama, nomor HP, dan tanggal lahir wajib diisi. Data terkunci setelah nomor induk terbit.</p>' +
        '</form>'
      : readOnly(p);

    var html = '<div class="scroll" id="scroll">' +
      '<div class="prof-head">' +
        '<button type="button" class="prof-ava" data-act="foto" aria-label="Ganti foto profil (bebas, berbeda dari foto KTA)" title="Ketuk untuk mengganti foto profil (bebas, berbeda dari foto KTA)">' +
          UI.avatar(p.nama || ST.displayName(), 'lg', p.foto_url) +
          '<span class="prof-cam">' + U.ic('camera') + '</span>' +
        '</button>' +
        '<div class="grow"><b>' + U.esc(p.nama || ST.displayName() || 'Anggota') + '</b>' +
        '<small>' + U.esc(ST.email()) + '</small>' + statusChip(p) + '</div></div>' +
      '<input type="file" id="pr-foto" accept="image/*" hidden>' +
      '<p class="fine" style="margin:-6px 16px 12px">Ketuk foto untuk mengganti foto profil (bebas). Foto KTA formal 3×4 berlatar putih diatur di layar Kartu Anggota dan harus berbeda dari foto profil.</p>' +
      (p.nia ? '<div class="nia-box"><small>Nomor Induk Anggota</small><b class="mono">' + U.esc(p.nia) + '</b></div>' : '') +
      form +
      (editable ? '' : '<div class="pad" style="margin-top:10px"><button type="button" class="btn out block" data-act="fix">' + U.ic('chat') + 'Minta perbaikan data</button></div>') +
      UI.sec('Perjalanan keanggotaan') +
      timeline(p) +
      UI.sec('Akun') +
      '<div class="list">' +
        UI.row({ icon: 'wallet', title: 'Kas Jam’iyyah', sub: kasSub(), tone: 'lay', path: '/kas' }) +
        UI.row({ icon: 'bell', title: 'Notifikasi', sub: pushSub(), tone: 'sys', path: '/notifikasi' }) +
        UI.row({ icon: 'key', title: 'Keamanan Akun', sub: 'Kata sandi dan email', tone: 'sys', path: '/keamanan' }) +
        UI.row({ icon: 'shieldlock', title: 'Privasi Data', sub: 'Perbaikan atau penghapusan data', tone: 'sys', path: '/privasi' }) +
        UI.row({ icon: 'bookmark', title: 'Bacaan tersimpan', sub: (window.MWC_SAVED && MWC_SAVED.count()) ? MWC_SAVED.count() + ' artikel untuk dibaca luring' : 'Belum ada artikel tersimpan', tone: 'sys', path: '/tersimpan' }) +
        '<button type="button" class="row" data-act="tema">' +
          '<span class="box tone-sys">' + U.ic('sun') + '</span>' +
          '<span class="grow"><b>Tampilan</b><small id="tema-sub">' + U.esc(temaLabel()) + '</small></span>' +
          U.ic('chevron', 'chev') + '</button>' +
        '<button type="button" class="row" data-act="cover">' +
          '<span class="box tone-org">' + U.ic('star') + '</span>' +
          '<span class="grow"><b>Sampul Aplikasi</b><small>Tampilkan kembali halaman sampul</small></span>' +
          U.ic('chevron', 'chev') + '</button>' +
        '<button type="button" class="row" data-act="update">' +
          '<span class="box tone-sys">' + U.ic('download') + '</span>' +
          '<span class="grow"><b>Pembaruan Aplikasi</b><small>Versi ' + U.esc((window.MWC_APP || {}).version || '') + ' · periksa versi terbaru</small></span>' +
          U.ic('chevron', 'chev') + '</button>' +
      '</div>' +
      '<div style="height:20px"></div></div>';
    return R.bar({ back: true, title: 'Profil Saya', eyebrow: 'Data keanggotaan' }) + html;
  }

  function readOnly(p) {
    var rows = [
      ['Nama', p.nama], ['Email', ST.email()], ['Nomor HP', p.hp],
      ['Jenis kelamin', p.jk],
      ['Tempat, tanggal lahir', [p.tempat_lahir, p.tanggal_lahir ? U.fmtDate(p.tanggal_lahir) : ''].filter(Boolean).join(', ')],
      ['Alamat', p.alamat],
      ['Asal wilayah', p.tingkat === 'PRNU' ? 'PRNU ' + (p.ranting || '') : (p.tingkat === 'MWCNU' ? 'MWCNU Kecamatan Pondok Aren' : '')],
      ['Wadah khidmah', p.wadah], ['Pekerjaan', p.pekerjaan]
    ].filter(function (r) { return r[1]; });
    return '<div class="pad-x"><dl class="dl">' + rows.map(function (r) {
      return '<div><dt>' + U.esc(r[0]) + '</dt><dd>' + U.esc(r[1]) + '</dd></div>';
    }).join('') + '</dl>' +
      '<p class="fine">Data keanggotaan telah terkunci karena kartu sudah diverifikasi atau nomor induk sudah terbit. ' +
      'Untuk perubahan identitas, hubungi pengurus ranting atau sekretariat.</p></div>';
  }

  function mount(el) {
    var p = ST.profile || {};
    var before = ((p.status || '') + '|' + (p.nia || ''));
    ST.refreshUser().then(function () {
      var q = ST.profile || {};
      if (((q.status || '') + '|' + (q.nia || '')) !== before) R.rerender();
    }).catch(function () {});
    var f = el.querySelector('#pr-form');
    if (f) {
      var tingkat = f.querySelector('[name=tingkat]');
      if (tingkat) {
        tingkat.addEventListener('change', function () {
          var w = f.querySelector('#pr-rt-w');
          if (w) w.hidden = tingkat.value !== 'PRNU';
        });
      }
      f.addEventListener('submit', async function (e) {
        e.preventDefault();
        var g = function (n) { return (f.querySelector('[name=' + n + ']').value || '').trim(); };
        var m = f.querySelector('#pr-msg');
        function bad(t) { m.textContent = t; m.className = 'form-msg bad'; }
        if (!g('nama')) return bad('Nama lengkap wajib diisi.');
        if (!g('tanggal_lahir')) return bad('Tanggal lahir wajib diisi.');
        if (!/^08\d{8,11}$/.test(g('hp').replace(/\D/g, ''))) return bad('Nomor HP/WhatsApp tampak tidak valid (contoh: 0812xxxxxxx).');
        if (g('tingkat') === 'PRNU' && !g('ranting')) return bad('Pilih kelurahan / ranting Anda.');
        var body = {
          nama: g('nama'), hp: g('hp'), jk: g('jk'),
          tempat_lahir: g('tempat_lahir'), tanggal_lahir: g('tanggal_lahir'),
          alamat: g('alamat'), tingkat: g('tingkat'), ranting: g('tingkat') === 'PRNU' ? g('ranting') : '',
          wadah: g('wadah'), pekerjaan: g('pekerjaan')
        };
        m.textContent = 'Menyimpan…';
        m.className = 'form-msg';
        var btn = f.querySelector('[type=submit]');
        btn.disabled = true;
        try {
          await MWC.api.saveProfile(body);
          await ST.refreshUser();
          U.toast('Data tersimpan.');
          R.rerender();
        } catch (err) {
          bad(MWC.api.authError(err && err.message || err));
          btn.disabled = false;
        }
      });
    }
    var fotoInput = el.querySelector('#pr-foto');
    var fotoBtn = el.querySelector('[data-act="foto"]');
    if (fotoBtn && fotoInput) {
      fotoBtn.addEventListener('click', function (e) {
        e.preventDefault();
        fotoInput.click();
      });
      fotoInput.addEventListener('change', async function () {
        var file = fotoInput.files && fotoInput.files[0];
        fotoInput.value = '';
        if (!file) return;
        if (!window.MWC_MEDIA || !MWC_MEDIA.avatar) { U.toast('Pemroses foto belum siap. Muat ulang aplikasi.'); return; }
        fotoBtn.disabled = true;
        fotoBtn.classList.add('busy');
        U.toast('Memeriksa foto profil…');
        var unggah = null;
        try {
          var hasil = await MWC_MEDIA.avatar(file);
          var ktaSekarang = (ST.profile && ST.profile.foto_kta_url) || '';
          if (MWC_MEDIA.sameAsPhoto && await MWC_MEDIA.sameAsPhoto(file, ktaSekarang)) {
            throw new Error('Foto profil tidak boleh sama dengan foto KTA. Pilih foto lain untuk profil.');
          }
          unggah = await MWC.api.uploadImage(hasil.blob, 'avatar');
          var lama = (ST.profile && ST.profile.foto_url) || '';
          await MWC.api.setProfilePhoto(unggah.url);
          if (lama && MWC.api.imagePath(lama)) MWC.api.deleteImage(MWC.api.imagePath(lama));
          await ST.refreshUser();
          U.toast('Foto profil diperbarui.');
          R.rerender();
        } catch (err) {
          if (unggah && unggah.path) MWC.api.deleteImage(unggah.path);
          var pesan = String((err && err.message) || '').toLowerCase();
          if (pesan === 'session') U.toast('Sesi berakhir. Masuk kembali untuk mengganti foto profil.');
          else if (err && err.message && /(foto|latar|wajah|resolusi|ukuran|berkas|orientasi|terlalu besar|format|penyimpanan|berhak|diunggah|berbeda|sama)/.test(pesan)) U.toast(err.message);
          else U.toast('Foto profil belum dapat diperbarui. Periksa koneksi lalu coba lagi.');
        } finally {
          fotoBtn.disabled = false;
          fotoBtn.classList.remove('busy');
        }
      });
    }

    el.addEventListener('click', function (e) {
      if (e.target.closest('[data-act="update"]')) {
        if (window.MWC_UPDATE) MWC_UPDATE.check();
        return;
      }
      if (e.target.closest('[data-act="cover"]')) {
        if (window.MWC_COVER) window.MWC_COVER.show();
        return;
      }
      if (e.target.closest('[data-act="tema"]')) { temaSheet(); return; }
      if (!e.target.closest('[data-act="fix"]')) return;
      U.openExternal(U.waSekretariat('Assalamualaikum, saya ingin meminta perbaikan data keanggotaan di MWCNU Pondok Aren.\n\n' +
        'Nama: ' + (p.nama || '-') + '\nEmail: ' + ST.email() + '\nNomor induk: ' + (p.nia || '(belum terbit)') +
        '\n\nData yang perlu diperbaiki:'));
    });
  }

  /* --------------------------------------------------------------- keamanan */
  function keamanan() {
    var email = ST.email();
    var html = '<div class="scroll" id="scroll">' +
      '<div class="list">' +
        '<div class="row static"><span class="box tone-sys">' + U.ic('mail') + '</span>' +
          '<span class="grow"><b>Email akun</b><small>' + U.esc(email || '—') + '</small></span>' +
          '<span class="chip" id="em-stat">Memeriksa…</span></div>' +
      '</div>' +
      '<div id="em-unconfirmed" hidden><div class="note"><b>Email belum dikonfirmasi.</b> Buka tautan konfirmasi di email Anda, atau kirim ulang. ' +
        '<button type="button" class="link inline" data-act="resend">Kirim ulang</button></div></div>' +
      UI.sec('Ganti kata sandi') +
      '<form class="form pad-x" id="pw-form" novalidate>' +
        '<label class="fld"><span>Kata sandi saat ini *</span><input name="pw0" type="password" autocomplete="current-password" required placeholder="Kata sandi yang dipakai sekarang"></label>' +
        '<label class="fld"><span>Kata sandi baru</span><input name="pw1" type="password" autocomplete="new-password" required placeholder="Minimal 6 karakter"></label>' +
        '<label class="fld"><span>Ulangi kata sandi baru</span><input name="pw2" type="password" autocomplete="new-password" required placeholder="Ulangi kata sandi"></label>' +
        '<p class="form-msg" id="pw-msg" role="status"></p>' +
        '<button type="submit" class="btn block">' + U.ic('key') + 'Perbarui kata sandi</button>' +
      '</form>' +
      '<div class="pad" style="margin-top:10px"><button type="button" class="btn out block" data-act="reset">' + U.ic('mail') + 'Kirim tautan reset ke email</button></div>' +
      UI.note('Gunakan kata sandi yang tidak dipakai di layanan lain. Perubahan memerlukan kata sandi saat ini. Aplikasi tidak pernah menampilkan atau menyimpan kata sandi Anda.') +
      '<div style="height:20px"></div></div>';
    return R.bar({ back: true, title: 'Keamanan Akun', eyebrow: 'Email dan kata sandi' }) + html;
  }

  function keamananMount(el) {
    var stat = el.querySelector('#em-stat');
    var unconf = el.querySelector('#em-unconfirmed');
    MWC.api.getUser().then(function (u) {
      if (!u) { stat.textContent = '—'; stat.className = 'chip warn'; return; }
      var ok = !!u.email_confirmed_at;
      stat.textContent = ok ? 'Terkonfirmasi' : 'Belum';
      stat.className = 'chip' + (ok ? '' : ' warn');
      if (!ok) unconf.hidden = false;
    });

    var f = el.querySelector('#pw-form');
    f.addEventListener('submit', async function (e) {
      e.preventDefault();
      var a = f.querySelector('[name=pw1]').value || '';
      var b = f.querySelector('[name=pw2]').value || '';
      var lama = f.querySelector('[name=pw0]').value || '';
      var m = el.querySelector('#pw-msg');
      if (!lama) { m.textContent = 'Masukkan kata sandi saat ini untuk memastikan perubahan dilakukan oleh Anda.'; m.className = 'form-msg bad'; return; }
      if (a.length < 6) { m.textContent = 'Kata sandi minimal 6 karakter.'; m.className = 'form-msg bad'; return; }
      if (a !== b) { m.textContent = 'Kedua kata sandi belum sama.'; m.className = 'form-msg bad'; return; }
      m.textContent = 'Memeriksa kata sandi…';
      m.className = 'form-msg';
      var btn = f.querySelector('[type=submit]');
      btn.disabled = true;
      try {
        /* Verifikasi kata sandi lama dengan masuk ulang ke akun yang sama. */
        await MWC.api.signIn(ST.email(), lama);
      } catch (err) {
        m.textContent = 'Kata sandi saat ini salah. Periksa lalu coba lagi.';
        m.className = 'form-msg bad';
        btn.disabled = false;
        return;
      }
      m.textContent = 'Memperbarui…';
      try {
        await MWC.api.updatePassword(a);
        m.textContent = 'Kata sandi berhasil diperbarui.';
        f.reset();
      } catch (err) {
        m.textContent = MWC.api.authError(err && err.message || err);
        m.className = 'form-msg bad';
      } finally { btn.disabled = false; }
    });

    el.addEventListener('click', async function (e) {
      if (e.target.closest('[data-act="resend"]')) {
        var btn = e.target.closest('[data-act="resend"]');
        btn.disabled = true;
        try { await MWC.api.resend(ST.email()); U.toast('Email konfirmasi dikirim ulang.'); }
        catch (err) { U.toast(MWC.api.authError(err && err.message || err)); }
        btn.disabled = false;
        return;
      }
      if (e.target.closest('[data-act="reset"]')) {
        try { await MWC.api.recover(ST.email()); U.toast('Tautan reset dikirim ke email Anda.'); }
        catch (err) { U.toast('Gagal mengirim tautan reset.'); }
      }
    });
  }

  /* ----------------------------------------------------------------- privasi */
  function privasi() {
    var p = ST.profile || {};
    var html = '<div class="scroll" id="scroll">' +
      '<div class="prose pad-x">' +
        '<h3>Data yang kami simpan</h3>' +
        '<p>Nama, email, nomor HP, jenis kelamin, tempat dan tanggal lahir, alamat, asal wilayah, wadah khidmah, pekerjaan, ' +
        'status verifikasi, dan nomor induk anggota. Data dipakai untuk keanggotaan, verifikasi kartu, dan layanan jam’iyyah.</p>' +
        '<h3>Siapa yang dapat melihat</h3>' +
        '<p>Anda sendiri dan pengurus yang berwenang di wilayah Anda. Halaman verifikasi publik hanya menampilkan inisial nama dan wilayah.</p>' +
        '<h3>Kendali Anda</h3>' +
        '<p>Anda dapat meminta perbaikan atau penghapusan data melalui sekretariat. Penghapusan akun diproses setelah verifikasi identitas.</p>' +
        '<h3>Iklan di aplikasi</h3>' +
        '<p>Aplikasi Android dapat menampilkan iklan banner dari Google AdMob (Google Mobile Ads SDK) di Beranda dan akhir artikel. ' +
        'SDK dapat memproses pengenal perangkat dan iklan, alamat IP, informasi teknis perangkat/aplikasi, serta data interaksi iklan ' +
        'untuk menayangkan, mengukur, dan mengamankan iklan. Kami tidak menerima data pembayaran Anda dari Google.</p>' +
        '<p>Di wilayah yang mewajibkan persetujuan, formulir Google muncul sebelum iklan dimuat. Anda dapat meninjau atau menarik ' +
        'pilihan kapan saja melalui tombol <b>Pengaturan Privasi Iklan</b> bila formulir tersebut tersedia. Tanpa persetujuan, ' +
        'iklan tidak dipersonalisasi atau tidak dimuat; fitur aplikasi tetap dapat digunakan. Pelajari ' +
        '<a href="https://policies.google.com/privacy" target="_blank" rel="noopener">Kebijakan Privasi Google</a> dan ' +
        '<a href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noopener">cara Google menggunakan informasi</a>.</p>' +
      '</div>' +
      '<div class="pad" style="display:flex;flex-direction:column;gap:8px;margin-top:14px">' +
        '<button type="button" class="btn block" data-act="fix">' + U.ic('chat') + 'Minta perbaikan data</button>' +
        '<button type="button" class="btn out block" data-act="del">' + U.ic('shieldlock') + 'Minta penghapusan data</button>' +
        '<button type="button" class="btn out block" data-act="ads-privacy">' + U.ic('shieldlock') + 'Pengaturan Privasi Iklan</button>' +
      '</div>' +
      '<div class="pad" style="margin-top:12px">' + UI.note('Permintaan diteruskan ke WhatsApp sekretariat dengan ringkasan akun Anda. ' +
        'Aplikasi tidak menghapus data secara langsung tanpa verifikasi identitas.') + '</div>' +
      '<div style="height:20px"></div></div>';
    return R.bar({ back: true, title: 'Privasi Data', eyebrow: 'Kendali atas data Anda' }) + html;
  }

  function privasiMount(el) {
    var p = ST.profile || {};
    function text(aksi) {
      return 'Assalamualaikum, saya ingin ' + aksi + ' data akun saya di MWCNU Pondok Aren.\n\n' +
        'Nama: ' + (p.nama || '-') + '\nEmail: ' + ST.email() + '\nNomor induk: ' + (p.nia || '(belum terbit)') +
        '\n\nMohon petunjuk langkah selanjutnya. Terima kasih.';
    }
    el.addEventListener('click', async function (e) {
      if (e.target.closest('[data-act="fix"]')) U.openExternal(U.waSekretariat(text('meminta perbaikan')));
      if (e.target.closest('[data-act="del"]')) {
        var ok = await U.confirm({
          title: 'Minta penghapusan data?',
          text: 'Permintaan akan diteruskan ke sekretariat. Penghapusan diproses setelah verifikasi identitas.',
          ok: 'Lanjutkan ke WhatsApp', danger: true
        });
        if (ok) U.openExternal(U.waSekretariat(text('meminta penghapusan')));
      }
      if (e.target.closest('[data-act="ads-privacy"]')) {
        if (!window.MWC_ADS) {
          U.toast('Pengaturan privasi iklan hanya tersedia di aplikasi Android.');
          return;
        }
        try {
          var res = await MWC_ADS.openPrivacyOptions();
          if (res && res.ok) U.toast('Preferensi privasi iklan diperbarui.');
          else if (res && res.reason === 'not-required') U.toast('Formulir privasi iklan tidak diwajibkan untuk wilayah ini.');
          else if (res && (res.reason === 'native-only' || res.reason === 'unavailable')) U.toast('Pengaturan privasi iklan hanya tersedia di aplikasi Android.');
          else if (!res || res.reason !== 'busy') U.toast('Pengaturan privasi iklan belum dapat dibuka. Coba lagi.');
        } catch (err) {
          U.toast('Pengaturan privasi iklan belum dapat dibuka. Coba lagi.');
        }
      }
    });
  }

  R.route('/profil', { title: 'Profil Saya', tabs: false, render: render, mount: mount });
  R.route('/keamanan', { title: 'Keamanan Akun', tabs: false, render: keamanan, mount: keamananMount });
  R.route('/privasi', { title: 'Privasi Data', tabs: false, render: privasi, mount: privasiMount });
})();
