/* Layar Kelola: verifikasi kartu anggota oleh pengurus. */
(function () {
  'use strict';

  var state = {
    status: 'pending',
    q: '',
    rows: [],
    counts: { pending: 0, verified: 0, rejected: 0 },
    loading: true,
    error: ''
  };

  var LABEL = { pending: 'Menunggu', verified: 'Terverifikasi', rejected: 'Ditolak' };

  function locked(guest) {
    var html = '<div class="scroll" id="scroll">' +
      '<div class="guest">' +
        '<div class="box">' + U.ic('bento') + '</div>' +
        '<h3>' + (guest ? 'Masuk sebagai pengurus' : 'Khusus pengurus') + '</h3>' +
        '<p>' + (guest
          ? 'Tab Kelola menampilkan antrean verifikasi kartu anggota di wilayah Anda.'
          : 'Akun ini tidak terdaftar sebagai pengurus. Hubungi admin MWCNU bila Anda seharusnya memiliki akses.') + '</p>' +
        (guest ? '<div class="acts"><button type="button" class="btn block" data-go="/masuk">' + U.ic('login') + 'Masuk</button></div>' : '') +
      '</div>' +
      UI.note('Verifikasi hanya dapat dilakukan pengurus ranting atau admin MWCNU. Setiap tindakan tercatat di server.') +
      '<div style="height:20px"></div></div>';
    return R.bar({ title: 'Kelola', eyebrow: 'Verifikasi keanggotaan' }) + html;
  }

  function render() {
    if (!ST.isLoggedIn()) return locked(true);
    if (!ST.isPengurus()) return locked(false);

    return R.bar({
      title: 'Kelola',
      eyebrow: ST.staff && ST.staff.nama ? ST.staff.nama : 'Wilayah PRNU Anda',
      actions: '<button type="button" class="iconbtn" data-act="cms" aria-label="Buka CMS">' + U.ic('share') + '</button>'
    }) + '<div class="scroll" id="scroll">' +
      '<div class="statrow" id="k-stats">' +
        '<div class="stat gold"><b>—</b><small>Menunggu</small></div>' +
        '<div class="stat"><b>—</b><small>Terverifikasi</small></div>' +
        '<div class="stat"><b>—</b><small>Ranting</small></div>' +
      '</div>' +
      '<div class="chipbar" style="padding-top:14px">' +
        ['pending', 'verified', 'rejected'].map(function (s) {
          return '<button type="button" class="fchip" data-status="' + s + '" aria-pressed="' + (state.status === s) + '">' + LABEL[s] + '</button>';
        }).join('') +
      '</div>' +
      '<label class="search">' + U.ic('search') + '<input id="k-q" type="search" placeholder="Cari nama, email, HP, ranting" aria-label="Cari anggota"></label>' +
      '<div id="k-list">' + U.skeleton(4) + '</div>' +
      UI.note('<b>Menulis berita, mengubah pengaturan situs, dan mengelola pengurus tetap di CMS web.</b> ' +
        'Aplikasi hanya untuk tugas lapangan: verifikasi KTA, cek data anggota, dan terbitkan nomor induk.') +
      '<div class="pad"><button type="button" class="btn out block" data-act="cms">' + U.ic('share') + 'Buka CMS di browser</button></div>' +
      '<div style="height:20px"></div></div>';
  }

  function filtered() {
    var q = state.q.toLowerCase().trim();
    if (!q) return state.rows;
    return state.rows.filter(function (r) {
      return ((r.nama || '') + ' ' + (r.email || '') + ' ' + (r.hp || '') + ' ' + (r.ranting || '') + ' ' + (r.nia || ''))
        .toLowerCase().indexOf(q) > -1;
    });
  }

  function rowsHTML() {
    if (state.loading) return U.skeleton(4);
    if (state.error) {
      return '<div class="note bad">' + U.esc(state.error) + '</div>' +
        '<div class="pad"><button type="button" class="btn block" data-act="reload">Coba lagi</button></div>';
    }
    var rows = filtered();
    if (!rows.length) {
      return U.empty('idcard', state.q ? 'Tidak ditemukan' : 'Tidak ada data',
        state.q ? 'Coba kata kunci lain.' : (state.status === 'pending' ? 'Semua pengajuan di wilayah Anda sudah diproses.' : 'Belum ada anggota dengan status ini.'));
    }
    return '<div class="queue">' + rows.map(function (r) {
      var can = state.status === 'pending';
      return '<div class="qcard">' +
        '<div class="qtop">' + UI.avatar(r.nama) +
          '<span class="grow"><b>' + U.esc(r.nama || '(tanpa nama)') + '</b>' +
          '<small>' + U.esc([r.ranting ? 'PRNU ' + r.ranting : 'MWCNU', U.rel(r.created_at)].filter(Boolean).join(' · ')) + '</small>' +
          '<small>' + U.esc(r.email || '') + (r.hp ? ' · ' + U.esc(r.hp) : '') + '</small></span>' +
          '<span class="chip ' + (r.status === 'pending' ? 'warn' : r.status === 'verified' ? '' : 'bad') + '">' + LABEL[r.status] + '</span></div>' +
        (r.nia ? '<p class="qnia mono">' + U.esc(r.nia) + '</p>' : '') +
        (can ? '<div class="qacts">' +
          '<button type="button" class="btn sm" data-approve="' + U.attr(r.id) + '">' + U.ic('check') + 'Setujui</button>' +
          '<button type="button" class="btn sm danger" data-reject="' + U.attr(r.id) + '">Tolak</button>' +
        '</div>' : '') +
      '</div>';
    }).join('') + '</div>';
  }

  function paint(el) {
    var list = el.querySelector('#k-list');
    if (list) list.innerHTML = rowsHTML();
    var stats = el.querySelector('#k-stats');
    if (stats) {
      stats.innerHTML =
        '<div class="stat gold"><b>' + (state.counts.pending || 0) + '</b><small>Menunggu</small></div>' +
        '<div class="stat"><b>' + (state.counts.verified || 0) + '</b><small>Terverifikasi</small></div>' +
        '<div class="stat"><b>' + (ST.items('ranting').length || 11) + '</b><small>Ranting</small></div>';
    }
  }

  async function load(el) {
    state.loading = true;
    state.error = '';
    paint(el);
    try {
      var res = await Promise.all([
        MWC.api.members(state.status),
        MWC.api.memberCount('pending'),
        MWC.api.memberCount('verified'),
        MWC.api.memberCount('rejected')
      ]);
      state.rows = Array.isArray(res[0]) ? res[0] : [];
      state.counts = { pending: res[1] || 0, verified: res[2] || 0, rejected: res[3] || 0 };
      ST.pending = state.counts.pending;
      ST.emit();
    } catch (e) {
      state.error = MWC.api.authError(e && e.message || e);
    }
    state.loading = false;
    paint(el);
  }

  function mount(el) {
    load(el);
    var scroll = el.querySelector('#scroll');

    scroll.addEventListener('click', async function (e) {
      if (e.target.closest('[data-act="cms"]')) {
        U.openExternal((window.MWC_APP.siteUrl || '') + '/admin/');
        return;
      }
      if (e.target.closest('[data-act="reload"]')) { load(el); return; }

      var st = e.target.closest('[data-status]');
      if (st) {
        state.status = st.getAttribute('data-status');
        el.querySelectorAll('[data-status]').forEach(function (b) {
          b.setAttribute('aria-pressed', String(b.getAttribute('data-status') === state.status));
        });
        load(el);
        return;
      }

      var ap = e.target.closest('[data-approve]');
      if (ap) {
        var id = ap.getAttribute('data-approve');
        var row = state.rows.filter(function (x) { return x.id === id; })[0] || {};
        var ok = await U.confirm({
          title: 'Setujui pengajuan?',
          text: (row.nama || 'Anggota ini') + ' akan diverifikasi dan nomor induk diterbitkan otomatis.',
          ok: 'Setujui'
        });
        if (!ok) return;
        var undo = busy(ap, 'Memproses…');
        try {
          await MWC.api.setMemberStatus(id, 'verified');
          var nia = '';
          try { nia = await MWC.api.issueNia(id); } catch (err) { nia = ''; }
          U.toast(nia ? 'Disetujui. NIA: ' + nia : 'Disetujui. Nomor induk akan diterbitkan pengurus wilayah.');
          await load(el);
        } catch (err) {
          U.toast(MWC.api.authError(err && err.message || err));
        } finally { undo(); }
        return;
      }

      var rj = e.target.closest('[data-reject]');
      if (rj) {
        var rid = rj.getAttribute('data-reject');
        var rrow = state.rows.filter(function (x) { return x.id === rid; })[0] || {};
        var okr = await U.confirm({
          title: 'Tolak pengajuan?',
          text: (rrow.nama || 'Anggota ini') + ' akan ditandai ditolak. Beri tahu alasan perbaikan lewat WhatsApp.',
          ok: 'Tolak pengajuan', danger: true
        });
        if (!okr) return;
        var undo2 = busy(rj, 'Memproses…');
        try {
          await MWC.api.setMemberStatus(rid, 'rejected');
          U.toast('Pengajuan ditolak.');
          await load(el);
        } catch (err) {
          U.toast(MWC.api.authError(err && err.message || err));
        } finally { undo2(); }
      }
    });

    scroll.addEventListener('input', U.debounce(function (e) {
      if (e.target.id !== 'k-q') return;
      state.q = e.target.value;
      paint(el);
    }, 160));
  }

  function busy(btn, label) {
    if (!btn) return function () {};
    var old = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = '<span class="spin"></span>' + label;
    return function () { btn.disabled = false; btn.innerHTML = old; };
  }

  R.route('/kelola', { tab: 'kelola', title: 'Kelola', render: render, mount: mount });
})();
