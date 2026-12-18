/* Uji rute bersih (tanpa "#") pada salinan lokal situs dengan mock Supabase. */
const { ROOT, createReporter, startServer, launchBrowser, newMockPage, waitFor, sleep } = require('../helpers.cjs');
const path = require('path');

const rep = createReporter('RUTE BERSIH');
const RUTE = [
  ['/', 'top-home'], ['/program', 'program'], ['/banom', 'banom-page'], ['/struktur', 'struktur'],
  ['/struktur-organisasi', 'struktur-organisasi'], ['/pengurus', 'pengurus'], ['/ranting', 'ranting'],
  ['/agenda', 'agenda'], ['/berita', 'berita'], ['/galeri', 'galeri'], ['/video', 'galeri'],
  ['/sejarah', 'sejarah'], ['/visi-misi', 'visi'], ['/layanan', 'layanan'], ['/majelis', 'majelis'],
  ['/konsultasi', 'konsultasi'], ['/unduh', 'unduh'], ['/kontak', 'kontak'], ['/ambulans', 'ambulans'], ['/zis', 'zis'],
  ['/daftar', 'daftar'], ['/profil', 'profil']
];

(async () => {
  const { server, base } = await startServer(ROOT);
  const browser = await launchBrowser();
  try {
    /* ---------- semua rute statis menampilkan seksinya ---------- */
    const one = await newMockPage(browser, base, {}, { width: 1366, height: 900 });
    const page = one.page;
    for (const [p, view] of RUTE) {
      await page.goto(base + p + '?t=' + Date.now(), { waitUntil: 'domcontentloaded', timeout: 30000 });
      const ok = await waitFor(async () => page.evaluate((p, v) => {
        if (location.pathname !== p) return false;
        if (v === 'top-home') return !!document.getElementById('top') && !!window.MWC_RUTE;
        const el = document.getElementById(v);
        return !!el && !el.hidden && !!window.MWC_RUTE;
      }, p, view), 8000).catch(() => false);
      const pth = await page.evaluate(() => location.pathname);
      rep.cek(p + ' menampilkan #' + view, ok && pth === p, JSON.stringify({ path: pth, view, ok }));
      if (one.errs.length) {
        rep.cek(p + ' tanpa error JS', false, one.errs.slice(0, 2).join(' | '));
        one.errs.length = 0;
      }
    }

    /* judul halaman tidak tertinggal dari halaman sebelumnya */
    await page.goto(base + '/program?t=' + Date.now(), { waitUntil: 'domcontentloaded' });
    await waitFor(async () => page.evaluate(() => document.title.indexOf('Program') > -1), 6000);
    const t1 = await page.title();
    await page.goto(base + '/kontak?t=' + Date.now(), { waitUntil: 'domcontentloaded' });
    await waitFor(async () => page.evaluate(() => !document.getElementById('kontak').hidden), 6000);
    const t2 = await page.title();
    rep.cek('judul halaman kembali normal setelah /program', t2 !== t1 && /MWCNU/i.test(t2), t1 + ' -> ' + t2);

    /* tautan artikel & banom dalam (deep link) memakai alamat bersih */
    await page.goto(base + '/berita?t=' + Date.now(), { waitUntil: 'domcontentloaded' });
    await waitFor(async () => page.evaluate(() => !document.getElementById('berita').hidden && !!document.querySelector('#newsGrid a[href^="/berita/"]')), 8000);
    const art = await page.evaluate(() => {
      const a = document.querySelector('#newsGrid a[href^="/berita/"]') || document.querySelector('#berita a[href^="/berita/"]');
      if (!a) return null;
      const href = a.getAttribute('href');
      a.click();
      return href;
    });
    if (art) {
      const ok = await waitFor(async () => page.evaluate((h) => location.pathname === h && location.hash === '' && !document.getElementById('baca').hidden, art), 6000);
      rep.cek('klik artikel -> ' + art, ok, await page.evaluate(() => location.pathname + location.hash));
    } else {
      rep.cek('klik artikel -> /berita/<slug>', false, 'tautan artikel tidak ditemukan di #newsGrid');
    }

    await page.goto(base + '/banom?t=' + Date.now(), { waitUntil: 'domcontentloaded' });
    await waitFor(async () => page.evaluate(() => !document.getElementById('banom-page').hidden && !!document.querySelector('#banom-page a[href^="/banom/"]')), 8000);
    const bnm = await page.evaluate(() => {
      const a = document.querySelector('#banom-page a[href^="/banom/"]') || document.querySelector('#banom a[href^="/banom/"]');
      if (!a) return null;
      const href = a.getAttribute('href');
      a.click();
      return href;
    });
    if (bnm) {
      const ok = await waitFor(async () => page.evaluate((h) => location.pathname === h && location.hash === '' && !document.getElementById('banom-profile').hidden, bnm), 6000);
      rep.cek('klik badan otonom -> ' + bnm, ok, await page.evaluate(() => location.pathname + location.hash));
    } else {
      rep.cek('klik badan otonom -> /banom/<slug>', false, 'kartu banom tidak ditemukan');
    }
    rep.cek('tanpa error JS pada uji rute', one.errs.length === 0, one.errs.slice(0, 3).join(' | '));
    await page.close();

    /* ---------- navigasi SPA, anchor, tautan lama, muat langsung ---------- */
    const two = await newMockPage(browser, base, {}, { width: 1366, height: 900 });
    const p2 = two.page;
    await p2.goto(base + '/?t=' + Date.now(), { waitUntil: 'domcontentloaded', timeout: 30000 });
    await waitFor(async () => p2.evaluate(() => !!window.MWC_RUTE && !!document.querySelector('#nav-layanan a[href="/konsultasi"]')), 8000);
    await p2.evaluate(() => { window.__penanda = 'awal'; });
    const nav = await p2.evaluate(() => ({
      sisaHash: Array.from(document.querySelectorAll('a[href^="#"]')).map((a) => a.getAttribute('href'))
    }));
    const routeHash = /^#(?:sejarah|visi|struktur|ranting|banom|program|berita|agenda|galeri|video|layanan|ambulans|majelis|konsultasi|unduh|zis|kontak|profil|daftar)$/;
    rep.cek('tidak ada tautan rute "#" tersisa', nav.sisaHash.every((h) => !routeHash.test(h)), JSON.stringify(nav.sisaHash.slice(0, 20)));

    await p2.evaluate(() => { document.querySelector('#nav-layanan a[href="/konsultasi"]').click(); });
    await waitFor(async () => p2.evaluate(() => location.pathname === '/konsultasi' && !document.getElementById('konsultasi').hidden), 5000);
    const s1 = await p2.evaluate(() => ({
      path: location.pathname, hash: location.hash,
      tampil: !document.getElementById('konsultasi').hidden,
      penanda: window.__penanda
    }));
    rep.cek('klik menu -> /konsultasi', s1.path === '/konsultasi', s1.path);
    rep.cek('tanpa "#" di alamat', s1.hash === '', s1.hash);
    rep.cek('seksi Konsultasi tampil', s1.tampil === true);
    rep.cek('navigasi tanpa muat ulang halaman', s1.penanda === 'awal', s1.penanda);

    await p2.evaluate(() => { document.querySelector('#konsultasi a[href="#ka-online"]').click(); });
    await sleep(350);
    const s2 = await p2.evaluate(() => ({ hash: location.hash, path: location.pathname, tampil: !document.getElementById('konsultasi').hidden }));
    rep.cek('anchor dalam halaman tetap #ka-online', s2.hash === '#ka-online', s2.hash);
    rep.cek('anchor tidak menyembunyikan halaman', s2.tampil === true && s2.path === '/konsultasi', JSON.stringify(s2));

    await p2.goBack();
    await sleep(350);
    const s3 = await p2.evaluate(() => ({ path: location.pathname, konsul: !document.getElementById('konsultasi').hidden }));
    rep.cek('tombol kembali mengembalikan rute', s3.path === '/konsultasi' || s3.path === '/', s3.path);

    await p2.evaluate(() => { document.querySelector('a[href="/berita"]').click(); });
    await waitFor(async () => p2.evaluate(() => location.pathname === '/berita' && !document.getElementById('berita').hidden), 5000);
    const s6 = await p2.evaluate(() => ({ path: location.pathname, tampil: !document.getElementById('berita').hidden }));
    rep.cek('klik Berita -> /berita', s6.path === '/berita' && s6.tampil === true, JSON.stringify(s6));
    rep.cek('tanpa error JS pada navigasi SPA', two.errs.length === 0, two.errs.slice(0, 3).join(' | '));
    await p2.close();

    const direct = await newMockPage(browser, base, {}, { width: 1366, height: 900 });
    await direct.page.goto(base + '/konsultasi?t=' + Date.now(), { waitUntil: 'domcontentloaded', timeout: 30000 });
    await waitFor(async () => direct.page.evaluate(() => !!window.MWC_RUTE && !document.getElementById('konsultasi').hidden), 8000);
    const s4 = await direct.page.evaluate(() => ({ path: location.pathname, tampil: !document.getElementById('konsultasi').hidden, hash: location.hash }));
    rep.cek('muat langsung /konsultasi menampilkan halaman', s4.tampil === true && s4.path === '/konsultasi' && s4.hash === '', JSON.stringify(s4));
    rep.cek('muat langsung tanpa error JS', direct.errs.length === 0, direct.errs.slice(0, 3).join(' | '));
    await direct.page.close();

    const legacy = await newMockPage(browser, base, {}, { width: 1366, height: 900 });
    await legacy.page.goto(base + '/?t=' + Date.now() + '#konsultasi', { waitUntil: 'domcontentloaded', timeout: 30000 });
    await waitFor(async () => legacy.page.evaluate(() => location.pathname === '/konsultasi' && !document.getElementById('konsultasi').hidden), 8000);
    const s5 = await legacy.page.evaluate(() => ({ path: location.pathname, hash: location.hash, tampil: !document.getElementById('konsultasi').hidden }));
    rep.cek('tautan lama "#konsultasi" dirapikan', s5.path === '/konsultasi' && s5.hash === '', JSON.stringify(s5));
    rep.cek('tautan lama tetap membuka halaman', s5.tampil === true);
    rep.cek('tautan lama tanpa error JS', legacy.errs.length === 0, legacy.errs.slice(0, 3).join(' | '));
    await legacy.page.close();
  } finally {
    await browser.close();
    server.close();
  }
  rep.finish('UJI RUTE BERSIH');
})().catch((e) => { console.error('FATAL', e); process.exit(1); });
