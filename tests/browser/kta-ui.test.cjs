/* Uji browser UI perbaikan KTA (K-1 s.d. K-8):
   - web /daftar: profil 'rejected' (tanpa NIA) dapat menyimpan data lewat
     #k-save; PATCH mengirim data diri tanpa status/nia; penolakan RLS yang
     mengembalikan 0 baris tidak memicu POST profil baru.
   - web /profil: pemilik rejected dapat memperbaiki data diri; #pr-refresh
     mengambil status terbaru dari server tanpa memuat ulang halaman.
   - admin: dialog Detail/Tambah anggota memuat 10 kolom, perubahan email
     memanggil Edge member-admin, tambah manual mengirim action 'tambah', dan
     guard verifikasi/NIA menolak data yang belum lengkap. */
const { ROOT, createReporter, startServer, launchBrowser, waitFor, sleep } = require('../helpers.cjs');

const rep = createReporter('UI KTA WEB & ADMIN');

const WEB_UID = '11111111-1111-4111-8111-111111111111';
const ADMIN_UID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const NEW_MEMBER_ID = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const MEMBER_FULL_ID = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const MEMBER_PARTIAL_ID = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
const MEMBER_VERIFIED_PARTIAL_ID = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';

const WEB_TOKEN = 'token-web-uji';
const ADMIN_TOKEN = (() => {
  const enc = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  return enc({ alg: 'HS256', typ: 'JWT' }) + '.' +
    enc({ sub: ADMIN_UID, email: 'admin@uji.id', role: 'authenticated', aud: 'authenticated', exp: 4102444800, iat: 1700000000 }) +
    '.sig';
})();

const WEB_USER = { id: WEB_UID, email: 'warga@uji.id', email_confirmed_at: '2026-01-02T00:00:00Z' };
const ADMIN_USER = {
  id: ADMIN_UID, email: 'admin@uji.id', aud: 'authenticated', role: 'authenticated',
  email_confirmed_at: '2026-01-01T00:00:00Z',
  app_metadata: { provider: 'google', providers: ['google'] }, user_metadata: {}, created_at: '2026-01-01T00:00:00Z'
};
const WEB_SESSION = { access_token: WEB_TOKEN, refresh_token: 'rt-web', user: WEB_USER };
const ADMIN_SESSION = {
  access_token: ADMIN_TOKEN, refresh_token: 'rt-admin', expires_in: 3600, expires_at: 4102444800,
  token_type: 'bearer', user: ADMIN_USER
};

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'apikey, authorization, content-type, x-client-info, x-supabase-api-version, prefer, accept-profile, content-profile, range',
  'Access-Control-Allow-Methods': 'GET, POST, PATCH, PUT, DELETE, OPTIONS',
  'Access-Control-Expose-Headers': 'Content-Range, Content-Profile'
};

