/* Uji alias banom lama + deep link direktori organisasi dengan fixture mock. */
const { ROOT, createReporter, startServer, launchBrowser, newMockPage, waitFor } = require('../helpers.cjs');

const rep = createReporter('ALIAS BANOM & DIREKTORI');

const MOCK = {
  site_settings: [{ key: 'managed', value: { banom: true } }],
  content_items: [{
    type: 'banom',
    data: {
      nama: 'PAC GP Ansor Pondok Aren',
      nama_lengkap: 'Pimpinan Anak Cabang Gerakan Pemuda Ansor Pondok Aren',
      bidang: 'Kepemudaan',
      deskripsi: 'Organisasi kepemudaan Nahdlatul Ulama.',
      monogram: 'GA',
      warna: '#1B7A4A',
      kegiatan: '- Pengajian dan kaderisasi\n- Pengamanan kegiatan jam\'iyyah'
    }
  }],
  units: [
    { id: 1, parent_id: null, code: 'mwc', name: 'MWCNU Pondok Aren', kind: 'mwc', prnu_code: null, sort_order: 0, is_public: true },
    { id: 2, parent_id: null, code: 'syuriyah', name: 'Syuriyah MWCNU Pondok Aren', kind: 'syuriyah', prnu_code: null, sort_order: 1, is_public: true },
    { id: 3, parent_id: 1, code: 'prnu-01', name: 'PRNU Pondok Karya', kind: 'prnu', prnu_code: '01', sort_order: 2, is_public: true },
    { id: 4, parent_id: 1, code: 'prnu-02', name: 'PRNU Jurangmangu Timur', kind: 'prnu', prnu_code: '02', sort_order: 3, is_public: true }
  ],
  directory_rows: [
    { id: 1, is_current: true, slug: 'zainudin', full_name: 'Zainudin, SQ.', photo_url: null, bio: 'Pengurus syuriyah.', unit_code: 'syuriyah', unit_name: 'Syuriyah MWCNU Pondok Aren', kind: 'syuriyah', prnu_code: null, unit_sort: 1, position_rank: 1, position_name: "A'wan", term_label: '2025–2030', starts_on: '2025-01-01', ends_on: '2030-12-31' },
    { id: 2, is_current: true, slug: 'ahmad-ketua', full_name: 'Ust. Ahmad', photo_url: null, bio: '', unit_code: 'prnu-01', unit_name: 'PRNU Pondok Karya', kind: 'prnu', prnu_code: '01', unit_sort: 2, position_rank: 1, position_name: 'Ketua', term_label: '2025–2030', starts_on: '2025-01-01', ends_on: '2030-12-31' }
  ]
};
const BANOM_SLUG = '/banom/pac-gp-ansor-pondok-aren';

