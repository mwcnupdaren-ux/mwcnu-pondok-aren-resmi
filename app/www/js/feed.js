/* Linimasa jamaah di Beranda: menulis, foto, suka, komentar, dan bagikan.
   Hanya dimuat untuk anggota yang sudah masuk; tamu melihat ajakan masuk. */
(function (global) {
  'use strict';

  var LIMIT = 15;
  var K_SEEN = 'mwc_app_feed_seen';

  var state = {
    loaded: false,
    loading: false,
    error: '',
    items: [],
    hasMore: true,
    before: null,
    at: 0,
    needReload: false,
    uid: '',
    file: null,
    preview: '',
    el: null,
    latest: false,
    timer: null
  };

  /* ------------------------------------------------------------------ util */
  function myId() {
    var s = global.MWC && MWC.api && MWC.api.session();
    return (s && s.user && s.user.id) || '';
  }

  function timeAgo(v) {
    var d = new Date(v);
    if (isNaN(d.getTime())) return '';
    var detik = Math.max(0, (Date.now() - d.getTime()) / 1000);
    if (detik < 45) return 'Baru saja';
    if (detik < 3600) return Math.max(1, Math.floor(detik / 60)) + ' mnt lalu';
    if (detik < 86400) return Math.floor(detik / 3600) + ' jm lalu';
    if (detik < 604800) return Math.floor(detik / 86400) + ' hr lalu';
    return U.fmtShort(d);
  }

  function angka(n) {
    var v = Number(n) || 0;
    return v > 0 ? U.num(v) : '';
  }

  function avatar(nama, cls, foto) {
    return UI.avatar(nama || 'Anggota', cls || '', foto || '');
  }

  function namaku() {
    return (ST.profile && ST.profile.nama) || ST.displayName() || 'Anggota';
  }

  function fotoku() {
    return (ST.profile && ST.profile.foto_url) || '';
  }

  function postEl(id) {
    var list = document.querySelectorAll('.post[data-post]');
    for (var i = 0; i < list.length; i++) {
      if (list[i].getAttribute('data-post') === id) return list[i];
    }
    return null;
  }

  function itemOf(id) {
    for (var i = 0; i < state.items.length; i++) {
      if (state.items[i].id === id) return state.items[i];
    }
    return null;
  }

  function bacaSeen() {
    try {
      var a = JSON.parse(global.localStorage.getItem(K_SEEN) || '[]');
      return Array.isArray(a) ? a : [];
    } catch (e) { return []; }
  }

  function tulisSeen(ids) {
    try { global.localStorage.setItem(K_SEEN, JSON.stringify(ids.slice(0, 80))); } catch (e) {}
  }

  function pushAktif() {
    return !!(global.MWC_PUSH && MWC_PUSH.active && MWC_PUSH.active());
  }

  function notifyLokal(judul, isi) {
    var LN = global.Capacitor && global.Capacitor.Plugins && global.Capacitor.Plugins.LocalNotifications;
    if (!LN || pushAktif()) return;
    Promise.resolve().then(function () {
      return LN.createChannel({
        id: 'linimasa', name: 'Linimasa jamaah',
        description: 'Postingan baru di linimasa MWCNU Pondok Aren',
        importance: 4, visibility: 1, vibration: true
      });
    }).catch(function () {}).then(function () {
      return LN.schedule({ notifications: [{
        id: 7300, title: judul, body: isi, channelId: 'linimasa',
        extra: { url: '/linimasa' },
        schedule: { at: new Date(Date.now() + 700) }
      }] });
    }).catch(function () {});
  }

  function cekBaru(rows, reset) {
    if (!reset || !rows || !rows.length) return;
    var seen = bacaSeen();
    var ids = rows.map(function (p) { return p.id; });
    if (!seen.length) { tulisSeen(ids.concat(bacaSeen())); return; }
    var uid = myId();
    var baru = rows.filter(function (p) {
      return p.author_id !== uid && seen.indexOf(p.id) < 0;
    });
    tulisSeen(ids.concat(seen));
    if (!baru.length) return;
    var isi = baru.length > 1
      ? baru.length + ' postingan baru di linimasa jamaah.'
      : 'Postingan baru dari ' + (baru[0].author_name || 'jamaah') + '.';
    if (document.visibilityState === 'hidden') notifyLokal('Linimasa jamaah', isi);
    else U.toast(isi);
  }

  /* ------------------------------------------------------------------ daftar */
  function listHTML() {
    if (!state.items.length && state.loading) return U.skeleton(4);
    if (!state.items.length && state.error) {
      return '<div class="note bad" style="margin:0 16px">' + U.esc(state.error) + '</div>' +
        '<div class="pad" style="margin-top:10px"><button type="button" class="btn out block" data-act="feed-more">' +
        'Coba lagi</button></div>';
    }
    if (!state.items.length) {
      return U.empty('chat', 'Belum ada postingan', 'Jadilah yang pertama berbagi kabar, kegiatan, atau doa untuk jamaah.');
    }
    var out = state.items.map(postHTML).join('');
    if (state.hasMore) {
      out += '<div class="feed-more"><button type="button" class="btn out block" data-act="feed-more"' +
        (state.loading ? ' disabled' : '') + '>' + (state.loading ? 'Memuat…' : 'Muat lebih banyak') + '</button></div>';
    }
    return out;
  }

  function latestHTML() {
    if (!state.items.length && state.loading) return U.skeleton(1);
    if (!state.items.length && state.error) {
      return '<div class="note bad" style="margin:0 16px">' + U.esc(state.error) + '</div>' +
        '<div class="pad" style="margin-top:10px"><button type="button" class="btn out block" data-act="feed-more">' +
        'Coba lagi</button></div>';
    }
    if (!state.items.length) {
      return U.empty('chat', 'Belum ada postingan', 'Jadilah yang pertama berbagi kabar, kegiatan, atau doa untuk jamaah.') +
        '<div class="pad" style="margin-top:6px"><button type="button" class="btn block" data-go="/linimasa">' +
        U.ic('send') + 'Tulis postingan</button></div>';
    }
    return postHTML(state.items[0]) +
      '<div class="feed-more"><button type="button" class="btn out block" data-go="/linimasa">' +
      'Lihat semua postingan</button></div>';
  }

  function postHTML(p) {
    var uid = myId();
    var mine = p.author_id === uid;
    var liked = p.liked === true;
    var likeN = Number(p.like_count) || 0;
    var commentN = Number(p.comment_count) || 0;
    var shareN = Number(p.share_count) || 0;
    var body = String(p.body || '');
    var panjang = body.length > 420;
    var foto = p.image_url ? U.img(p.image_url) : '';
    var meta = [p.author_ranting ? 'PRNU ' + p.author_ranting : '', timeAgo(p.created_at)].filter(Boolean).join(' · ');

    return '<article class="post" data-post="' + U.attr(p.id) + '">' +
      '<header class="post-head">' +
        avatar(p.author_name, 'sm', p.author_photo) +
        '<span class="grow"><b>' + U.esc(p.author_name || 'Anggota MWCNU') +
          (p.author_status === 'verified' ? '<span class="post-ver" title="Anggota terverifikasi">' + U.ic('check') + '</span>' : '') +
        '</b><small>' + U.esc(meta) + '</small></span>' +
        (mine ? '<button type="button" class="post-more" data-more="' + U.attr(p.id) + '" aria-label="Pilihan postingan">' + U.ic('dots') + '</button>' : '') +
      '</header>' +
      (body ? '<div class="post-body' + (panjang ? ' clamp' : '') + '" data-body="' + U.attr(p.id) + '">' + U.inline(body) + '</div>' +
        (panjang ? '<button type="button" class="post-expand" data-expand="' + U.attr(p.id) + '">Baca selengkapnya</button>' : '') : '') +
      (foto ? '<button type="button" class="post-photo" data-photo="' + U.attr(foto) + '">' +
        '<img src="' + U.attr(foto) + '" alt="Foto postingan" loading="lazy" decoding="async" onerror="this.remove()"></button>' : '') +
      '<div class="post-acts">' +
        '<button type="button" class="pa' + (liked ? ' on' : '') + '" data-like="' + U.attr(p.id) + '" data-n="' + likeN + '" aria-pressed="' + liked + '">' +
          U.ic('heart') + '<span>' + (likeN ? angka(likeN) : 'Suka') + '</span></button>' +
        '<button type="button" class="pa" data-comments="' + U.attr(p.id) + '">' +
          U.ic('chat') + '<span>' + (commentN ? angka(commentN) : 'Komentar') + '</span></button>' +
        '<button type="button" class="pa" data-share="' + U.attr(p.id) + '">' +
          U.ic('share') + '<span>' + (shareN ? angka(shareN) : 'Bagikan') + '</span></button>' +
      '</div>' +
      '<div class="post-comments" data-box="' + U.attr(p.id) + '" hidden></div>' +
    '</article>';
  }

  function composerHTML() {
    var preview = state.preview
      ? '<div class="pc-preview"><img src="' + U.attr(state.preview) + '" alt="Pratinjau foto">' +
        '<button type="button" data-act="pc-hapus-foto" aria-label="Hapus foto">' + U.ic('x') + '</button></div>'
      : '';
    return '<form class="post-compose" id="post-form" novalidate>' +
      '<div class="pc-top">' + avatar(namaku(), 'sm', fotoku()) +
        '<textarea name="body" id="post-body" rows="2" maxlength="2000" placeholder="Apa kabar, jamaah? Bagikan kegiatan, kabar, atau doa…"></textarea>' +
      '</div>' + preview +
      '<p class="form-msg" id="post-msg" role="status"></p>' +
      '<div class="pc-acts">' +
        '<label class="pc-file">' + U.ic('gallery') + '<span>Foto</span>' +
          '<input type="file" id="post-image" accept="image/*" hidden></label>' +
        '<span class="pc-count" id="post-count">0/2000</span>' +
        '<button type="submit" class="btn sm" id="post-send">' + U.ic('send') + 'Kirim</button>' +
      '</div>' +
    '</form>';
  }

  function guestHTML() {
    return '<div class="guest small">' +
      '<div class="box">' + U.ic('users') + '</div>' +
      '<h3>Linimasa jamaah</h3>' +
      '<p>Masuk untuk membaca dan berbagi kabar bersama jamaah MWCNU Pondok Aren.</p>' +
      '<div class="acts"><button type="button" class="btn block" data-go="/masuk">' + U.ic('login') + 'Masuk</button></div>' +
    '</div>';
  }

  /* Beranda hanya menampilkan satu postingan terbaru; seluruh linimasa
     dipindahkan ke layar tersendiri (/linimasa) agar Beranda tetap ringkas. */
  function latestBlock() {
    var guest = !ST.isLoggedIn();
    var head = '<div class="sec-head"><h2>Linimasa Jama’ah</h2>' +
      '<button type="button" class="link" data-go="/linimasa">' + (guest ? 'Buka' : 'Lihat semua') + '</button></div>';
    if (guest) return head + guestHTML();
    return head + '<div class="feed latest" data-feed-latest>' +
      '<div id="feed-latest">' + latestHTML() + '</div></div>';
  }

  /* Isi layar /linimasa: komposer + seluruh daftar postingan. */
  function page() {
    if (!ST.isLoggedIn()) {
      return '<div class="scroll" id="scroll"><div class="feed">' + guestHTML() + '</div></div>';
    }
    return '<div class="scroll" id="scroll"><div class="feed">' + composerHTML() +
      '<div id="feed-list">' + listHTML() + '</div></div></div>';
  }

  function paint() {
    var list = document.getElementById('feed-list');
    if (list) list.innerHTML = listHTML();
    var latest = document.getElementById('feed-latest');
    if (latest) latest.innerHTML = latestHTML();
  }

  /* ------------------------------------------------------------------- muat */
  async function load(reset, silent) {
    if (!ST.isLoggedIn()) { state.items = []; state.loaded = false; paint(); return; }
    var uid = myId();
    if (state.uid && state.uid !== uid) {
      /* Ganti akun: jangan tampilkan sisa linimasa akun sebelumnya. */
      state.items = [];
      state.loaded = false;
      state.before = null;
      state.hasMore = true;
    }
    state.uid = uid;
    if (state.loading) {
      if (reset) state.needReload = true;
      return;
    }
    state.loading = true;
    if (reset && !silent) { state.items = []; state.hasMore = true; state.before = null; paint(); }
    try {
      var rows = await MWC.api.feedList({
        limit: LIMIT,
        before: reset ? null : state.before
      });
      rows = Array.isArray(rows) ? rows : [];
      if (reset) state.items = rows;
      else {
        var ada = {};
        state.items.forEach(function (p) { ada[p.id] = true; });
        rows.forEach(function (p) { if (!ada[p.id]) state.items.push(p); });
      }
      state.loaded = true;
      state.error = '';
      state.hasMore = rows.length >= LIMIT;
      if (rows.length) state.before = rows[rows.length - 1].created_at;
      state.at = Date.now();
      cekBaru(rows, reset);
    } catch (e) {
      var pesan = String((e && e.message) || '');
      if (e && (e.status === 404 || /could not find|does not exist|schema cache|PGRST202/i.test(pesan))) {
        state.error = 'Linimasa belum disiapkan di server. Hubungi pengurus untuk mengaktifkannya.';
      } else if (pesan === 'session') {
        state.error = 'Sesi Anda berakhir. Masuk kembali untuk melihat linimasa.';
      } else {
        state.error = 'Linimasa belum dapat dimuat. Periksa koneksi lalu coba lagi.';
      }
    }
    state.loading = false;
    if (state.needReload) {
      state.needReload = false;
      return load(true, true);
    }
    paint();
  }

  /* --------------------------------------------------------------- komentar */
  async function isiKomentar(id, box) {
    box.hidden = false;
    if (box.getAttribute('data-loaded') === '1') return;
    box.innerHTML = '<div class="pc-load">' + U.skeleton(2) + '</div>';
    try {
      var rows = await MWC.api.feedComments(id);
      rows = Array.isArray(rows) ? rows : [];
      box.setAttribute('data-loaded', '1');
      box.innerHTML = komentarHTML(id, rows) + formKomentarHTML(id);
      setCommentCount(id, rows.length);
    } catch (e) {
      box.innerHTML = '<div class="note bad">Komentar belum dapat dimuat. ' +
        '<button type="button" class="link inline" data-coba="' + U.attr(id) + '">Coba lagi</button></div>';
    }
  }

  function komentarHTML(id, rows) {
    if (!rows.length) {
      return '<p class="pc-empty">Belum ada komentar. Tulis tanggapan pertama.</p>';
    }
    var uid = myId();
    return '<div class="pc-list">' + rows.map(function (c) {
      return '<div class="pc-row" data-cid="' + U.attr(c.id) + '">' +
        avatar(c.author_name, 'xs', c.author_photo) +
        '<div class="pc-bubble"><div class="pc-meta"><b>' + U.esc(c.author_name || 'Anggota') + '</b>' +
          '<small>' + U.esc(timeAgo(c.created_at)) + '</small></div>' +
          '<p>' + U.inline(c.body || '') + '</p></div>' +
        (c.author_id === uid ? '<button type="button" class="pc-del" data-cdel="' + U.attr(c.id) +
          '" data-cpost="' + U.attr(id) + '" aria-label="Hapus komentar">' + U.ic('trash') + '</button>' : '') +
      '</div>';
    }).join('') + '</div>';
  }

  function formKomentarHTML(id) {
    return '<form class="pc-form" data-cform="' + U.attr(id) + '">' +
      avatar(namaku(), 'xs', fotoku()) +
      '<input name="komentar" maxlength="600" placeholder="Tulis komentar…" autocomplete="off" aria-label="Tulis komentar">' +
      '<button type="submit" aria-label="Kirim komentar">' + U.ic('send') + '</button>' +
    '</form>';
  }

  function setCommentCount(id, n) {
    var art = postEl(id);
    if (!art) return;
    var btn = art.querySelector('[data-comments]');
    if (!btn) return;
    var span = btn.querySelector('span');
    if (span) span.textContent = n ? angka(n) : 'Komentar';
  }

  function ubahLike(id) {
    var art = postEl(id);
    if (!art) return;
    var btn = art.querySelector('[data-like]');
    if (!btn) return;
    var on = btn.getAttribute('aria-pressed') === 'true';
    var span = btn.querySelector('span');
    var n = parseInt(btn.getAttribute('data-n') || '0', 10);
    if (!isFinite(n)) n = 0;
    var next = !on;
    var baru = Math.max(0, n + (next ? 1 : -1));
    btn.setAttribute('aria-pressed', String(next));
    btn.setAttribute('data-n', String(baru));
    btn.classList.toggle('on', next);
    if (span) span.textContent = baru ? angka(baru) : 'Suka';
    var panggil = next ? MWC.api.likePost(id) : MWC.api.unlikePost(id);
    panggil.catch(function () {
      btn.setAttribute('aria-pressed', String(on));
      btn.setAttribute('data-n', String(n));
      btn.classList.toggle('on', on);
      if (span) span.textContent = n ? angka(n) : 'Suka';
      U.toast('Suka belum tersimpan. Periksa koneksi lalu coba lagi.');
    });
  }

  function bagikan(id) {
    var p = itemOf(id);
    if (!p) return;
    var teks = (p.body ? String(p.body).trim() + '\n\n' : '') +
      '— ' + (p.author_name || 'Jamaah') + ' · Linimasa MWCNU Pondok Aren';
    if (p.image_url) teks += '\n' + p.image_url;
    U.share({ title: 'MWCNU Pondok Aren', text: teks, dialogTitle: 'Bagikan postingan' }).then(function (ok) {
      if (!ok) return;
      MWC.api.sharePost(id).then(function (n) {
        var art = postEl(id);
        var btn = art && art.querySelector('[data-share]');
        var span = btn && btn.querySelector('span');
        if (span) span.textContent = (Number(n) || 0) ? angka(n) : 'Bagikan';
      }).catch(function () {});
    });
  }

  function hapusPostingan(id) {
    var p = itemOf(id);
    U.confirm({
      title: 'Hapus postingan?',
      text: 'Postingan akan hilang dari linimasa. Tindakan ini tidak dapat dibatalkan.',
      ok: 'Hapus', danger: true
    }).then(function (ok) {
      if (!ok) return;
      MWC.api.deletePost(id).then(function () {
        if (p && p.image_url) MWC.api.deleteImage(MWC.api.imagePath(p.image_url));
        state.items = state.items.filter(function (x) { return x.id !== id; });
        var art = postEl(id);
        if (art) art.remove();
        var list = document.getElementById('feed-list');
        if (list && !state.items.length) list.innerHTML = listHTML();
        U.toast('Postingan dihapus.');
      }).catch(function () {
        U.toast('Postingan belum dapat dihapus. Coba lagi.');
      });
    });
  }

  function hapusKomentar(id, postId) {
    U.confirm({
      title: 'Hapus komentar?', text: 'Komentar akan dihapus dari postingan ini.',
      ok: 'Hapus', danger: true
    }).then(function (ok) {
      if (!ok) return;
      MWC.api.deleteComment(id).then(function () {
        var box = document.querySelector('[data-box="' + postId + '"]');
        if (box) { box.removeAttribute('data-loaded'); isiKomentar(postId, box); }
      }).catch(function () { U.toast('Komentar belum dapat dihapus.'); });
    });
  }

  function menuPost(id) {
    U.sheet('Postingan', '<div class="list flat">' +
      '<button type="button" class="row" data-act="edit-post">' +
        '<span class="box tone-lay">' + U.ic('edit') + '</span>' +
        '<span class="grow"><b>Edit postingan</b><small>Perbaiki teks yang sudah tayang</small></span>' +
      '</button>' +
      '<button type="button" class="row" data-act="hapus-post">' +
        '<span class="box tone-dar">' + U.ic('trash') + '</span>' +
        '<span class="grow"><b>Hapus postingan</b><small>Hilangkan dari linimasa jamaah</small></span>' +
      '</button></div>');
    var body = document.getElementById('sheet-body');
    if (!body) return;
    body.onclick = function (e) {
      if (e.target.closest('[data-act="edit-post"]')) { U.closeSheet(); editPostingan(id); return; }
      if (!e.target.closest('[data-act="hapus-post"]')) return;
      U.closeSheet();
      hapusPostingan(id);
    };
  }

  /* Edit teks postingan yang sudah tayang. Foto dibiarkan apa adanya;
     teks boleh dikosongkan hanya bila postingan masih punya foto. */
  function editPostingan(id) {
    var p = itemOf(id);
    if (!p) return;
    U.sheet('Edit postingan',
      '<form id="edit-post-form" novalidate>' +
        '<label class="fld"><span>Teks postingan</span>' +
          '<textarea id="edit-post-body" rows="6" maxlength="2000" ' +
            'placeholder="Tulis teks postingan…">' + U.esc(p.body || '') + '</textarea>' +
        '</label>' +
        '<p class="form-msg" id="edit-post-msg" role="status"></p>' +
        '<div class="sheet-actions">' +
          '<button type="button" class="btn out" data-act="edit-cancel">Batal</button>' +
          '<button type="submit" class="btn" id="edit-post-save">Simpan</button>' +
        '</div>' +
      '</form>');
    var body = document.getElementById('sheet-body');
    if (!body) return;
    var form = body.querySelector('#edit-post-form');
    var ta = body.querySelector('#edit-post-body');
    var msg = body.querySelector('#edit-post-msg');
    body.onclick = function (e) {
      if (e.target.closest('[data-act="edit-cancel"]')) U.closeSheet();
    };
    if (form) form.onsubmit = function (e) { e.preventDefault(); simpanEdit(id, ta, msg); };
    if (ta) setTimeout(function () {
      ta.focus();
      try { ta.setSelectionRange(ta.value.length, ta.value.length); } catch (err) {}
    }, 120);
  }

  async function simpanEdit(id, ta, msg) {
    var p = itemOf(id);
    var teks = String((ta && ta.value) || '').trim();
    function bad(t) { if (msg) { msg.textContent = t; msg.className = 'form-msg bad'; } }
    if (!teks && !(p && p.image_url)) { bad('Tulis teks postingan terlebih dahulu.'); return; }
    if (teks.length > 2000) { bad('Tulisan maksimal 2000 karakter.'); return; }
    if (p && teks === String(p.body || '').trim()) { U.closeSheet(); return; }
    var btn = document.getElementById('edit-post-save');
    if (msg) { msg.textContent = 'Menyimpan…'; msg.className = 'form-msg'; }
    if (btn) { btn.disabled = true; btn.textContent = 'Menyimpan…'; }
    try {
      await MWC.api.editPost(id, teks);
      if (p) p.body = teks;
      U.closeSheet();
      renderPost(id);
      U.toast('Postingan diperbarui.');
    } catch (e) {
      if (btn) { btn.disabled = false; btn.textContent = 'Simpan'; }
      var pesan = String((e && e.message) || '').toLowerCase();
      if (pesan === 'session' || pesan.indexOf('jwt') > -1 || pesan.indexOf('401') > -1) {
        bad('Sesi Anda berakhir. Masuk kembali untuk mengubah postingan.');
      } else if (pesan.indexOf('row-level') > -1 || pesan.indexOf('permission') > -1) {
        bad('Akun Anda tidak berhak mengubah postingan ini.');
      } else {
        bad('Perubahan belum tersimpan. Periksa koneksi lalu coba lagi.');
      }
    }
  }

  /* Ganti hanya kartu postingan yang berubah; daftar lain tetap utuh. */
  function renderPost(id) {
    var p = itemOf(id);
    var art = postEl(id);
    if (!p || !art || !art.parentNode) return;
    var wadah = document.createElement('div');
    wadah.innerHTML = postHTML(p);
    var baru = wadah.firstElementChild;
    if (baru) art.parentNode.replaceChild(baru, art);
  }

  /* --------------------------------------------------------------- komposer */
  function resetKomposer() {
    state.file = null;
    MWC_MEDIA.revoke(state.preview);
    state.preview = '';
    var f = document.getElementById('post-form');
    if (f) {
      f.reset();
      var img = f.querySelector('#post-image');
      if (img) img.value = '';
      var prev = f.querySelector('.pc-preview');
      if (prev) prev.remove();
      var msg = f.querySelector('#post-msg');
      if (msg) { msg.textContent = ''; msg.className = 'form-msg'; }
      var count = f.querySelector('#post-count');
      if (count) count.textContent = '0/2000';
      var send = f.querySelector('#post-send');
      if (send) { send.disabled = false; send.innerHTML = U.ic('send') + 'Kirim'; }
    }
  }

  function hapusFoto() {
    state.file = null;
    MWC_MEDIA.revoke(state.preview);
    state.preview = '';
    var prev = document.querySelector('#post-form .pc-preview');
    if (prev) prev.remove();
    var inp = document.getElementById('post-image');
    if (inp) inp.value = '';
  }

  function pilihFoto(file) {
    if (!file) return;
    if (!/^image\//i.test(file.type || '')) { U.toast('Pilih berkas foto.'); return; }
    MWC_MEDIA.revoke(state.preview);
    state.file = file;
    state.preview = MWC_MEDIA.objectUrl(file);
    var wrap = document.querySelector('#post-form .pc-preview');
    if (wrap) wrap.remove();
    var form = document.getElementById('post-form');
    if (!form) return;
    var div = document.createElement('div');
    div.className = 'pc-preview';
    div.innerHTML = '<img src="' + U.attr(state.preview) + '" alt="Pratinjau foto">' +
      '<button type="button" data-act="pc-hapus-foto" aria-label="Hapus foto">' + U.ic('x') + '</button>';
    var top = form.querySelector('.pc-top');
    if (top && top.nextSibling) form.insertBefore(div, top.nextSibling);
    else form.appendChild(div);
  }

  async function kirimPostingan(form) {
    var msg = form.querySelector('#post-msg');
    var send = form.querySelector('#post-send');
    var body = String((form.querySelector('#post-body') || {}).value || '').trim();
    function bad(t) { if (msg) { msg.textContent = t; msg.className = 'form-msg bad'; } }
    if (!body && !state.file) { bad('Tulis sesuatu atau pilih foto terlebih dahulu.'); return; }
    if (body.length > 2000) { bad('Tulisan maksimal 2000 karakter.'); return; }
    if (msg) { msg.textContent = 'Mengirim…'; msg.className = 'form-msg'; }
    if (send) { send.disabled = true; send.textContent = 'Mengirim…'; }

    var unggah = null;
    try {
      if (state.file) {
        var hasil = await MWC_MEDIA.compress(state.file, { max: 1280, quality: 0.84, type: 'image/jpeg' });
        unggah = await MWC.api.uploadImage(hasil.blob, 'post');
      }
      await MWC.api.createPost({
        body: body,
        image_url: unggah ? unggah.url : null,
        image_path: unggah ? unggah.path : null
      });
      resetKomposer();
      await load(true, true);
      U.toast('Postingan terkirim ke linimasa.');
      var list = document.getElementById('feed-list');
      if (list && list.scrollIntoView) list.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (e) {
      if (unggah && unggah.path) MWC.api.deleteImage(unggah.path);
      if (send) { send.disabled = false; send.innerHTML = U.ic('send') + 'Kirim'; }
      var pesan = String((e && e.message) || '').toLowerCase();
      if (pesan === 'session' || pesan.indexOf('jwt') > -1 || pesan.indexOf('401') > -1) {
        bad('Sesi Anda berakhir. Masuk kembali untuk mengirim postingan.');
      } else if (pesan.indexOf('row-level') > -1 || pesan.indexOf('permission') > -1) {
        bad('Akun Anda belum berhak mengirim postingan. Hubungi pengurus.');
      } else if (pesan.indexOf('body_or_image') > -1) {
        bad('Tulis sesuatu atau pilih foto terlebih dahulu.');
      } else {
        bad('Postingan belum terkirim. Periksa koneksi lalu coba lagi.');
      }
    }
  }

  /* ------------------------------------------------------------------ event */
  function onClick(e) {
    var like = e.target.closest('[data-like]');
    if (like) { ubahLike(like.getAttribute('data-like')); return; }

    var kom = e.target.closest('[data-comments]');
    if (kom) {
      var id = kom.getAttribute('data-comments');
      var box = document.querySelector('[data-box="' + id + '"]');
      if (box) {
        if (box.hidden) isiKomentar(id, box);
        else box.hidden = true;
      }
      return;
    }

    var share = e.target.closest('[data-share]');
    if (share) { bagikan(share.getAttribute('data-share')); return; }

    var more = e.target.closest('[data-more]');
    if (more) { menuPost(more.getAttribute('data-more')); return; }

    var exp = e.target.closest('[data-expand]');
    if (exp) {
      var art = postEl(exp.getAttribute('data-expand'));
      var body = art && art.querySelector('.post-body');
      if (body) {
        var clamped = body.classList.toggle('clamp');
        exp.textContent = clamped ? 'Baca selengkapnya' : 'Ringkas';
      }
      return;
    }

    var photo = e.target.closest('[data-photo]');
    if (photo) {
      U.sheet('Foto linimasa', '<figure class="lightbox"><img src="' + U.attr(photo.getAttribute('data-photo')) + '" alt="Foto postingan"></figure>');
      return;
    }

    var del = e.target.closest('[data-cdel]');
    if (del) { hapusKomentar(del.getAttribute('data-cdel'), del.getAttribute('data-cpost')); return; }

    var coba = e.target.closest('[data-coba]');
    if (coba) {
      var pid = coba.getAttribute('data-coba');
      var b = document.querySelector('[data-box="' + pid + '"]');
      if (b) { b.removeAttribute('data-loaded'); isiKomentar(pid, b); }
      return;
    }

    if (e.target.closest('[data-act="feed-refresh"]')) { load(true, false); return; }
    if (e.target.closest('[data-act="feed-more"]')) { load(false, false); return; }
    if (e.target.closest('[data-act="pc-hapus-foto"]')) { hapusFoto(); return; }
  }

  function onSubmit(e) {
    var form = e.target;
    if (form.id === 'post-form') {
      e.preventDefault();
      kirimPostingan(form);
      return;
    }
    var cf = form.closest('[data-cform]');
    if (!cf) return;
    e.preventDefault();
    var id = cf.getAttribute('data-cform');
    var input = cf.querySelector('input[name=komentar]');
    var isi = String((input && input.value) || '').trim();
    if (!isi) { U.toast('Tulis komentar terlebih dahulu.'); return; }
    if (isi.length > 600) { U.toast('Komentar maksimal 600 karakter.'); return; }
    var btn = cf.querySelector('[type=submit]');
    if (btn) btn.disabled = true;
    MWC.api.addComment(id, isi).then(function () {
      if (input) input.value = '';
      var box = document.querySelector('[data-box="' + id + '"]');
      if (box) { box.removeAttribute('data-loaded'); isiKomentar(id, box); }
    }).catch(function () {
      U.toast('Komentar belum terkirim. Periksa koneksi lalu coba lagi.');
    }).then(function () { if (btn) btn.disabled = false; });
  }

  function onInput(e) {
    if (e.target.id === 'post-body') {
      var c = document.getElementById('post-count');
      if (c) c.textContent = String(e.target.value || '').length + '/2000';
    }
  }

  function onChange(e) {
    if (e.target.id !== 'post-image') return;
    var f = e.target.files && e.target.files[0];
    if (f) pilihFoto(f);
  }

  function onVisible() {
    if (!state.el || !state.el.isConnected) {
      document.removeEventListener('visibilitychange', onVisible);
      return;
    }
    if (document.visibilityState === 'visible' && ST.isLoggedIn() &&
        Date.now() - state.at > 60000) load(true, true);
  }

  function onPush(e) {
    var d = (e && e.detail) || {};
    var t = String((d.data && d.data.type) || d.type || '');
    if (t === 'post' || t === 'komentar' || t === 'suka') load(true, true);
  }

  function onRefresh() {
    if (state.el && state.el.isConnected) load(true, true);
  }

  function mount(el) {
    state.el = el;
    state.latest = !!el.querySelector('[data-feed-latest]');
    if (!el.getAttribute('data-feed-bound')) {
      el.setAttribute('data-feed-bound', '1');
      el.addEventListener('click', onClick);
      el.addEventListener('submit', onSubmit);
      el.addEventListener('input', onInput);
      el.addEventListener('change', onChange);
    }
    document.addEventListener('visibilitychange', onVisible);
    document.addEventListener('mwc:push', onPush);
    document.addEventListener('mwc:refresh', onRefresh);
    if (state.timer) { clearInterval(state.timer); state.timer = null; }
    if (ST.isLoggedIn()) {
      if (state.latest || !state.loaded || Date.now() - state.at > 60000) load(true, true);
      /* Beranda: pastikan satu postingan teratas selalu segar. */
      state.timer = setInterval(function () {
        if (document.visibilityState !== 'visible') return;
        if (!state.el || !state.el.isConnected) return;
        if (Date.now() - state.at < 20000) return;
        load(true, true);
      }, state.latest ? 30000 : 60000);
    }
  }

  function unmount() {
    state.el = null;
    if (state.timer) { clearInterval(state.timer); state.timer = null; }
    document.removeEventListener('visibilitychange', onVisible);
    document.removeEventListener('mwc:push', onPush);
    document.removeEventListener('mwc:refresh', onRefresh);
    /* Pratinjau foto dibiarkan agar draf tidak hilang saat layar digambar
       ulang; URL objek dibersihkan ketika foto diganti atau dikirim. */
  }

  global.FEED = {
    latestBlock: latestBlock,
    page: page,
    mount: mount,
    unmount: unmount,
    refresh: function () { return load(true, true); }
  };
})(window);
