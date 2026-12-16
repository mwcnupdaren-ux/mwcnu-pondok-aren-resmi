/* Uji tanya jawab publikasi konsultasi:
   - Web: jawaban kaya tersanitasi, label kategori, "Muat lebih banyak",
     detail /konsultasi/<slug>, pencarian.
   - APK (app/www): tampilan tanya jawab + pencarian tetap bekerja.
   Semua respons consultation-public memakai fixture lokal. */
const path = require('path');
const { ROOT, createReporter, startServer, launchBrowser, newMockPage, waitFor, sleep } = require('../helpers.cjs');

const rep = createReporter('TANYA JAWAB PUBLIKASI');

function makeItems() {
  const items = [];
  for (let i = 1; i <= 15; i++) {
    const n = String(i).padStart(2, '0');
    const slug = i === 1 ? 'uji-satu' : i === 2 ? 'uji-dua' : 'uji-' + n;
    const rich = i === 1
      ? '## Hukum zakat\n\n**Wajib** bagi yang mampu.\n\n> Dalil utama tentang zakat.\n\n- Butir pertama\n- Butir kedua\n\n<img src=x onerror="window.__xss=1">'
      : 'Jawaban uji nomor ' + n + ' dengan **penekanan**.';
    items.push({
      slug,
      judul: 'Pertanyaan uji nomor ' + n,
      pertanyaan: 'PERTANYAAN UJI ' + n,
      jawaban: rich,
      published_at: '2026-12-0' + ((i % 9) + 1) + 'T00:00:00Z',
      ...(i === 1 ? { kategori_nama: 'Ibadah' } : {})
    });
  }
  return items;
}
const ITEMS = makeItems();

const MOCK = {
  consultation(payload) {
    if (payload.action === 'detail') {
      const d = ITEMS.find((x) => x.slug === payload.slug);
      return { ok: true, data: d || null };
    }
    if (payload.action === 'list') {
      const limit = payload.limit || 12;
      const offset = payload.offset || 0;
      return { ok: true, data: { items: ITEMS.slice(offset, offset + limit), limit, offset } };
    }
    return { ok: true, data: [] };
  }
};

