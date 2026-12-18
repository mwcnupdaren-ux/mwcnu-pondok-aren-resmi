/* Uji halaman unduh resmi (/unduh): render manifes, tautan APK, salin tautan,
   keadaan gagal + coba lagi, serta pembersihan input manifes. */
const { ROOT, createReporter, startServer, launchBrowser, newMockPage, waitFor, sleep } = require('../helpers.cjs');

const rep = createReporter('HALAMAN UNDUH APK');

const FIXTURE = {
  versionName: '1.0.8',
  versionCode: 9,
  releasedAt: '2026-12-18',
  minAndroid: '8.0',
  downloadUrl: 'https://github.com/mwcnupdaren-ux/mwcnu-pondok-aren-resmi/releases/download/v1.0.8/mwcnu-pondok-aren-v1.0.8.apk',
  sizeBytes: 2541957,
  sha256: '1e90e997551baab3dc9c0d71f507be1839937d64e07ad9b7d555f00ab3ff55d3',
  notes: ['Pemeriksaan pembaruan aplikasi.', 'Halaman unduh resmi APK.']
};

(async () => {
  const { server, base } = await startServer(ROOT);
  const browser = await launchBrowser();
  try {
    /* ---------- manifes valid: konten, tautan, salin, judul ---------- */
    const one = await newMockPage(browser, base, { appVersion: FIXTURE }, { width: 1366, height: 900 });
    const page = one.page;
    await page.goto(base + '/unduh?t=' + Date.now(), { waitUntil: 'domcontentloaded', timeout: 30000 });
    const siap = await waitFor(async () => page.evaluate(() =>
      !!window.MWC_RUTE && !document.getElementById('unduh').hidden && !!document.getElementById('dl-apk')), 8000);
    rep.cek('manifes valid menampilkan kartu unduhan', siap, 'kartu unduhan tidak muncul');
    const data = await page.evaluate(() => {
      const root = document.getElementById('unduh');
      const link = document.getElementById('dl-apk');
      const facts = Array.from(root.querySelectorAll('.dl-facts div')).map((d) => d.textContent.trim());
      return {
        path: location.pathname,
        hash: location.hash,
        title: document.title,
        kontakHidden: document.getElementById('kontak').hidden,
        versi: (root.querySelector('.dl-ver') || {}).textContent || '',
        href: link ? link.getAttribute('href') : '',
        facts,
        hashText: (root.querySelector('.dl-hash') || {}).textContent || '',
        notes: Array.from(root.querySelectorAll('.dl-notes li')).map((li) => li.textContent),
        copyBtn: !!root.querySelector('[data-dl-copy]'),
        refreshBtn: !!root.querySelector('[data-dl-refresh]'),
        styleOk: !!root.querySelector('.dl-grid') && getComputedStyle(root.querySelector('.dl-grid')).display === 'grid'
      };
    });
    rep.cek('rute /unduh membersihkan hash', data.path === '/unduh' && data.hash === '', JSON.stringify({ path: data.path, hash: data.hash }));
    rep.cek('judul halaman /unduh benar', data.title === 'Unduh Aplikasi Android | MWCNU Pondok Aren', data.title);
    rep.cek('seksi lain tersembunyi saat /unduh', data.kontakHidden === true, String(data.kontakHidden));
    rep.cek('versi tampil v1.0.8', data.versi === 'v1.0.8', data.versi);
    rep.cek('metadata build/ukuran/Android tampil', data.facts.join(' | ').indexOf('Build9') > -1 &&
      data.facts.join(' | ').indexOf('2,4 MB') > -1 && data.facts.join(' | ').indexOf('Android 8.0') > -1, data.facts.join(' | '));
    rep.cek('tautan unduh memakai URL manifes HTTPS', data.href === FIXTURE.downloadUrl, data.href);
    rep.cek('SHA-256 tampil utuh', data.hashText === FIXTURE.sha256, data.hashText);
    rep.cek('catatan rilis tampil', data.notes.join('|') === FIXTURE.notes.join('|'), data.notes.join('|'));
    rep.cek('tombol salin & periksa versi tersedia', data.copyBtn === true && data.refreshBtn === true, JSON.stringify(data));
    rep.cek('tata letak grid unduh aktif', data.styleOk === true, String(data.styleOk));

    await page.evaluate(() => {
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: { writeText: function (t) { window.__copied = t; return Promise.resolve(); } }
      });
    });
    await page.evaluate(() => document.querySelector('[data-dl-copy]').click());
    const copied = await waitFor(async () => page.evaluate(() =>
      window.__copied === document.getElementById('dl-apk').getAttribute('href') &&
      /berhasil disalin/i.test((document.getElementById('dl-copy-note') || {}).textContent || '')), 3000);
    rep.cek('tombol salin tautan menyalin URL manifes', copied, await page.evaluate(() => (window.__copied || '') + ' / ' + (document.getElementById('dl-copy-note') || {}).textContent));
    rep.cek('tanpa error JS pada /unduh', one.errs.length === 0, one.errs.slice(0, 3).join(' | '));
    await page.close();

    /* ---------- navigasi SPA dari tautan footer ke /unduh ---------- */
    const two = await newMockPage(browser, base, { appVersion: FIXTURE }, { width: 1366, height: 900 });
    const p2 = two.page;
    await p2.goto(base + '/kontak?t=' + Date.now(), { waitUntil: 'domcontentloaded', timeout: 30000 });
    await waitFor(async () => p2.evaluate(() => !!window.MWC_RUTE && !document.getElementById('kontak').hidden), 8000);
    await p2.evaluate(() => { window.__noReload = 1; document.querySelector('#site-footer a[href="/unduh"]').click(); });
    const navOk = await waitFor(async () => p2.evaluate(() =>
      location.pathname === '/unduh' && location.hash === '' &&
      !document.getElementById('unduh').hidden && !!document.getElementById('dl-apk') &&
      window.__noReload === 1), 8000);
    rep.cek('tautan footer membuka /unduh tanpa muat ulang', navOk, await p2.evaluate(() => location.pathname + ' ' + location.hash));
    rep.cek('tanpa error JS pada navigasi ke /unduh', two.errs.length === 0, two.errs.slice(0, 3).join(' | '));
    await p2.close();

    /* ---------- manifes gagal lalu coba lagi berhasil ---------- */
    let calls = 0;
    const three = await newMockPage(browser, base, {
      appVersion: () => {
        calls++;
        return calls === 1 ? { __status: 500, body: { error: 'down' } } : FIXTURE;
      }
    }, { width: 1366, height: 900 });
    const p3 = three.page;
    await p3.goto(base + '/unduh?t=' + Date.now(), { waitUntil: 'domcontentloaded', timeout: 30000 });
    const errOk = await waitFor(async () => p3.evaluate(() =>
      !!document.querySelector('#unduh .dl-fallback') &&
      /belum dapat dimuat/i.test(document.querySelector('#unduh .dl-fallback').textContent) &&
      !document.getElementById('dl-apk')), 8000);
    rep.cek('manifes gagal menampilkan keadaan ramah (tanpa tautan karangan)', errOk, 'fallback tidak tampil');
    await p3.evaluate(() => document.querySelector('[data-dl-retry]').click());
    const retryOk = await waitFor(async () => p3.evaluate(() =>
      !!document.getElementById('dl-apk') &&
      document.getElementById('dl-apk').getAttribute('href') === 'https://github.com/mwcnupdaren-ux/mwcnu-pondok-aren-resmi/releases/download/v1.0.8/mwcnu-pondok-aren-v1.0.8.apk'), 8000);
    rep.cek('tombol Coba lagi memuat ulang manifes dan berhasil', retryOk && calls >= 2, 'calls=' + calls);
    rep.cek('tanpa error JS pada keadaan gagal/coba lagi', three.errs.length === 0, three.errs.slice(0, 3).join(' | '));
    await p3.close();

    /* ---------- input manifes dibersihkan (escape) ---------- */
    const evil = Object.assign({}, FIXTURE, {
      versionName: '1.0.8 <img src=x onerror=window.__xss=1>',
      notes: ['<img src=x onerror=window.__xss=2>', '<script>window.__xss=3<\/script>']
    });
    const four = await newMockPage(browser, base, { appVersion: evil }, { width: 1366, height: 900 });
    const p4 = four.page;
    await p4.goto(base + '/unduh?t=' + Date.now(), { waitUntil: 'domcontentloaded', timeout: 30000 });
    const safeOk = await waitFor(async () => p4.evaluate(() => !!document.getElementById('dl-apk')), 8000);
    await sleep(250);
    const xss = await p4.evaluate(() => ({
      xss: window.__xss === undefined,
      imgs: document.querySelectorAll('#unduh .dl-notes img, #unduh .dl-ver img').length,
      notes: Array.from(document.querySelectorAll('#unduh .dl-notes li')).map((li) => li.textContent).join('|')
    }));
    rep.cek('manifes berbahaya tidak mengeksekusi HTML/JS', safeOk && xss.xss && xss.imgs === 0, JSON.stringify(xss));
    rep.cek('teks catatan berbahaya tampil sebagai teks biasa', xss.notes.indexOf('<img src=x onerror=window.__xss=2>') > -1, xss.notes);
    rep.cek('tanpa error JS pada manifes berbahaya', four.errs.length === 0, four.errs.slice(0, 3).join(' | '));
    await p4.close();
  } finally {
    await browser.close();
    server.close();
  }
  rep.finish('HALAMAN UNDUH APK');
})().catch((e) => { console.error('FATAL', e); process.exit(1); });
