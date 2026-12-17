/* Uji aksesibilitas navigasi SPA:
   skip-link, aria-current, judul per rute, fokus heading, live region,
   anchor dalam halaman, dan pelestarian judul artikel. */
const { ROOT, createReporter, startServer, launchBrowser, newMockPage, waitFor, sleep } = require('../helpers.cjs');

const rep = createReporter('AKSESIBILITAS NAVIGASI SPA');

(async () => {
  const { server, base } = await startServer(ROOT);
  const browser = await launchBrowser();
  try {
    const one = await newMockPage(browser, base, {}, { width: 1366, height: 900 });
    const page = one.page;
    await page.goto(base + '/?t=' + Date.now(), { waitUntil: 'domcontentloaded', timeout: 30000 });
    await waitFor(async () => page.evaluate(() => !!window.MWC_RUTE && !!document.querySelector('#nv a[href="/berita"]')), 8000);

    const initCur = await page.evaluate(() => {
      const a = document.querySelector('#nv a[aria-current="page"]');
      return a ? a.getAttribute('href') : null;
    });
    rep.cek('Beranda ditandai aria-current saat awal', initCur === '/', String(initCur));

    /* ---------- skip-link ---------- */
    await page.evaluate(() => { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); });
    await page.keyboard.press('Tab');
    const first = await page.evaluate(() => {
      const a = document.activeElement;
      return { tag: a && a.tagName, cls: (a && a.className) || '', text: (a && a.textContent || '').trim() };
    });
    rep.cek('Tab pertama mengarah ke skip-link', /\bskip-link\b/.test(first.cls), JSON.stringify(first));
    await sleep(260);
    const sf = await page.evaluate(() => {
      const a = document.querySelector('.skip-link');
      const r = a.getBoundingClientRect();
      const cs = getComputedStyle(a);
      return { top: Math.round(r.top), visible: r.width > 0 && r.height > 0 && r.bottom > 0, transform: cs.transform };
    });
    rep.cek('skip-link terlihat saat difokuskan', sf.visible && (sf.transform === 'none' || /^matrix\(1, 0, 0, 1,/.test(sf.transform)), JSON.stringify(sf));
    await page.keyboard.press('Enter');
    await sleep(180);
    const afterSkip = await page.evaluate(() => ({
      id: document.activeElement && document.activeElement.id,
      hash: location.hash,
      path: location.pathname
    }));
    rep.cek('aktivasi skip-link memindahkan fokus ke <main>', afterSkip.id === 'top', JSON.stringify(afterSkip));
    rep.cek('skip-link tidak mengubah rute atau hash', afterSkip.hash === '' && afterSkip.path === '/', JSON.stringify(afterSkip));

    async function klik(sel) {
      await page.evaluate((s) => { const a = document.querySelector(s); if (a) a.click(); }, sel);
    }
    async function tungguRute(path, view) {
      return waitFor(async () => page.evaluate((p, v) => {
        if (location.pathname !== p) return false;
        const el = v ? document.getElementById(v) : null;
        return v ? !!el && !el.hidden : true;
      }, path, view), 7000);
    }
    async function status(oldTitle) {
      return page.evaluate(() => {
        const cur = [].slice.call(document.querySelectorAll('#nv a[aria-current="page"]')).map((a) => a.getAttribute('href'));
        const a = document.activeElement;
        const live = document.getElementById('route-live');
        return {
          title: document.title,
          cur,
          activeTag: a && a.tagName,
          activeId: a && a.id,
          activeIn: a && a.closest ? (a.closest('section') && a.closest('section').id) || '' : '',
          activeText: (a && a.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 60),
          live: live ? live.textContent : ''
        };
      });
    }

    /* ---------- /berita ---------- */
    await klik('#nv a[href="/berita"]');
    await tungguRute('/berita', 'berita');
    await waitFor(async () => page.evaluate(() => /Berita/.test(document.getElementById('route-live').textContent)), 4000);
    const rBerita = await status();
    rep.cek('judul /berita sesuai rute', rBerita.title === 'Berita & Kabar | MWCNU Pondok Aren', rBerita.title);
    rep.cek('aria-current hanya pada tautan Berita', JSON.stringify(rBerita.cur) === JSON.stringify(['/berita']), JSON.stringify(rBerita.cur));
    rep.cek('fokus pindah ke heading #berita', rBerita.activeTag === 'H1' && rBerita.activeIn === 'berita', JSON.stringify({ tag: rBerita.activeTag, in: rBerita.activeIn, text: rBerita.activeText }));
    rep.cek('live region mengumumkan halaman Berita', /Halaman Berita & Kabar ditampilkan\./.test(rBerita.live), rBerita.live);

    /* ---------- /visi-misi ---------- */
    await klik('#nav-profil a[href="/visi-misi"]');
    await tungguRute('/visi-misi', 'visi');
    await waitFor(async () => page.evaluate(() => /Visi/.test(document.getElementById('route-live').textContent)), 4000);
    const rVisi = await status();
    rep.cek('judul /visi-misi sesuai rute', rVisi.title === 'Visi & Misi | MWCNU Pondok Aren', rVisi.title);
    rep.cek('aria-current pada tautan Visi & Misi', JSON.stringify(rVisi.cur) === JSON.stringify(['/visi-misi']), JSON.stringify(rVisi.cur));
    rep.cek('fokus pindah ke heading #visi', /^H[1-3]$/.test(rVisi.activeTag) && rVisi.activeIn === 'visi', JSON.stringify({ tag: rVisi.activeTag, in: rVisi.activeIn, text: rVisi.activeText }));

    /* ---------- /program ---------- */
    await klik('#nav-org a[href="/program"]');
    await tungguRute('/program', 'program');
    await waitFor(async () => page.evaluate(() => /Program/.test(document.getElementById('route-live').textContent)), 4000);
    const rProg = await status();
    rep.cek('judul /program sesuai rute', rProg.title === 'Program Khidmat | MWCNU Pondok Aren', rProg.title);
    rep.cek('aria-current pada tautan Program', JSON.stringify(rProg.cur) === JSON.stringify(['/program']), JSON.stringify(rProg.cur));
    rep.cek('fokus pindah ke judul Program', rProg.activeId === 'program-title', JSON.stringify({ tag: rProg.activeTag, id: rProg.activeId, text: rProg.activeText }));

    /* ---------- /video ---------- */
    await klik('#nav-info a[href="/video"]');
    await tungguRute('/video', 'galeri');
    await waitFor(async () => page.evaluate(() => /TVNU/.test(document.getElementById('route-live').textContent)), 4000);
    const rVid = await status();
    rep.cek('judul /video sesuai rute', rVid.title === 'TVNU Pondok Aren | MWCNU Pondok Aren', rVid.title);
    rep.cek('aria-current hanya pada tautan /video', JSON.stringify(rVid.cur) === JSON.stringify(['/video']), JSON.stringify(rVid.cur));
    rep.cek('fokus pindah ke heading #galeri (mode video)', /^H[1-3]$/.test(rVid.activeTag) && rVid.activeIn === 'galeri', JSON.stringify({ tag: rVid.activeTag, in: rVid.activeIn }));

    /* ---------- /kontak (jalur early-return) ---------- */
    await klik('#nav-layanan a[href="/kontak"]');
    await tungguRute('/kontak', 'kontak');
    await waitFor(async () => page.evaluate(() => /Kontak/.test(document.getElementById('route-live').textContent)), 4000);
    const rKontak = await status();
    rep.cek('judul /kontak sesuai rute', rKontak.title === 'Kontak & Sekretariat | MWCNU Pondok Aren', rKontak.title);
    rep.cek('aria-current pada tautan Kontak', JSON.stringify(rKontak.cur) === JSON.stringify(['/kontak']), JSON.stringify(rKontak.cur));
    rep.cek('fokus pindah ke heading #kontak', /^H[1-3]$/.test(rKontak.activeTag) && rKontak.activeIn === 'kontak', JSON.stringify({ tag: rKontak.activeTag, in: rKontak.activeIn }));

    /* ---------- /konsultasi#ka-online ---------- */
    await page.evaluate(() => { window.MWC_RUTE.goto('/konsultasi#ka-online'); });
    await tungguRute('/konsultasi', 'konsultasi');
    await sleep(220);
    const rAnchor = await page.evaluate(() => {
      const a = document.activeElement;
      const cur = [].slice.call(document.querySelectorAll('#nv a[aria-current="page"]')).map((x) => x.getAttribute('href'));
      return {
        path: location.pathname,
        hash: location.hash,
        tag: a && a.tagName,
        text: (a && a.textContent || '').replace(/\s+/g, ' ').trim(),
        cur
      };
    });
    rep.cek('judul /konsultasi sesuai rute', (await page.title()) === 'Konsultasi Agama & Tanya Jawab | MWCNU Pondok Aren', await page.title());
    rep.cek('anchor /konsultasi#ka-online mempertahankan hash & rute', rAnchor.path === '/konsultasi' && rAnchor.hash === '#ka-online', JSON.stringify(rAnchor));
    rep.cek('fokus pindah ke konten anchor #ka-online', rAnchor.tag === 'H3' && /Konsultasi online/.test(rAnchor.text), JSON.stringify({ tag: rAnchor.tag, text: rAnchor.text }));
    rep.cek('aria-current pada tautan Konsultasi', JSON.stringify(rAnchor.cur) === JSON.stringify(['/konsultasi']), JSON.stringify(rAnchor.cur));

    /* ---------- detail artikel: judul tidak ditimpa, kembali ke daftar ---------- */
    await klik('#nv a[href="/berita"]');
    await tungguRute('/berita', 'berita');
    await waitFor(async () => page.evaluate(() => !!document.querySelector('#newsGrid a[href^="/berita/"]') || !!document.querySelector('#berita a[href^="/berita/"]')), 7000);
    const art = await page.evaluate(() => {
      const a = document.querySelector('#newsGrid a[href^="/berita/"]') || document.querySelector('#berita a[href^="/berita/"]');
      if (!a) return null;
      const href = a.getAttribute('href');
      a.click();
      return href;
    });
    if (art) {
      const okArt = await waitFor(async () => page.evaluate((h) => location.pathname === h && !document.getElementById('baca').hidden, art), 7000);
      await sleep(160);
      const rArt = await page.evaluate(() => {
        const h1 = document.querySelector('#baca h1.at');
        const a = document.activeElement;
        return {
          title: document.title,
          h1: h1 ? h1.textContent.trim() : '',
          tag: a && a.tagName,
          cls: (a && a.className) || '',
          cur: [].slice.call(document.querySelectorAll('#nv a[aria-current="page"]')).map((x) => x.getAttribute('href'))
        };
      });
      rep.cek('klik artikel membuka detail ' + art, okArt, await page.evaluate(() => location.pathname));
      rep.cek('judul artikel tidak ditimpa judul rute', !!rArt.h1 && rArt.title.indexOf(rArt.h1 + ' | MWCNU Pondok Aren') === 0, JSON.stringify({ title: rArt.title, h1: rArt.h1 }));
      rep.cek('fokus pindah ke judul artikel detail', rArt.tag === 'H1' && /\bat\b/.test(rArt.cls), JSON.stringify({ tag: rArt.tag, cls: rArt.cls }));
      rep.cek('aria-current berita tetap pada artikel', JSON.stringify(rArt.cur) === JSON.stringify(['/berita']), JSON.stringify(rArt.cur));

      await page.goBack();
      await tungguRute('/berita', 'berita');
      await waitFor(async () => page.evaluate(() => /Berita/.test(document.getElementById('route-live').textContent)), 4000);
      const rBack = await status();
      rep.cek('kembali ke daftar memulihkan judul berita', rBack.title === 'Berita & Kabar | MWCNU Pondok Aren', rBack.title);
      rep.cek('kembali ke daftar memindahkan fokus ke heading', rBack.activeTag === 'H1' && rBack.activeIn === 'berita', JSON.stringify({ tag: rBack.activeTag, in: rBack.activeIn }));
    } else {
      rep.cek('klik artikel untuk uji aksesibilitas', false, 'tautan artikel tidak ditemukan');
    }

    /* ---------- hash #top tidak mengubah rute ---------- */
    await page.goto(base + '/berita?t=' + Date.now() + '#top', { waitUntil: 'domcontentloaded', timeout: 30000 });
    await waitFor(async () => page.evaluate(() => !!window.MWC_RUTE && !document.getElementById('berita').hidden), 8000);
    const rTop = await page.evaluate(() => ({ path: location.pathname, hash: location.hash, title: document.title, hidden: document.getElementById('berita').hidden }));
    rep.cek('#top dibersihkan tanpa mengubah halaman', rTop.path === '/berita' && rTop.hash === '' && rTop.hidden === false, JSON.stringify(rTop));

    rep.cek('tanpa error JS pada uji aksesibilitas', one.errs.length === 0, one.errs.slice(0, 3).join(' | '));
    await page.close();
  } finally {
    await browser.close();
    server.close();
  }
  rep.finish('UJI AKSESIBILITAS NAVIGASI SPA');
})().catch((e) => { console.error('FATAL', e); process.exit(1); });
