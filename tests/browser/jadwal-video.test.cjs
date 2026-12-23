/* Uji browser jadwal terbit artikel dan thumbnail sumber video YouTube:
   - Artikel berstatus terbit bertanggal masa depan (WIB) tidak tampil di daftar
     berita, tidak bisa dibuka lewat tautan langsung, dan tidak ikut cache publik.
   - Artikel bertanggal kini tampil, dan blok sumber video YouTube menampilkan
     thumbnail asli i.ytimg.com dengan overlay tombol putar. */
const { ROOT, createReporter, startServer, launchBrowser, newMockPage, waitFor, sleep } = require('../helpers.cjs');

const rep = createReporter('JADWAL TERBIT & THUMBNAIL VIDEO');

function wibDate(offsetDays) {
  return new Date(Date.now() + 7 * 3600000 + (offsetDays || 0) * 86400000).toISOString().slice(0, 10);
}
const VIDEO_ID = 'abcDEF12345';
const FUTURE_DATE = wibDate(3);
const PAST_DATE = wibDate(-1);

const PUBLIC_MOCK = () => ({
  content_items: newsFixture(),
  site_settings: [{ key: 'managed', value: { berita: true } }]
});

function newsFixture() {
  return [
    {
      type: 'berita',
      data: {
        slug: 'uji-terbit', judul: 'Artikel Uji Terbit', kategori: 'Berita',
        tanggal: PAST_DATE, ringkasan: 'Ringkasan artikel uji terbit.', isi: 'Isi artikel uji terbit.',
        video: 'https://www.youtube.com/watch?v=' + VIDEO_ID
      }
    },
    {
      type: 'berita',
      data: {
        slug: 'uji-terjadwal', judul: 'Artikel Uji Terjadwal', kategori: 'Berita',
        tanggal: FUTURE_DATE, ringkasan: 'Rahasia belum tayang.', isi: 'Isi rahasia belum boleh tampil.'
      }
    }
  ];
}

/* ---------- jaringan admin tiruan (khusus uji status jadwal) ---------- */
const ADMIN_UID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const ADMIN_TOKEN = (() => {
  const enc = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  return enc({ alg: 'HS256', typ: 'JWT' }) + '.' +
    enc({ sub: ADMIN_UID, email: 'admin@uji.id', role: 'authenticated', aud: 'authenticated', exp: 4102444800, iat: 1700000000 }) +
    '.sig';
})();
const ADMIN_USER = {
  id: ADMIN_UID, email: 'admin@uji.id', aud: 'authenticated', role: 'authenticated',
  email_confirmed_at: '2026-01-01T00:00:00Z',
  app_metadata: { provider: 'google', providers: ['google'] }, user_metadata: {}, created_at: '2026-01-01T00:00:00Z'
};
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

async function installAdminNet(page, base, mock) {
  await page.setRequestInterception(true);
  const json = (req, status, body) => req.respond({
    status, contentType: 'application/json', headers: CORS, body: JSON.stringify(body)
  }).catch(() => {});
  page.on('request', async (req) => {
    try {
      const url = req.url();
      if (url.startsWith(base) || url.startsWith('data:') || url.startsWith('blob:')) return req.continue();
      let u;
      try { u = new URL(url); } catch (e) { return req.abort().catch(() => {}); }
      if (!/(^|\.)supabase\.co$/i.test(u.hostname)) return req.abort().catch(() => {});
      const method = req.method();
      if (method === 'OPTIONS') return req.respond({ status: 204, headers: CORS, body: '' }).catch(() => {});
      if (u.pathname.indexOf('/auth/v1/') === 0) {
        if (u.pathname === '/auth/v1/user') return json(req, 200, ADMIN_USER);
        if (u.pathname === '/auth/v1/token') return json(req, 200, ADMIN_SESSION);
        return json(req, 200, {});
      }
      if (u.pathname.indexOf('/rest/v1/') === 0) {
        const table = u.pathname.slice('/rest/v1/'.length).split('/')[0];
        if (table === 'staff') return json(req, 200, mock.staff);
        if (table === 'site_settings') return json(req, 200, mock.settings);
        if (table === 'author_profiles') return json(req, 200, []);
        if (table === 'content_items') {
          if (method === 'GET') return json(req, 200, mock.items || []);
          return json(req, 201, {});
        }
        return json(req, 200, []);
      }
      if (u.pathname.indexOf('/storage/v1/') === 0) return json(req, 200, { Key: 'x' });
      return json(req, 404, {});
    } catch (e) {
      try { await req.abort(); } catch (_) {}
    }
  });
}

