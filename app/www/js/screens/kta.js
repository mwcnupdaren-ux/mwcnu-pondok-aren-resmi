/* Layar Kartu Anggota dan verifikasi kartu publik. */
(function () {
  'use strict';

  var side = 'front';

  function initials(name) { return U.initials(name); }

  function pejabat() {
    var k = ST.setting('kartu') || {};
    return Array.isArray(k.pejabat) ? k.pejabat : [];
  }

  function cardFront(p, pending) {
    var place = [p.wadah, p.tingkat === 'PRNU' && p.ranting ? 'PRNU ' + p.ranting : ''].filter(Boolean).join(' · ');
    return '<div class="kta-card' + (pending ? ' pending' : '') + '">' +
      (pending ? '<div class="watermark">BELUM TERVERIFIKASI</div>' : '') +
      '<div class="kta-head"><img src="assets/logo.png" alt="">' +
        '<span class="kta-org">MWCNU<br>PONDOK AREN</span>' +
        '<span class="kta-tag">KARTU ANGGOTA</span></div>' +
      '<div class="kta-main">' +
        '<div class="kta-photo">' + U.esc(initials(p.nama)) + '</div>' +
        '<div class="kta-id">' +
          '<small>Nama</small><b>' + U.esc(p.nama || 'Anggota') + '</b>' +
          '<small style="margin-top:5px">Nomor Induk</small>' +
          '<b class="nia mono">' + (pending ? 'BELUM DITERBITKAN' : U.esc(p.nia || '')) + '</b>' +
          '<span class="place">' + U.esc(place || 'Jama’ah MWCNU Pondok Aren') + '</span>' +
        '</div>' +
        (pending ? '<div class="kta-qr locked">' + U.ic('lock') + '</div>'
          : '<div class="kta-qr" data-act="qr" role="button" tabindex="0" aria-label="Perbesar QR verifikasi">' +
            '<canvas id="kta-qr" width="240" height="240" aria-label="QR verifikasi kartu"></canvas></div>') +
      '</div>' +
      '<div class="kta-foot"><span>Masa khidmat 2025–2030</span><span>mwcnupondokaren.or.id</span></div>' +
    '</div>';
  }

  function cardBack(p) {
    var pj = pejabat();
    var p1 = pj[0] || { j: 'Rois Syuriyah', n: '—' };
    var p2 = pj[1] || { j: 'Ketua Tanfidziyah', n: '—' };
    return '<div class="kta-card back">' +
      '<div class="kta-head"><img src="assets/logo.png" alt="">' +
        '<span class="kta-org">MWCNU<br>PONDOK AREN</span>' +
        '<span class="kta-tag">KETENTUAN</span></div>' +
      '<div class="kta-back">' +
        '<p>Kartu ini adalah bukti keanggotaan Nahdlatul Ulama di lingkungan MWCNU Pondok Aren. ' +
        'Tunjukkan kartu atau QR verifikasi saat mengikuti kegiatan resmi jam’iyyah.</p>' +
        '<p style="margin-top:6px">Keabsahan kartu dapat diperiksa di halaman verifikasi publik tanpa perlu masuk.</p>' +
        '<div class="kta-sign">' +
          '<div class="sig">' + U.esc(p1.j) + '<br><b>' + U.esc(p1.n) + '</b></div>' +
          '<div class="sig">' + U.esc(p2.j) + '<br><b>' + U.esc(p2.n) + '</b></div>' +
          '<div class="stamp">STEMPEL<br>RESMI<br>MWCNU</div>' +
        '</div>' +
      '</div></div>';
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

  function drawQR(nia) {
    drawQRTo(document.getElementById('kta-qr'), nia);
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
        '<div id="kta-card-slot">' + cardFront(p, true) + '</div>' +
        '<div class="side-toggle">' +
          '<button type="button" data-side="front" aria-pressed="true">Depan</button>' +
          '<button type="button" data-side="back" aria-pressed="false">Belakang</button>' +
        '</div>' +
        '<div class="card-tools">' +
          '<button type="button" class="btn out" disabled>' + U.ic('filedown') + 'PDF</button>' +
          '<button type="button" class="btn out" disabled>' + U.ic('gallery') + 'Gambar</button>' +
          '<button type="button" class="btn out" disabled>' + U.ic('share') + 'Bagikan</button>' +
        '</div>' +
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
        '<div id="kta-card-slot">' + cardFront(p, false) + '</div>' +
        '<div class="side-toggle">' +
          '<button type="button" data-side="front" aria-pressed="true">Depan</button>' +
          '<button type="button" data-side="back" aria-pressed="false">Belakang</button>' +
        '</div>' +
        '<div class="card-tools">' +
          '<button type="button" class="btn out" data-act="pdf">' + U.ic('filedown') + 'PDF</button>' +
          '<button type="button" class="btn out" data-act="png">' + U.ic('gallery') + 'Gambar</button>' +
          '<button type="button" class="btn out" data-act="share">' + U.ic('share') + 'Bagikan</button>' +
        '</div>' +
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
    var slot = el.querySelector('#kta-card-slot');
    var p = ST.profile || {};
    var pending = ST.ktaState() !== 'verified';
    if (slot) {
      slot.innerHTML = side === 'front' ? cardFront(p, pending) : cardBack(p);
      if (side === 'front' && !pending) drawQR(p.nia);
    }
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
    if (state === 'verified' && p) drawQR(p.nia);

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
      if (a !== 'pdf' && a !== 'png' && a !== 'share') return;
      if (state !== 'verified') return;
      var undo = busy(act, a === 'pdf' ? 'Menyiapkan…' : a === 'png' ? 'Menyimpan…' : 'Membagikan…');
      try {
        var settings = { kartu: ST.setting('kartu') || {}, kontak: ST.setting('kontak') || {} };
        if (a === 'pdf') await Card.pdf(p, settings);
        else if (a === 'png') await Card.png(p, settings);
        else await Card.share(p, settings);
        if (a !== 'share') U.toast(a === 'pdf' ? 'PDF kartu disiapkan.' : 'Gambar kartu disimpan.');
      } catch (err) {
        U.toast('Gagal menyiapkan kartu. Coba lagi.');
      } finally { undo(); }
    });
  }

  /* --------------------------------------------------------------- verifikasi */
  function verifikasi(params) {
    var nia = params && params.nia ? decodeURIComponent(params.nia) : '';
    var html = '<div class="scroll" id="scroll">' +
      '<div class="verify-hero"><span class="box">' + U.ic('qr') + '</span>' +
        '<h2>Periksa kartu anggota</h2><p>Masukkan nomor induk yang tertera pada kartu. Halaman ini terbuka untuk umum.</p></div>' +
      '<form class="form pad-x" id="v-form" novalidate>' +
        '<label class="fld"><span>Nomor Induk Anggota</span>' +
          '<input id="v-nia" name="nia" placeholder="MWC-04-26-000128-9" inputmode="text" autocapitalize="characters" autocomplete="off" spellcheck="false" value="' + U.attr(nia) + '"></label>' +
        '<p class="form-msg" id="v-msg" role="status"></p>' +
        '<button type="submit" class="btn block">' + U.ic('shieldcheck') + 'Periksa keabsahan</button>' +
      '</form>' +
      '<div id="v-result"></div>' +
      '<div style="height:20px"></div></div>';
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
    if (params && params.nia) check(decodeURIComponent(params.nia));
  }

  R.route('/kta', { tab: 'kta', title: 'Kartu Anggota', render: render, mount: mount });
  R.route('/verifikasi', { title: 'Verifikasi Kartu', tabs: false, render: verifikasi, mount: verifikasiMount });
  R.route('/verifikasi/:nia', { title: 'Verifikasi Kartu', tabs: false, render: verifikasi, mount: verifikasiMount });
})();
