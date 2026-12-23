/* Layar Kartu Anggota dan verifikasi kartu publik. */
(function () {
  'use strict';

  var side = 'front';

  /* Kartu digambar di kanvas 1011×638 dengan fungsi yang sama seperti situs
     (js/app.js: front/back/ensure). Dengan begitu tampilan, tanda tangan,
     stempel, dan QR identik dengan kartu resmi di web. */
  var stage = { pair: null, key: '', busy: false };

  function cardStage() {
    return '<div class="kta-canvas-wrap" id="kta-stage">' +
      '<canvas id="kta-canvas" class="kta-canvas" width="1011" height="638" role="img" aria-label="Kartu anggota MWCNU Pondok Aren"></canvas>' +
      '<div class="kta-loading" id="kta-loading"><span class="spin"></span></div>' +
    '</div>';
  }

  function profileKey(p) {
    return [p.nia, p.nama, p.tempat_lahir, p.tanggal_lahir, p.alamat, p.ranting,
      p.tingkat, p.pekerjaan, p.wadah, p.status, p.issued_at, p.foto_kta_url].join('|');
  }

  function photoPanel(p) {
    var src = U.img(p && p.foto_kta_url);
    return '<div class="kta-photo-panel">' +
      '<div class="kta-photo-thumb' + (src ? '' : ' empty') + '" aria-hidden="true">' +
        (src ? '<img src="' + U.attr(src) + '" alt="" onerror="this.parentNode.classList.add(\'empty\');this.remove()">' : U.ic('camera')) +
      '</div>' +
      '<div class="kta-photo-info">' +
        '<b>Foto KTA (pas foto formal 3×4)</b>' +
        '<small>Wajib pas foto formal: latar belakang putih polos, berpakaian rapi/formal, menghadap depan, wajah terlihat jelas, kepala dan bahu masuk bingkai. Harus berbeda dari foto profil.</small>' +
        '<button type="button" class="btn sm out" data-act="foto">' + U.ic('camera') + (src ? 'Ganti foto KTA' : 'Unggah foto KTA') + '</button>' +
      '</div>' +
      '<input type="file" id="kta-foto" accept="image/*" hidden>' +
    '</div>';
  }

  function cardSettings() {
    return { kartu: ST.setting('kartu') || {}, kontak: ST.setting('kontak') || {} };
  }

  function drawStage(el, which) {
    var cv = el.querySelector('#kta-canvas');
    if (!cv || !ST.profile) return Promise.resolve();
    var p = ST.profile;
    var key = profileKey(p);
    var ready = stage.pair && stage.key === key
      ? Promise.resolve(stage.pair)
      : Card.pair(p, cardSettings()).then(function (pair) {
        stage.pair = pair;
        stage.key = key;
        return pair;
      });
    return ready.then(function (pair) {
      var img = which === 'back' ? pair.back : pair.front;
      if (cv.width !== img.width || cv.height !== img.height) {
        cv.width = img.width;
        cv.height = img.height;
      }
      var c = cv.getContext('2d');
      c.clearRect(0, 0, cv.width, cv.height);
      c.drawImage(img, 0, 0);
      var load = el.querySelector('#kta-loading');
      if (load) load.hidden = true;
    }).catch(function () {
      var load = el.querySelector('#kta-loading');
      if (load) {
        load.innerHTML = '<span>Kartu belum dapat digambar. Periksa koneksi lalu muat ulang.</span>';
      }
    });
  }

  function drawQRTo(cv, nia) {
    if (!cv || !nia) return;
    var url = (window.MWC_APP.siteUrl || '') + '/v/' + encodeURIComponent(nia);
    try {
      var q = window.qrcode(0, 'M');
      q.addData(url);
      q.make();
      var n = q.getModuleCount(), size = cv.width, pad = Math.round(size * 0.06);
      var k = Math.floor((size - pad * 2) / n), ox = Math.floor((size - k * n) / 2), oy = ox;
      var c = cv.getContext('2d');
      c.fillStyle = '#FFFFFF'; c.fillRect(0, 0, size, size);
      c.fillStyle = '#07271C';
      for (var r = 0; r < n; r++) {
        for (var s = 0; s < n; s++) if (q.isDark(r, s)) c.fillRect(ox + s * k, oy + r * k, k, k);
      }
    } catch (e) {}
  }

  function drawBigQR(nia) {
    drawQRTo(document.getElementById('kta-qr-big'), nia);
  }

  function qrOverlay(p) {
    return '<div class="qr-view" id="qr-view" hidden>' +
      '<div class="qr-panel">' +
        '<button type="button" class="qr-close" data-act="qr-close" aria-label="Tutup QR">' + U.ic('x') + '</button>' +
        '<img class="qr-logo" src="assets/logo.png" alt="">' +
        '<span class="qr-eyebrow">Kartu Anggota MWCNU</span>' +
        '<h2>' + U.esc(p.nama || 'Anggota') + '</h2>' +
        '<span class="qr-nia mono">' + U.esc(p.nia || '') + '</span>' +
        '<div class="qr-big"><canvas id="kta-qr-big" width="720" height="720" aria-label="QR verifikasi kartu ukuran besar"></canvas></div>' +
        '<p class="qr-hint">Tunjukkan QR ini kepada petugas untuk memindai keabsahan kartu.</p>' +
        '<button type="button" class="btn block" data-act="qr-close">Tutup</button>' +
      '</div>' +
    '</div>';
  }

  function steps(state) {
    var labels = ['Buat akun', 'Lengkapi data', 'Verifikasi'];
    var cls = state === 'verified' ? ['done', 'done', 'done']
      : state === 'pending' ? ['done', 'done', 'now'] : ['now', '', ''];
    return '<div class="steps">' + labels.map(function (l, i) {
      return '<div class="step ' + cls[i] + '"><span class="dot">' + (cls[i] === 'done' ? U.ic('check') : (i + 1)) + '</span><span>' + l + '</span></div>';
    }).join('') + '</div>';
  }

  function guest() {
    var html = '<div class="scroll" id="scroll">' +
      '<div class="guest">' +
        '<div class="box">' + U.ic('idcard') + '</div>' +
        '<h3>Masuk untuk membuka KTA</h3>' +
        '<p>Kartu anggota berisi data pribadi. Masuk atau buat akun untuk melihat kartu, mengunduh PDF, dan memantau verifikasi.</p>' +
        '<div class="acts">' +
          '<button type="button" class="btn block" data-go="/masuk">' + U.ic('login') + 'Masuk</button>' +
          '<button type="button" class="btn out block" data-go="/daftar">' + U.ic('userplus') + 'Buat akun</button>' +
        '</div>' +
      '</div>' +
      UI.sec('Yang Anda dapat') +
      '<div class="list">' +
        UI.row({ icon: 'idcard', title: 'Kartu anggota resmi', sub: 'PDF ukuran kartu dan A4 siap potong', tone: 'kta', path: '/daftar' }) +
        UI.row({ icon: 'qr', title: 'QR verifikasi', sub: 'Diperiksa siapa pun lewat halaman publik', tone: 'kta', path: '/verifikasi' }) +
        UI.row({ icon: 'badge', title: 'Status verifikasi', sub: 'Dipantau sampai disetujui pengurus', tone: 'kta', path: '/kta' }) +
        UI.row({ icon: 'shieldcheck', title: 'Data Anda terlindungi', sub: 'Hanya Anda dan pengurus yang dapat melihat', tone: 'sys', path: '/privasi' }) +
      '</div>' +
      '<div style="height:20px"></div></div>';
    return R.bar({ title: 'Kartu Anggota', eyebrow: 'Keanggotaan digital MWCNU' }) + html;
  }

  function pendingView(p, rejected) {
    var msg = rejected
      ? '<div class="pending-box bad"><b>Pengajuan belum disetujui.</b> Hubungi pengurus ranting atau sekretariat ' +
        'agar pengajuan dapat diperbaiki dan diperiksa ulang. Nomor induk hanya diterbitkan setelah pengurus menyetujui.</div>'
      : '<div class="pending-box"><b>Menunggu verifikasi pengurus.</b> Kartu baru sah dan QR diterbitkan setelah ' +
        'pengurus ranting atau sekretariat menyetujui. Nomor induk diterbitkan otomatis oleh sistem.</div>';

    var html = '<div class="scroll" id="scroll">' +
      '<div class="kta-wrap">' +
        cardStage() +
        '<div class="side-toggle">' +
          '<button type="button" data-side="front" aria-pressed="true">Depan</button>' +
          '<button type="button" data-side="back" aria-pressed="false">Belakang</button>' +
        '</div>' +
        '<div class="card-tools">' +
          '<button type="button" class="btn out" disabled>' + U.ic('filedown') + 'PDF</button>' +
          '<button type="button" class="btn out" disabled>' + U.ic('gallery') + 'Gambar</button>' +
          '<button type="button" class="btn out" disabled>' + U.ic('share') + 'Bagikan</button>' +
        '</div>' +
        photoPanel(p) +
      '</div>' +
      msg +
      steps('pending') +
      '<div class="pad" style="margin-top:12px"><button type="button" class="btn gold block" data-act="wa">' + U.ic('chat') + 'Ajukan verifikasi lewat WhatsApp</button></div>' +
      '<div class="pad" style="margin-top:8px;display:flex;gap:8px">' +
        '<button type="button" class="btn out" style="flex:1" data-act="refresh">' + U.ic('clock') + 'Perbarui status</button>' +
        '<button type="button" class="btn out" style="flex:1" data-go="/profil">' + U.ic('userplus') + 'Lengkapi data</button>' +
      '</div>' +
      UI.sec('Pengaturan akun') +
      '<div class="list">' +
        UI.row({ icon: 'idcard', title: 'Profil Saya', sub: 'Data diri dan keanggotaan', tone: 'kta', path: '/profil' }) +
        UI.row({ icon: 'key', title: 'Keamanan Akun', sub: 'Kata sandi dan email', tone: 'sys', path: '/keamanan' }) +
        UI.row({ icon: 'shieldlock', title: 'Privasi Data', sub: 'Perbaikan atau penghapusan data', tone: 'sys', path: '/privasi' }) +
      '</div>' +
      '<div class="pad" style="margin-top:10px"><button type="button" class="btn out block" data-act="out">' + U.ic('lock') + 'Keluar</button></div>' +
      '<div style="height:20px"></div></div>';
    return R.bar({ title: 'Kartu Anggota', eyebrow: 'Menunggu verifikasi' }) + html;
  }

  function verifiedView(p) {
    var html = '<div class="scroll" id="scroll">' +
      '<div class="kta-wrap">' +
        cardStage() +
        '<div class="side-toggle">' +
          '<button type="button" data-side="front" aria-pressed="true">Depan</button>' +
          '<button type="button" data-side="back" aria-pressed="false">Belakang</button>' +
        '</div>' +
        '<div class="card-tools">' +
          '<button type="button" class="btn out" data-act="pdf">' + U.ic('filedown') + 'PDF</button>' +
          '<button type="button" class="btn out" data-act="a4">' + U.ic('clipboard') + 'A4</button>' +
          '<button type="button" class="btn out" data-act="png">' + U.ic('gallery') + 'Gambar</button>' +
          '<button type="button" class="btn out" data-act="share">' + U.ic('share') + 'Bagikan</button>' +
        '</div>' +
        photoPanel(p) +
        '<button type="button" class="btn block qr-promo" data-act="qr">' + U.ic('qr') + 'Tampilkan QR besar untuk dipindai</button>' +
      '</div>' +
      steps('verified') +
      '<div class="pad" style="margin-top:12px"><button type="button" class="btn out block" data-go="/verifikasi/' + encodeURIComponent(p.nia || '') + '">' +
        U.ic('qr') + 'Periksa kartu di halaman publik</button></div>' +
      UI.sec('Pengaturan akun') +
      '<div class="list">' +
        UI.row({ icon: 'idcard', title: 'Profil Saya', sub: 'Data diri dan keanggotaan', tone: 'kta', path: '/profil' }) +
        UI.row({ icon: 'key', title: 'Keamanan Akun', sub: 'Kata sandi dan email', tone: 'sys', path: '/keamanan' }) +
        UI.row({ icon: 'shieldlock', title: 'Privasi Data', sub: 'Perbaikan atau penghapusan data', tone: 'sys', path: '/privasi' }) +
      '</div>' +
      '<div class="pad" style="margin-top:10px"><button type="button" class="btn out block" data-act="out">' + U.ic('lock') + 'Keluar</button></div>' +
      '<div style="height:20px"></div></div>';
    return R.bar({ title: 'Kartu Anggota', eyebrow: 'Keanggotaan digital MWCNU' }) + html + qrOverlay(p);
  }

  function render() {
    var state = ST.ktaState();
    if (state === 'guest') return guest();
    var p = ST.profile;
    if (!p) {
      return R.bar({ title: 'Kartu Anggota' }) + '<div class="scroll">' +
        U.skeleton(4) + '<div class="pad" style="margin-top:12px"><button class="btn block" data-act="refresh">' + U.ic('clock') + 'Muat ulang data</button></div></div>';
    }
    if (state === 'verified') return verifiedView(p);
    return pendingView(p, state === 'rejected');
  }

  function swapSide(el, next) {
    side = next;
    el.querySelectorAll('[data-side]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-side') === side));
    });
    drawStage(el, side);
  }

  function busy(btn, label) {
    if (!btn) return function () {};
    var old = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = '<span class="spin"></span>' + label;
    return function () { btn.disabled = false; btn.innerHTML = old; };
  }

  function openQr(el) {
    var p = ST.profile;
    var view = el.querySelector('#qr-view');
    if (!view || !p || !p.nia) return;
    view.hidden = false;
    drawBigQR(p.nia);
  }

  function closeQr(el) {
    var view = el.querySelector('#qr-view');
    if (view) view.hidden = true;
  }

  function mount(el) {
    var p = ST.profile;
    var state = ST.ktaState();
    side = 'front';
    if (state !== 'guest' && p) drawStage(el, side);

    var fotoInput = el.querySelector('#kta-foto');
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
        if (!window.MWC_MEDIA || !MWC_MEDIA.passport) { U.toast('Pemroses foto belum siap. Muat ulang aplikasi.'); return; }
        var undo = busy(fotoBtn, 'Mengunggah…');
        U.toast('Memeriksa foto KTA…');
        var unggah = null;
        try {
          var hasil = await MWC_MEDIA.passport(file);
          var profilSekarang = (ST.profile && ST.profile.foto_url) || '';
          if (MWC_MEDIA.sameAsPhoto && await MWC_MEDIA.sameAsPhoto(file, profilSekarang)) {
            throw new Error('Foto KTA tidak boleh sama dengan foto profil. Gunakan pas foto formal yang berbeda.');
          }
          unggah = await MWC.api.uploadImage(hasil.blob, 'kta');
          var lama = (ST.profile && ST.profile.foto_kta_url) || '';
          await MWC.api.setKtaPhoto(unggah.url);
          if (lama && MWC.api.imagePath && MWC.api.imagePath(lama)) MWC.api.deleteImage(MWC.api.imagePath(lama));
          await ST.refreshUser();
          stage.key = ''; stage.pair = null;
          U.toast('Foto KTA diperbarui.');
          R.rerender();
        } catch (err) {
          if (unggah && unggah.path) MWC.api.deleteImage(unggah.path);
          var pesan = String((err && err.message) || '').toLowerCase();
          if (pesan === 'session') U.toast('Sesi berakhir. Masuk kembali untuk mengganti foto KTA.');
          else if (err && err.message && /(foto|latar|wajah|resolusi|ukuran|berkas|orientasi|terlalu besar|format|penyimpanan|berhak|diunggah|berbeda|sama)/.test(pesan)) U.toast(err.message);
          else U.toast('Foto KTA belum dapat diperbarui. Periksa koneksi lalu coba lagi.');
        } finally { undo(); }
      });
    }

    el.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      if (!e.target.closest('[data-act="qr"]')) return;
      e.preventDefault();
      openQr(el);
    });

    el.addEventListener('click', async function (e) {
      if (e.target.closest('[data-act="qr"]')) { openQr(el); return; }
      if (e.target.closest('[data-act="qr-close"]')) { closeQr(el); return; }

      var sd = e.target.closest('[data-side]');
      if (sd) { swapSide(el, sd.getAttribute('data-side')); return; }

      if (e.target.closest('[data-act="refresh"]')) {
        var done = busy(e.target.closest('button'), 'Memuat…');
        await ST.refreshUser();
        done();
        R.rerender();
        U.toast('Status diperbarui.');
        return;
      }

      if (e.target.closest('[data-act="out"]')) {
        var ok = await U.confirm({ title: 'Keluar dari akun?', text: 'Anda perlu masuk kembali untuk membuka kartu anggota.', ok: 'Keluar', danger: true });
        if (ok) { ST.signOut(); R.go('/beranda'); }
        return;
      }

      if (e.target.closest('[data-act="wa"]')) {
        var pr = ST.profile || {};
        var t = 'Assalamualaikum, saya mengajukan verifikasi kartu anggota MWCNU Pondok Aren.\n\n' +
          'Nama: ' + (pr.nama || '-') + '\nNo. HP: ' + (pr.hp || '-') +
          '\nTempat, tgl lahir: ' + (pr.tempat_lahir || '-') + ', ' + (pr.tanggal_lahir || '-') +
          '\nAlamat: ' + (pr.alamat || '-') + '\nWilayah: ' + (pr.tingkat === 'PRNU' ? 'PRNU ' + (pr.ranting || '-') : 'MWCNU') +
          '\nWadah khidmah: ' + (pr.wadah || '-') + '\nPekerjaan: ' + (pr.pekerjaan || '-') +
          '\nEmail: ' + ST.email() + '\n\nMohon diverifikasi. Saya siap melampirkan foto bila diperlukan. Terima kasih.';
        U.openExternal(U.waSekretariat(t));
        return;
      }

      var act = e.target.closest('[data-act]');
      if (!act) return;
      var a = act.getAttribute('data-act');
      if (a !== 'pdf' && a !== 'a4' && a !== 'png' && a !== 'share') return;
      if (state !== 'verified') return;
      var undo = busy(act, a === 'pdf' || a === 'a4' ? 'Menyiapkan…' : a === 'png' ? 'Menyimpan…' : 'Membagikan…');
      try {
        var settings = { kartu: ST.setting('kartu') || {}, kontak: ST.setting('kontak') || {} };
        if (a === 'pdf') await Card.pdf(p, settings);
        else if (a === 'a4') await Card.a4(p, settings);
        else if (a === 'png') await Card.png(p, settings);
        else await Card.share(p, settings);
        if (a !== 'share') U.toast(a === 'pdf' ? 'PDF kartu disiapkan.' : a === 'a4' ? 'PDF A4 siap potong disiapkan.' : 'Gambar kartu disimpan.');
      } catch (err) {
        U.toast('Gagal menyiapkan kartu. Coba lagi.');
      } finally { undo(); }
    });
  }

  /* --------------------------------------------------------------- verifikasi */
  var scanStream = null;
  var scanRAF = 0;

  /* Ambil nomor induk dari isi QR. Kartu resmi menyimpan tautan
     https://www.mwcnupondokaren.or.id/v/<nia>, tetapi nomor mentah juga
     diterima agar QR buatan pengurus tetap terbaca. */
  function niaFromScan(text) {
    var s = String(text || '').trim().toUpperCase();
    var m = s.match(/(MWC-\d{2}-\d{2}-\d{6}-\d)/);
    return m ? m[1] : '';
  }

  function scanClose() {
    var view = document.getElementById('scan-view');
    if (scanRAF) { cancelAnimationFrame(scanRAF); scanRAF = 0; }
    if (scanStream) {
      try { scanStream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {}
      scanStream = null;
    }
    var video = document.getElementById('scan-video');
    if (video) { try { video.pause(); } catch (e) {} try { video.srcObject = null; } catch (e) {} }
    if (view) view.hidden = true;
  }

  function verifikasi(params) {
    var nia = params && params.nia ? decodeURIComponent(params.nia) : '';
    var canScan = ST.canScan();
    var intro = canScan
      ? 'Pindai QR pada kartu atau masukkan nomor induk. Pemindai QR hanya tersedia untuk Super Admin, Pengurus, dan Editor.'
      : 'Masukkan nomor induk untuk memeriksa keabsahan kartu. Halaman ini terbuka untuk umum.';
    var html = '<div class="scroll" id="scroll">' +
      '<div class="verify-hero"><span class="box">' + U.ic('qr') + '</span>' +
        '<h2>Periksa kartu anggota</h2><p>' + intro + '</p></div>' +
      (canScan ? '<div class="pad" style="padding-bottom:14px"><button type="button" class="btn block" data-act="scan">' + U.ic('qr') + 'Pindai QR pada kartu</button></div>' : '') +
      '<form class="form pad-x" id="v-form" novalidate>' +
        '<label class="fld"><span>Nomor Induk Anggota</span>' +
          '<input id="v-nia" name="nia" placeholder="MWC-04-26-000128-9" inputmode="text" autocapitalize="characters" autocomplete="off" spellcheck="false" value="' + U.attr(nia) + '"></label>' +
        '<p class="form-msg" id="v-msg" role="status"></p>' +
        '<button type="submit" class="btn block">' + U.ic('shieldcheck') + 'Periksa keabsahan</button>' +
      '</form>' +
      '<div id="v-result"></div>' +
      '<div style="height:20px"></div></div>' +
      (canScan ? '<div class="scan-view" id="scan-view" hidden>' +
        '<div class="scan-panel">' +
          '<div class="scan-stage"><video id="scan-video" playsinline muted autoplay></video>' +
            '<span class="scan-box" aria-hidden="true"></span></div>' +
          '<p class="scan-hint" id="scan-hint">Arahkan kamera ke QR pada kartu anggota.</p>' +
          '<button type="button" class="btn block" data-act="scan-close">Tutup pemindai</button>' +
        '</div>' +
      '</div>' : '');
    return R.bar({ back: true, title: 'Verifikasi Kartu', eyebrow: 'Layanan publik' }) + html;
  }

  function verifikasiMount(el, params) {
    var form = el.querySelector('#v-form');
    if (!form) return;
    function check(nia) {
      var msg = el.querySelector('#v-msg');
      var box = el.querySelector('#v-result');
      if (!nia) {
        msg.textContent = 'Nomor induk wajib diisi.';
        msg.className = 'form-msg bad';
        return;
      }
      /* Tolak nomor yang bentuknya salah sebelum memanggil server: nomor
         karangan tidak perlu menghabiskan kuota verifikasi. Aturannya sama
         dengan halaman /v/<nia> di situs. */
      var m = /^MWC-(\d{2})-(\d{2})-(\d{6})-(\d)$/.exec(nia);
      if (!m) {
        msg.textContent = '';
        box.innerHTML = '<div class="verify-card bad">' + U.ic('x') +
          '<b>Format nomor tidak dikenali</b><p>Nomor induk berbentuk <b>MWC-00-00-000000-0</b>. ' +
          'Pastikan QR dipindai dari kartu anggota MWCNU Pondok Aren yang asli.</p></div>';
        return;
      }
      if (MWC_NIA_CD(m[1] + m[2] + m[3]) !== +m[4]) {
        msg.textContent = '';
        box.innerHTML = '<div class="verify-card bad">' + U.ic('x') +
          '<b>Angka cek tidak cocok</b><p>Nomor ini kemungkinan salah ketik atau tidak asli. ' +
          'Periksa kembali angka terakhir pada kartu.</p></div>';
        return;
      }
      msg.textContent = 'Memeriksa…';
      msg.className = 'form-msg';
      box.innerHTML = '';
      MWC.api.verifyNia(nia).then(function (rows) {
        var r = Array.isArray(rows) ? rows[0] : rows;
        if (!r || !r.verified) {
          msg.textContent = '';
          box.innerHTML = '<div class="verify-card bad">' + U.ic('x') +
            '<b>Kartu tidak ditemukan</b><p>Nomor induk tidak terdaftar atau kartu belum terverifikasi. Periksa kembali penulisan nomor.</p></div>';
          return;
        }
        msg.textContent = '';
        box.innerHTML = '<div class="verify-card ok">' + U.ic('shieldcheck') +
          '<b>Kartu sah dan terverifikasi</b>' +
          '<div class="vrow"><span>Nama</span><b>' + U.esc(r.nama || '—') + '</b></div>' +
          '<div class="vrow"><span>Wilayah</span><b>' + U.esc(r.wilayah || '—') + '</b></div>' +
          '<div class="vrow"><span>Status</span><b>Terverifikasi</b></div>' +
          '<p class="fine">Nama ditampilkan dalam bentuk inisial untuk melindungi data anggota.</p></div>';
      }).catch(function (err) {
        msg.textContent = '';
        if (err && err.status === 429) {
          box.innerHTML = '<div class="verify-card wait">' + U.ic('clock') +
            '<b>Terlalu banyak permintaan</b><p>Tunggu sekitar satu menit, lalu periksa kembali.</p></div>';
          return;
        }
        box.innerHTML = '<div class="verify-card wait">' + U.ic('clock') +
          '<b>Layanan tidak dapat dijangkau</b><p>Ini bukan berarti kartu tidak asli. Periksa koneksi internet lalu coba lagi.</p></div>';
      });
    }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      check(String(el.querySelector('#v-nia').value || '').trim().toUpperCase());
    });

    /* ---------------------------------------------------- pemindai kamera */
    function startScan() {
      if (!ST.canScan()) {
        U.toast('Pemindai QR hanya untuk Super Admin, Pengurus, dan Editor.');
        return;
      }
      var view = el.querySelector('#scan-view');
      var video = el.querySelector('#scan-video');
      var hint = el.querySelector('#scan-hint');
      if (!view || !video) return;

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        U.toast('Kamera tidak tersedia di perangkat ini. Masukkan nomor secara manual.');
        return;
      }
      if (!window.jsQR) {
        U.toast('Pemindai QR belum siap. Masukkan nomor secara manual.');
        return;
      }

      view.hidden = false;
      if (hint) hint.textContent = 'Menyiapkan kamera…';

      navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } }
      }).then(function (stream) {
        scanStream = stream;
        video.srcObject = stream;
        var play = video.play();
        if (play && play.catch) play.catch(function () {});
        if (hint) hint.textContent = 'Arahkan kamera ke QR pada kartu anggota.';

        var canvas = document.createElement('canvas');
        var ctx = canvas.getContext('2d', { willReadFrequently: true });

        function frame() {
          if (!scanStream) return;
          scanRAF = requestAnimationFrame(frame);
          if (!video.videoWidth || !video.videoHeight) return;

          var w = video.videoWidth;
          var h = video.videoHeight;
          canvas.width = w;
          canvas.height = h;
          try { ctx.drawImage(video, 0, 0, w, h); } catch (e) { return; }

          var img;
          try { img = ctx.getImageData(0, 0, w, h); } catch (e) { return; }
          var code = null;
          try { code = window.jsQR(img.data, w, h, { inversionAttempts: 'dontInvert' }); } catch (e) { return; }
          if (!code || !code.data) return;

          var nia = niaFromScan(code.data);
          if (!nia) {
            if (hint) hint.textContent = 'QR terbaca, tetapi bukan kartu MWCNU Pondok Aren. Coba QR lain.';
            return;
          }
          scanClose();
          var input = el.querySelector('#v-nia');
          if (input) input.value = nia;
          check(nia);
        }

        scanRAF = requestAnimationFrame(frame);
      }).catch(function () {
        scanClose();
        U.toast('Kamera tidak dapat dibuka. Periksa izin kamera lalu coba lagi.');
      });
    }

    el.addEventListener('click', function (e) {
      if (e.target.closest('[data-act="scan"]')) { startScan(); return; }
      if (e.target.closest('[data-act="scan-close"]')) scanClose();
    });

    if (params && params.nia) check(decodeURIComponent(params.nia));
  }

  R.route('/kta', { tab: 'kta', title: 'Kartu Anggota', render: render, mount: mount });
  R.route('/verifikasi', { title: 'Verifikasi Kartu', tabs: false, render: verifikasi, mount: verifikasiMount, unmount: scanClose });
  R.route('/verifikasi/:nia', { title: 'Verifikasi Kartu', tabs: false, render: verifikasi, mount: verifikasiMount, unmount: scanClose });
})();
