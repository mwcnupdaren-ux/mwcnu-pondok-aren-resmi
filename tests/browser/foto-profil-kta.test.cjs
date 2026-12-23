/* Uji browser APK (app/www): pemisahan foto profil bebas dan foto KTA formal.
   Menguji layar /profil dan /kta dengan mock Supabase + unggahan gambar nyata:
   - foto profil memakai avatar() (bebas latar) -> upload avatar-*.jpg -> RPC set_profile_photo
   - foto KTA memakai passport() (3×4 latar putih) -> upload kta-*.jpg -> RPC set_kta_photo
   - latar bukan putih ditolak tanpa unggah
   - foto KTA sama dengan foto profil ditolak (dan sebaliknya)
   - penolakan server membersihkan berkas yang terlanjur diunggah
   - kartu anggota memakai foto_kta_url, bukan foto_url. */
const zlib = require('zlib');
const { ROOT, createReporter, startServer, launchBrowser, waitFor } = require('../helpers.cjs');

const rep = createReporter('FOTO PROFIL & KTA (APK)');

const SUPABASE = 'https://wvfcifqolohfipvepxss.supabase.co';
const STORAGE_PUB = SUPABASE + '/storage/v1/object/public/komunitas/';
const UID = '22222222-2222-4222-8222-222222222222';
const TOKEN = 'token-foto-uji';
const SESSION = {
  access_token: TOKEN,
  refresh_token: 'rt-foto',
  expires_at: 4102444800000,
  user: { id: UID, email: 'foto@uji.id', email_confirmed_at: '2026-01-02T00:00:00Z' }
};

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'apikey, authorization, content-type, x-client-info, x-supabase-api-version, prefer, accept-profile, content-profile, cache-control, x-upsert, range',
  'Access-Control-Allow-Methods': 'GET, POST, PATCH, PUT, DELETE, HEAD, OPTIONS',
  'Access-Control-Expose-Headers': 'Content-Range, Content-Profile'
};

/* ---------------------------------------------------- pembuat gambar PNG */
let CRC_TABLE = null;
function crc32(buf) {
  if (!CRC_TABLE) {
    CRC_TABLE = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      CRC_TABLE[n] = c >>> 0;
    }
  }
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function pngChunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length, 0);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td), 0);
  return Buffer.concat([len, td, crc]);
}
function makePng(w, h, pixel) {
  const stride = w * 3 + 1;
  const raw = Buffer.alloc(stride * h);
  const rgb = [0, 0, 0];
  for (let y = 0; y < h; y++) {
    let off = y * stride + 1;
    for (let x = 0; x < w; x++) {
      pixel(x, y, rgb);
      raw[off++] = rgb[0]; raw[off++] = rgb[1]; raw[off++] = rgb[2];
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', zlib.deflateSync(raw, { level: 6 })),
    pngChunk('IEND', Buffer.alloc(0))
  ]);
}
function circle(x, y, cx, cy, r) {
  const dx = x - cx, dy = y - cy;
  return dx * dx + dy * dy <= r * r;
}
/* Pas foto formal latar putih: subjek di tengah, latar & sisi putih polos. */
function ktaPng(variant) {
  const b = variant === 'B';
  return makePng(600, 800, (x, y, rgb) => {
    const bg = [255, 255, 255];
    let c = bg;
    if (b) {
      if (circle(x, y, 300, 250, 95)) {
        if (y < 212) c = [30, 24, 20];
        else c = [188, 140, 110];
      }
      if (y >= 380 && x >= 130 && x <= 470) c = [205, 50, 35];
      if (y >= 380 && y <= 450 && x >= 270 && x <= 330) c = [248, 244, 236];
    } else {
      if (circle(x, y, 300, 285, 80)) {
        if (y < 246) c = [45, 32, 25];
        else c = [206, 164, 132];
      }
      if (y >= 400 && x >= 190 && x <= 410) c = [26, 48, 86];
      if (y >= 400 && y <= 470 && x >= 280 && x <= 320) c = [240, 240, 240];
      if (y >= 410 && y <= 520 && x >= 294 && x <= 306) c = [150, 35, 45];
    }
    rgb[0] = c[0]; rgb[1] = c[1]; rgb[2] = c[2];
  });
}
/* Pas foto latar biru gelap: harus ditolak validasi latar putih. */
function ktaDarkPng() {
  return makePng(600, 800, (x, y, rgb) => {
    let c = [36, 78, 148];
    if (circle(x, y, 300, 285, 80)) c = y < 246 ? [45, 32, 25] : [206, 164, 132];
    if (y >= 400 && x >= 190 && x <= 410) c = [26, 48, 86];
    rgb[0] = c[0]; rgb[1] = c[1]; rgb[2] = c[2];
  });
}
/* Foto profil bebas: warna cerah, tidak memenuhi syarat latar putih. */
function profilePng(variant) {
  const pal = variant === 'B'
    ? [[140, 60, 170], [240, 150, 40], [40, 150, 160], [230, 90, 120]]
    : [[210, 60, 50], [35, 140, 85], [45, 90, 180], [235, 190, 60]];
  return makePng(640, 640, (x, y, rgb) => {
    const c = pal[(((x / 64) | 0) + ((y / 64) | 0)) % pal.length];
    rgb[0] = c[0]; rgb[1] = c[1]; rgb[2] = c[2];
  });
}