function createMock() {
  const web = {
    profile: {
      id: WEB_UID, email: WEB_USER.email, nama: 'Nama Awal', hp: '08123456789',
      jk: 'Laki-laki', wadah: 'MWCNU', tempat_lahir: 'Tangerang Selatan', tanggal_lahir: '1990-05-17',
      alamat: 'Jl. Awal No. 1', tingkat: 'MWCNU', ranting: null, pekerjaan: 'Guru',
      status: 'rejected', nia: null, issued_at: null, verified_by: null,
      created_at: '2026-01-02T00:00:00Z', updated_at: '2026-01-02T00:00:00Z'
    },
    locked: false
  };
  const admin = {
    staff: [{ email: 'admin@uji.id', role: 'super_admin', nama: 'Admin Uji' }],
    members: [
      {
        id: MEMBER_FULL_ID, email: 'lengkap@uji.id', nama: 'Anggota Lengkap', hp: '08123456789',
        jk: 'Laki-laki', wadah: 'MWCNU', tempat_lahir: 'Tangerang', tanggal_lahir: '1990-05-17',
        alamat: 'Jl. Uji', tingkat: 'PRNU', ranting: 'Pondok Karya', pekerjaan: 'Guru',
        status: 'pending', nia: null, issued_at: null, created_at: '2026-12-01T00:00:00Z',
        foto_url: 'https://wvfcifqolohfipvepxss.supabase.co/storage/v1/object/public/komunitas/cccccccc-cccc-4ccc-8ccc-cccccccccccc/avatar-uji.jpg',
        foto_kta_url: 'https://wvfcifqolohfipvepxss.supabase.co/storage/v1/object/public/komunitas/cccccccc-cccc-4ccc-8ccc-cccccccccccc/kta-uji.jpg'
      },
      {
        id: MEMBER_PARTIAL_ID, email: 'kurang@uji.id', nama: 'Belum Lengkap', hp: '',
        status: 'pending', nia: null, created_at: '2026-12-02T00:00:00Z'
      },
      {
        id: MEMBER_VERIFIED_PARTIAL_ID, email: 'verif.kurang@uji.id', nama: 'Terverifikasi Kurang', hp: '',
        status: 'verified', nia: null, created_at: '2026-12-03T00:00:00Z'
      }
    ],
    functionCalls: [],
    nextId: NEW_MEMBER_ID
  };
  const calls = [];
  const json = (req, status, body, extra) => req.respond({
    status,
    contentType: 'application/json',
    headers: Object.assign({}, CORS, extra || {}),
    body: JSON.stringify(body)
  }).catch(() => {});
  const isAdminAuth = (req) => req.headers().authorization === 'Bearer ' + ADMIN_TOKEN;
  const isWebAuth = (req) => req.headers().authorization === 'Bearer ' + WEB_TOKEN;

  async function handle(req) {
    const u = new URL(req.url());
    const method = req.method();
    if (method === 'OPTIONS') return req.respond({ status: 204, headers: CORS, body: '' }).catch(() => {});
    let body = null;
    try { body = req.postData() ? JSON.parse(req.postData()) : null; } catch (e) { body = null; }

    if (u.pathname.indexOf('/auth/v1/') === 0) {
      if (u.pathname === '/auth/v1/user') return json(req, 200, isAdminAuth(req) ? ADMIN_USER : WEB_USER);
      if (u.pathname === '/auth/v1/token') return json(req, 200, isAdminAuth(req) ? ADMIN_SESSION : { access_token: WEB_TOKEN, refresh_token: 'rt-web', user: WEB_USER });
      return json(req, 200, {});
    }

    if (u.pathname.indexOf('/functions/v1/') === 0) {
      if (u.pathname === '/functions/v1/consultation-public') return json(req, 200, { ok: true, data: { items: [], limit: 12, offset: 0 } });
      if (u.pathname === '/functions/v1/member-admin') {
        const call = { action: body && body.action, body, headers: req.headers() };
        admin.functionCalls.push(call);
        if (!isAdminAuth(req) && !isWebAuth(req)) return json(req, 401, { ok: false, message: 'Sesi tidak valid' });
        if (body.action === 'ubah_email') {
          const m = admin.members.filter((x) => x.id === body.id)[0];
          if (!m) return json(req, 404, { ok: false, message: 'Data anggota tidak ditemukan' });
          const lama = m.email;
          m.email = String(body.email || '').toLowerCase();
          return json(req, 200, { ok: true, data: { id: m.id, email: m.email, berubah: lama !== m.email } });
        }
        if (body.action === 'tambah') {
          if (admin.members.some((x) => x.email === body.email)) return json(req, 409, { ok: false, message: 'Email sudah terdaftar' });
          const row = Object.assign({
            id: admin.nextId, email: body.email, status: 'pending', nia: null, issued_at: null,
            created_at: new Date().toISOString()
          }, body);
          delete row.action;
          admin.members.unshift(row);
          return json(req, 200, { ok: true, data: { id: row.id, email: row.email, status: row.status } });
        }
        return json(req, 400, { ok: false, message: 'Aksi tidak dikenal' });
      }
      return json(req, 404, { ok: false, message: 'Fungsi tidak dikenal' });
    }

    if (u.pathname.indexOf('/rest/v1/') === 0) {
      const table = u.pathname.slice('/rest/v1/'.length).split('/')[0];
      const call = { table, method, url: u.pathname + u.search, body, headers: req.headers() };
      calls.push(call);

      if (table === 'profiles') {
        const accept = req.headers().accept || '';
        if (isAdminAuth(req)) {
          if (method === 'GET') {
            const mStatus = /[?&]status=eq\.([^&]+)/.exec(u.search);
            const rows = mStatus ? admin.members.filter((x) => x.status === mStatus[1]) : admin.members.slice();
            return json(req, 200, rows, {
              'Content-Range': rows.length ? ('0-' + (rows.length - 1) + '/' + rows.length) : '*/0'
            });
          }
          if (method === 'PATCH') {
            const id = decodeURIComponent((/[?&]id=eq\.([^&]+)/.exec(u.search) || [])[1] || '');
            const m = admin.members.filter((x) => x.id === id)[0];
            if (!m) return json(req, 200, accept.indexOf('vnd.pgrst.object') >= 0 ? null : []);
            if (body) {
              ['nama', 'hp', 'jk', 'wadah', 'tempat_lahir', 'tanggal_lahir', 'alamat', 'tingkat', 'ranting', 'pekerjaan', 'status'].forEach((k) => {
                if (Object.prototype.hasOwnProperty.call(body, k)) m[k] = body[k];
              });
            }
            return json(req, 200, { id: m.id });
          }
          return json(req, 200, []);
        }
        if (isWebAuth(req)) {
          if (method === 'GET') {
            if (/[?&]select=id(?:&|$)/.test(u.search)) return json(req, 200, [{ id: WEB_UID }]);
            return json(req, 200, [web.profile]);
          }
          if (method === 'PATCH') {
            if (web.locked) return json(req, 200, []);
            if (body) Object.keys(body).forEach((k) => { web.profile[k] = body[k]; });
            return json(req, 200, [web.profile]);
          }
          if (method === 'POST') {
            return json(req, 201, [Object.assign({ id: WEB_UID, status: 'pending' }, body || {})]);
          }
        }
        return json(req, 200, []);
      }

      if (table === 'staff') {
        if (isAdminAuth(req)) return json(req, 200, admin.staff);
        return json(req, 200, []);
      }
      if (table === 'site_settings') return json(req, 200, []);
      return json(req, 200, []);
    }

    return json(req, 404, {});
  }

  return { web, admin, calls, json, handle, isAdminAuth, isWebAuth };
}