(async () => {
  const { server, base } = await startServer(ROOT);
  const browser = await launchBrowser();
  try {
    /* ---- alias hash lama "#banom-gpansor" -> /banom/pac-gp-ansor-pondok-aren ---- */
    const a = await newMockPage(browser, base, MOCK, { width: 1366, height: 900 });
    await a.page.goto(base + '/?t=' + Date.now() + '#banom-gpansor', { waitUntil: 'domcontentloaded', timeout: 30000 });
    const okA = await waitFor(async () => a.page.evaluate((want) => location.pathname === want && location.hash === '' && !document.getElementById('banom-profile').hidden && /PAC GP Ansor/.test((document.querySelector('#banom-profile h1') || {}).textContent || ''), BANOM_SLUG), 8000);
    const sA = await a.page.evaluate(() => ({ path: location.pathname, hash: location.hash, tampil: !document.getElementById('banom-profile').hidden, judul: (document.querySelector('#banom-profile h1') || {}).textContent || '' }));
    rep.cek('hash lama "#banom-gpansor" -> ' + BANOM_SLUG, okA, JSON.stringify(sA));
    rep.cek('hash lama tanpa error JS', a.errs.length === 0, a.errs.slice(0, 2).join(' | '));
    await a.page.close();

    /* ---- alamat langsung /banom/<slug> ---- */
    const b = await newMockPage(browser, base, MOCK, { width: 1366, height: 900 });
    await b.page.goto(base + BANOM_SLUG + '?t=' + Date.now(), { waitUntil: 'domcontentloaded', timeout: 30000 });
    const okB = await waitFor(async () => b.page.evaluate((want) => location.pathname === want && location.hash === '' && !document.getElementById('banom-profile').hidden, BANOM_SLUG), 8000);
    const sB = await b.page.evaluate(() => ({ path: location.pathname, hash: location.hash, tampil: !document.getElementById('banom-profile').hidden }));
    rep.cek('alamat langsung ' + BANOM_SLUG, okB, JSON.stringify(sB));
    rep.cek('alamat langsung tanpa error JS', b.errs.length === 0, b.errs.slice(0, 2).join(' | '));
    await b.page.close();

    /* ---- detail pengurus deep link + navigasi ke kontak ---- */
    const c = await newMockPage(browser, base, MOCK, { width: 1366, height: 900 });
    await c.page.goto(base + '/pengurus/zainudin?t=' + Date.now(), { waitUntil: 'domcontentloaded', timeout: 30000 });
    const okC = await waitFor(async () => c.page.evaluate(() => !document.getElementById('pengurus').hidden && /Zainudin/.test((document.getElementById('dir-detail') || {}).textContent || '')), 8000);
    const sC = await c.page.evaluate(() => ({
      path: location.pathname, hash: location.hash,
      tampil: !document.getElementById('pengurus').hidden,
      isi: (document.getElementById('dir-detail') || {}).textContent || ''
    }));
    rep.cek('/pengurus/zainudin menampilkan detail dari fixture', okC && sC.path === '/pengurus/zainudin' && sC.hash === '', JSON.stringify(sC).slice(0, 220));
    rep.cek('/pengurus/zainudin tanpa error JS', c.errs.length === 0, c.errs.slice(0, 2).join(' | '));

    const link = await c.page.evaluate(() => {
      const l = document.querySelector('#dir-detail a[href="/kontak"]');
      if (!l) return null;
      l.click();
      return l.getAttribute('href');
    });
    if (link) {
      const ok = await waitFor(async () => c.page.evaluate(() => location.pathname === '/kontak' && location.hash === '' && !document.getElementById('kontak').hidden), 5000);
      rep.cek('tautan "Hubungi sekretariat" -> /kontak', ok, await c.page.evaluate(() => location.pathname + location.hash));
    } else {
      rep.cek('tautan "Hubungi sekretariat" -> /kontak', false, 'tautan /kontak tidak ditemukan di detail pengurus');
    }
    await c.page.close();

    /* ---- struktur organisasi ---- */
    const d = await newMockPage(browser, base, MOCK, { width: 1366, height: 900 });
    await d.page.goto(base + '/struktur-organisasi?t=' + Date.now(), { waitUntil: 'domcontentloaded', timeout: 30000 });
    const okD = await waitFor(async () => d.page.evaluate(() => !document.getElementById('struktur-organisasi').hidden && document.querySelectorAll('#dir-struktur .org-node').length > 0), 8000);
    const sD = await d.page.evaluate(() => ({
      path: location.pathname,
      tampil: !document.getElementById('struktur-organisasi').hidden,
      simpul: document.querySelectorAll('#dir-struktur .org-node').length
    }));
    rep.cek('/struktur-organisasi menampilkan pohon unit', okD && sD.tampil && sD.simpul > 0, JSON.stringify(sD));
    rep.cek('/struktur-organisasi tanpa error JS', d.errs.length === 0, d.errs.slice(0, 2).join(' | '));
    await d.page.close();

    /* ---- direktori ranting ---- */
    const e = await newMockPage(browser, base, MOCK, { width: 1366, height: 900 });
    await e.page.goto(base + '/ranting?t=' + Date.now(), { waitUntil: 'domcontentloaded', timeout: 30000 });
    const okE = await waitFor(async () => e.page.evaluate(() => !document.getElementById('ranting').hidden && document.querySelectorAll('#dir-ranting .prnu-card').length > 0), 8000);
    const sE = await e.page.evaluate(() => ({
      path: location.pathname,
      tampil: !document.getElementById('ranting').hidden,
      kartu: document.querySelectorAll('#dir-ranting .prnu-card').length,
      tautan: Array.from(document.querySelectorAll('#dir-ranting a[href^="#"], #dir-ranting a[href^="/ranting/"]')).map((x) => x.getAttribute('href')).slice(0, 6)
    }));
    rep.cek('/ranting menampilkan direktori ranting', okE && sE.tampil && sE.kartu > 0, JSON.stringify(sE).slice(0, 200));
    rep.cek('/ranting tanpa tautan "#rute"', sE.tautan.every((h) => h.indexOf('#') !== 0), JSON.stringify(sE.tautan));
    rep.cek('/ranting tanpa error JS', e.errs.length === 0, e.errs.slice(0, 2).join(' | '));
    await e.page.close();
  } finally {
    await browser.close();
    server.close();
  }
  rep.finish('UJI ALIAS BANOM & DIREKTORI');
})().catch((e) => { console.error('FATAL', e); process.exit(1); });