const IMG = {
  KTA_A: ktaPng('A'),
  KTA_B: ktaPng('B'),
  KTA_DARK: ktaDarkPng(),
  PROFIL_A: profilePng('A'),
  PROFIL_B: profilePng('B')
};
const B64 = {};
for (const k of Object.keys(IMG)) B64[k] = IMG[k].toString('base64');

/* ------------------------------------------------------------ mock server */
function createMock(initialProfile, images) {
  const mock = {
    profile: initialProfile,
    images: images || {},
    calls: [],
    uploads: [],
    rpcs: [],
    deletes: [],
    publicGets: [],
    failNext: null,
    json(req, status, body) {
      return req.respond({
        status,
        contentType: 'application/json',
        headers: Object.assign({}, CORS, { 'Cache-Control': 'no-store' }),
        body: JSON.stringify(body)
      }).catch(() => {});
    },
    async handle(req) {
      const u = new URL(req.url());
      const method = req.method();
      if (method === 'OPTIONS') {
        return req.respond({ status: 204, headers: CORS, body: '' }).catch(() => {});
      }
      if (u.pathname.indexOf('/auth/v1/') === 0) {
        if (u.pathname === '/auth/v1/user') return this.json(req, 200, SESSION.user);
        return this.json(req, 200, {});
      }
      if (u.pathname.indexOf('/rest/v1/rpc/') === 0) {
        const name = u.pathname.slice('/rest/v1/rpc/'.length);
        let body = {};
        try { body = JSON.parse(req.postData() || '{}'); } catch (e) {}
        const call = { name, body, auth: req.headers().authorization || '' };
        this.rpcs.push(call);
        if (this.failNext && this.failNext.rpc === name) {
          const msg = this.failNext.message;
          this.failNext = null;
          return this.json(req, 400, { message: msg });
        }
        if (name === 'set_profile_photo') {
          if (body.p_url && this.profile.foto_kta_url && body.p_url === this.profile.foto_kta_url) {
            return this.json(req, 400, { message: 'Foto profil tidak boleh sama dengan foto KTA' });
          }
          this.profile.foto_url = body.p_url || null;
          return this.json(req, 200, this.profile.foto_url);
        }
        if (name === 'set_kta_photo') {
          if (body.p_url && this.profile.foto_url && body.p_url === this.profile.foto_url) {
            return this.json(req, 400, { message: 'Foto KTA tidak boleh sama dengan foto profil' });
          }
          this.profile.foto_kta_url = body.p_url || null;
          return this.json(req, 200, this.profile.foto_kta_url);
        }
        return this.json(req, 404, { message: 'RPC tidak dikenal: ' + name });
      }
      if (u.pathname.indexOf('/storage/v1/object/public/komunitas/') === 0) {
        const path = decodeURIComponent(u.pathname.slice('/storage/v1/object/public/komunitas/'.length));
        this.publicGets.push({ path, method });
        const buf = this.images[path] || IMG.KTA_A;
        if (method === 'HEAD') {
          return req.respond({ status: 200, headers: Object.assign({}, CORS, { 'Content-Type': 'image/png' }), body: '' }).catch(() => {});
        }
        return req.respond({
          status: 200,
          headers: Object.assign({}, CORS, { 'Content-Type': 'image/png', 'Cache-Control': 'no-store' }),
          body: buf
        }).catch(() => {});
      }
      if (u.pathname.indexOf('/storage/v1/object/komunitas/') === 0) {
        const path = decodeURIComponent(u.pathname.slice('/storage/v1/object/komunitas/'.length));
        if (method === 'POST') {
          this.uploads.push({ path, auth: req.headers().authorization || '', type: req.headers()['content-type'] || '', xupsert: req.headers()['x-upsert'] || '' });
          /* Simpan gambar contoh agar pratinjau/kartu setelah unggah tetap termuat. */
          if (!this.images[path]) this.images[path] = IMG.KTA_B;
          return this.json(req, 200, { Key: 'komunitas/' + path });
        }
        if (method === 'DELETE') {
          this.deletes.push(path);
          delete this.images[path];
          return this.json(req, 200, []);
        }
        return this.json(req, 404, { message: 'Metode tidak didukung' });
      }
      if (u.pathname.indexOf('/rest/v1/') === 0) {
        const table = u.pathname.slice('/rest/v1/'.length).split('/')[0];
        let body = null;
        if (req.postData()) { try { body = JSON.parse(req.postData()); } catch (e) {} }
        this.calls.push({ table, method, search: u.search, body, auth: req.headers().authorization || '' });
        if (table === 'profiles') {
          if (method === 'GET') {
            if (/[?&]select=id(?:&|$)/.test(u.search)) return this.json(req, 200, [{ id: UID }]);
            return this.json(req, 200, [this.profile]);
          }
          if (method === 'PATCH') {
            if (body) Object.keys(body).forEach((k) => { this.profile[k] = body[k]; });
            return this.json(req, 200, [this.profile]);
          }
        }
        if (table === 'staff') return this.json(req, 200, []);
        return this.json(req, 200, []);
      }
      return this.json(req, 404, {});
    }
  };
  return mock;
}

