/* Lapisan data aplikasi: Supabase REST + Auth.
   Kontrak data sengaja sama dengan situs web (js/content.js):
   content_items, site_settings, author_profiles, profiles, staff. */
(function (global) {
  'use strict';

  var C = global.MWC_APP;
  var BASE = C.supabaseUrl;
  var KEY = C.supabaseKey;

  var K_SESSION = 'mwc_app_session';
  var K_DATA = 'mwc_app_data';
  var K_PROFILE = 'mwc_app_profile';

  /* ------------------------------------------------------------ penyimpanan */
  function read(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) { return fallback; }
  }
  function write(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {}
  }
  function remove(key) {
    try { localStorage.removeItem(key); } catch (e) {}
  }

  /* ------------------------------------------------------------------ sesi */
  function session() { return read(K_SESSION, null); }

  function setSession(s) {
    if (!s || !s.access_token) { remove(K_SESSION); return null; }
    var out = {
      access_token: s.access_token,
      refresh_token: s.refresh_token || '',
      expires_at: Date.now() + (Number(s.expires_in) || 3600) * 1000,
      user: s.user || (s.session && s.session.user) || null
    };
    write(K_SESSION, out);
    return out;
  }

  function clearSession() {
    remove(K_SESSION);
    remove(K_PROFILE);
  }

  function hasSession() {
    var s = session();
    return !!(s && s.access_token && s.user);
  }

  function needsRefresh() {
    var s = session();
    return !!(s && s.access_token && s.expires_at && Date.now() > s.expires_at - 60000);
  }

  async function refreshSession() {
    var s = session();
    if (!s || !s.refresh_token) return null;
    try {
      var res = await fetch(BASE + '/auth/v1/token?grant_type=refresh_token', {
        method: 'POST',
        headers: { apikey: KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh_token: s.refresh_token })
      });
      var j = await res.json().catch(function () { return {}; });
      if (!res.ok) { clearSession(); return null; }
      return setSession(j);
    } catch (e) {
      return null; // offline: sesi lama dipakai sampai ada jaringan
    }
  }

  async function token() {
    var s = session();
    if (!s) return null;
    if (needsRefresh()) s = (await refreshSession()) || s;
    return s && s.access_token;
  }

  /* ---------------------------------------------------------------- request */
  async function request(path, opts) {
    opts = opts || {};
    var headers = Object.assign({ apikey: KEY }, opts.headers || {});
    if (opts.body !== undefined) headers['Content-Type'] = 'application/json';

    if (opts.auth) {
      var t = await token();
      if (!t) throw new Error('session');
      headers.Authorization = 'Bearer ' + t;
    } else {
      headers.Authorization = 'Bearer ' + KEY;
    }
    if (opts.prefer) headers.Prefer = opts.prefer;

    var res = await fetch(BASE + path, {
      method: opts.method || 'GET',
      headers: headers,
      body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
      cache: 'no-store'
    });

    if (res.status === 401 && opts.auth && !opts._retried) {
      var renewed = await refreshSession();
      if (renewed) return request(path, Object.assign({}, opts, { _retried: true }));
    }

    var data = null;
    var text = await res.text();
    if (text) {
      try { data = JSON.parse(text); } catch (e) { data = text; }
    }
    if (!res.ok) {
      var err = new Error(errorOf(data) || ('HTTP ' + res.status));
      err.status = res.status;
      err.data = data;
      throw err;
    }
    return data;
  }

  function errorOf(data) {
    if (!data) return '';
    if (typeof data === 'string') return data;
    return data.msg || data.message || data.error_description || data.error || '';
  }

  /* ------------------------------------------------------------------- auth */
  async function authCall(path, body) {
    var res = await fetch(BASE + '/auth/v1/' + path, {
      method: 'POST',
      headers: { apikey: KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify(body || {})
    });
    var j = await res.json().catch(function () { return {}; });
    if (!res.ok) {
      var e = new Error(errorOf(j) || ('HTTP ' + res.status));
      e.status = res.status;
      throw e;
    }
    return j;
  }

  async function signIn(email, password) {
    var j = await authCall('token?grant_type=password', { email: email, password: password });
    var u = j.user || (j.session && j.session.user);
    if (u && !u.email_confirmed_at) {
      var e = new Error('email_not_confirmed');
      e.status = 400;
      throw e;
    }
    return setSession(j);
  }

  async function signUp(email, password, nama) {
    var j = await authCall('signup', {
      email: email,
      password: password,
      options: {
        data: { name: nama || '' },
        email_redirect_to: C.siteUrl + '/'
      }
    });
    if (j.access_token && j.user) {
      if (!j.user.email_confirmed_at) return { needsConfirm: true };
      return setSession(j);
    }
    return { needsConfirm: true };
  }

  function recover(email) {
    return fetch(BASE + '/auth/v1/recover', {
      method: 'POST',
      headers: { apikey: KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email, redirect_to: C.siteUrl + '/' })
    }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return true;
    });
  }

  function resend(email) {
    return fetch(BASE + '/auth/v1/resend', {
      method: 'POST',
      headers: { apikey: KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'signup', email: email, options: { email_redirect_to: C.siteUrl + '/' } })
    }).then(function (r) {
      if (!r.ok) {
        return r.json().catch(function () { return {}; }).then(function (j) {
          throw new Error(errorOf(j) || ('HTTP ' + r.status));
        });
      }
      return true;
    });
  }

  /* ---------------------------------------------------------------- konten */
  function emptyContent() { return { items: {}, set: {}, authors: [], at: 0 }; }

  /* Jadwal terbit: artikel berstatus terbit dengan tanggal di masa depan (WIB)
     tidak ditampilkan di aplikasi sampai tanggalnya tiba. */
  function todayWIB() { return new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10); }
  function isFutureDate(s) { s = String(s || '').trim(); return /^\d{4}-\d{2}-\d{2}$/.test(s) && s > todayWIB(); }
  function hideScheduled(d) {
    if (!d || !d.items || !Array.isArray(d.items.berita)) return d;
    var out = Object.assign({}, d);
    out.items = Object.assign({}, d.items);
    out.items.berita = d.items.berita.filter(function (x) { return !(x && isFutureDate(x.tanggal)); });
    return out;
  }

  async function loadContent() {
    var cached = read(K_DATA, null);
    try {
      var r = await Promise.all([
        request('/rest/v1/content_items?select=type,data&published=eq.true&order=sort.asc,created_at.asc,id.asc'),
        request('/rest/v1/site_settings?select=key,value&order=key.asc'),
        request('/rest/v1/author_profiles?select=id,nama,foto,bidang,pendidikan,pengalaman,bio,kontak&order=nama.asc')
          .catch(function () { return []; })
      ]);
      var d = emptyContent();
      (r[0] || []).forEach(function (x) {
        if (x && x.type === 'berita' && isFutureDate(x.data && x.data.tanggal)) return;
        (d.items[x.type] = d.items[x.type] || []).push(x.data);
      });
      (r[1] || []).forEach(function (x) { d.set[x.key] = x.value; });
      d.authors = Array.isArray(r[2]) ? r[2] : (cached && cached.authors) || [];
      d.at = Date.now();
      write(K_DATA, d);
      return d;
    } catch (e) {
      return hideScheduled(cached) || emptyContent();
    }
  }

  /* --------------------------------------------------------------- profil */
  function cachedProfile() {
    var box = read(K_PROFILE, null);
    var s = session();
    if (!box || !s || !s.user) return null;
    return box.uid === s.user.id ? box.p : null;
  }

  async function myProfile() {
    var s = session();
    if (!s || !s.user) return null;
    try {
      var rows = await request('/rest/v1/profiles?id=eq.' + encodeURIComponent(s.user.id) + '&select=*', { auth: true });
      var p = rows && rows[0];
      if (p) {
        var m = {
          id: p.id,
          nama: p.nama || '',
          hp: p.hp || '',
          email: p.email || s.user.email || '',
          nia: p.nia || '',
          status: p.status || 'pending',
          issued_at: p.issued_at || null,
          signers: p.signers || null,
          created_at: p.created_at || null,
          wadah: p.wadah || '',
          tingkat: p.tingkat || '',
          ranting: p.ranting || '',
          alamat: p.alamat || '',
          tempat_lahir: p.tempat_lahir || '',
          tanggal_lahir: p.tanggal_lahir || '',
          jk: p.jk || '',
          pekerjaan: p.pekerjaan || '',
          foto_url: p.foto_url || '',
          foto_kta_url: p.foto_kta_url || ''
        };
        write(K_PROFILE, { uid: s.user.id, p: m });
        return m;
      }
      return cachedProfile();
    } catch (e) {
      return cachedProfile();
    }
  }

  async function saveProfile(patch) {
    var s = session();
    if (!s || !s.user) throw new Error('session');
    var rows = await request('/rest/v1/profiles?id=eq.' + encodeURIComponent(s.user.id), {
      method: 'PATCH',
      body: patch,
      auth: true,
      prefer: 'return=representation'
    });
    if (!rows || !rows.length) {
      /* PATCH 0 baris bisa berarti profil belum ada ATAU ditolak RLS (status
         sudah verified/ditolak). Periksa dulu sebelum POST agar tidak salah
         membuat baris baru (409) dan tidak menimpa data terkunci. */
      var ada = await request('/rest/v1/profiles?id=eq.' + encodeURIComponent(s.user.id) + '&select=id', { auth: true });
      if (ada && ada.length) throw new Error('Data terkunci karena kartu sudah diverifikasi atau ditolak. Hubungi sekretariat untuk perbaikan data.');
      rows = await request('/rest/v1/profiles', {
        method: 'POST',
        body: Object.assign({ id: s.user.id, email: s.user.email || '' }, patch),
        auth: true,
        prefer: 'return=representation'
      });
    }
    return myProfile();
  }

  async function myStaff() {
    var s = session();
    if (!s || !s.user || !s.user.email) return null;
    try {
      var rows = await request('/rest/v1/staff?email=eq.' + encodeURIComponent(s.user.email.toLowerCase()) +
        '&select=email,role,nama,prnu', { auth: true });
      return (rows && rows[0]) || null;
    } catch (e) {
      return null;
    }
  }

  /* -------------------------------------------------------------- anggota */
  async function members(status) {
    var q = '/rest/v1/profiles?select=id,nama,email,hp,nia,status,ranting,tingkat,created_at' +
      '&order=created_at.desc&limit=100';
    if (status) q += '&status=eq.' + encodeURIComponent(status);
    return request(q, { auth: true });
  }

  function setMemberStatus(id, status) {
    return request('/rest/v1/profiles?id=eq.' + encodeURIComponent(id), {
      method: 'PATCH',
      body: { status: status },
      auth: true,
      prefer: 'return=representation'
    });
  }

  function issueNia(id) {
    return request('/rest/v1/rpc/issue_nia_verified', {
      method: 'POST',
      body: { p_id: id },
      auth: true
    });
  }

  async function memberCount(status) {
    var q = '/rest/v1/profiles?select=id';
    if (status) q += '&status=eq.' + encodeURIComponent(status);
    var t = await token();
    if (!t) return 0;
    try {
      var res = await fetch(BASE + q, {
        headers: {
          apikey: KEY,
          Authorization: 'Bearer ' + t,
          Prefer: 'count=exact',
          Range: '0-0'
        },
        cache: 'no-store'
      });
      var cr = res.headers.get('content-range') || '';
      var n = Number(String(cr).split('/')[1]);
      return isFinite(n) ? n : 0;
    } catch (e) { return 0; }
  }

  /* ------------------------------------------------------------ verifikasi */
  function verifyNia(nia) {
    var v = String(nia || '').trim().toUpperCase();
    function rpc() {
      return request('/rest/v1/rpc/verify_nia', {
        method: 'POST',
        body: { p_nia: v }
      });
    }
    /* Jalur utama sama dengan situs: Edge Function ber-rate-limit.
       RPC langsung hanya cadangan bila function belum ter-deploy. */
    return fetch(BASE + '/functions/v1/verify-nia', {
      method: 'POST',
      cache: 'no-store',
      headers: { apikey: KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_nia: v })
    }).then(function (r) {
      if (r.status === 404) return rpc();
      if (r.status === 429) {
        var e = new Error('rate_limited');
        e.status = 429;
        throw e;
      }
      if (!r.ok) {
        var err = new Error('HTTP ' + r.status);
        err.status = r.status;
        throw err;
      }
      return r.json();
    }).catch(function (err) {
      if (err && (err.status === 404 || err.name === 'TypeError')) return rpc();
      throw err;
    });
  }

  async function updatePassword(password) {
    var t = await token();
    if (!t) throw new Error('session');
    var res = await fetch(BASE + '/auth/v1/user', {
      method: 'PUT',
      headers: { apikey: KEY, Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: password })
    });
    var j = await res.json().catch(function () { return {}; });
    if (!res.ok) throw new Error(errorOf(j) || ('HTTP ' + res.status));
    return true;
  }

  async function getUser() {
    var t = await token();
    if (!t) return null;
    try {
      var res = await fetch(BASE + '/auth/v1/user', {
        headers: { apikey: KEY, Authorization: 'Bearer ' + t },
        cache: 'no-store'
      });
      if (!res.ok) return null;
      return await res.json();
    } catch (e) { return null; }
  }

  /* ------------------------------------------------------------- linimasa */
  /* Postingan, suka, komentar, dan bagikan. Semua jalur memerlukan sesi;
     halaman Beranda tetap bisa dibaca tamu, tetapi linimasa tidak dimuat. */
  function myId() {
    var s = session();
    return s && s.user ? s.user.id : '';
  }

  function feedList(opts) {
    opts = opts || {};
    return request('/rest/v1/rpc/feed_list', {
      method: 'POST',
      auth: true,
      body: { p_limit: opts.limit || 15, p_before: opts.before || null }
    });
  }

  function feedPost(id) {
    return request('/rest/v1/rpc/feed_post', {
      method: 'POST',
      auth: true,
      body: { p_id: id }
    });
  }

  function feedComments(id) {
    return request('/rest/v1/rpc/feed_comments', {
      method: 'POST',
      auth: true,
      body: { p_post: id }
    });
  }

  function createPost(data) {
    var uid = myId();
    if (!uid) return Promise.reject(new Error('session'));
    return request('/rest/v1/posts', {
      method: 'POST',
      auth: true,
      prefer: 'return=representation',
      body: {
        author_id: uid,
        body: String((data && data.body) || ''),
        image_url: (data && data.image_url) || null,
        image_path: (data && data.image_path) || null
      }
    });
  }

  function likePost(id) {
    var uid = myId();
    if (!uid) return Promise.reject(new Error('session'));
    return request('/rest/v1/post_likes', {
      method: 'POST',
      auth: true,
      prefer: 'return=minimal',
      body: { post_id: id, user_id: uid }
    }).catch(function (e) {
      /* Sudah menyukai (409) bukan kesalahan bagi pengguna. */
      if (e && e.status === 409) return true;
      throw e;
    });
  }

  function unlikePost(id) {
    var uid = myId();
    if (!uid) return Promise.reject(new Error('session'));
    return request('/rest/v1/post_likes?post_id=eq.' + encodeURIComponent(id) +
      '&user_id=eq.' + encodeURIComponent(uid), {
      method: 'DELETE',
      auth: true,
      prefer: 'return=minimal'
    });
  }

  function addComment(id, body) {
    var uid = myId();
    if (!uid) return Promise.reject(new Error('session'));
    return request('/rest/v1/post_comments', {
      method: 'POST',
      auth: true,
      prefer: 'return=representation',
      body: { post_id: id, author_id: uid, body: String(body || '') }
    });
  }

  /* Hapus lunak lewat RPC: PATCH deleted_at ditolak RLS karena baris hasil
     UPDATE tidak lagi lolos policy SELECT (deleted_at is null). RPC ini
     memeriksa hak penulis lalu menulis deleted_at tanpa melewati RLS. */
  function deleteComment(id) {
    return request('/rest/v1/rpc/delete_comment', {
      method: 'POST',
      auth: true,
      body: { p_id: id }
    });
  }

  function deletePost(id) {
    return request('/rest/v1/rpc/delete_post', {
      method: 'POST',
      auth: true,
      body: { p_id: id }
    });
  }

  function editPost(id, body) {
    return request('/rest/v1/posts?id=eq.' + encodeURIComponent(id), {
      method: 'PATCH',
      auth: true,
      prefer: 'return=minimal',
      body: { body: body }
    });
  }

  function sharePost(id) {
    return request('/rest/v1/rpc/share_post', {
      method: 'POST',
      auth: true,
      body: { p_post: id }
    });
  }

  /* -------------------------------------------------------------- unggahan */
  /* Bucket "komunitas" hanya mengizinkan pengguna menulis di folder miliknya
     sendiri: <uid>/post-....jpg, <uid>/avatar-....jpg (foto profil), atau
     <uid>/kta-....jpg (pas foto KTA). */
  function imagePath(url) {
    var marker = '/storage/v1/object/public/komunitas/';
    var s = String(url || '');
    var i = s.indexOf(marker);
    return i < 0 ? '' : decodeURIComponent(s.slice(i + marker.length).split('?')[0]);
  }

  /* Blob -> base64 tanpa awalan data URL. Dipakai jalur CapacitorHttp. */
  function blobBase64(blob) {
    return new Promise(function (resolve, reject) {
      var fr = new FileReader();
      fr.onerror = function () { reject(new Error('Foto tidak dapat dibaca.')); };
      fr.onload = function () {
        var s = String(fr.result || '');
        var i = s.indexOf(',');
        resolve(i >= 0 ? s.slice(i + 1) : s);
      };
      fr.readAsDataURL(blob);
    });
  }

  async function uploadImage(blob, kind) {
    var s = session();
    if (!s || !s.user) throw new Error('session');
    var t = await token();
    if (!t) throw new Error('session');
    var ext = blob && blob.type === 'image/png' ? 'png' : 'jpg';
    var awal = kind === 'avatar' ? 'avatar' : kind === 'kta' ? 'kta' : 'post';
    var path = s.user.id + '/' + awal + '-' + Date.now() + '-' +
      Math.random().toString(36).slice(2, 8) + '.' + ext;
    var url = BASE + '/storage/v1/object/komunitas/' + path;
    var headers = {
      apikey: KEY,
      Authorization: 'Bearer ' + t,
      'Content-Type': (blob && blob.type) || 'image/jpeg',
      'cache-control': '31536000',
      'x-upsert': 'false'
    };
    var status = 0;
    var raw = '';
    /* CapacitorHttp mem-patch window.fetch. Saat body berupa Blob, patch itu
       mengirim "{}" sehingga foto tersimpan rusak (2 byte). Kirim byte asli
       lewat plugin CapacitorHttp dengan data base64 + dataType "file". */
    var CH = global.Capacitor && global.Capacitor.Plugins && global.Capacitor.Plugins.CapacitorHttp;
    try {
      if (CH) {
        var b64 = await blobBase64(blob);
        var rr = await CH.request({
          url: url,
          method: 'POST',
          headers: headers,
          data: b64,
          dataType: 'file',
          connectTimeout: 60000,
          readTimeout: 60000
        });
        status = Number((rr && rr.status) || 0);
        raw = rr && rr.data != null
          ? (typeof rr.data === 'string' ? rr.data : JSON.stringify(rr.data))
          : '';
      } else {
        var res = await fetch(url, {
          method: 'POST', headers: headers, body: blob, cache: 'no-store'
        });
        status = res.status;
        raw = await res.text().catch(function () { return ''; });
      }
    } catch (e) {
      var ne = new Error('Foto gagal diunggah. Periksa koneksi lalu coba lagi.');
      ne.status = status || 0;
      throw ne;
    }
    if (status === 401) {
      var renewed = await refreshSession();
      if (renewed) return uploadImage(blob, kind);
    }
    if (status < 200 || status >= 300) {
      var e2 = new Error(storageError(raw, status));
      e2.status = status;
      throw e2;
    }
    return {
      path: path,
      url: BASE + '/storage/v1/object/public/komunitas/' + path
    };
  }

  function storageError(raw, status) {
    var m = String(raw || '').toLowerCase();
    if (m.indexOf('bucket not found') > -1) return 'Penyimpanan foto belum disiapkan. Hubungi pengurus.';
    if (m.indexOf('payload too large') > -1 || status === 413) return 'Foto terlalu besar. Pilih foto lain.';
    if (m.indexOf('mime') > -1) return 'Format foto tidak didukung. Gunakan JPG atau PNG.';
    if (status === 403 || m.indexOf('row-level security') > -1) return 'Anda tidak berhak mengunggah foto ini.';
    return 'Foto gagal diunggah. Periksa koneksi lalu coba lagi.';
  }

  async function deleteImage(path) {
    var p = String(path || '').replace(/^\/+/, '');
    if (!p) return false;
    var t = await token();
    if (!t) return false;
    try {
      var res = await fetch(BASE + '/storage/v1/object/komunitas/' + p, {
        method: 'DELETE',
        headers: { apikey: KEY, Authorization: 'Bearer ' + t },
        cache: 'no-store'
      });
      return res.ok;
    } catch (e) { return false; }
  }

  function setProfilePhoto(url) {
    return request('/rest/v1/rpc/set_profile_photo', {
      method: 'POST',
      auth: true,
      body: { p_url: url || null }
    });
  }

  function setKtaPhoto(url) {
    return request('/rest/v1/rpc/set_kta_photo', {
      method: 'POST',
      auth: true,
      body: { p_url: url || null }
    });
  }

  /* --------------------------------------------------------- token notifikasi */
  function savePushToken(token, prefs) {
    var uid = myId();
    if (!uid || !token) return Promise.reject(new Error('session'));
    return request('/rest/v1/push_tokens?on_conflict=token', {
      method: 'POST',
      auth: true,
      prefer: 'resolution=merge-duplicates,return=minimal',
      body: {
        token: token,
        user_id: uid,
        platform: 'android',
        prefs: prefs || {},
        updated_at: new Date().toISOString()
      }
    });
  }

  function removePushToken(token) {
    if (!token) return Promise.resolve(true);
    return request('/rest/v1/push_tokens?token=eq.' + encodeURIComponent(token), {
      method: 'DELETE',
      auth: true,
      prefer: 'return=minimal'
    });
  }

  /* -------------------------------------------------------- pesan kesalahan */
  function authError(raw) {
    var m = String(raw || '').toLowerCase();
    if (!m) return 'Terjadi kendala saat menghubungi server. Periksa koneksi internet lalu coba lagi.';
    if (m.indexOf('terkunci') > -1) return 'Data terkunci karena kartu sudah diverifikasi atau ditolak. Hubungi sekretariat untuk perbaikan data.';
    if (m.indexOf('email not confirmed') > -1 || m.indexOf('email_not_confirmed') > -1 || m.indexOf('not confirmed') > -1)
      return 'Email Anda belum dikonfirmasi. Buka tautan konfirmasi di email (cek juga folder Spam), lalu masuk kembali. Belum menerima email? Ketuk “Kirim ulang email konfirmasi”.';
    if (m.indexOf('email_already_confirmed') > -1 || m.indexOf('already confirmed') > -1)
      return 'Email ini sudah dikonfirmasi. Silakan masuk dengan kata sandi Anda.';
    if (m.indexOf('user_not_found') > -1)
      return 'Email ini belum terdaftar. Periksa ejaan email, atau buat akun baru.';
    if (m.indexOf('invalid login credentials') > -1 || m.indexOf('invalid_credentials') > -1)
      return 'Email atau kata sandi salah, atau akun belum terdaftar. Jika lupa sandi, gunakan “Lupa kata sandi?”.';
    if (m.indexOf('already registered') > -1 || m.indexOf('already been registered') > -1 || m.indexOf('user_already_exists') > -1)
      return 'Email ini sudah terdaftar. Silakan masuk, atau gunakan “Lupa kata sandi?” bila lupa sandi.';
    if (m.indexOf('weak password') > -1 || m.indexOf('password should be at least') > -1 || m.indexOf('weak_password') > -1)
      return 'Kata sandi terlalu lemah. Gunakan minimal 6 karakter.';
    if (m.indexOf('rate limit') > -1 || m.indexOf('too many requests') > -1 || m.indexOf('for security purposes') > -1 || m.indexOf('429') > -1)
      return 'Terlalu banyak percobaan dalam waktu singkat. Tunggu beberapa menit lalu coba lagi.';
    if (m.indexOf('signup') > -1 && m.indexOf('disabled') > -1)
      return 'Pendaftaran akun sedang ditutup. Hubungi sekretariat MWCNU Pondok Aren.';
    if (m.indexOf('email_address_invalid') > -1 || m.indexOf('invalid email') > -1)
      return 'Format email tidak dikenali server. Periksa kembali alamat email Anda.';
    if (m.indexOf('failed to fetch') > -1 || m.indexOf('networkerror') > -1 || m.indexOf('network request failed') > -1)
      return 'Tidak dapat terhubung ke server. Periksa koneksi internet lalu coba lagi.';
    if (m.indexOf('session') > -1 && m.length < 12)
      return 'Sesi Anda berakhir. Silakan masuk kembali.';
    return 'Gagal memproses: ' + raw + '. Coba lagi beberapa saat atau hubungi sekretariat.';
  }

  global.MWC = global.MWC || {};
  global.MWC.api = {
    session: session,
    token: token,
    hasSession: hasSession,
    clearSession: clearSession,
    signIn: signIn,
    signUp: signUp,
    signOut: clearSession,
    recover: recover,
    resend: resend,
    loadContent: loadContent,
    cachedContent: function () { return hideScheduled(read(K_DATA, null)); },
    myProfile: myProfile,
    cachedProfile: cachedProfile,
    saveProfile: saveProfile,
    myStaff: myStaff,
    members: members,
    setMemberStatus: setMemberStatus,
    issueNia: issueNia,
    memberCount: memberCount,
    verifyNia: verifyNia,
    updatePassword: updatePassword,
    getUser: getUser,
    feedList: feedList,
    feedPost: feedPost,
    feedComments: feedComments,
    createPost: createPost,
    likePost: likePost,
    unlikePost: unlikePost,
    addComment: addComment,
    deleteComment: deleteComment,
    deletePost: deletePost,
    editPost: editPost,
    sharePost: sharePost,
    uploadImage: uploadImage,
    deleteImage: deleteImage,
    imagePath: imagePath,
    setProfilePhoto: setProfilePhoto,
    setKtaPhoto: setKtaPhoto,
    savePushToken: savePushToken,
    removePushToken: removePushToken,
    authError: authError,
    errorOf: errorOf
  };
})(window);
