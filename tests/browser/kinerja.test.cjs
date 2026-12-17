/* Uji perilaku optimasi kinerja:
   - galeri berat & QRIS tidak dimuat saat beranda dibuka;
   - QRIS dimuat saat area pembayaran ZIS terlihat;
   - pratinjau kartu anggota baru digambar saat /daftar dibuka;
   - galeri dirender saat /galeri dibuka (termasuk tautan langsung). */
const { ROOT, createReporter, startServer, launchBrowser, newMockPage, waitFor, sleep } = require('../helpers.cjs');

const rep = createReporter('KINERJA BERANDA');

const kegiatan = [1, 2, 3, 4, 5].map((i) => ({
  type: 'kegiatan',
  data: { judul: 'Kegiatan Uji ' + i, lokasi: 'Pondok Aren', tanggal: '1 Januari 2026', foto: '/assets/img/favicon.png?keg' + i }
}));

const mock = {
  content_items: [
    ...kegiatan,
    { type: 'galeri', data: { judul: 'Foto Uji Galeri', foto: '/assets/img/favicon.png?galeri', kegiatan: 'Uji' } }
  ],
  site_settings: [
    { key: 'pay', value: { banks: [{ bank: 'Bank Uji', norek: '1234567890', an: 'MWCNU Pondok Aren' }], qris: '/assets/img/favicon.png?qris' } },
    { key: 'kartu', value: { pejabat: [{ j: 'Rois Syuriyah', n: 'Uji Satu', ttd: '' }, { j: 'Ketua Tanfidziyah', n: 'Uji Dua', ttd: '' }], stempel: '/assets/img/favicon.png?stempel' } }
  ]
};

(async () => {
  const { server, base } = await startServer(ROOT);
  const browser = await launchBrowser();
  try {
    const { page, errs } = await newMockPage(browser, base, mock, { width: 390, height: 844, isMobile: true, hasTouch: true });
    const hit = async (key) => page.evaluate((k) => performance.getEntriesByType('resource').some((e) => e.name.indexOf('/assets/img/favicon.png?' + k) > -1), key);

    await page.goto(base + '/', { waitUntil: 'domcontentloaded', timeout: 30000 });
    await waitFor(async () => page.evaluate(() => !!window.MWC_RUTE && !!window.MWC_KARTU), 10000);
    await sleep(400);

    const home = await page.evaluate(() => ({
      cards: document.querySelectorAll('#gal button').length,
      tabs: document.querySelectorAll('#gtabs button').length,
      qr: !!document.querySelector('#pay-box .qr'),
      rute: !!window.MWC_RUTE
    }));
    rep.cek('beranda termuat normal', home.rute, JSON.stringify(home));
    rep.cek('galeri belum dirender di beranda', home.cards === 0 && home.tabs === 0, JSON.stringify(home));
    const homeQris = await hit('qris'), homeStempel = await hit('stempel');
    rep.cek('QRIS belum dimuat di beranda', !home.qr && !homeQris, JSON.stringify({ qr: home.qr, hit: homeQris }));
    rep.cek('stempel kartu belum dimuat di beranda', !homeStempel, String(homeStempel));

    /* /zis: QRIS baru dimuat setelah area pembayaran terlihat */
    await page.evaluate(() => window.MWC_RUTE.goto('/zis'));
    await waitFor(async () => page.evaluate(() => location.pathname === '/zis' && !document.getElementById('zis').hidden), 4000);
    await sleep(350);
    const beforeScroll = await page.evaluate(() => ({ qr: !!document.querySelector('#pay-box .qr'), y: Math.round(document.getElementById('pay-box').getBoundingClientRect().top) }));
    const beforeHit = await hit('qris');
    rep.cek('QRIS belum dimuat sebelum area pembayaran terlihat', !beforeScroll.qr && !beforeHit, JSON.stringify({ beforeScroll, beforeHit }));
    await page.evaluate(() => document.getElementById('pay-box').scrollIntoView({ block: 'center' }));
    const qrOk = await waitFor(async () => page.evaluate(() => {
      const im = document.querySelector('#pay-box .qr img');
      return !!(im && im.complete && im.naturalWidth > 0);
    }), 6000);
    const afterHit = await hit('qris');
    rep.cek('QRIS dimuat setelah area pembayaran terlihat', qrOk && afterHit, JSON.stringify({ qrOk, afterHit }));

    /* /galeri: grid dan tab dirender saat rute dibuka */
    await page.evaluate(() => window.MWC_RUTE.goto('/galeri'));
    const galOk = await waitFor(async () => page.evaluate(() => location.pathname === '/galeri' && !document.getElementById('galeri').hidden && document.querySelectorAll('#gal button').length > 0 && document.querySelectorAll('#gtabs button').length >= 3), 4000);
    rep.cek('/galeri merender grid dan tab', galOk, JSON.stringify(await page.evaluate(() => ({ path: location.pathname, cards: document.querySelectorAll('#gal button').length, tabs: document.querySelectorAll('#gtabs button').length }))));

    /* /daftar: kanvas kartu baru digambar saat rute dibuka */
    await page.evaluate(() => window.MWC_RUTE.goto('/daftar'));
    const dafOk = await waitFor(async () => page.evaluate(() => {
      if (location.pathname !== '/daftar' || document.getElementById('daftar').hidden) return false;
      const cv = document.getElementById('k-front');
      if (!cv || cv.width !== 1011) return false;
      try {
        const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data;
        for (let i = 0; i < d.length; i += 4 * 997) {
          if (d[i + 3] > 0 && (d[i] < 240 || d[i + 1] < 240 || d[i + 2] < 240)) return true;
        }
      } catch (e) {}
      return false;
    }), 8000);
    const stemHit = await hit('stempel');
    rep.cek('/daftar menggambar kanvas kartu', dafOk, 'kanvas belum tergambar');
    rep.cek('stempel kartu dimuat saat /daftar dibuka', stemHit, String(stemHit));
    rep.cek('tanpa error JS di beranda', errs.length === 0, errs.slice(0, 3).join(' | '));
    await page.close();

    /* Tautan langsung /galeri (rute awal sebelum data galeri siap) */
    const direct = await newMockPage(browser, base, mock, { width: 1366, height: 900 });
    await direct.page.goto(base + '/galeri', { waitUntil: 'domcontentloaded', timeout: 30000 });
    const directOk = await waitFor(async () => direct.page.evaluate(() => !document.getElementById('galeri').hidden && document.querySelectorAll('#gal button').length > 0 && document.querySelectorAll('#gtabs button').length >= 3), 10000);
    rep.cek('tautan langsung /galeri merender galeri', directOk && direct.errs.length === 0, JSON.stringify({ directOk, errs: direct.errs.slice(0, 2) }));
    await direct.page.close();
  } finally {
    await browser.close();
    server.close();
  }
  rep.finish('KINERJA BERANDA');
})().catch((e) => { console.error('FATAL', e); process.exit(1); });
