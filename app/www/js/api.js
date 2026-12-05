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
        (d.items[x.type] = d.items[x.type] || []).push(x.data);
      });
      (r[1] || []).forEach(function (x) { d.set[x.key] = x.value; });
      d.authors = Array.isArray(r[2]) ? r[2] : (cached && cached.authors) || [];
      d.at = Date.now();
      write(K_DATA, d);
      return d;
    } catch (e) {
      return cached || emptyContent();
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
          wadah: p.wadah || '',
          tingkat: p.tingkat || '',
          ranting: p.ranting || '',
          alamat: p.alamat || '',
          tempat_lahir: p.tempat_lahir || '',
          tanggal_lahir: p.tanggal_lahir || '',
          jk: p.jk || '',
          pekerjaan: p.pekerjaan || ''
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

  /* -------------------------------------------------------- pesan kesalahan */
  function authError(raw) {
    var m = String(raw || '').toLowerCase();
    if (!m) return 'Terjadi kendala saat menghubungi server. Periksa koneksi internet lalu coba lagi.';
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
    hasSession: hasSession,
    clearSession: clearSession,
    signIn: signIn,
    signUp: signUp,
    signOut: clearSession,
    recover: recover,
    resend: resend,
    loadContent: loadContent,
    cachedContent: function () { return read(K_DATA, null); },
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
    authError: authError,
    errorOf: errorOf
  };
})(window);