(async () => {
  const web = await startServer(ROOT);
  const appRoot = path.join(ROOT, 'app', 'www');
  const appSrv = await startServer(appRoot);
  const browser = await launchBrowser();
  try {
    /* ================= WEB ================= */
    const p1 = await newMockPage(browser, web.base, MOCK, { width: 1366, height: 900 });
    await p1.page.goto(web.base + '/konsultasi?t=' + Date.now(), { waitUntil: 'domcontentloaded', timeout: 30000 });
    const loaded = await waitFor(async () => p1.page.evaluate(() => document.querySelectorAll('#ka-list details.qa').length === 12 && /PERTANYAAN UJI 01/.test(document.getElementById('ka-list').textContent || '')), 10000);
    rep.cek('web: halaman pertama memuat 12 tanya jawab', loaded, await p1.page.evaluate(() => document.querySelectorAll('#ka-list details.qa').length + ' item'));

    const w1 = await p1.page.evaluate(() => {
      const list = document.getElementById('ka-list');
      const first = list.querySelector('details.qa');
      const second = list.querySelectorAll('details.qa')[1];
      return {
        teks: list.textContent || '',
        h3: first ? (first.querySelector('.qa-b h3') || {}).textContent || '' : '',
        strong: first ? (first.querySelector('.qa-b strong') || {}).textContent || '' : '',
        blockquote: first ? !!first.querySelector('.qa-b blockquote') : false,
        li: first ? first.querySelectorAll('.qa-b li').length : 0,
        imgX: first ? !!first.querySelector('.qa-b img[src="x"]') : false,
        xss: window.__xss,
        kat1: first ? (first.querySelector('.qa-m span') || {}).textContent || '' : '',
        kat2: second ? (second.querySelector('.qa-m span') || {}).textContent || '' : '',
        link: first ? (first.querySelector('a.qa-link') || {}).getAttribute('href') : null,
        more: !!list.querySelector('[data-ka-more]'),
        moreText: (list.querySelector('[data-ka-more]') || {}).textContent || '',
        opsiKat: Array.from(document.getElementById('ka-fk').options).map((o) => o.value),
        n: (document.getElementById('ka-n') || {}).textContent || ''
      };
    });
    rep.cek('web: jawaban kaya dirender (h3, strong, blockquote, daftar)', w1.h3 === 'Hukum zakat' && w1.strong === 'Wajib' && w1.blockquote && w1.li === 2, JSON.stringify(w1).slice(0, 260));
    rep.cek('web: markdown mentah tidak tampil & HTML berbahaya tidak tereksekusi', w1.teks.indexOf('**Wajib**') === -1 && w1.teks.indexOf('## Hukum') === -1 && !w1.imgX && w1.xss === undefined, JSON.stringify({ imgX: w1.imgX, xss: w1.xss }));
    rep.cek('web: kategori asli dipakai bila tersedia, fallback "Konsultasi"', w1.kat1 === 'Ibadah' && w1.kat2 === 'Konsultasi' && w1.opsiKat.indexOf('Ibadah') > -1 && w1.opsiKat.indexOf('Konsultasi') > -1, JSON.stringify(w1.opsiKat));
    rep.cek('web: tautan detail permanen tersedia untuk tiap publikasi', w1.link === '/konsultasi/uji-satu', w1.link);
    rep.cek('web: tombol "Muat lebih banyak" tampil setelah halaman pertama', w1.more && w1.moreText === 'Muat lebih banyak', w1.moreText);

    /* Muat lebih banyak */
    await p1.page.evaluate(() => { document.querySelector('#ka-list [data-ka-more]').click(); });
    const moreOk = await waitFor(async () => p1.page.evaluate(() => document.querySelectorAll('#ka-list details.qa').length === 15 && !document.querySelector('#ka-list [data-ka-more]')), 10000);
    const w2 = await p1.page.evaluate(() => ({ jumlah: document.querySelectorAll('#ka-list details.qa').length, teks: document.getElementById('ka-list').textContent || '' }));
    rep.cek('web: "Muat lebih banyak" menambah halaman kedua sampai habis', moreOk && w2.jumlah === 15 && /PERTANYAAN UJI 15/.test(w2.teks), JSON.stringify({ jumlah: w2.jumlah, moreOk }));

    /* Pencarian */
    const w3 = await p1.page.evaluate(() => {
      const f = document.getElementById('ka-q2');
      f.value = 'zzz-tidak-ada';
      f.dispatchEvent(new Event('input', { bubbles: true }));
      const t = document.getElementById('ka-list').textContent || '';
      f.value = '';
      f.dispatchEvent(new Event('input', { bubbles: true }));
      return t;
    });
    rep.cek('web: pencarian menyaring hasil', /Tidak ada tanya jawab yang cocok/.test(w3), w3.slice(0, 100));

    /* Detail /konsultasi/<slug> dari daftar */
    await p1.page.evaluate(() => { document.querySelector('#ka-list a.qa-link[href="/konsultasi/uji-satu"]').click(); });
    const detailOk = await waitFor(async () => p1.page.evaluate(() => {
      const q = document.querySelector('#ka-detail .ka-det-q');
      const canon = document.querySelector('link[rel="canonical"]');
      return location.pathname === '/konsultasi/uji-satu' && location.hash === '' &&
        document.getElementById('konsultasi').classList.contains('mode-detail') &&
        !!q && /PERTANYAAN UJI 01/.test(q.textContent || '') &&
        /Zakat fitrah|PERTANYAAN UJI 01/.test(document.title) &&
        !!canon && /\/konsultasi\/uji-satu$/.test(canon.getAttribute('href') || '');
    }), 10000);
    const d1 = await p1.page.evaluate(() => {
      const detail = document.getElementById('ka-detail');
      const list = document.getElementById('ka-list');
      return {
        path: location.pathname, hash: location.hash,
        judul: document.title,
        kanon: (document.querySelector('link[rel="canonical"]') || {}).getAttribute('href'),
        detailTeks: detail.textContent || '',
        strong: !!detail.querySelector('.qa-b strong'),
        blockquote: !!detail.querySelector('.qa-b blockquote'),
        back: !!detail.querySelector('a[href="/konsultasi"]'),
        listDisplay: getComputedStyle(list).display,
        detailHidden: detail.hidden,
        detailPadding: getComputedStyle(detail.querySelector('.qa-b')).paddingLeft
      };
    });
    rep.cek('web: detail /konsultasi/<slug> tampil dengan jawaban kaya & metadata', detailOk && d1.strong && d1.blockquote && d1.back, JSON.stringify(d1).slice(0, 300));
    rep.cek('web: mode detail menyembunyikan daftar/form dan merapikan padding jawaban', d1.listDisplay === 'none' && d1.detailHidden === false && parseFloat(d1.detailPadding || '1') === 0, JSON.stringify({ listDisplay: d1.listDisplay, padding: d1.detailPadding }));

    await p1.page.evaluate(() => { document.querySelector('#ka-detail a[href="/konsultasi"]').click(); });
    const backOk = await waitFor(async () => p1.page.evaluate(() => location.pathname === '/konsultasi' && !document.getElementById('konsultasi').classList.contains('mode-detail') && document.getElementById('ka-detail').hidden && document.querySelectorAll('#ka-list details.qa').length === 15), 10000);
    rep.cek('web: kembali ke /konsultasi memulihkan daftar', backOk, await p1.page.evaluate(() => location.pathname + ' detailHidden=' + document.getElementById('ka-detail').hidden));
    rep.cek('web: tanpa error JS pada alur daftar-detail', p1.errs.length === 0, p1.errs.slice(0, 3).join(' | '));
    await p1.page.close();

    /* Muat langsung detail & detail tidak ditemukan */
    const p2 = await newMockPage(browser, web.base, MOCK, { width: 1366, height: 900 });
    await p2.page.goto(web.base + '/konsultasi/uji-dua?t=' + Date.now(), { waitUntil: 'domcontentloaded', timeout: 30000 });
    const deepOk = await waitFor(async () => p2.page.evaluate(() => location.pathname === '/konsultasi/uji-dua' && !document.getElementById('konsultasi').hidden && document.getElementById('konsultasi').classList.contains('mode-detail') && /PERTANYAAN UJI 02/.test((document.querySelector('#ka-detail .ka-det-q') || {}).textContent || '')), 10000);
    rep.cek('web: muat langsung /konsultasi/uji-dua menampilkan detail', deepOk, await p2.page.evaluate(() => location.pathname));
    rep.cek('web: muat langsung detail tanpa error JS', p2.errs.length === 0, p2.errs.slice(0, 3).join(' | '));
    await p2.page.close();

    const p3 = await newMockPage(browser, web.base, MOCK, { width: 1366, height: 900 });
    await p3.page.goto(web.base + '/konsultasi/tidak-ada?t=' + Date.now(), { waitUntil: 'domcontentloaded', timeout: 30000 });
    const missOk = await waitFor(async () => p3.page.evaluate(() => /tidak ditemukan atau belum dipublikasikan/i.test((document.getElementById('ka-detail') || {}).textContent || '')), 10000);
    rep.cek('web: slug tidak dikenal menampilkan pesan tidak ditemukan', missOk, await p3.page.evaluate(() => (document.getElementById('ka-detail') || {}).textContent || ''));
    rep.cek('web: detail tidak ditemukan tanpa error JS', p3.errs.length === 0, p3.errs.slice(0, 3).join(' | '));
    await p3.page.close();

    /* ================= APK (app/www) ================= */
    const a1 = await newMockPage(browser, appSrv.base, MOCK, { width: 412, height: 900 });
    await a1.page.goto(appSrv.base + '/?t=' + Date.now() + '#/tanya', { waitUntil: 'domcontentloaded', timeout: 30000 });
    const apkOk = await waitFor(async () => a1.page.evaluate(() => {
      const list = document.getElementById('qa-list');
      return !!list && /PERTANYAAN UJI 01/.test(list.textContent || '') && /Jawaban uji nomor 15/.test(list.textContent || '');
    }), 10000);
    const apk1 = await a1.page.evaluate(() => {
      const list = document.getElementById('qa-list');
      return {
        ada: !!list,
        teks: list ? (list.textContent || '').slice(0, 160) : document.body.textContent.slice(0, 160),
        jumlah: list ? list.querySelectorAll('details.qa').length : -1,
        strong: list ? !!(list.querySelector('details.qa strong') || list.querySelector('details.qa b')) : false
      };
    });
    rep.cek('apk: layar tanya jawab terbuka dan memuat publikasi', apkOk && apk1.ada && apk1.jumlah >= 15, JSON.stringify(apk1).slice(0, 220));
    rep.cek('apk: jawaban kaya dirender', apk1.strong, JSON.stringify(apk1));
    await a1.page.evaluate(() => {
      const f = document.getElementById('qa-q');
      if (!f) return;
      f.value = 'zzz-tidak-ada';
      f.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await sleep(500);
    const apk2 = await a1.page.evaluate(() => (document.getElementById('qa-list') || {}).textContent || '');
    rep.cek('apk: pencarian menyaring hasil', /Belum ada yang cocok|Tidak ada/.test(apk2), apk2.slice(0, 100));
    rep.cek('apk: tanpa error JS', a1.errs.length === 0, a1.errs.slice(0, 3).join(' | '));
    await a1.page.close();
  } finally {
    await browser.close();
    web.server.close();
    appSrv.server.close();
  }
  rep.finish('UJI TANYA JAWAB');
})().catch((e) => { console.error('FATAL', e); process.exit(1); });