function baseProfile(over) {
  return Object.assign({
    id: UID, email: 'foto@uji.id', nama: 'Anggota Foto', hp: '081234567890',
    jk: 'Laki-laki', wadah: 'MWCNU', tempat_lahir: 'Tangerang Selatan', tanggal_lahir: '1990-05-17',
    alamat: 'Jl. Foto No. 1', tingkat: 'MWCNU', ranting: null, pekerjaan: 'Guru',
    status: 'pending', nia: null, issued_at: null, verified_by: null,
    created_at: '2026-01-02T00:00:00Z', updated_at: '2026-01-02T00:00:00Z'
  }, over || {});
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

async function uploadFile(page, selector, b64, name) {
  await page.evaluate((sel, data, filename) => {
    const bin = atob(data);
    const arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    const file = new File([arr], filename, { type: 'image/png' });
    const dt = new DataTransfer();
    dt.items.add(file);
    const input = document.querySelector(sel);
    input.files = dt.files;
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }, selector, b64, name);
}

const toastText = (page) => page.$eval('#toast', (el) => el.textContent || '').catch(() => '');
const waitToast = (page, re, timeout) => waitFor(async () => re.test(await toastText(page)), timeout || 10000);

(async () => {
  const appSrv = await startServer(require('path').join(ROOT, 'app', 'www'));
  const browser = await launchBrowser();
  try {
    /* ======================= HALAMAN /profil ======================= */
    {
      const mock = createMock(
        baseProfile({
          foto_url: STORAGE_PUB + UID + '/avatar-awal.png',
          foto_kta_url: STORAGE_PUB + UID + '/kta-awal.png'
        }),
        {
          [UID + '/avatar-awal.png']: IMG.PROFIL_A,
          [UID + '/kta-awal.png']: IMG.KTA_A
        }
      );
      const page = await browser.newPage();
      await page.setViewport({ width: 412, height: 900, isMobile: true, hasTouch: true });
      const errs = [];
      page.on('pageerror', (e) => errs.push(e.message));
      await page.evaluateOnNewDocument((sess) => {
        try { localStorage.setItem('mwc_app_session', JSON.stringify(sess)); } catch (e) {}
      }, SESSION);
      await installNet(page, appSrv.base, mock);
      await page.goto(appSrv.base + '/?t=' + Date.now() + '#/profil', { waitUntil: 'domcontentloaded', timeout: 30000 });

      const loaded = await waitFor(async () => page.evaluate(() => {
        const btn = document.querySelector('.prof-ava');
        const img = btn && btn.querySelector('img');
        return !!btn && !!document.getElementById('pr-foto') && !!img &&
          /Anggota Foto/.test(document.body.textContent || '');
      }), 12000);
      const awal = await page.evaluate(() => {
        const btn = document.querySelector('.prof-ava');
        const img = btn && btn.querySelector('img');
        return {
          label: (btn && btn.getAttribute('aria-label')) || '',
          src: (img && img.getAttribute('src')) || '',
          text: (document.querySelector('.scroll') || {}).textContent || '',
          overflow: document.documentElement.scrollWidth,
          vw: window.innerWidth
        };
      });
      rep.cek('/profil: avatar memakai foto profil (foto_url), label & keterangan bebas',
        loaded && awal.src === STORAGE_PUB + UID + '/avatar-awal.png' &&
        /Ganti foto profil/i.test(awal.label) &&
        awal.text.indexOf('foto profil (bebas)') > -1 &&
        awal.text.indexOf('harus berbeda dari foto profil') > -1 &&
        awal.overflow <= awal.vw + 24,
        JSON.stringify(awal).slice(0, 360));

      /* Tolak: foto profil sama dengan foto KTA. */
      await uploadFile(page, '#pr-foto', B64.KTA_A, 'sama-kta.png');
      const tolakSama = await waitToast(page, /Foto profil tidak boleh sama dengan foto KTA/i);
      const stateTolak = {
        toast: await toastText(page),
        uploads: mock.uploads.length,
        rpcs: mock.rpcs.length,
        fotoUrl: mock.profile.foto_url
      };
      rep.cek('/profil: foto yang sama dengan foto KTA ditolak tanpa unggah/RPC',
        tolakSama && stateTolak.uploads === 0 && stateTolak.rpcs === 0 &&
        stateTolak.fotoUrl === STORAGE_PUB + UID + '/avatar-awal.png',
        JSON.stringify(stateTolak));
      await waitFor(async () => page.evaluate(() => {
        const b = document.querySelector('.prof-ava');
        return b && !b.disabled;
      }), 5000);

      /* Sukses: unggah foto profil bebas berbeda dari foto KTA. */
      await uploadFile(page, '#pr-foto', B64.PROFIL_B, 'profil-bebas.png');
      const sukses = await waitToast(page, /Foto profil diperbarui/i, 12000);
      const uploadProfil = mock.uploads[0];
      const rpcProfil = mock.rpcs.filter((r) => r.name === 'set_profile_photo')[0];
      const sesudah = await waitFor(async () => page.evaluate((url) => {
        const img = document.querySelector('.prof-ava img');
        return !!img && img.getAttribute('src') === url;
      }, mock.profile.foto_url), 8000);
      const profilBaru = mock.profile.foto_url;
      const delProfil = mock.deletes.slice();
      rep.cek('/profil: unggah foto profil bebas (avatar-*.jpg) -> RPC set_profile_photo',
        sukses && !!uploadProfil && uploadProfil.path.indexOf(UID + '/avatar-') === 0 &&
        /\.jpg$/.test(uploadProfil.path) && uploadProfil.type === 'image/jpeg' &&
        uploadProfil.auth === 'Bearer ' + TOKEN &&
        !!rpcProfil && rpcProfil.body && rpcProfil.body.p_url === STORAGE_PUB + uploadProfil.path &&
        rpcProfil.auth === 'Bearer ' + TOKEN &&
        profilBaru === STORAGE_PUB + uploadProfil.path &&
        mock.profile.foto_kta_url === STORAGE_PUB + UID + '/kta-awal.png' &&
        sesudah,
        JSON.stringify({ sukses, uploadProfil, rpcProfil, profilBaru, kta: mock.profile.foto_kta_url, sesudah }));
      rep.cek('/profil: foto profil lama dihapus, foto KTA tidak disentuh',
        delProfil.indexOf(UID + '/avatar-awal.png') > -1 &&
        delProfil.indexOf(UID + '/kta-awal.png') === -1,
        JSON.stringify(delProfil));
      await waitFor(async () => page.evaluate(() => {
        const b = document.querySelector('.prof-ava');
        return b && !b.disabled;
      }), 5000);

      /* Server menolak RPC (mis. balapan): berkas baru dibersihkan & pesan tampil. */
      mock.failNext = { rpc: 'set_profile_photo', message: 'Foto profil tidak boleh sama dengan foto KTA' };
      const uploadsSebelum = mock.uploads.length;
      await uploadFile(page, '#pr-foto', B64.PROFIL_A, 'profil-server-tolak.png');
      const tolakServer = await waitToast(page, /Foto profil tidak boleh sama dengan foto KTA/i, 10000);
      const cleanup = await waitFor(async () => {
        const up = mock.uploads[mock.uploads.length - 1];
        return mock.uploads.length === uploadsSebelum + 1 && up && mock.deletes.indexOf(up.path) > -1;
      }, 6000);
      const stateServer = {
        toast: await toastText(page),
        uploads: mock.uploads.length,
        deletes: mock.deletes.slice(),
        fotoUrl: mock.profile.foto_url
      };
      rep.cek('/profil: penolakan RPC menampilkan pesan & menghapus berkas baru',
        tolakServer && cleanup &&
        stateServer.fotoUrl === profilBaru &&
        stateServer.deletes.indexOf(mock.uploads[mock.uploads.length - 1].path) > -1,
        JSON.stringify(stateServer));
      rep.cek('/profil: tanpa error JS', errs.length === 0, errs.slice(0, 3).join(' | '));
      await page.close();
    }

    /* ========================= HALAMAN /kta ========================= */
    {
      const mock = createMock(
        baseProfile({
          /* Foto profil (bebas) kebetulan memakai gambar yang sama dengan kandidat KTA A. */
          foto_url: STORAGE_PUB + UID + '/avatar-awal.png',
          foto_kta_url: STORAGE_PUB + UID + '/kta-awal.png'
        }),
        {
          [UID + '/avatar-awal.png']: IMG.KTA_A,
          [UID + '/kta-awal.png']: IMG.PROFIL_A
        }
      );
      const page = await browser.newPage();
      await page.setViewport({ width: 412, height: 900, isMobile: true, hasTouch: true });
      const errs = [];
      page.on('pageerror', (e) => errs.push(e.message));
      await page.evaluateOnNewDocument((sess) => {
        try { localStorage.setItem('mwc_app_session', JSON.stringify(sess)); } catch (e) {}
      }, SESSION);
      await installNet(page, appSrv.base, mock);
      await page.goto(appSrv.base + '/?t=' + Date.now() + '#/kta', { waitUntil: 'domcontentloaded', timeout: 30000 });

      const loaded = await waitFor(async () => page.evaluate(() => {
        const panel = document.querySelector('.kta-photo-panel');
        const img = panel && panel.querySelector('.kta-photo-thumb img');
        return !!panel && !!img && !!document.getElementById('kta-foto');
      }), 12000);
      /* Pantau Card.pair agar terbukti kartu memakai foto_kta_url. */
      await page.evaluate(() => {
        const orig = window.Card.pair;
        window.__cardPairs = [];
        window.Card.pair = async function (p, s) {
          const r = await orig.call(window.Card, p, s);
          window.__cardPairs.push({ foto: p.foto_kta_url || '', profil: p.foto_url || '' });
          return r;
        };
      });
      const awal = await page.evaluate(() => {
        const panel = document.querySelector('.kta-photo-panel');
        const img = panel && panel.querySelector('.kta-photo-thumb img');
        const btn = panel && panel.querySelector('[data-act="foto"]');
        return {
          src: (img && img.getAttribute('src')) || '',
          text: (panel && panel.textContent) || '',
          btn: (btn && btn.textContent) || '',
          overflow: document.documentElement.scrollWidth,
          vw: window.innerWidth
        };
      });
      rep.cek('/kta: panel foto KTA memakai foto_kta_url & menjelaskan pas foto formal',
        loaded && awal.src === STORAGE_PUB + UID + '/kta-awal.png' &&
        /pas foto formal 3×4/i.test(awal.text) &&
        /latar belakang putih polos/i.test(awal.text) &&
        /berpakaian rapi\/formal/i.test(awal.text) &&
        /Harus berbeda dari foto profil/i.test(awal.text) &&
        /Ganti foto KTA/i.test(awal.btn) &&
        awal.overflow <= awal.vw + 24,
        JSON.stringify(awal).slice(0, 420));

      /* Tolak: latar bukan putih (biru gelap). */
      await uploadFile(page, '#kta-foto', B64.KTA_DARK, 'kta-latar-biru.png');
      const tolakLatar = await waitToast(page, /Latar belakang foto belum putih polos/i, 10000);
      const stateLatar = {
        toast: await toastText(page),
        uploads: mock.uploads.length,
        rpcs: mock.rpcs.length
      };
      rep.cek('/kta: latar bukan putih ditolak tanpa unggah/RPC',
        tolakLatar && stateLatar.uploads === 0 && stateLatar.rpcs === 0,
        JSON.stringify(stateLatar));
      await waitFor(async () => page.evaluate(() => {
        const b = document.querySelector('.kta-photo-panel [data-act="foto"]');
        return b && !b.disabled;
      }), 5000);

      /* Tolak: pas foto KTA sama dengan foto profil. */
      await uploadFile(page, '#kta-foto', B64.KTA_A, 'kta-sama-profil.png');
      const tolakSama = await waitToast(page, /Foto KTA tidak boleh sama dengan foto profil/i, 12000);
      const stateSama = {
        toast: await toastText(page),
        uploads: mock.uploads.length,
        rpcs: mock.rpcs.length
      };
      rep.cek('/kta: foto KTA yang sama dengan foto profil ditolak tanpa unggah/RPC',
        tolakSama && stateSama.uploads === 0 && stateSama.rpcs === 0,
        JSON.stringify(stateSama));
      await waitFor(async () => page.evaluate(() => {
        const b = document.querySelector('.kta-photo-panel [data-act="foto"]');
        return b && !b.disabled;
      }), 5000);

      /* Sukses: pas foto formal putih berbeda dari foto profil. */
      await uploadFile(page, '#kta-foto', B64.KTA_B, 'kta-formal.png');
      const sukses = await waitToast(page, /Foto KTA diperbarui/i, 15000);
      const uploadKta = mock.uploads[0];
      const rpcKta = mock.rpcs.filter((r) => r.name === 'set_kta_photo')[0];
      const ktaBaru = mock.profile.foto_kta_url;
      const uiBaru = await waitFor(async () => page.evaluate((url) => {
        const img = document.querySelector('.kta-photo-thumb img');
        const load = document.getElementById('kta-loading');
        const cards = window.__cardPairs || [];
        return !!img && img.getAttribute('src') === url &&
          cards.length > 0 && cards[cards.length - 1].foto === url &&
          (!load || load.hidden);
      }, ktaBaru), 12000);
      const kartu = await page.evaluate(() => window.__cardPairs || []);
      rep.cek('/kta: unggah pas foto (kta-*.jpg) -> RPC set_kta_photo, panel & kartu update',
        sukses && !!uploadKta && uploadKta.path.indexOf(UID + '/kta-') === 0 &&
        /\.jpg$/.test(uploadKta.path) && uploadKta.type === 'image/jpeg' &&
        uploadKta.auth === 'Bearer ' + TOKEN &&
        !!rpcKta && rpcKta.body && rpcKta.body.p_url === STORAGE_PUB + uploadKta.path &&
        rpcKta.auth === 'Bearer ' + TOKEN &&
        ktaBaru === STORAGE_PUB + uploadKta.path &&
        mock.profile.foto_url === STORAGE_PUB + UID + '/avatar-awal.png' &&
        uiBaru &&
        kartu.length > 0 && kartu[kartu.length - 1].foto === ktaBaru &&
        kartu[kartu.length - 1].profil === STORAGE_PUB + UID + '/avatar-awal.png',
        JSON.stringify({ sukses, uploadKta, rpcKta, ktaBaru, uiBaru, kartu }).slice(0, 700));
      rep.cek('/kta: foto KTA lama dihapus, foto profil tidak disentuh',
        mock.deletes.indexOf(UID + '/kta-awal.png') > -1 &&
        mock.deletes.indexOf(UID + '/avatar-awal.png') === -1,
        JSON.stringify(mock.deletes));
      await waitFor(async () => page.evaluate(() => {
        const b = document.querySelector('.kta-photo-panel [data-act="foto"]');
        return b && !b.disabled;
      }), 5000);

      /* Server menolak RPC: berkas baru dibersihkan & pesan tampil. */
      mock.failNext = { rpc: 'set_kta_photo', message: 'Foto KTA tidak boleh sama dengan foto profil' };
      const uploadsSebelum = mock.uploads.length;
      await uploadFile(page, '#kta-foto', B64.KTA_B, 'kta-server-tolak.png');
      const tolakServer = await waitToast(page, /Foto KTA tidak boleh sama dengan foto profil/i, 15000);
      const cleanup = await waitFor(async () => {
        const up = mock.uploads[mock.uploads.length - 1];
        return mock.uploads.length === uploadsSebelum + 1 && up && mock.deletes.indexOf(up.path) > -1;
      }, 6000);
      const stateServer = {
        toast: await toastText(page),
        uploads: mock.uploads.length,
        deletes: mock.deletes.slice(),
        ktaUrl: mock.profile.foto_kta_url
      };
      rep.cek('/kta: penolakan RPC menampilkan pesan & menghapus berkas baru',
        tolakServer && cleanup && stateServer.ktaUrl === ktaBaru &&
        stateServer.deletes.indexOf(mock.uploads[mock.uploads.length - 1].path) > -1,
        JSON.stringify(stateServer));
      rep.cek('/kta: tanpa error JS', errs.length === 0, errs.slice(0, 3).join(' | '));
      await page.close();
    }
  } finally {
    await browser.close();
    appSrv.server.close();
  }
  rep.finish('FOTO PROFIL & KTA (APK)');
})().catch((e) => { console.error('FATAL', e); process.exit(1); });