async function installNet(page, base, mock) {
  await page.setRequestInterception(true);
  page.on('request', (req) => {
    const url = req.url();
    if (url.indexOf(base + '/') === 0) { req.continue().catch(() => {}); return; }
    let u;
    try { u = new URL(url); } catch (e) { req.abort().catch(() => {}); return; }
    if (!/(^|\.)supabase\.co$/i.test(u.hostname)) { req.abort().catch(() => {}); return; }
    mock.handle(req).catch(() => {});
  });
}

async function setInput(page, selector, value) {
  await page.waitForSelector(selector, { visible: true, timeout: 8000 });
  await page.$eval(selector, (el, v) => {
    el.value = v;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }, value);
}

async function setDate(page, selector, value) {
  await page.$eval(selector, (el, v) => {
    el.value = v;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }, value);
}

const toastText = (page) => page.$eval('#toast', (el) => el.textContent || '').catch(() => '');

(async () => {
  const { server, base } = await startServer(ROOT);
  const browser = await launchBrowser();
  try {
    const mock = createMock();

    /* ======================= WEB /daftar & /profil ======================= */
    const webPage = await browser.newPage();
    await webPage.setViewport({ width: 1366, height: 900 });
    const webErrs = [];
    webPage.on('pageerror', (e) => webErrs.push(e.message));
    await webPage.evaluateOnNewDocument((sess) => {
      try { localStorage.setItem('mwc_auth', JSON.stringify(sess)); } catch (e) {}
    }, WEB_SESSION);
    await installNet(webPage, base, mock);
    await webPage.goto(base + '/daftar?t=' + Date.now(), { waitUntil: 'domcontentloaded', timeout: 30000 });

    const daftarOk = await waitFor(async () => webPage.evaluate(() => {
      const d = document.getElementById('daftar');
      const nama = document.getElementById('k-nama');
      return !!window.MWC_KARTU && !!d && !d.hidden && !!nama && nama.value === 'Nama Awal' &&
        localStorage.getItem('mwc_auth') !== null;
    }), 12000);
    rep.cek('/daftar memuat profil rejected & mengisi formulir', daftarOk,
      await webPage.evaluate(() => JSON.stringify({
        path: location.pathname,
        nama: (document.getElementById('k-nama') || {}).value,
        auth: !!localStorage.getItem('mwc_auth')
      })));

    const editRejected = await webPage.evaluate(() => {
      const lock = document.getElementById('k-lock');
      const form = document.getElementById('kGate');
      return { lockHidden: !!(lock && lock.hidden), formVisible: !!(form && !form.hidden) && !form.hidden };
    });
    rep.cek('/daftar: formulir rejected dapat disunting', editRejected.formVisible, JSON.stringify(editRejected));

    await setInput(webPage, '#k-nama', 'Nama Diperbaiki');
    await setInput(webPage, '#k-alamat', 'Jl. Perbaikan No. 2');
    await webPage.click('#k-save');
    const savedRejected = await waitFor(async () => {
      const t = await webPage.$eval('#k-msg', (el) => el.textContent || '').catch(() => '');
      return t.indexOf('Data anggota tersimpan. Status sebelumnya ditolak') > -1;
    }, 8000);
    const webPatch = mock.calls.filter((c) => c.table === 'profiles' && c.method === 'PATCH' && mock.isWebAuth({ headers: () => c.headers })).slice(-1)[0];
    const webPosts = mock.calls.filter((c) => c.table === 'profiles' && c.method === 'POST');
    const patchSafe = !!webPatch && webPatch.body &&
      webPatch.body.nama === 'Nama Diperbaiki' && webPatch.body.alamat === 'Jl. Perbaikan No. 2' &&
      !Object.prototype.hasOwnProperty.call(webPatch.body, 'status') &&
      !Object.prototype.hasOwnProperty.call(webPatch.body, 'nia') &&
      !Object.prototype.hasOwnProperty.call(webPatch.body, 'email');
    rep.cek('/daftar: #k-save rejected menyimpan data & pesan status ditolak',
      savedRejected && patchSafe && mock.web.profile.status === 'rejected' && mock.web.profile.nia === null,
      JSON.stringify({ savedRejected, patch: webPatch && webPatch.body, status: mock.web.profile.status }));
    rep.cek('/daftar: simpan tidak membuat baris profil baru (POST)', webPosts.length === 0 && webPosts.length === 0, String(webPosts.length));

    mock.web.locked = true;
    await setInput(webPage, '#k-alamat', 'Jl. Terkunci');
    await webPage.click('#k-save');
    const lockedMsg = await waitFor(async () => {
      const t = await webPage.$eval('#k-msg', (el) => el.textContent || '').catch(() => '');
      return t.indexOf('Data belum tersimpan: perubahan data ditolak') > -1 && t.indexOf('data terkunci') > -1;
    }, 8000);
    const postsAfterLocked = mock.calls.filter((c) => c.table === 'profiles' && c.method === 'POST');
    const selectIdChecked = mock.calls.some((c) => c.table === 'profiles' && c.method === 'GET' && /select=id/.test(c.url) && mock.isWebAuth({ headers: () => c.headers }));
    rep.cek('/daftar: PATCH kosong (ditolak RLS) memeriksa baris dulu & tidak POST ulang',
      lockedMsg && selectIdChecked && postsAfterLocked.length === 0 && mock.web.profile.alamat === 'Jl. Perbaikan No. 2',
      JSON.stringify({ lockedMsg, selectIdChecked, posts: postsAfterLocked.length, alamat: mock.web.profile.alamat }));

    mock.web.locked = false;
    await webPage.close();

    const webProfil = await browser.newPage();
    await webProfil.setViewport({ width: 1366, height: 900 });
    await webProfil.evaluateOnNewDocument((sess) => {
      try { localStorage.setItem('mwc_auth', JSON.stringify(sess)); } catch (e) {}
    }, WEB_SESSION);
    await installNet(webProfil, base, mock);
    await webProfil.goto(base + '/profil?t=' + Date.now(), { waitUntil: 'domcontentloaded', timeout: 30000 });
    const profilRejOk = await waitFor(async () => webProfil.evaluate(() => {
      const main = document.getElementById('pr-main');
      const form = document.getElementById('pr-form');
      return !!main && !main.hidden && !!form && !form.hidden;
    }), 12000);
    rep.cek('/profil: pemilik rejected melihat formulir data diri', profilRejOk,
      await webProfil.evaluate(() => JSON.stringify({
        path: location.pathname,
        mainHidden: document.getElementById('pr-main').hidden,
        formHidden: document.getElementById('pr-form').hidden,
        note: (document.getElementById('pr-nia-note') || {}).textContent
      })));

    /* Perbaiki data diri dari tab Data Diri halaman /profil */
    await webProfil.click('#pr-tabs button[data-tab="pr-data"]');
    await setInput(webProfil, '#pr-alamat', 'Jl. Perbaikan dari Profil');
    await webProfil.click('#pr-save');
    const profilSaved = await waitFor(async () => {
      const t = await webProfil.$eval('#pr-msg', (el) => el.textContent || '').catch(() => '');
      return t.indexOf('Perubahan data tersimpan.') > -1;
    }, 8000);
    const profilPatch = mock.calls.filter((c) => c.table === 'profiles' && c.method === 'PATCH' && c.headers.authorization === 'Bearer ' + WEB_TOKEN).slice(-1)[0];
    rep.cek('/profil: pemilik rejected dapat menyimpan perbaikan data diri',
      profilSaved && !!profilPatch && profilPatch.body.alamat === 'Jl. Perbaikan dari Profil' &&
      !Object.prototype.hasOwnProperty.call(profilPatch.body, 'status') && mock.web.profile.status === 'rejected',
      JSON.stringify({ profilSaved, body: profilPatch && profilPatch.body, status: mock.web.profile.status }));

    /* Server memverifikasi & menerbitkan NIA; #pr-refresh menarik status baru */
    mock.web.profile.status = 'verified';
    mock.web.profile.nia = 'P-2026-0001';
    mock.web.profile.issued_at = '2026-12-20T00:00:00Z';
    await webProfil.click('#pr-tabs button[data-tab="pr-ring"]');
    await webProfil.click('#pr-refresh');
    const refreshOk = await waitFor(async () => webProfil.evaluate(() => {
      const st = document.getElementById('pr-status');
      const nia = document.getElementById('pr-nia');
      const btn = document.getElementById('pr-refresh');
      const form = document.getElementById('pr-form');
      const ro = document.getElementById('pr-ro');
      return st && st.textContent === 'Terverifikasi' && nia && nia.textContent === 'P-2026-0001' &&
        btn && btn.textContent.indexOf('Status diperbarui') > -1 && form.hidden === true && ro.hidden === false;
    }), 8000);
    const refreshRestore = await waitFor(async () => webProfil.evaluate(() => {
      const btn = document.getElementById('pr-refresh');
      return btn.textContent === 'Perbarui status' && !btn.disabled;
    }), 4000);
    rep.cek('/profil: #pr-refresh memperbarui status/NIA tanpa reload & mengunci formulir',
      refreshOk && refreshRestore,
      await webProfil.evaluate(() => JSON.stringify({
        status: document.getElementById('pr-status').textContent,
        nia: document.getElementById('pr-nia').textContent,
        btn: document.getElementById('pr-refresh').textContent,
        formHidden: document.getElementById('pr-form').hidden,
        roHidden: document.getElementById('pr-ro').hidden
      })));
    rep.cek('web: tanpa error JS pada alur /daftar dan /profil', webErrs.length === 0, webErrs.slice(0, 3).join(' | '));
    await webProfil.close();

    /* ======================= ADMIN /admin/#/members ======================= */
    const adminPage = await browser.newPage();
    await adminPage.setViewport({ width: 1366, height: 900 });
    const adminErrs = [];
    adminPage.on('pageerror', (e) => adminErrs.push(e.message));
    await adminPage.evaluateOnNewDocument((sess) => {
      try { localStorage.setItem('sb-wvfcifqolohfipvepxss-auth-token', JSON.stringify(sess)); } catch (e) {}
    }, ADMIN_SESSION);
    await installNet(adminPage, base, mock);
    await adminPage.goto(base + '/admin/#/members', { waitUntil: 'domcontentloaded', timeout: 30000 });

    const adminLoaded = await waitFor(async () => adminPage.evaluate(() =>
      !!document.getElementById('madd') &&
      document.querySelectorAll('table tbody tr').length === 3 &&
      /Anggota Lengkap/.test(document.body.textContent || '')
    ), 12000);
    rep.cek('admin: daftar anggota termuat dengan tombol Tambah anggota', adminLoaded,
      await adminPage.evaluate(() => JSON.stringify({
        rows: document.querySelectorAll('table tbody tr').length,
        madd: !!document.getElementById('madd'),
        text: (document.querySelector('.main') || {}).textContent ? document.querySelector('.main').textContent.slice(0, 180) : ''
      })));

    /* Guard K-8: tombol Verifikasi & Terbitkan NIA menolak data belum lengkap */
    await adminPage.click('[data-vfy="' + MEMBER_PARTIAL_ID + '"]');
    const vfyGuard = await waitFor(async () => (await toastText(adminPage)).indexOf('Data belum lengkap untuk verifikasi') > -1, 4000);
    const vfyToast = await toastText(adminPage);
    await adminPage.click('[data-nia="' + MEMBER_VERIFIED_PARTIAL_ID + '"]');
    const niaGuard = await waitFor(async () => (await toastText(adminPage)).indexOf('Data belum lengkap untuk menerbitkan NIA') > -1, 4000);
    const adminProfilePatchesBefore = mock.calls.filter((c) => c.table === 'profiles' && c.method === 'PATCH' && c.headers.authorization === 'Bearer ' + ADMIN_TOKEN).length;
    const adminRpcCalls = mock.calls.filter((c) => c.table === 'rpc' || (c.url || '').indexOf('/rpc/') > -1).length;
    rep.cek('admin: guard Verifikasi menolak data belum lengkap tanpa PATCH',
      vfyGuard && /jenis kelamin/i.test(vfyToast) && adminProfilePatchesBefore === 0,
      JSON.stringify({ vfyGuard, vfyToast: vfyToast.slice(0, 240), patches: adminProfilePatchesBefore }));
    rep.cek('admin: guard Terbitkan NIA menolak data belum lengkap tanpa RPC',
      niaGuard && adminRpcCalls === 0, JSON.stringify({ niaGuard, rpc: adminRpcCalls, toast: (await toastText(adminPage)).slice(0, 240) }));

    /* Dialog Detail: 10 kolom, email dapat diubah admin, simpan -> PATCH + member-admin */
    await adminPage.click('[data-edit="' + MEMBER_FULL_ID + '"]');
    const detailOpen = await waitFor(async () => adminPage.evaluate(() => {
      const t = document.getElementById('memTitle');
      return !!t && t.textContent === 'Data diri anggota';
    }), 4000);
    const detailState = await adminPage.evaluate(() => {
      const val = (id) => { const e = document.getElementById(id); return e ? e.value : null; };
      const email = document.getElementById('mem-email');
      return {
        title: (document.getElementById('memTitle') || {}).textContent,
        fields: ['mem-nama', 'mem-email', 'mem-hp', 'mem-jk', 'mem-wadah', 'mem-tl', 'mem-tgl', 'mem-al', 'mem-tingkat', 'mem-rt', 'mem-kerja']
          .filter((id) => !!document.getElementById(id)),
        nama: val('mem-nama'), email: val('mem-email'), emailReadOnly: !!(email && email.readOnly),
        hp: val('mem-hp'), jk: val('mem-jk'), wadah: val('mem-wadah'), tl: val('mem-tl'), tgl: val('mem-tgl'),
        al: val('mem-al'), tingkat: val('mem-tingkat'), rt: val('mem-rt'), kerja: val('mem-kerja'),
        photoCaps: Array.from(document.querySelectorAll('.tbl-photo figcaption')).map((e) => e.textContent || ''),
        photoSrcs: Array.from(document.querySelectorAll('.tbl-photo img')).map((e) => e.getAttribute('src') || ''),
        photoLinks: Array.from(document.querySelectorAll('.tbl-photos a')).map((e) => e.getAttribute('href') || '')
      };
    });
    rep.cek('admin Detail: dialog memuat 10 kolom data & prefilled',
      detailOpen && detailState.title === 'Data diri anggota' && detailState.fields.length === 11 &&
      detailState.nama === 'Anggota Lengkap' && detailState.email === 'lengkap@uji.id' &&
      detailState.emailReadOnly === false && detailState.jk === 'Laki-laki' && detailState.wadah === 'MWCNU' &&
      detailState.tl === 'Tangerang' && detailState.tgl === '1990-05-17' && detailState.al === 'Jl. Uji' &&
      detailState.tingkat === 'PRNU' && detailState.rt === 'Pondok Karya' && detailState.kerja === 'Guru',
      JSON.stringify(detailState));
    rep.cek('admin Detail: foto profil dan foto KTA tampil terpisah berlabel',
      detailState.photoCaps.length === 2 &&
      /Foto profil \(bebas\)/.test(detailState.photoCaps[0]) &&
      /Foto KTA \(wajib formal 3×4, latar putih\)/.test(detailState.photoCaps[1]) &&
      detailState.photoSrcs.length === 2 &&
      /avatar-uji\.jpg$/.test(detailState.photoSrcs[0]) &&
      /kta-uji\.jpg$/.test(detailState.photoSrcs[1]) &&
      detailState.photoLinks.length === 2 &&
      detailState.photoSrcs[0] !== detailState.photoSrcs[1],
      JSON.stringify({ caps: detailState.photoCaps, srcs: detailState.photoSrcs }));

    await setInput(adminPage, '#mem-email', 'email.baru@uji.id');
    await setInput(adminPage, '#mem-al', 'Jl. Diperbarui');
    await adminPage.click('#mem-save');
    const detailSaved = await waitFor(async () => {
      const open = await adminPage.evaluate(() => !!document.querySelector('.tbl-dialog'));
      const rows = await adminPage.evaluate(() => (document.body.textContent || ''));
      const toast = await toastText(adminPage);
      return !open && toast.indexOf('Data diri dan email anggota tersimpan.') > -1 && rows.indexOf('email.baru@uji.id') > -1;
    }, 8000);
    const adminPatch = mock.calls.filter((c) => c.table === 'profiles' && c.method === 'PATCH' && c.headers.authorization === 'Bearer ' + ADMIN_TOKEN).slice(-1)[0];
    const mailCall = mock.admin.functionCalls.filter((c) => c.action === 'ubah_email').slice(-1)[0];
    rep.cek('admin Detail: simpan memanggil PATCH data diri lalu member-admin ubah_email',
      detailSaved && !!adminPatch && adminPatch.body.alamat === 'Jl. Diperbarui' &&
      !Object.prototype.hasOwnProperty.call(adminPatch.body, 'status') &&
      !Object.prototype.hasOwnProperty.call(adminPatch.body, 'nia') &&
      !Object.prototype.hasOwnProperty.call(adminPatch.body, 'email') &&
      !!mailCall && mailCall.body.id === MEMBER_FULL_ID && mailCall.body.email === 'email.baru@uji.id' &&
      mailCall.headers.authorization === 'Bearer ' + ADMIN_TOKEN && !!mailCall.headers.apikey &&
      mock.admin.members.filter((m) => m.id === MEMBER_FULL_ID)[0].email === 'email.baru@uji.id',
      JSON.stringify({ detailSaved, patch: adminPatch && adminPatch.body, mail: mailCall && mailCall.body, toast: (await toastText(adminPage)).slice(0, 200) }));

    /* Dialog Tambah anggota manual -> member-admin action 'tambah' */
    await adminPage.click('#madd');
    const addOpen = await waitFor(async () => adminPage.evaluate(() => {
      const t = document.getElementById('memTitle');
      return !!t && t.textContent === 'Tambah anggota' && !!document.getElementById('mem-nama');
    }), 4000);
    await setInput(adminPage, '#mem-nama', 'Anggota Baru');
    await setInput(adminPage, '#mem-email', 'baru.tambah@uji.id');
    await setInput(adminPage, '#mem-hp', '081298765432');
    await adminPage.select('#mem-jk', 'Laki-laki');
    await adminPage.select('#mem-wadah', 'GP Ansor');
    await setInput(adminPage, '#mem-tl', 'Tangerang Selatan');
    await setDate(adminPage, '#mem-tgl', '1992-03-04');
    await setInput(adminPage, '#mem-al', 'Jl. Baru No. 3');
    await adminPage.select('#mem-tingkat', 'PRNU');
    await waitFor(async () => adminPage.$eval('#mem-rt-w', (el) => getComputedStyle(el).display !== 'none'), 2000);
    await adminPage.select('#mem-rt', 'Pondok Aren');
    await setInput(adminPage, '#mem-kerja', 'Petani');
    await adminPage.click('#mem-save');
    const addSaved = await waitFor(async () => {
      const snap = await adminPage.evaluate(() => ({
        open: !!document.querySelector('.tbl-dialog'),
        text: document.body.textContent || '',
        rows: document.querySelectorAll('table tbody tr').length,
        toast: (document.getElementById('toast') || {}).textContent || ''
      }));
      return addOpen && !snap.open && snap.toast.indexOf('Anggota ditambahkan.') > -1 &&
        snap.text.indexOf('baru.tambah@uji.id') > -1 && snap.text.indexOf('Anggota Baru') > -1 &&
        snap.rows === 4;
    }, 8000);
    const tambahCall = mock.admin.functionCalls.filter((c) => c.action === 'tambah').slice(-1)[0];
    const tambahBody = tambahCall && tambahCall.body || {};
    rep.cek('admin Tambah: menyimpan anggota manual lewat member-admin action tambah',
      addSaved && tambahBody.email === 'baru.tambah@uji.id' && tambahBody.nama === 'Anggota Baru' &&
      tambahBody.hp === '081298765432' && tambahBody.jk === 'Laki-laki' && tambahBody.wadah === 'GP Ansor' &&
      tambahBody.tempat_lahir === 'Tangerang Selatan' && tambahBody.tanggal_lahir === '1992-03-04' &&
      tambahBody.alamat === 'Jl. Baru No. 3' && tambahBody.tingkat === 'PRNU' && tambahBody.ranting === 'Pondok Aren' &&
      tambahBody.pekerjaan === 'Petani' && tambahCall.headers.authorization === 'Bearer ' + ADMIN_TOKEN,
      JSON.stringify({ addOpen, addSaved, body: tambahBody, rows: await adminPage.evaluate(() => document.querySelectorAll('table tbody tr').length), toast: (await toastText(adminPage)).slice(0, 220) }));
    rep.cek('admin: tanpa error JS pada alur dialog anggota', adminErrs.length === 0, adminErrs.slice(0, 3).join(' | '));
    await adminPage.close();

    /* ======================= REGRESI WEB MOBILE ======================= */
    const mob = await browser.newPage();
    await mob.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
    const mobErrs = [];
    mob.on('pageerror', (e) => mobErrs.push(e.message));
    await mob.evaluateOnNewDocument((sess) => {
      try { localStorage.setItem('mwc_auth', JSON.stringify(sess)); } catch (e) {}
    }, WEB_SESSION);
    await installNet(mob, base, mock);
    await mob.goto(base + '/daftar?t=' + Date.now(), { waitUntil: 'domcontentloaded', timeout: 30000 });
    const mobOk = await waitFor(async () => mob.evaluate(() => {
      const d = document.getElementById('daftar');
      const btn = document.getElementById('k-save');
      return !!d && !d.hidden && !!btn && btn.getBoundingClientRect().width > 0 &&
        document.documentElement.scrollWidth <= 390 + 24;
    }), 12000);
    rep.cek('web mobile 390px: /daftar tampil tanpa overflow horizontal', mobOk,
      await mob.evaluate(() => JSON.stringify({
        sw: document.documentElement.scrollWidth,
        iw: window.innerWidth,
        btnW: Math.round((document.getElementById('k-save') || {}).getBoundingClientRect ? document.getElementById('k-save').getBoundingClientRect().width : 0)
      })));
    rep.cek('web mobile: tanpa error JS', mobErrs.length === 0, mobErrs.slice(0, 3).join(' | '));
    await mob.close();
  } finally {
    await browser.close();
    server.close();
  }
  rep.finish('UI KTA WEB & ADMIN');
})().catch((e) => { console.error('FATAL', e); process.exit(1); });
