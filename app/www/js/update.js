/* Pemeriksaan pembaruan APK berdasarkan manifest publik /app-version.json.
   Hanya membandingkan versionCode dan membuka tautan unduhan HTTPS resmi. */
(function (global) {
  'use strict';

  var checking = false;

  function cfg() { return global.MWC_APP || {}; }

  function current() {
    var c = cfg();
    return {
      versionName: String(c.version || ''),
      versionCode: Number(c.versionCode) || 0
    };
  }

  function httpsUrl(value) {
    var s = String(value || '').trim();
    return /^https:\/\/[^\s]+$/i.test(s) ? s : '';
  }

  function serverBase() {
    var c = cfg();
    var base = String(c.siteUrl || '').replace(/\/+$/, '');
    return /^https:\/\//i.test(base) ? base : '';
  }

  function normalize(raw) {
    if (!raw || typeof raw !== 'object') throw new Error('manifest');
    var code = Number(raw.versionCode);
    if (!isFinite(code) || Math.floor(code) !== code || code < 1) throw new Error('manifest');
    var url = httpsUrl(raw.downloadUrl);
    if (!url) throw new Error('manifest');
    return {
      versionName: String(raw.versionName || ('build ' + code)).slice(0, 40),
      versionCode: code,
      releasedAt: String(raw.releasedAt || '').slice(0, 10),
      downloadUrl: url,
      sizeBytes: Number(raw.sizeBytes) > 0 ? Number(raw.sizeBytes) : 0,
      sha256: /^[a-f0-9]{64}$/i.test(String(raw.sha256 || '')) ? String(raw.sha256).toLowerCase() : '',
      notes: Array.isArray(raw.notes) ? raw.notes.slice(0, 8).map(function (n) {
        return String(n || '').trim().slice(0, 180);
      }).filter(Boolean) : []
    };
  }

  function latest() {
    var base = serverBase();
    if (!base) return Promise.reject(new Error('manifest'));
    return fetch(base + '/app-version.json?t=' + Date.now(), { cache: 'no-store' })
      .then(function (res) {
        if (!res.ok) throw new Error('network');
        return res.json();
      })
      .then(normalize);
  }

  function compare(info) {
    var cur = current();
    return {
      current: cur,
      latest: info,
      hasUpdate: !!info && info.versionCode > cur.versionCode
    };
  }

  function sizeLabel(bytes) {
    var n = Number(bytes) || 0;
    if (n <= 0) return '';
    if (n >= 1048576) return (Math.round(n / 104857.6) / 10).toFixed(1).replace('.', ',') + ' MB';
    if (n >= 1024) return Math.ceil(n / 1024) + ' KB';
    return n + ' B';
  }

  function openDownload(url) {
    var safe = httpsUrl(url);
    if (safe) U.openExternal(safe);
  }

  function resultSheet(info) {
    var cmp = compare(info);
    var cur = cmp.current;
    if (!cmp.hasUpdate) {
      U.sheet('Pembaruan Aplikasi',
        '<div class="pad-x" style="padding-bottom:4px">' +
          '<div class="note" style="margin:0"><b>Anda memakai versi terbaru.</b><br>' +
            'Versi terpasang: ' + U.esc(cur.versionName || '-') +
            (cur.versionCode ? ' (build ' + U.esc(cur.versionCode) + ')' : '') + '.</div>' +
        '</div>');
      return;
    }
    var meta = [];
    if (info.releasedAt) meta.push('Dirilis ' + U.esc(info.releasedAt));
    if (info.sizeBytes) meta.push(U.esc(sizeLabel(info.sizeBytes)));
    var html = '<div class="pad-x">' +
      '<div class="note" style="margin:0"><b>Versi baru tersedia: ' + U.esc(info.versionName) + '</b>' +
        (meta.length ? '<br>' + meta.join(' · ') : '') + '</div>' +
      (info.notes.length
        ? '<div class="sheet-h" style="margin-top:14px">Yang baru</div><ul class="upd-notes">' +
            info.notes.map(function (n) { return '<li>' + U.esc(n) + '</li>'; }).join('') + '</ul>'
        : '') +
      '<div class="sheet-actions" style="flex-direction:column">' +
        '<button type="button" class="btn block" id="upd-dl">' + U.ic('download') + 'Unduh pembaruan</button>' +
        '<button type="button" class="btn out block" data-sheet-close>Tutup</button>' +
      '</div>' +
      '<p class="fine">Unduhan dibuka di peramban resmi. Versi terpasang: ' +
        U.esc(cur.versionName || '-') + (cur.versionCode ? ' (' + U.esc(cur.versionCode) + ')' : '') + '.</p>' +
    '</div>';
    U.sheet('Pembaruan tersedia', html);
    var body = document.getElementById('sheet-body');
    if (!body) return;
    var dl = body.querySelector('#upd-dl');
    if (dl) dl.addEventListener('click', function () {
      openDownload(info.downloadUrl);
      U.closeSheet();
    });
  }

  /* Dipanggil dari tombol profil/beranda; aman bila diketuk berulang. */
  function check() {
    if (checking) return;
    checking = true;
    U.toast('Memeriksa pembaruan aplikasi…');
    latest().then(function (info) {
      checking = false;
      resultSheet(info);
    }).catch(function () {
      checking = false;
      U.toast('Belum dapat memeriksa pembaruan. Periksa koneksi lalu coba lagi.');
    });
  }

  global.MWC_UPDATE = {
    current: current,
    latest: latest,
    compare: compare,
    check: check,
    openDownload: openDownload,
    sizeLabel: sizeLabel
  };
})(window);
