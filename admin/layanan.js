/* Inbox pendaftaran layanan: majelis taklim & permintaan ambulans.
   Keamanan sebenarnya ada di Edge Function service-registration-admin +
   RPC service_role (peran CMS dari tabel staff, RLS tabel tetap deny-all).
   Modul ini hanya antarmuka dan menolak bila backend menolak. */
(function () {
  'use strict';

  var C = window.MWC_CFG || {};
  var FN = (C.supabaseUrl || '').replace(/\/$/, '') + '/functions/v1/service-registration-admin';
  var STATUS = {
    majelis: [['baru', 'Baru'], ['diproses', 'Diproses'], ['selesai', 'Selesai'], ['ditolak', 'Ditolak']],
    ambulans: [['baru', 'Baru'], ['dihubungi', 'Dihubungi'], ['ditangani', 'Ditangani'], ['selesai', 'Selesai'], ['dibatalkan', 'Dibatalkan']]
  };
  var STATUS_LABEL = {
    baru: 'Baru', diproses: 'Diproses', selesai: 'Selesai', ditolak: 'Ditolak',
    dihubungi: 'Dihubungi', ditangani: 'Ditangani', dibatalkan: 'Dibatalkan'
  };
  var STATUS_CLASS = { baru: 'x', ditolak: 'x', dibatalkan: 'x' };
  var FINAL = { majelis: ['selesai', 'ditolak'], ambulans: ['selesai', 'dibatalkan'] };
  var JENIS_LABEL = { undang: 'Undang ustadz / pengasuh', daftar: 'Daftar majelis taklim' };
  var JENIS_TAB = [['majelis', 'Majelis Taklim'], ['ambulans', 'Ambulans']];

  var state = {
    jenis: 'majelis', status: '', cari: '', arsip: false,
    offset: 0, limit: 25, seq: 0, refocusCari: false
  };
  var searchTimer = 0;

  function app() { return window.MWCADM; }
  function esc(value) { return app().esc(String(value == null ? '' : value)); }

  function visible() {
    var c = app(), me = c && c.state && c.state.me;
    return !!me && ['super_admin', 'admin', 'pengurus', 'editor'].indexOf(me.role) >= 0;
  }
  function nav(active) {
    var on = active === 'pendaftaran' || String(active || '').indexOf('pendaftaran') === 0;
    return '<a data-nav href="#/pendaftaran" class="' + (on ? 'on' : '') + '"' +
      (on ? ' aria-current="page"' : '') + '>Pendaftaran Layanan</a>';
  }
  function stop() {
    state.seq++;
    clearTimeout(searchTimer);
    searchTimer = 0;
  }

  function statusLabel(status) { return STATUS_LABEL[status] || status || '—'; }
  function statusChip(status) {
    return '<span class="chip' + (STATUS_CLASS[status] ? ' ' + STATUS_CLASS[status] : '') + '">' + esc(statusLabel(status)) + '</span>';
  }
  function timeLabel(value) {
    if (!value) return '—';
    var d = new Date(value);
    return isNaN(d.getTime()) ? String(value) : d.toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });
  }
  function jenisLabel(value) { return JENIS_LABEL[value] || value || '—'; }
  function isFinal(jenis, status) { return (FINAL[jenis] || []).indexOf(status) >= 0; }

  async function api(body) {
    var c = app();
    var sessionResult = await c.sb.auth.getSession();
    var session = sessionResult && sessionResult.data && sessionResult.data.session;
    if (!session || !session.access_token) {
      var sesiError = new Error('Sesi Anda berakhir. Silakan masuk kembali.');
      sesiError.auth = true;
      throw sesiError;
    }
    var res;
    try {
      res = await fetch(FN, {
        method: 'POST',
        cache: 'no-store',
        headers: {
          'Content-Type': 'application/json',
          'apikey': C.supabaseKey,
          'Authorization': 'Bearer ' + session.access_token
        },
        body: JSON.stringify(body || {})
      });
    } catch (e) {
      return { status: 0, ok: false, body: {} };
    }
    var json = {};
    try { json = await res.json(); } catch (e) {}
    return { status: res.status, ok: res.ok && json && json.ok === true, body: json || {} };
  }
  function read(res) {
    if (res.status === 401) {
      var authError = new Error('Sesi Anda berakhir atau tidak valid. Silakan masuk kembali.');
      authError.auth = true;
      throw authError;
    }
    if (res.status === 403) {
      throw new Error((res.body && res.body.message) || 'Akses ditolak. Peran Anda tidak berwenang membuka inbox layanan.');
    }
    if (res.status === 429) {
      var ra = res.body && res.body.details && res.body.details.retry_after;
      throw new Error('Terlalu banyak permintaan. Coba lagi' + (ra ? ' dalam ' + ra + ' detik.' : ' sebentar lagi.'));
    }
    if (res.status === 0) throw new Error('Koneksi ke layanan gagal. Periksa jaringan lalu coba lagi.');
    if (!res.ok) {
      throw new Error((res.body && (res.body.message || res.body.error)) || 'Permintaan gagal (' + res.status + ').');
    }
    return res.body.data;
  }
  async function call(body) { return read(await api(body)); }

  function summary() {
    return Promise.all([
      call({ action: 'list', jenis: 'majelis', limit: 1, offset: 0 }),
      call({ action: 'list', jenis: 'ambulans', limit: 1, offset: 0 })
    ]).then(function (hasil) {
      var m = hasil[0] || {}, a = hasil[1] || {};
      return {
        baru: Number((m.hitung && m.hitung.baru) || 0) + Number((a.hitung && a.hitung.baru) || 0),
        total: Number(m.total || 0) + Number(a.total || 0)
      };
    });
  }

  function renderError(message, backHref) {
    app().shell('Pendaftaran Layanan', 'pendaftaran',
      '<div class="panel"><div class="note">' + esc(message || 'Permintaan gagal.') + '</div>' +
      '<a class="btn o s" data-nav href="' + esc(backHref || '#/pendaftaran') + '">Kembali ke inbox</a></div>');
  }

  function route(jenis, id) {
    stop();
    var j = jenis === 'ambulans' ? 'ambulans' : (jenis === 'majelis' ? 'majelis' : '');
    if (j && j !== state.jenis) {
      state.jenis = j;
      state.status = '';
      state.cari = '';
      state.offset = 0;
      state.arsip = false;
    }
    state.refocusCari = false;
    if (id) return loadDetail(id);
    return loadList();
  }

  /* ---------- daftar inbox ---------- */
  async function loadList() {
    var seq = ++state.seq;
    var focus = state.refocusCari;
    state.refocusCari = false;
    app().shell('Pendaftaran Layanan', 'pendaftaran',
      '<div class="panel"><p class="boot">Memuat inbox layanan…</p></div>');
    try {
      var data = await call({
        action: 'list',
        jenis: state.jenis,
        status: state.status || null,
        cari: state.cari || null,
        limit: state.limit,
        offset: state.offset,
        arsip: !!state.arsip
      });
      if (seq !== state.seq) return;
      renderList(data);
      if (focus) {
        var input = document.getElementById('ly-cari');
        if (input) {
          input.focus();
          try { input.setSelectionRange(input.value.length, input.value.length); } catch (e) {}
        }
      }
    } catch (error) {
      if (seq !== state.seq) return;
      renderError(error && error.message);
    }
  }
  function renderList(data) {
    var jenis = state.jenis;
    var hitung = (data && data.hitung) || {};
    var items = (data && data.items) || [];
    var total = Number((data && data.total) || 0);
    var limit = Number((data && data.limit) || state.limit);
    var offset = Number((data && data.offset) || state.offset);

    var tabs = JENIS_TAB.map(function (j) {
      var on = j[0] === jenis;
      return '<a class="ly-tab' + (on ? ' on' : '') + '" data-nav href="#/pendaftaran/' + j[0] + '"' +
        (on ? ' aria-current="page"' : '') + '>' + esc(j[1]) + '</a>';
    }).join('');

    var chips = [['', 'Semua']].concat(STATUS[jenis] || []).map(function (s) {
      var on = state.status === s[0];
      var n = s[0] ? Number(hitung[s[0]] || 0) : Number(hitung.semua || total || 0);
      return '<button type="button" class="ly-chip' + (on ? ' on' : '') + '" data-ly-status="' + esc(s[0]) + '">' +
        esc(s[1]) + ' <span>' + n + '</span></button>';
    }).join('');

    var rows = items.map(function (item) {
      var sub = jenis === 'majelis'
        ? [jenisLabel(item.jenis), item.acara, item.asuh, item.ranting, item.tempat].filter(Boolean).join(' · ')
        : [item.lokasi, item.tujuan].filter(Boolean).join(' · ');
      var meta = [item.hp_masked || '', timeLabel(item.created_at), item.sumber === 'android' ? 'Aplikasi Android' : 'Situs web']
        .filter(Boolean).join(' · ');
      return '<tr><td class="t"><b>' + esc(item.nama || '(tanpa nama)') + '</b>' +
        '<small>' + esc(sub || '—') + '</small><small>' + esc(meta) + '</small></td>' +
        '<td>' + statusChip(item.status) + (item.diarsipkan_at ? ' <span class="chip x">Arsip</span>' : '') + '</td>' +
        '<td class="a"><a class="btn o s" data-nav href="#/pendaftaran/' + esc(jenis) + '/' +
        encodeURIComponent(item.id) + '">Buka</a></td></tr>';
    }).join('');

    var from = total ? offset + 1 : 0;
    var to = Math.min(total, offset + items.length);
    var pager = '<div class="ly-pager"><span>Menampilkan ' + from + '–' + to + ' dari ' + total + ' data</span>' +
      '<div><button type="button" class="btn o s" data-ly-page="-1"' + (offset <= 0 ? ' disabled' : '') + '>Sebelumnya</button> ' +
      '<button type="button" class="btn o s" data-ly-page="1"' + (offset + limit >= total ? ' disabled' : '') + '>Berikutnya</button></div></div>';

    var body = '<div class="note">Inbox ini memuat data pribadi pemohon. Gunakan hanya untuk menindaklanjuti pendaftaran majelis atau permintaan ambulans. Data berstatus final dapat diarsipkan atau dihapus permanen.</div>' +
      '<div class="panel ly-panel">' +
      '<div class="ly-tabs" role="tablist" aria-label="Jenis layanan">' + tabs + '</div>' +
      '<div class="bar ly-toolbar"><input id="ly-cari" type="search" placeholder="Cari nama, HP, ranting, kegiatan, lokasi…" value="' + esc(state.cari) + '" autocomplete="off">' +
      '<label class="ly-arsip-toggle"><input id="ly-arsip" type="checkbox"' + (state.arsip ? ' checked' : '') + '> Tampilkan arsip</label>' +
      '<button type="button" class="btn o s" id="ly-refresh">Muat ulang</button></div>' +
      '<div class="ly-filter" role="group" aria-label="Filter status">' + chips + '</div>' +
      (items.length
        ? '<div class="ly-table-wrap"><table><thead><tr><th>Pemohon / ringkasan</th><th>Status</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div>'
        : '<div class="empty">' + (state.cari || state.status || state.arsip
          ? 'Tidak ada data yang cocok dengan filter.'
          : 'Belum ada pendaftaran layanan.') + '</div>') +
      pager + '</div>';

    app().shell('Pendaftaran Layanan', 'pendaftaran', body);
    bindList();
  }
  function bindList() {
    var search = document.getElementById('ly-cari');
    function currentCari() { return search ? search.value.trim() : state.cari; }
    function flushSearch() {
      clearTimeout(searchTimer);
      searchTimer = 0;
      state.cari = currentCari();
    }
    [].forEach.call(document.querySelectorAll('[data-ly-status]'), function (button) {
      button.onclick = function () {
        flushSearch();
        state.status = button.getAttribute('data-ly-status') || '';
        state.offset = 0;
        loadList();
      };
    });
    var arsip = document.getElementById('ly-arsip');
    if (arsip) arsip.onchange = function () {
      flushSearch();
      state.arsip = !!arsip.checked;
      state.offset = 0;
      loadList();
    };
    var refresh = document.getElementById('ly-refresh');
    if (refresh) refresh.onclick = function () { flushSearch(); loadList(); };
    if (search) {
      search.addEventListener('input', function () {
        clearTimeout(searchTimer);
        searchTimer = setTimeout(function () {
          state.cari = search.value.trim();
          state.offset = 0;
          state.refocusCari = true;
          loadList();
        }, 350);
      });
    }
    [].forEach.call(document.querySelectorAll('[data-ly-page]'), function (button) {
      button.onclick = function () {
        flushSearch();
        state.offset = Math.max(0, state.offset + Number(button.getAttribute('data-ly-page')) * state.limit);
        loadList();
      };
    });
  }

  /* ---------- detail & tindakan ---------- */
  async function loadDetail(id) {
    var seq = ++state.seq;
    var jenis = state.jenis;
    app().shell('Pendaftaran Layanan', 'pendaftaran',
      '<div class="panel"><p class="boot">Memuat detail layanan…</p></div>');
    try {
      var data = await call({ action: 'detail', jenis: jenis, id: id });
      if (seq !== state.seq) return;
      renderDetail(data);
    } catch (error) {
      if (seq !== state.seq) return;
      renderError(error && error.message, '#/pendaftaran/' + jenis);
    }
  }
  function detailFields(d) {
    var rows = d.jenis_layanan === 'ambulans'
      ? [
          ['Nama pemohon', d.nama], ['Nomor HP', d.hp], ['Lokasi penjemputan', d.lokasi],
          ['Tujuan', d.tujuan], ['Kondisi', d.kondisi],
          ['Sumber', d.sumber === 'android' ? 'Aplikasi Android' : 'Situs web'],
          ['Dibuat', timeLabel(d.created_at)], ['Diperbarui', timeLabel(d.updated_at)],
          ['Diarsipkan', d.diarsipkan_at ? timeLabel(d.diarsipkan_at) + (d.diarsipkan_oleh ? ' oleh ' + d.diarsipkan_oleh : '') : '']
        ]
      : [
          ['Jenis pendaftaran', jenisLabel(d.jenis)], ['Nama pemohon', d.nama], ['Nomor HP', d.hp],
          ['Ranting', d.ranting], ['Nama kegiatan', d.acara],
          ['Tanggal kegiatan', d.tanggal ? app().fd(String(d.tanggal).slice(0, 10)) : ''],
          ['Tempat', d.tempat], ['Tema', d.tema], ['Pengasuh', d.asuh], ['Hari', d.hari], ['Jam', d.jam],
          ['Jumlah jamaah', d.jumlah_jamaah], ['Catatan', d.catatan],
          ['Sumber', d.sumber === 'android' ? 'Aplikasi Android' : 'Situs web'],
          ['Dibuat', timeLabel(d.created_at)], ['Diperbarui', timeLabel(d.updated_at)],
          ['Diarsipkan', d.diarsipkan_at ? timeLabel(d.diarsipkan_at) + (d.diarsipkan_oleh ? ' oleh ' + d.diarsipkan_oleh : '') : '']
        ];
    return rows.map(function (row) {
      var value = row[1];
      if (value === undefined || value === null || value === '') value = '—';
      return '<div class="ly-field"><small>' + esc(row[0]) + '</small><b>' + esc(value) + '</b></div>';
    }).join('');
  }
  function renderDetail(d) {
    var jenis = d.jenis_layanan === 'ambulans' ? 'ambulans' : 'majelis';
    state.jenis = jenis;
    var archived = !!d.diarsipkan_at;
    var final = isFinal(jenis, d.status);
    var listHref = '#/pendaftaran/' + jenis;
    var options = (STATUS[jenis] || []).map(function (s) {
      return '<option value="' + esc(s[0]) + '"' + (d.status === s[0] ? ' selected' : '') + '>' + esc(s[1]) + '</option>';
    }).join('');
    var statusForm = '<form id="ly-status-form" class="ly-action-form"><label class="fld"><span>Status tindak lanjut</span>' +
      '<select name="status" id="ly-status-select"' + (archived ? ' disabled' : '') + '>' + options + '</select></label>' +
      '<button class="btn g" type="submit"' + (archived ? ' disabled' : '') + '>Simpan status</button></form>';
    var actionButtons = '';
    if (archived) actionButtons += '<button type="button" class="btn o" id="ly-buka-arsip">Buka arsip</button> ';
    if (!archived && final) actionButtons += '<button type="button" class="btn o" id="ly-arsip">Arsipkan</button> ';
    if (final) actionButtons += '<button type="button" class="btn d" id="ly-hapus">Hapus permanen</button>';
    if (!final) {
      actionButtons += '<p class="ly-hint">Arsip dan hapus permanen tersedia setelah status menjadi final (' +
        esc((FINAL[jenis] || []).map(statusLabel).join(' / ')) + ').</p>';
    }
    var body = '<div class="note">Data ini memuat informasi pribadi pemohon. Gunakan hanya untuk menindaklanjuti layanan dan jangan bagikan di luar keperluan tugas.</div>' +
      '<div class="panel ly-detail-head"><div><a data-nav href="' + esc(listHref) + '" class="ly-back">← Kembali ke inbox</a>' +
      '<h3>' + esc(d.nama || '(tanpa nama)') + '</h3><p>' + esc(jenis === 'majelis' ? jenisLabel(d.jenis) : 'Permintaan ambulans') +
      ' · dibuat ' + esc(timeLabel(d.created_at)) + '</p></div>' +
      '<div class="att-event-actions">' + statusChip(d.status) + (archived ? ' <span class="chip x">Arsip</span>' : '') + '</div></div>' +
      '<div class="panel"><div class="ly-detail-grid">' + detailFields(d) + '</div>' +
      (archived ? '<p class="ly-hint">Data sudah diarsipkan. Buka arsip terlebih dahulu untuk mengubah status.</p>' : '') +
      '<div class="ly-actions">' + statusForm + '<div class="ly-danger">' + actionButtons + '</div></div></div>';
    app().shell('Pendaftaran Layanan', 'pendaftaran', body);
    bindDetail(d);
  }
  function bindDetail(d) {
    var jenis = d.jenis_layanan === 'ambulans' ? 'ambulans' : 'majelis';
    var form = document.getElementById('ly-status-form');
    if (form) form.onsubmit = async function (event) {
      event.preventDefault();
      var select = document.getElementById('ly-status-select');
      var next = select ? select.value : '';
      if (!next || next === d.status) { app().toast('Status belum berubah.'); return; }
      var submit = form.querySelector('button[type="submit"]');
      if (submit) submit.disabled = true;
      try {
        await call({ action: 'status', jenis: jenis, id: d.id, status: next });
        app().toast('Status berhasil diperbarui.');
        loadDetail(d.id);
      } catch (error) {
        app().toast((error && error.message) || 'Gagal memperbarui status.', 1);
        if (submit) submit.disabled = false;
      }
    };
    var archive = document.getElementById('ly-arsip');
    if (archive) archive.onclick = async function () {
      if (!confirm('Arsipkan data ini? Data arsip disembunyikan dari daftar utama dan tidak dapat diubah statusnya sampai dibuka kembali.')) return;
      archive.disabled = true;
      try {
        await call({ action: 'arsip', jenis: jenis, id: d.id, arsip: true });
        app().toast('Data berhasil diarsipkan.');
        loadDetail(d.id);
      } catch (error) {
        app().toast((error && error.message) || 'Gagal mengarsipkan data.', 1);
        archive.disabled = false;
      }
    };
    var unarchive = document.getElementById('ly-buka-arsip');
    if (unarchive) unarchive.onclick = async function () {
      if (!confirm('Buka arsip data ini agar dapat diubah kembali?')) return;
      unarchive.disabled = true;
      try {
        await call({ action: 'arsip', jenis: jenis, id: d.id, arsip: false });
        app().toast('Arsip data berhasil dibuka.');
        loadDetail(d.id);
      } catch (error) {
        app().toast((error && error.message) || 'Gagal membuka arsip data.', 1);
        unarchive.disabled = false;
      }
    };
    var remove = document.getElementById('ly-hapus');
    if (remove) remove.onclick = async function () {
      var typed = prompt('Hapus permanen data ini? Tindakan ini tidak dapat dibatalkan.\nKetik HAPUS untuk melanjutkan.', '');
      if (typed === null) return;
      if (typed.trim().toUpperCase() !== 'HAPUS') {
        app().toast('Konfirmasi hapus dibatalkan. Ketik HAPUS untuk melanjutkan.', 1);
        return;
      }
      if (!confirm('Konfirmasi terakhir: hapus permanen data ' + (d.nama || '') + ' sekarang?')) return;
      remove.disabled = true;
      try {
        await call({ action: 'hapus', jenis: jenis, id: d.id });
        app().toast('Data berhasil dihapus permanen.');
        location.hash = '#/pendaftaran/' + jenis;
      } catch (error) {
        app().toast((error && error.message) || 'Gagal menghapus data.', 1);
        remove.disabled = false;
      }
    };
  }

  window.MWCLAYANAN = { visible: visible, nav: nav, route: route, stop: stop, summary: summary };
})();
