/* Uji PWA lokal: manifest, pendaftaran service worker, isi cache shell,
   pengecualian admin/API/eksternal, serta fallback luring (reload dan
   navigasi ke rute yang belum tersimpan). */
const { ROOT, createReporter, startServer, launchBrowser, newMockPage, waitFor, sleep } = require('../helpers.cjs');

const rep = createReporter('PWA & MODE LURING');

(async () => {
  const { server, base } = await startServer(ROOT);
  const browser = await launchBrowser();
  let serverClosed = false;
  const stopServer = () => new Promise((resolve) => {
    if (serverClosed) return resolve();
    serverClosed = true;
    try { server.close(() => resolve()); } catch (e) { resolve(); }
    try { if (typeof server.closeAllConnections === 'function') server.closeAllConnections(); } catch (e) {}
    setTimeout(resolve, 1500);
  });
  try {
    const one = await newMockPage(browser, base, {}, { width: 1366, height: 900 });
    const page = one.page;
    await page.goto(base + '/?t=' + Date.now(), { waitUntil: 'domcontentloaded', timeout: 30000 });
    const appOk = await waitFor(async () => page.evaluate(() => !!window.MWC_RUTE), 8000);
    rep.cek('aplikasi termuat normal', appOk, 'MWC_RUTE tidak siap');

    /* ---------- manifest ---------- */
    const mf = await page.evaluate(async () => {
      const link = document.querySelector('link[rel="manifest"]');
      if (!link) return { ok: false };
      const r = await fetch(link.getAttribute('href'), { cache: 'no-store' });
      const j = await r.json();
      return { ok: true, status: r.status, ct: r.headers.get('content-type') || '', j };
    });
    rep.cek('manifest tertaut dan dapat diambil', mf.ok && mf.status === 200 && /manifest\+json/.test(mf.ct), JSON.stringify({ ok: mf.ok, status: mf.status, ct: mf.ct }));
    rep.cek('manifest memuat nama, warna, dan ikon', !!mf.j && /MWCNU Pondok Aren/.test(mf.j.short_name || '') &&
      mf.j.display === 'standalone' && mf.j.start_url === '/' && mf.j.scope === '/' &&
      Array.isArray(mf.j.icons) && mf.j.icons.some((i) => i.sizes === '192x192') && mf.j.icons.some((i) => i.sizes === '512x512'), JSON.stringify(mf.j && { short_name: mf.j.short_name, display: mf.j.display, icons: mf.j.icons }));

    /* ---------- service worker ---------- */
    const ready = await waitFor(async () => page.evaluate(async () => {
      if (!('serviceWorker' in navigator)) return false;
      const r = await navigator.serviceWorker.ready;
      return !!(r && r.active && r.active.state === 'activated');
    }), 15000);
    rep.cek('service worker aktif', ready, 'ready timeout');
    const reg = await page.evaluate(async () => {
      const r = await navigator.serviceWorker.getRegistration('/');
      return r ? { scope: r.scope, script: r.active && r.active.scriptURL, state: r.active && r.active.state } : null;
    });
    rep.cek('service worker ber-scope root di /sw.js', !!reg && reg.scope === base + '/' && reg.script === base + '/sw.js' && reg.state === 'activated', JSON.stringify(reg));

    const controlled = await waitFor(async () => page.evaluate(() => !!navigator.serviceWorker.controller), 8000);
    rep.cek('halaman dikendalikan service worker', controlled, 'controller tidak aktif');
    await page.reload({ waitUntil: 'domcontentloaded', timeout: 30000 });
    await waitFor(async () => page.evaluate(() => !!window.MWC_RUTE), 8000);

    /* ---------- isi cache shell ---------- */
    await sleep(400);
    const cached = await page.evaluate(async () => {
      const names = await caches.keys();
      const list = [];
      for (const n of names) {
        const c = await caches.open(n);
        for (const req of await c.keys()) list.push(req.url);
      }
      return { names, list };
    });
    const rels = cached.list.map((u) => { try { const x = new URL(u); return x.origin === base ? x.pathname + x.search : u; } catch (e) { return u; } });
    const has = (re) => rels.some((u) => re.test(u));
    rep.cek('shell HTML dan halaman luring tersimpan', has(/^\/$/) && has(/^\/offline\.html$/), JSON.stringify(rels.slice(0, 30)));
    rep.cek('aset berversi (CSS, content.js, app.js) tersimpan', has(/^\/css\/style\.css\?v=[a-f0-9]+$/) && has(/^\/js\/content\.js\?v=[a-f0-9]+$/) && has(/^\/js\/app\.js\?v=[a-f0-9]+$/), JSON.stringify(rels.filter((u) => /^\/js\/|^\/css\//.test(u))));
    rep.cek('ikon PWA dan manifest tersimpan', has(/^\/manifest\.webmanifest$/) && has(/^\/assets\/img\/icon-192\.png$/) && has(/^\/assets\/img\/icon-512\.png$/), JSON.stringify(rels));
    rep.cek('cache hanya berisi origin situs', cached.list.every((u) => u.indexOf(base + '/') === 0), JSON.stringify(cached.list.filter((u) => u.indexOf(base + '/') !== 0)));

    /* ---------- admin & API tidak pernah di-cache ---------- */
    await page.evaluate(async () => {
      try { await fetch('/api/__pwa_probe', { cache: 'no-store' }); } catch (e) {}
      try { await fetch('/admin/__pwa_probe', { cache: 'no-store' }); } catch (e) {}
      try { await fetch('/verifikasi', { cache: 'no-store' }); } catch (e) {}
    });
    await sleep(300);
    const afterProbe = await page.evaluate(async () => {
      const names = await caches.keys();
      const list = [];
      for (const n of names) {
        const c = await caches.open(n);
        for (const req of await c.keys()) list.push(req.url);
      }
      return list;
    });
    const leaked = afterProbe.filter((u) => /\/(?:api|admin|verifikasi)(?:\/|$)/.test(u));
    rep.cek('/api, /admin, /verifikasi tidak masuk cache', leaked.length === 0, JSON.stringify(leaked));

    /* ---------- luring: hentikan server agar fetch SW benar-benar gagal ---------- */
    await stopServer();
    await sleep(200);
    await page.setOfflineMode(true);
    let reloadOk = true, reloadErr = '';
    try {
      await page.reload({ waitUntil: 'domcontentloaded', timeout: 15000 });
    } catch (e) { reloadOk = false; reloadErr = e.message; }
    rep.cek('reload luring dilayani shell dari cache', reloadOk, reloadErr);
    const appOffline = await waitFor(async () => page.evaluate(() => !!window.MWC_RUTE), 8000);
    const offHome = await page.evaluate(() => ({
      title: document.title,
      skip: !!document.querySelector('.skip-link'),
      nav: !!document.querySelector('#nv a[href="/berita"]'),
      sections: document.querySelectorAll('main section').length,
      live: !!document.getElementById('route-live')
    }));
    rep.cek('shell luring utuh (judul, skip-link, navigasi, konten)', appOffline && /MWCNU Pondok Aren/.test(offHome.title) && offHome.skip && offHome.nav && offHome.live && offHome.sections > 20, JSON.stringify(offHome));

    let gotoOk = true, gotoErr = '';
    try {
      await page.goto(base + '/sejarah?offline=1', { waitUntil: 'domcontentloaded', timeout: 15000 });
    } catch (e) { gotoOk = false; gotoErr = e.message; }
    rep.cek('navigasi luring ke rute belum tersimpan tetap dilayani', gotoOk, gotoErr);
    const offPage = await page.evaluate(() => ({
      title: document.title,
      h1: document.querySelector('h1') && document.querySelector('h1').textContent,
      back: !!document.querySelector('a[href="/"]'),
      tag: document.querySelector('.tag') && document.querySelector('.tag').textContent
    }));
    rep.cek('halaman luring ringan tampil dengan tautan beranda', /Sedang Luring/.test(offPage.title) && /tidak terhubung internet/i.test(offPage.h1 || '') && offPage.back, JSON.stringify(offPage));

    rep.cek('tanpa error JS selama uji PWA', one.errs.length === 0, one.errs.slice(0, 4).join(' | '));
    await page.setOfflineMode(false).catch(() => {});
    await page.close();
  } finally {
    await stopServer();
    await browser.close();
  }
  rep.finish('PWA & MODE LURING');
})().catch((e) => { console.error('FATAL', e); process.exit(1); });