(async () => {
  const { server, base } = await startServer(ROOT);
  const browser = await launchBrowser();
  try {
    /* ===================== 1. PUBLIK: JADWAL & THUMBNAIL ===================== */
    const pub = await newMockPage(browser, base, PUBLIC_MOCK(), { width: 1366, height: 900 });
    const page = pub.page;
    const errs = [];
    page.on('pageerror', (e) => errs.push(e.message));
    await page.goto(base + '/berita?t=' + Date.now(), { waitUntil: 'domcontentloaded', timeout: 30000 });
    const listReady = await waitFor(async () => page.evaluate(() => !!window.MWC_RUTE && !document.getElementById('berita').hidden &&
      /Artikel Uji Terbit/.test(document.body.textContent || '')), 10000);
    const listState = await page.evaluate(() => {
      const txt = document.body.textContent || '';
      let cached = null;
      try { cached = JSON.parse(localStorage.getItem('mwc_data') || 'null'); } catch (e) {}
      const cachedBerita = cached && cached.items && Array.isArray(cached.items.berita) ? cached.items.berita : [];
      return {
        hasPast: txt.indexOf('Artikel Uji Terbit') > -1,
        hasFuture: txt.indexOf('Artikel Uji Terjadwal') > -1,
        cachedSlugs: cachedBerita.map((x) => x.slug)
      };
    });
    rep.cek('daftar berita menampilkan artikel tanggal kini', listReady && listState.hasPast, JSON.stringify(listState));
    rep.cek('artikel terjadwal (tanggal masa depan WIB) tersembunyi dari daftar', !listState.hasFuture, JSON.stringify(listState));
    rep.cek('cache publik mwc_data tidak menyimpan artikel terjadwal', listState.cachedSlugs.indexOf('uji-terbit') > -1 &&
      listState.cachedSlugs.indexOf('uji-terjadwal') === -1, JSON.stringify(listState.cachedSlugs));
    rep.cek('tanpa error JS pada daftar berita', errs.length === 0, errs.slice(0, 3).join(' | '));
    await page.close();

    const sched = await newMockPage(browser, base, PUBLIC_MOCK(), { width: 1366, height: 900 });
    const sp = sched.page;
    await sp.goto(base + '/berita/uji-terjadwal?t=' + Date.now(), { waitUntil: 'domcontentloaded', timeout: 30000 });
    await waitFor(async () => sp.evaluate(() => !!window.MWC_RUTE && !document.getElementById('baca').hidden), 8000);
    await sleep(200);
    const schedState = await sp.evaluate(() => {
      const body = document.getElementById('arBody');
      return {
        path: location.pathname,
        body: body ? body.textContent || '' : '',
        title: document.title
      };
    });
    rep.cek('tautan langsung artikel terjadwal tidak menampilkan konten', schedState.path === '/berita/uji-terjadwal' &&
      schedState.body.indexOf('Isi rahasia belum boleh tampil') === -1 &&
      schedState.body.indexOf('Artikel Uji Terjadwal') === -1, JSON.stringify(schedState).slice(0, 400));
    rep.cek('tanpa error JS pada artikel terjadwal', sched.errs.length === 0, sched.errs.slice(0, 3).join(' | '));
    await sp.close();

    const art = await newMockPage(browser, base, PUBLIC_MOCK(), { width: 1366, height: 900 });
    const ap = art.page;
    const artErrs = [];
    ap.on('pageerror', (e) => artErrs.push(e.message));
    await ap.goto(base + '/berita/uji-terbit?t=' + Date.now(), { waitUntil: 'domcontentloaded', timeout: 30000 });
    const artReady = await waitFor(async () => ap.evaluate(() => {
      const a = document.querySelector('#arBody .avid');
      return !!a && !!a.querySelector('.avid-thumb img');
    }), 10000);
    const artState = await ap.evaluate(() => {
      const a = document.querySelector('#arBody .avid');
      if (!a) return null;
      const img = a.querySelector('.avid-thumb img');
      const thumb = a.querySelector('.avid-thumb');
      const play = a.querySelector('.avid-thumb .play.sm');
      const r = thumb ? thumb.getBoundingClientRect() : null;
      return {
        href: a.getAttribute('href'),
        imgSrc: img ? img.getAttribute('src') : '',
        loading: img ? img.getAttribute('loading') : '',
        hasPlay: !!play,
        thumbW: r ? Math.round(r.width) : 0,
        thumbH: r ? Math.round(r.height) : 0,
        text: a.textContent || ''
      };
    });
    rep.cek('blok video artikel ter-render dengan thumbnail asli YouTube', artReady && !!artState &&
      artState.imgSrc === 'https://i.ytimg.com/vi/' + VIDEO_ID + '/hqdefault.jpg' &&
      artState.href === 'https://www.youtube.com/watch?v=' + VIDEO_ID &&
      artState.loading === 'lazy' && artState.hasPlay && artState.thumbW > 0 && artState.thumbH > 0 &&
      /Artikel Uji Terbit/.test(artState.text),
      JSON.stringify(artState).slice(0, 450));
    rep.cek('tanpa error JS pada artikel dengan video', artErrs.length === 0, artErrs.slice(0, 3).join(' | '));
    await ap.close();

    /* ===================== 2. CMS: STATUS & LABEL TERJADWAL ===================== */
    const adminMock = {
      staff: [{ email: 'admin@uji.id', role: 'super_admin', nama: 'Admin Uji' }],
      settings: [],
      items: [
        { id: 'art-terbit', type: 'berita', published: true, sort: 10, created_by: 'admin@uji.id', data: { slug: 'uji-terbit', judul: 'Artikel Uji Terbit', kategori: 'Berita', tanggal: PAST_DATE, ringkasan: 'x' } },
        { id: 'art-jadwal', type: 'berita', published: true, sort: 20, created_by: 'admin@uji.id', data: { slug: 'uji-terjadwal', judul: 'Artikel Uji Terjadwal', kategori: 'Berita', tanggal: FUTURE_DATE, ringkasan: 'x' } }
      ]
    };
    const adminPage = await browser.newPage();
    await adminPage.setViewport({ width: 1366, height: 950 });
    const adminErrs = [];
    adminPage.on('pageerror', (e) => adminErrs.push(e.message));
    await adminPage.evaluateOnNewDocument((sess) => {
      try { localStorage.setItem('sb-wvfcifqolohfipvepxss-auth-token', JSON.stringify(sess)); } catch (e) {}
    }, ADMIN_SESSION);
    await installAdminNet(adminPage, base, adminMock);

    await adminPage.goto(base + '/admin/#/berita', { waitUntil: 'domcontentloaded', timeout: 30000 });
    const adminListReady = await waitFor(async () => adminPage.evaluate(() => {
      const t = document.querySelector('table');
      return !!t && /Artikel Uji Terjadwal/.test(t.textContent || '');
    }), 12000);
    const adminList = await adminPage.evaluate(() => {
      const rows = [].slice.call(document.querySelectorAll('table tbody tr')).map((tr) => (tr.textContent || '').replace(/\s+/g, ' ').trim());
      const opt = [].slice.call(document.querySelectorAll('#pubFilter option')).map((o) => ({ v: o.value, l: o.textContent.trim() }));
      return { rows, opt };
    });
    const rowPast = adminList.rows.find((r) => /Artikel Uji Terbit/.test(r)) || '';
    const rowFuture = adminList.rows.find((r) => /Artikel Uji Terjadwal/.test(r)) || '';
    rep.cek('daftar artikel CMS: status Terbit vs Terjadwal', adminListReady &&
      /Terbit/.test(rowPast) && !/Terjadwal/.test(rowPast) &&
      /Terjadwal/.test(rowFuture), JSON.stringify(adminList.rows).slice(0, 450));
    rep.cek('filter status CMS menyediakan opsi Terjadwal', adminList.opt.some((o) => o.v === 'scheduled' && o.l === 'Terjadwal'),
      JSON.stringify(adminList.opt));
    rep.cek('tanpa error JS pada daftar CMS', adminErrs.length === 0, adminErrs.slice(0, 3).join(' | '));

    await adminPage.goto(base + '/admin/#/berita/new', { waitUntil: 'domcontentloaded', timeout: 30000 });
    const formReady = await waitFor(async () => adminPage.evaluate(() => {
      const f = document.getElementById('form');
      return !!f && !!document.getElementById('pubState') && !!document.querySelector('[data-k="tanggal"] .in');
    }), 12000);
    const formState = await adminPage.evaluate((future, past) => {
      const tgl = document.querySelector('[data-k="tanggal"] .in');
      const pubOpt = document.querySelector('.pub-opt[data-pubset="1"]');
      const state = document.getElementById('pubState');
      const save = document.getElementById('save');
      const snap = () => ({ chip: state.textContent.trim(), btn: save.textContent.trim() });
      pubOpt.click();
      tgl.value = future; tgl.dispatchEvent(new Event('input', { bubbles: true })); tgl.dispatchEvent(new Event('change', { bubbles: true }));
      const scheduled = snap();
      tgl.value = past; tgl.dispatchEvent(new Event('input', { bubbles: true })); tgl.dispatchEvent(new Event('change', { bubbles: true }));
      const published = snap();
      return { scheduled, published };
    }, FUTURE_DATE, PAST_DATE);
    rep.cek('form artikel: tanggal masa depan menampilkan status Terjadwal & tombol jadwalkan', formReady &&
      formState.scheduled.chip === 'Terjadwal' && formState.scheduled.btn === 'Simpan & jadwalkan',
      JSON.stringify(formState));
    rep.cek('form artikel: tanggal kini kembali ke status Terbit & tombol terbitkan',
      formState.published.chip === 'Terbit' && formState.published.btn === 'Simpan & terbitkan',
      JSON.stringify(formState));
    rep.cek('tanpa error JS pada form CMS', adminErrs.length === 0, adminErrs.slice(0, 3).join(' | '));
    await adminPage.close();
  } finally {
    await browser.close();
    server.close();
  }
  rep.finish('UJI JADWAL TERBIT & THUMBNAIL VIDEO');
})().catch((e) => { console.error('FATAL', e); process.exit(1); });
