/* Absensi KTA: pemindai QR lokal, pencatatan server, dan ekspor CSV. */
(function () {
  'use strict';

  var camera = { stream: null, frame: 0, lastFrame: 0, busy: false, lastCode: '', lastCodeAt: 0 };
  var selectedEvent = null;
  var records = [];
  var filterText = '';

  function app() { return window.MWCADM; }
  function db() { return app().sb; }
  function esc(value) { return app().esc(String(value == null ? '' : value)); }
  function visible() {
    var c = app(), me = c && c.state && c.state.me;
    return !!me && ['super_admin', 'admin', 'pengurus'].indexOf(me.role) >= 0;
  }
  function nav(active) {
    return '<a data-nav href="#/attendance" class="' + (active === 'attendance' ? 'on' : '') + '"' +
      (active === 'attendance' ? ' aria-current="page"' : '') + '>Absensi KTA</a>';
  }
  function localDateValue() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function dateLabel(value) {
    var p = String(value || '').slice(0, 10).split('-');
    if (p.length !== 3) return value || '—';
    return new Date(+p[0], +p[1] - 1, +p[2]).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
  }
  function timeLabel(value) {
    var d = new Date(value);
    return isNaN(d.getTime()) ? '—' : d.toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'medium' });
  }
  function statusChip(status) {
    return status === 'open' ? '<span class="chip">Berlangsung</span>' : '<span class="chip x">Ditutup</span>';
  }
  function setMessage(message, kind) {
    var el = document.getElementById('att-message');
    if (!el) return;
    el.textContent = message || '';
    el.className = 'att-message' + (kind ? ' ' + kind : '');
  }
  function failureHint(error) {
    if (error && (error.code === '42P01' || error.code === 'PGRST205')) {
      return 'Database absensi belum dipasang. Terapkan patch-2026-12-04-kta-attendance.sql terlebih dahulu.';
    }
    if (error && error.code === '42501') return 'Akses absensi belum tersedia untuk akun ini. Periksa migrasi dan peran pengelola.';
    return app().errMsg(error);
  }
  function stop() {
    if (camera.frame) cancelAnimationFrame(camera.frame);
    camera.frame = 0;
    camera.lastFrame = 0;
    camera.busy = false;
    camera.lastCode = '';
    camera.lastCodeAt = 0;
    if (camera.stream) camera.stream.getTracks().forEach(function (track) { track.stop(); });
    camera.stream = null;
    var video = document.getElementById('att-video');
    if (video) video.srcObject = null;
    var box = document.getElementById('att-camera-box');
    if (box) box.classList.remove('active');
    var start = document.getElementById('att-start');
    var halt = document.getElementById('att-stop');
    if (start) start.hidden = false;
    if (halt) halt.hidden = true;
  }
  function errorScreen(message) {
    app().shell('Absensi KTA', 'attendance', '<div class="panel"><p class="att-message error">' + esc(message) + '</p><a class="btn o s" data-nav href="#/attendance">Kembali</a></div>');
  }
  function loadEvents() {
    db().from('kta_attendance_events')
      .select('id,name,event_date,location,status,created_at')
      .order('event_date', { ascending: false }).order('created_at', { ascending: false }).limit(200)
      .then(function (result) {
        if (result.error) return errorScreen(failureHint(result.error));
        renderEventList(result.data || []);
      }).catch(function (error) { errorScreen(failureHint(error)); });
  }
  function renderEventList(items) {
    var rows = items.map(function (event) {
      return '<tr><td class="t"><b>' + esc(event.name) + '</b><small>' + esc(event.location || 'Lokasi belum diisi') + '</small></td>' +
        '<td>' + esc(dateLabel(event.event_date)) + '</td><td>' + statusChip(event.status) + '</td>' +
        '<td class="a"><a class="btn o s" data-nav href="#/attendance/' + encodeURIComponent(event.id) + '">Buka daftar</a></td></tr>';
    }).join('');
    var body = '<div class="note">Buat kegiatan, pindai QR pada KTA yang berstatus terverifikasi, lalu lihat daftar hadir dan unduh CSV yang kompatibel dengan Excel. Pengurus hanya dapat memindai anggota dalam wilayah kewenangannya.</div>' +
      '<div class="att-create panel"><h3>Buat kegiatan absensi</h3><form id="att-create-form" class="att-create-form">' +
      '<label class="fld"><span>Nama kegiatan *</span><input name="name" type="text" maxlength="160" required placeholder="Contoh: Pengajian Akbar MWCNU"></label>' +
      '<label class="fld"><span>Tanggal *</span><input name="event_date" type="date" value="' + localDateValue() + '" required></label>' +
      '<label class="fld"><span>Lokasi</span><input name="location" type="text" maxlength="200" placeholder="Nama tempat"></label>' +
      '<div class="att-create-action"><button class="btn g" type="submit">Buat kegiatan</button></div></form></div>' +
      '<div class="panel att-event-list"><h3>Kegiatan absensi</h3>' + (items.length ? '<div class="att-table-wrap"><table><thead><tr><th>Kegiatan</th><th>Tanggal</th><th>Status</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div>' : '<div class="empty">Belum ada kegiatan absensi.</div>') + '</div>';
    app().shell('Absensi KTA', 'attendance', body);
    var form = document.getElementById('att-create-form');
    form.onsubmit = async function (event) {
      event.preventDefault();
      var submit = form.querySelector('button[type="submit"]');
      var data = new FormData(form);
      var name = String(data.get('name') || '').trim();
      var date = String(data.get('event_date') || '');
      var eventLocation = String(data.get('location') || '').trim();
      if (name.length < 2 || !date) return app().toast('Isi nama kegiatan dan tanggal.', 1);
      submit.disabled = true;
      try {
        var result = await db().from('kta_attendance_events').insert({ name: name, event_date: date, location: eventLocation }).select('id').single();
        if (result.error) throw result.error;
        window.location.hash = '#/attendance/' + encodeURIComponent(result.data.id);
      } catch (error) {
        app().toast(failureHint(error), 1);
        submit.disabled = false;
      }
    };
  }
  function getRows(eventId) {
    var all = [], page = 500;
    function next(from) {
      return db().from('kta_attendance_records')
        .select('id,checked_at,checked_by,profiles!kta_attendance_records_profile_id_fkey(nama,nia,tingkat,ranting)')
        .eq('event_id', eventId).order('checked_at', { ascending: false })
        .range(from, from + page - 1).then(function (result) {
          if (result.error) throw result.error;
          var batch = result.data || [];
          all = all.concat(batch);
          return batch.length < page ? all : next(from + page);
        });
    }
    return next(0);
  }
  function currentFilteredRows() {
    if (!filterText) return records;
    var query = filterText.toLowerCase();
    return records.filter(function (row) {
      var profile = row.profiles || {};
      return [profile.nama, profile.nia, profile.tingkat, profile.ranting, row.checked_by].join(' ').toLowerCase().indexOf(query) >= 0;
    });
  }
  function renderRows() {
    var target = document.getElementById('att-rows');
    if (!target) return;
    var filtered = currentFilteredRows();
    target.innerHTML = filtered.map(function (row, i) {
      var p = row.profiles || {};
      return '<tr><td>' + (i + 1) + '</td><td><b>' + esc(p.nia || '—') + '</b></td><td class="t"><b>' + esc(p.nama || '(nama tidak tersedia)') + '</b></td>' +
        '<td>' + esc(p.tingkat || '—') + '</td><td>' + esc(p.ranting || '—') + '</td><td>' + esc(timeLabel(row.checked_at)) + '</td><td>' + esc(row.checked_by || '—') + '</td></tr>';
    }).join('');
    var count = document.getElementById('att-count');
    if (count) count.textContent = records.length + ' hadir' + (filterText ? ' · ' + filtered.length + ' ditampilkan' : '');
    var download = document.getElementById('att-download');
    if (download) download.disabled = records.length === 0;
    var empty = document.getElementById('att-empty');
    if (empty) empty.hidden = filtered.length !== 0;
  }
  function csvValue(value) {
    var text = String(value == null ? '' : value).replace(/[\r\n]+/g, ' ').trim();
    if (/^[\s]*[=+\-@\t]/.test(text)) text = "'" + text;
    return '"' + text.replace(/"/g, '""') + '"';
  }
  function exportCsv() {
    if (!selectedEvent || !records.length) return;
    var lines = [['Kegiatan', 'Tanggal kegiatan', 'Lokasi', 'No', 'NIA', 'Nama', 'Tingkat', 'Ranting', 'Waktu hadir', 'Petugas'].map(csvValue).join(',')];
    records.forEach(function (row, index) {
      var p = row.profiles || {};
      lines.push([selectedEvent.name, dateLabel(selectedEvent.event_date), selectedEvent.location, index + 1, p.nia, p.nama, p.tingkat, p.ranting, timeLabel(row.checked_at), row.checked_by].map(csvValue).join(','));
    });
    var blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
    var link = document.createElement('a'), url = URL.createObjectURL(blob);
    var slug = selectedEvent.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'kegiatan';
    link.href = url;
    link.download = 'absensi-kta-' + slug + '-' + selectedEvent.event_date + '.csv';
    document.body.appendChild(link); link.click(); link.remove(); URL.revokeObjectURL(url);
  }
  function parseNia(value) {
    var raw = String(value || '').trim();
    if (/^MWC-\d{2}-\d{2}-\d{6}-\d$/i.test(raw)) return raw.toUpperCase();
    try {
      var url = new URL(raw, location.origin), hosts = [location.hostname.toLowerCase(), 'mwcnupondokaren.or.id', 'www.mwcnupondokaren.or.id'];
      if (hosts.indexOf(url.hostname.toLowerCase()) < 0) return '';
      var match = url.pathname.match(/\/v\/([^/]+)\/?$/i);
      raw = match ? decodeURIComponent(match[1]) : '';
    } catch (e) { return ''; }
    return /^MWC-\d{2}-\d{2}-\d{6}-\d$/i.test(raw) ? raw.toUpperCase() : '';
  }
  async function checkin(value) {
    if (camera.busy || !selectedEvent || selectedEvent.status !== 'open') return;
    var nia = parseNia(value);
    if (!nia) { setMessage('QR bukan tautan verifikasi KTA MWCNU yang dikenali.', 'error'); return; }
    camera.busy = true;
    setMessage('Memeriksa status KTA…', '');
    try {
      var memberResult = await db().from('profiles')
        .select('id,nama,nia,tingkat,ranting,status').eq('nia', nia).eq('status', 'verified').maybeSingle();
      if (memberResult.error) throw memberResult.error;
      var member = memberResult.data;
      if (!member || !member.id || !member.nia) {
        setMessage('KTA tidak ditemukan, belum terverifikasi, atau berada di luar wilayah akses akun ini.', 'error');
        return;
      }
      var insertResult = await db().from('kta_attendance_records').insert({ event_id: selectedEvent.id, profile_id: member.id });
      if (insertResult.error) {
        if (insertResult.error.code === '23505') {
          setMessage((member.nama || 'Anggota') + ' sudah tercatat hadir di kegiatan ini.', 'warning');
          return;
        }
        throw insertResult.error;
      }
      setMessage('Kehadiran tercatat: ' + (member.nama || 'Anggota') + ' · ' + member.nia, 'success');
      records = await getRows(selectedEvent.id);
      renderRows();
    } catch (error) {
      setMessage(failureHint(error), 'error');
    } finally {
      camera.busy = false;
    }
  }
  function scanFrame() {
    if (!camera.stream) return;
    camera.frame = requestAnimationFrame(scanFrame);
    if (camera.busy || Date.now() - camera.lastFrame < 130) return;
    camera.lastFrame = Date.now();
    var video = document.getElementById('att-video'), canvas = document.getElementById('att-canvas');
    if (!video || !canvas || video.readyState < 2 || video.videoWidth < 1 || video.videoHeight < 1 || !window.jsQR) return;
    var scale = Math.min(1, 960 / video.videoWidth);
    canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
    canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
    var context = canvas.getContext('2d', { willReadFrequently: true });
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    var image;
    try { image = context.getImageData(0, 0, canvas.width, canvas.height); } catch (e) { return; }
    var found = window.jsQR(image.data, image.width, image.height, { inversionAttempts: 'dontInvert' });
    if (!found || !found.data) return;
    var now = Date.now();
    if (found.data === camera.lastCode && now - camera.lastCodeAt < 2800) return;
    camera.lastCode = found.data;
    camera.lastCodeAt = now;
    checkin(found.data);
  }
  async function start() {
    if (!selectedEvent || selectedEvent.status !== 'open') return;
    if (!window.isSecureContext || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setMessage('Pemindaian kamera memerlukan halaman HTTPS dan browser yang mengizinkan kamera.', 'error'); return;
    }
    if (!window.jsQR) { setMessage('Pemindai QR belum termuat. Muat ulang halaman admin.', 'error'); return; }
    var startButton = document.getElementById('att-start'), stopButton = document.getElementById('att-stop');
    startButton.disabled = true;
    try {
      camera.stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } } });
      var video = document.getElementById('att-video');
      video.srcObject = camera.stream;
      await video.play();
      document.getElementById('att-camera-box').classList.add('active');
      startButton.hidden = true;
      stopButton.hidden = false;
      setMessage('Kamera aktif. Arahkan ke QR verifikasi pada KTA.', '');
      scanFrame();
    } catch (error) {
      stop();
      var message = error && error.name === 'NotAllowedError' ? 'Izin kamera ditolak. Izinkan kamera untuk situs ini, lalu coba lagi.' :
        error && error.name === 'NotFoundError' ? 'Kamera tidak ditemukan pada perangkat ini.' : 'Kamera tidak dapat dibuka. Periksa izin kamera dan coba lagi.';
      setMessage(message, 'error');
    } finally {
      if (startButton) startButton.disabled = false;
    }
  }
  function renderEvent(event) {
    selectedEvent = event;
    filterText = '';
    var closed = event.status !== 'open';
    var html = '<div class="note">Pindai QR verifikasi pada KTA. Sistem memeriksa status anggota di server dan mencatat satu kehadiran per anggota untuk kegiatan ini. Pemindaian tidak mengirim gambar kamera ke server.</div>' +
      '<div class="att-event-head panel"><div><a data-nav href="#/attendance" class="att-back">← Semua kegiatan</a><h3>' + esc(event.name) + '</h3><p>' + esc(dateLabel(event.event_date)) + (event.location ? ' · ' + esc(event.location) : '') + '</p></div>' +
      '<div class="att-event-actions">' + statusChip(event.status) + (closed ? '' : '<button type="button" class="btn d s" id="att-close">Tutup absensi</button>') + '</div></div>' +
      '<div class="att-columns"><section class="panel att-scan-panel"><h3>Pemindai KTA</h3>' +
      '<div id="att-camera-box" class="att-camera-box"><video id="att-video" playsinline muted></video><div class="att-camera-guide" aria-hidden="true"></div><div class="att-camera-idle">Kamera belum aktif</div></div><canvas id="att-canvas" hidden></canvas>' +
      '<div class="att-camera-actions">' + (closed ? '<span class="att-closed-note">Absensi telah ditutup.</span>' : '<button type="button" class="btn g" id="att-start">Aktifkan kamera</button><button type="button" class="btn o" id="att-stop" hidden>Matikan kamera</button>') + '</div>' +
      '<p id="att-message" class="att-message" role="status" aria-live="polite">' + (closed ? 'Daftar hadir siap dilihat atau diunduh.' : 'Kamera baru aktif setelah Anda menekan tombol dan mengizinkan akses.') + '</p>' +
      (closed ? '' : '<form id="att-manual" class="att-manual"><label class="fld"><span>Input NIA manual</span><input name="nia" type="text" autocomplete="off" placeholder="MWC-00-00-000000-0"></label><button type="submit" class="btn o">Catat hadir</button></form>') +
      '</section><section class="panel att-roster"><div class="att-roster-head"><div><h3>Daftar hadir</h3><span class="chip" id="att-count">Memuat…</span></div><button type="button" class="btn o s" id="att-download" disabled>Unduh CSV (Excel)</button></div>' +
      '<div class="bar"><input id="att-filter" type="search" placeholder="Cari nama, NIA, atau ranting"></div><div class="att-table-wrap"><table><thead><tr><th>No</th><th>NIA</th><th>Nama anggota</th><th>Tingkat</th><th>Ranting</th><th>Waktu hadir</th><th>Petugas</th></tr></thead><tbody id="att-rows"></tbody></table></div><div id="att-empty" class="empty" hidden>Belum ada anggota yang tercatat hadir.</div></section></div>';
    app().shell('Absensi KTA', 'attendance', html);
    var startButton = document.getElementById('att-start');
    var stopButton = document.getElementById('att-stop');
    if (startButton) startButton.onclick = start;
    if (stopButton) stopButton.onclick = function () { stop(); setMessage('Kamera dimatikan.', ''); };
    var manual = document.getElementById('att-manual');
    if (manual) manual.onsubmit = function (e) {
      e.preventDefault();
      var input = manual.elements.nia;
      checkin(input.value);
    };
    var download = document.getElementById('att-download');
    if (download) download.onclick = exportCsv;
    var filter = document.getElementById('att-filter');
    if (filter) filter.oninput = function () { filterText = filter.value.trim(); renderRows(); };
    var close = document.getElementById('att-close');
    if (close) close.onclick = async function () {
      if (!confirm('Tutup absensi kegiatan ini? Kegiatan tertutup tidak dapat dibuka kembali.')) return;
      close.disabled = true;
      try {
        var result = await db().from('kta_attendance_events').update({ status: 'closed' }).eq('id', event.id).eq('status', 'open').select('id').single();
        if (result.error) throw result.error;
        stop();
        route(event.id);
      } catch (error) { app().toast(failureHint(error), 1); close.disabled = false; }
    };
    getRows(event.id).then(function (data) { records = data; renderRows(); })
      .catch(function (error) { setMessage(failureHint(error), 'error'); });
  }
  function route(eventId) {
    stop();
    selectedEvent = null;
    records = [];
    filterText = '';
    if (!eventId) return loadEvents();
    db().from('kta_attendance_events').select('id,name,event_date,location,status,created_at').eq('id', eventId).maybeSingle()
      .then(function (result) {
        if (result.error) return errorScreen(failureHint(result.error));
        if (!result.data) return errorScreen('Kegiatan tidak ditemukan atau akun ini tidak memiliki akses.');
        renderEvent(result.data);
      }).catch(function (error) { errorScreen(failureHint(error)); });
  }
  window.addEventListener('pagehide', stop);
  document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); });
  window.MWCATT = { visible: visible, nav: nav, route: route, stop: stop };
})();
