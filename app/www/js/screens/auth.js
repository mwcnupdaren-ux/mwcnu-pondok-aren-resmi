/* Layar masuk, daftar, dan lupa kata sandi. */
(function () {
  'use strict';

  function field(o) {
    return '<label class="fld">' +
      '<span>' + U.esc(o.label) + (o.required ? ' *' : '') + '</span>' +
      (o.type === 'password'
        ? '<span class="pw"><input name="' + o.name + '" type="password" autocomplete="' + (o.ac || 'current-password') + '"' +
          (o.required ? ' required' : '') + ' placeholder="' + U.attr(o.ph || '') + '">' +
          '<button type="button" class="pw-tgl" data-pw aria-label="Tampilkan kata sandi">' + U.ic('key') + '</button></span>'
        : '<input name="' + o.name + '" type="' + (o.type || 'text') + '"' +
          (o.ac ? ' autocomplete="' + o.ac + '"' : '') + (o.required ? ' required' : '') +
          (o.inputmode ? ' inputmode="' + o.inputmode + '"' : '') +
          ' placeholder="' + U.attr(o.ph || '') + '">') +
      '</label>';
  }

  function authHero(title, text) {
    return '<div class="auth-hero"><img src="assets/logo.png" alt="" width="56" height="56">' +
      '<h2>' + U.esc(title) + '</h2><p>' + U.esc(text) + '</p></div>';
  }

  function msg(el, text, bad) {
    var m = el.querySelector('.form-msg');
    if (!m) return;
    m.textContent = text || '';
    m.className = 'form-msg' + (bad ? ' bad' : '');
  }

  function busy(btn, on, label) {
    if (!btn) return;
    if (on) { btn.dataset.old = btn.innerHTML; btn.disabled = true; btn.innerHTML = '<span class="spin"></span>' + (label || 'Memproses…'); }
    else { btn.disabled = false; btn.innerHTML = btn.dataset.old || btn.innerHTML; }
  }

  function finish() {
    var p = ST.profile;
    if (p && p.nama) R.go('/kta', { replace: true });
    else R.go('/profil', { replace: true });
  }

  /* ------------------------------------------------------------------ masuk */
  function masuk() {
    var html = '<div class="scroll" id="scroll">' +
      authHero('Masuk ke akun Anda', 'Gunakan email dan kata sandi yang terdaftar.') +
      '<form class="form pad-x" id="auth-form" novalidate>' +
        field({ name: 'email', label: 'Email', type: 'email', ac: 'email', inputmode: 'email', required: true, ph: 'nama@email.com' }) +
        field({ name: 'password', label: 'Kata sandi', type: 'password', ac: 'current-password', required: true, ph: 'Minimal 6 karakter' }) +
        '<div class="form-row"><span></span><button type="button" class="link" data-go="/lupa">Lupa kata sandi?</button></div>' +
        '<p class="form-msg" role="status"></p>' +
        '<button type="submit" class="btn block">' + U.ic('login') + 'Masuk</button>' +
      '</form>' +
      '<p class="auth-alt">Belum punya akun? <button type="button" class="link" data-go="/daftar">Buat akun</button></p>' +
      '<div class="pad" style="margin-top:12px"><button type="button" class="btn out block" data-go="/verifikasi">' + U.ic('qr') + 'Cek kartu tanpa masuk</button></div>' +
      '<div style="height:20px"></div></div>';
    return R.bar({ back: true, title: 'Masuk', eyebrow: 'Akun anggota' }) + html;
  }

  function masukMount(el) {
    var f = el.querySelector('#auth-form');
    f.addEventListener('submit', async function (e) {
      e.preventDefault();
      var email = (f.querySelector('[name=email]').value || '').trim().toLowerCase();
      var pw = f.querySelector('[name=password]').value || '';
      if (!email || !pw) { msg(el, 'Email dan kata sandi wajib diisi.', true); return; }
      var btn = f.querySelector('[type=submit]');
      busy(btn, true, 'Masuk…');
      try {
        await MWC.api.signIn(email, pw);
        await ST.refreshUser();
        msg(el, '');
        finish();
      } catch (err) {
        msg(el, MWC.api.authError(err && err.message || err), true);
      } finally { busy(btn, false); }
    });
  }

  /* ------------------------------------------------------------------ daftar */
  var lastEmail = '';

  function daftar() {
    var html = '<div class="scroll" id="scroll">' +
      authHero('Buat akun anggota', 'Satu akun untuk KTA digital, konsultasi, dan layanan warga.') +
      '<form class="form pad-x" id="auth-form" novalidate>' +
        field({ name: 'nama', label: 'Nama lengkap', ac: 'name', required: true, ph: 'Sesuai kartu identitas' }) +
        field({ name: 'email', label: 'Email aktif', type: 'email', ac: 'email', inputmode: 'email', required: true, ph: 'nama@email.com' }) +
        field({ name: 'password', label: 'Kata sandi', type: 'password', ac: 'new-password', required: true, ph: 'Minimal 6 karakter' }) +
        field({ name: 'password2', label: 'Ulangi kata sandi', type: 'password', ac: 'new-password', required: true, ph: 'Ulangi kata sandi' }) +
        '<label class="check"><input type="checkbox" name="setuju" required> <span>Saya menyetujui data saya diproses untuk keanggotaan dan layanan MWCNU Pondok Aren.</span></label>' +
        '<p class="form-msg" role="status"></p>' +
        '<button type="submit" class="btn block">' + U.ic('userplus') + 'Buat akun</button>' +
      '</form>' +
      '<p class="auth-alt">Sudah punya akun? <button type="button" class="link" data-go="/masuk">Masuk</button></p>' +
      '<div style="height:20px"></div></div>';
    return R.bar({ back: true, title: 'Buat Akun', eyebrow: 'Keanggotaan digital' }) + html;
  }

  function daftarMount(el) {
    var f = el.querySelector('#auth-form');
    f.addEventListener('submit', async function (e) {
      e.preventDefault();
      var nama = (f.querySelector('[name=nama]').value || '').trim();
      var email = (f.querySelector('[name=email]').value || '').trim().toLowerCase();
      var pw = f.querySelector('[name=password]').value || '';
      var pw2 = f.querySelector('[name=password2]').value || '';
      var setuju = f.querySelector('[name=setuju]').checked;
      if (!nama) { msg(el, 'Nama lengkap wajib diisi.', true); return; }
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { msg(el, 'Format email belum benar.', true); return; }
      if (pw.length < 6) { msg(el, 'Kata sandi minimal 6 karakter.', true); return; }
      if (pw !== pw2) { msg(el, 'Kedua kata sandi belum sama.', true); return; }
      if (!setuju) { msg(el, 'Centang persetujuan pemrosesan data untuk melanjutkan.', true); return; }
      var btn = f.querySelector('[type=submit]');
      busy(btn, true, 'Mendaftar…');
      try {
        lastEmail = email;
        var res = await MWC.api.signUp(email, pw, nama);
        if (res && res.needsConfirm) {
          el.querySelector('#scroll').innerHTML =
            '<div class="guest"><div class="box">' + U.ic('mail') + '</div>' +
            '<h3>Periksa email Anda</h3><p>Kami mengirim tautan konfirmasi ke <b>' + U.esc(email) + '</b>. ' +
            'Buka tautan tersebut, lalu masuk ke aplikasi.</p>' +
            '<div class="acts"><button type="button" class="btn block" data-go="/masuk">' + U.ic('login') + 'Sudah konfirmasi, masuk</button>' +
            '<button type="button" class="btn out block" data-act="resend">Kirim ulang email konfirmasi</button></div></div>' +
            '<p class="form-msg" id="resend-msg" role="status"></p>' +
            '<div style="height:20px"></div>';
          var rb = el.querySelector('[data-act="resend"]');
          rb.addEventListener('click', async function () {
            rb.disabled = true;
            var old = rb.innerHTML;
            rb.innerHTML = '<span class="spin"></span>Mengirim…';
            try {
              await MWC.api.resend(lastEmail);
              el.querySelector('#resend-msg').textContent = 'Email konfirmasi dikirim ulang. Periksa kotak masuk dan folder spam.';
            } catch (err) {
              el.querySelector('#resend-msg').textContent = MWC.api.authError(err && err.message || err);
            }
            rb.disabled = false;
            rb.innerHTML = old;
          });
          return;
        }
        await ST.refreshUser();
        finish();
      } catch (err) {
        msg(el, MWC.api.authError(err && err.message || err), true);
      } finally { busy(btn, false); }
    });
  }

  /* -------------------------------------------------------------------- lupa */
  function lupa() {
    var html = '<div class="scroll" id="scroll">' +
      authHero('Lupa kata sandi?', 'Masukkan email akun. Kami kirim tautan untuk membuat kata sandi baru.') +
      '<form class="form pad-x" id="auth-form" novalidate>' +
        field({ name: 'email', label: 'Email terdaftar', type: 'email', ac: 'email', inputmode: 'email', required: true, ph: 'nama@email.com' }) +
        '<p class="form-msg" role="status"></p>' +
        '<button type="submit" class="btn block">' + U.ic('mail') + 'Kirim tautan reset</button>' +
      '</form>' +
      '<p class="auth-alt">Ingat kata sandi? <button type="button" class="link" data-go="/masuk">Masuk</button></p>' +
      '<div class="pad" style="margin-top:12px">' + UI.note('Tautan reset membuka situs MWCNU di browser. Setelah kata sandi baru dibuat, kembali ke aplikasi dan masuk.') + '</div>' +
      '<div style="height:20px"></div></div>';
    return R.bar({ back: true, title: 'Lupa Sandi', eyebrow: 'Pemulihan akun' }) + html;
  }

  function lupaMount(el) {
    var f = el.querySelector('#auth-form');
    f.addEventListener('submit', async function (e) {
      e.preventDefault();
      var email = (f.querySelector('[name=email]').value || '').trim().toLowerCase();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { msg(el, 'Format email belum benar.', true); return; }
      var btn = f.querySelector('[type=submit]');
      busy(btn, true, 'Mengirim…');
      try {
        await MWC.api.recover(email);
        msg(el, 'Jika email terdaftar, tautan reset sudah dikirim. Periksa kotak masuk dan folder spam.');
        f.querySelector('[name=email]').value = '';
      } catch (err) {
        msg(el, MWC.api.authError(err && err.message || err), true);
      } finally { busy(btn, false); }
    });
  }

  /* ----------------------------------------------------------- interaksi umum */
  function commonMount(el) {
    el.addEventListener('click', function (e) {
      var t = e.target.closest('[data-pw]');
      if (t) {
        var inp = t.parentNode.querySelector('input');
        if (!inp) return;
        inp.type = inp.type === 'password' ? 'text' : 'password';
        t.setAttribute('aria-label', inp.type === 'password' ? 'Tampilkan kata sandi' : 'Sembunyikan kata sandi');
        return;
      }
      if (e.target.closest('[data-act="resend"]')) {
        return;
      }
    });
  }

  R.route('/masuk', { title: 'Masuk', tabs: false, render: masuk, mount: function (el) { commonMount(el); masukMount(el); } });
  R.route('/daftar', { title: 'Buat Akun', tabs: false, render: daftar, mount: function (el) { commonMount(el); daftarMount(el); } });
  R.route('/lupa', { title: 'Lupa Sandi', tabs: false, render: lupa, mount: function (el) { commonMount(el); lupaMount(el); } });
})();
