/* Halaman unduh aplikasi Android (/unduh).
   Membaca manifes publik /app-version.json di akar situs, lalu menampilkan
   versi terbaru, ukuran, SHA-256, catatan rilis, dan tautan unduhan resmi.
   Bila manifes gagal dimuat, tampilkan keadaan ramah dengan tombol coba lagi
   dan kanal sekretariat — tidak pernah mengarang nomor versi/tautan. */
(function () {
  'use strict';

  var root = document.getElementById('unduh');
  var body = document.getElementById('dl-body');
  if (!root || !body) return;

  var state = 'idle'; /* idle | loading | ready | error */
  var info = null;
  var MONTHS = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  var WA = 'https://wa.me/6285161033689';

  function esc(value) {
    if (window.mwcEsc) return window.mwcEsc(value);
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function renderHTML(html) {
    var ui = window.MWCUI;
    if (ui && ui.put) { ui.put(body, html); return; }
    body.innerHTML = html;
  }

  function httpsUrl(value) {
    var s = String(value || '').trim();
    if (!s) return '';
    try {
      var u = new URL(s);
      return u.protocol === 'https:' ? u.href : '';
    } catch (e) {
      return '';
    }
  }

  function parseManifest(raw) {
    if (!raw || typeof raw !== 'object') throw new Error('manifest');
    var code = Number(raw.versionCode);
    if (!isFinite(code) || Math.floor(code) !== code || code < 1) throw new Error('manifest');
    var name = String(raw.versionName || '').trim().slice(0, 40);
    if (!name) throw new Error('manifest');
    var url = httpsUrl(raw.downloadUrl);
    if (!url) throw new Error('manifest');
    var size = Number(raw.sizeBytes);
    var hash = /^[a-f0-9]{64}$/i.test(String(raw.sha256 || '')) ? String(raw.sha256).toLowerCase() : '';
    var releasedRaw = String(raw.releasedAt || '').trim();
    var released = /^\d{4}-\d{2}-\d{2}/.test(releasedRaw) ? releasedRaw.slice(0, 10) : '';
    var minAndroid = String(raw.minAndroid || '').trim().slice(0, 20);
    var notes = Array.isArray(raw.notes)
      ? raw.notes.slice(0, 8).map(function (n) { return String(n || '').trim().slice(0, 180); }).filter(Boolean)
      : [];
    return {
      versionName: name,
      versionCode: code,
      downloadUrl: url,
      sizeBytes: isFinite(size) && size > 0 ? Math.floor(size) : 0,
      sha256: hash,
      releasedAt: released,
      minAndroid: minAndroid,
      notes: notes
    };
  }

  function sizeLabel(bytes) {
    var n = Number(bytes) || 0;
    if (n <= 0) return '';
    if (n >= 1048576) return (Math.round(n / 104857.6) / 10).toFixed(1).replace('.', ',') + ' MB';
    if (n >= 1024) return Math.ceil(n / 1024) + ' KB';
    return n + ' B';
  }

  function dateLabel(iso) {
    var m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return '';
    var d = Number(m[3]);
    var mo = Number(m[2]);
    if (d < 1 || d > 31 || mo < 1 || mo > 12) return '';
    return d + ' ' + MONTHS[mo - 1] + ' ' + m[1];
  }

  function loadingHTML() {
    return '<div class="dl-card dl-loading"><p class="pg-lead">Memuat informasi versi terbaru…</p></div>';
  }

  function errorHTML() {
    return '<div class="dl-card dl-fallback">' +
      '<span class="sm-k"><i></i>Informasi belum tersedia</span>' +
      '<h2>Informasi versi belum dapat dimuat</h2>' +
      '<p>Halaman ini membaca manifes rilis resmi dari server. Periksa koneksi internet Anda, lalu coba lagi.</p>' +
      '<div class="dl-act">' +
        '<button type="button" class="btn" data-dl-retry>Coba lagi</button>' +
        '<a class="btn o2" href="' + WA + '" target="_blank" rel="noopener">Tanya sekretariat</a>' +
      '</div>' +
    '</div>';
  }

  function readyHTML(m) {
    var facts = [
      ['Versi', 'v' + esc(m.versionName)],
      ['Build', String(m.versionCode)],
      ['Rilis', esc(dateLabel(m.releasedAt) || m.releasedAt || '-')],
      ['Ukuran', esc(sizeLabel(m.sizeBytes) || '-')]
    ];
    if (m.minAndroid) facts.push(['Minimal', 'Android ' + esc(m.minAndroid)]);

    var notesBlock = '';
    if (m.notes.length) {
      notesBlock = '<div class="dl-card">' +
        '<span class="sm-k"><i></i>Catatan rilis</span>' +
        '<h3>Yang baru</h3>' +
        '<ul class="dl-notes">' + m.notes.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') + '</ul>' +
        '<button type="button" class="btn o2 dl-refresh" data-dl-refresh>Periksa versi terbaru</button>' +
      '</div>';
    } else {
      notesBlock = '<div class="dl-card">' +
        '<span class="sm-k"><i></i>Pembaruan</span>' +
        '<h3>Periksa versi terbaru</h3>' +
        '<p class="fm-note">Muat ulang informasi rilis dari server kapan saja.</p>' +
        '<button type="button" class="btn o2 dl-refresh" data-dl-refresh>Periksa versi terbaru</button>' +
      '</div>';
    }

    var hashBlock = m.sha256
      ? '<div class="dl-card">' +
          '<span class="sm-k"><i></i>Keaslian berkas</span>' +
          '<h3>SHA-256</h3>' +
          '<div class="dl-hash">' + esc(m.sha256) + '</div>' +
          '<p class="fm-note">Cocokkan nilai ini dengan checksum berkas APK yang Anda unduh.</p>' +
        '</div>'
      : '';

    return '<div class="dl-grid">' +
      '<div class="dl-main">' +
        '<div class="dl-card dl-hero">' +
          '<span class="sm-k"><i></i>Rilis resmi</span>' +
          '<h2>MWCNU Pondok Aren <span class="dl-ver">v' + esc(m.versionName) + '</span></h2>' +
          '<p>Versi terbaru aplikasi Android resmi MWCNU Pondok Aren. Unduh berkas APK, lalu pasang di perangkat Android Anda.</p>' +
          '<dl class="dl-facts">' + facts.map(function (f) {
            return '<div><dt>' + f[0] + '</dt><dd>' + f[1] + '</dd></div>';
          }).join('') + '</dl>' +
          '<div class="dl-act">' +
            '<a class="btn" id="dl-apk" href="' + esc(m.downloadUrl) + '" target="_blank" rel="noopener">Unduh APK</a>' +
            '<button type="button" class="btn o2" data-dl-copy>Salin tautan</button>' +
          '</div>' +
          '<p class="fm-note" id="dl-copy-note">Berkas dibuka dari kanal rilis resmi GitHub MWCNU Pondok Aren.</p>' +
        '</div>' +
        '<div class="dl-card">' +
          '<span class="sm-k"><i></i>Panduan singkat</span>' +
          '<h3>Cara memasang APK</h3>' +
          '<ol class="stp dl-steps">' +
            '<li>Ketuk tombol <b>Unduh APK</b> dan tunggu berkas selesai diunduh.</li>' +
            '<li>Buka berkas APK dari notifikasi atau menu Unduhan peramban.</li>' +
            '<li>Jika diminta, izinkan pemasangan dari sumber ini, lalu ketuk <b>Pasang</b>.</li>' +
            '<li>Buka aplikasi dan masuk dengan akun MWCNU Anda.</li>' +
          '</ol>' +
        '</div>' +
      '</div>' +
      '<div class="dl-side">' + hashBlock + notesBlock + '</div>' +
    '</div>';
  }

  function render() {
    if (state === 'ready' && info) { renderHTML(readyHTML(info)); return; }
    if (state === 'error') { renderHTML(errorHTML()); return; }
    renderHTML(loadingHTML());
  }

  function load() {
    state = 'loading';
    info = null;
    render();
    return fetch('/app-version.json?t=' + Date.now(), { cache: 'no-store' })
      .then(function (res) {
        if (!res.ok) throw new Error('http');
        return res.json();
      })
      .then(function (raw) {
        info = parseManifest(raw);
        state = 'ready';
        render();
      })
      .catch(function () {
        info = null;
        state = 'error';
        render();
      });
  }

  function copyLink() {
    if (!info || !info.downloadUrl) return;
    var url = info.downloadUrl;
    var done = function () {
      var note = document.getElementById('dl-copy-note');
      if (note) note.textContent = 'Tautan unduhan berhasil disalin.';
    };
    var fail = function () {
      try { window.prompt('Salin tautan unduhan:', url); } catch (e) {}
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(done, fail);
    } else {
      fail();
    }
  }

  root.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    if (t.closest('[data-dl-retry]') || t.closest('[data-dl-refresh]')) {
      e.preventDefault();
      if (state !== 'loading') load();
      return;
    }
    if (t.closest('[data-dl-copy]')) {
      e.preventDefault();
      copyLink();
    }
  });

  window.MWC_UNDUH = {
    render: function () {
      if (state === 'idle') load();
      else render();
    },
    refresh: function () {
      if (state !== 'loading') load();
    }
  };

  /* Bila app.js selesai lebih dulu, route() sudah berjalan sebelum skrip ini
     terdaftar sehingga render() tidak terpanggil. Bila seksi unduh memang
     sedang tampil, mulai muat manifes sekarang. */
  if (!root.hidden) load();
})();
