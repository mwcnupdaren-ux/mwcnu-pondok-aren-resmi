/* Uji browser Laporan Keuangan:
   - Publik: render data lengkap (saldo turunan, diagram arus kas, komposisi,
     transaksi expand, riwayat impor, dokumen PDF), data lama minimal, state
     kosong/nonaktif, keamanan escape, dan tanpa overflow di ponsel.
   - CMS: impor CSV & XLSX lewat admin/excel.js, pratinjau, terapkan ke formulir,
     hapus baris, validasi berkas rusak, dan simpan site_settings tanpa field
     impor_excel. */
const fs = require('fs');
const os = require('os');
const path = require('path');
const zlib = require('zlib');
const { ROOT, createReporter, startServer, launchBrowser, newMockPage, waitFor, sleep } = require('../helpers.cjs');

const rep = createReporter('LAPORAN KEUANGAN PUBLIK & CMS');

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

/* ---------- fixture publik ---------- */
const PDF_URL = 'https://example.supabase.co/storage/v1/object/public/dokumen/berita/laporan-resmi.pdf';
function fullKas() {
  const tx = [];
  for (let i = 1; i <= 12; i++) {
    const out = i % 3 === 0;
    tx.push({
      tanggal: '2026-0' + (i <= 6 ? 1 : 2) + '-' + String(i).padStart(2, '0'),
      uraian: i === 2 ? 'Kegiatan <img src=x onerror="window.__kasXss=1">' : 'Transaksi uji ' + i,
      jenis: out ? 'keluar' : 'masuk',
      jumlah: out ? 100000 + i * 1000 : 250000 + i * 10000,
      kategori: out ? 'Operasional' : 'Iuran'
    });
  }
  return {
    tampil: true,
    periode: 'Januari \u2013 Februari 2026',
    pembaruan: '10 Maret 2026',
    saldo_awal: 2500000,
    pemasukan: 4200000,
    pengeluaran: 3100000,
    arus_kas: [
      { bulan: 'Jan 2026', masuk: 2500000, keluar: 1600000 },
      { bulan: 'Feb 2026', masuk: 1700000, keluar: 1500000 }
    ],
    transaksi: tx,
    laporan: [
      { nama: 'Laporan Kas Februari.xlsx', diunggah: '2026-03-10', periode: 'Februari 2026', baris: 22, sumber: 'Transaksi', pemasukan: 1700000, pengeluaran: 1500000 },
      { nama: 'Laporan Kas Januari.xlsx', diunggah: '2026-02-08', periode: 'Januari 2026', baris: 40, sumber: 'Transaksi', pemasukan: 2500000, pengeluaran: 1600000 }
    ],
    laporan_pdf: [
      { url: PDF_URL, nama: 'Laporan Keuangan Resmi.pdf', ukuran: 1250000 },
      { url: 'javascript:alert(1)', nama: 'Tautan jahat.pdf', ukuran: 1000 }
    ],
    dokumen: PDF_URL,
    keterangan: 'Sumber: laporan bendahara. <b>Bukan HTML.</b>'
  };
}
const LEGACY_KAS = {
  tampil: true,
  pemasukan: 5000000,
  pengeluaran: 2000000,
  dokumen: 'https://example.com/laporan-lama.pdf',
  keterangan: 'Catatan laporan lama.'
};

/* ---------- utilitas XLSX minimal untuk uji naik/turun ---------- */
function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    let c = (crc ^ buf[i]) & 0xff;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function buildXlsx(rows, sheetName) {
  const escXml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const col = (i) => { let s = ''; i += 1; while (i > 0) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
  const sheetRows = rows.map((row, ri) => '<row r="' + (ri + 1) + '">' + row.map((val, ci) => {
    const ref = col(ci) + (ri + 1);
    if (typeof val === 'number') return '<c r="' + ref + '"><v>' + val + '</v></c>';
    return '<c r="' + ref + '" t="inlineStr"><is><t>' + escXml(val) + '</t></is></c>';
  }).join('') + '</row>').join('');
  const files = {
    'xl/workbook.xml': '<?xml version="1.0" encoding="UTF-8"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="' + escXml(sheetName || 'Transaksi') + '" sheetId="1" r:id="rId1"/></sheets></workbook>',
    'xl/_rels/workbook.xml.rels': '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>',
    'xl/worksheets/sheet1.xml': '<?xml version="1.0" encoding="UTF-8"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>' + sheetRows + '</sheetData></worksheet>'
  };
  const names = Object.keys(files), locals = [], centrals = [];
  let offset = 0;
  for (const name of names) {
    const nameBuf = Buffer.from(name, 'utf8');
    const raw = Buffer.from(files[name], 'utf8');
    const comp = zlib.deflateRawSync(raw);
    const crc = crc32(raw);
    const lh = Buffer.alloc(30);
    lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt16LE(0x0800, 6); lh.writeUInt16LE(8, 8);
    lh.writeUInt16LE(0, 10); lh.writeUInt16LE(0x21, 12); lh.writeUInt32LE(crc, 14);
    lh.writeUInt32LE(comp.length, 18); lh.writeUInt32LE(raw.length, 22); lh.writeUInt16LE(nameBuf.length, 26); lh.writeUInt16LE(0, 28);
    locals.push(lh, nameBuf, comp);
    const ch = Buffer.alloc(46);
    ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(20, 4); ch.writeUInt16LE(20, 6); ch.writeUInt16LE(0x0800, 8);
    ch.writeUInt16LE(8, 10); ch.writeUInt16LE(0, 12); ch.writeUInt16LE(0x21, 14); ch.writeUInt32LE(crc, 16);
    ch.writeUInt32LE(comp.length, 20); ch.writeUInt32LE(raw.length, 24); ch.writeUInt16LE(nameBuf.length, 28);
    ch.writeUInt16LE(0, 30); ch.writeUInt16LE(0, 32); ch.writeUInt16LE(0, 34); ch.writeUInt16LE(0, 36);
    ch.writeUInt32LE(0, 38); ch.writeUInt32LE(offset, 42);
    centrals.push(ch, nameBuf);
    offset += lh.length + nameBuf.length + comp.length;
  }
  const cd = Buffer.concat(centrals);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0); eocd.writeUInt16LE(0, 4); eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(names.length, 8); eocd.writeUInt16LE(names.length, 10);
  eocd.writeUInt32LE(cd.length, 12); eocd.writeUInt32LE(offset, 16); eocd.writeUInt16LE(0, 20);
  return Buffer.concat([...locals, cd, eocd]);
}

/* ---------- jaringan admin tiruan ---------- */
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
      let body = null;
      try { body = req.postData() ? JSON.parse(req.postData()) : null; } catch (e) { body = null; }
      if (u.pathname.indexOf('/auth/v1/') === 0) {
        if (u.pathname === '/auth/v1/user') return json(req, 200, ADMIN_USER);
        if (u.pathname === '/auth/v1/token') return json(req, 200, ADMIN_SESSION);
        return json(req, 200, {});
      }
      if (u.pathname.indexOf('/rest/v1/') === 0) {
        const table = u.pathname.slice('/rest/v1/'.length).split('/')[0];
        if (!mock.tables[table]) mock.tables[table] = [];
        if (table === 'staff') return json(req, 200, mock.staff);
        if (table === 'site_settings') {
          if (method === 'GET') return json(req, 200, mock.settings);
          if (method === 'POST' || method === 'PATCH') {
            mock.saved.push({ method, body, headers: req.headers(), url: url });
            const key = body && body.key;
            const val = body && body.value;
            const cur = mock.settings.filter((x) => x.key === key)[0];
            if (cur) cur.value = val; else if (key) mock.settings.push({ key, value: val });
            return json(req, 201, { key: key || 'kas' });
          }
        }
        if (method === 'GET') return json(req, 200, mock.tables[table]);
        return json(req, 201, {});
      }
      if (u.pathname.indexOf('/storage/v1/') === 0) return json(req, 200, { Key: 'x' });
      return json(req, 404, {});
    } catch (e) {
      try { await req.abort(); } catch (_) {}
    }
  });
}

(async () => {
  const web = await startServer(ROOT);
  const browser = await launchBrowser();
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mwc-kas-'));
  try {
    /* ===================== 1. PUBLIK: DATA LENGKAP ===================== */
    const pFull = await newMockPage(browser, web.base, { site_settings: [{ key: 'kas', value: fullKas() }] }, { width: 1366, height: 900 });
    await pFull.page.goto(web.base + '/?t=' + Date.now(), { waitUntil: 'domcontentloaded', timeout: 30000 });
    const fullReady = await waitFor(async () => pFull.page.evaluate(() => {
      const s = document.getElementById('kas-home');
      return !!s && !s.hidden && document.querySelectorAll('#kas-chart-body .kas-chart-col').length === 2;
    }), 12000);
    const full = await pFull.page.evaluate(() => {
      const t = (id) => { const e = document.getElementById(id); return e ? (e.textContent || '').trim() : null; };
      const vis = (id) => { const e = document.getElementById(id); return !!e && !e.hidden && getComputedStyle(e).display !== 'none'; };
      const extra = Array.from(document.querySelectorAll('#kas-trans-list .kas-extra'));
      return {
        ready: !document.getElementById('kas-home').hidden,
        emptyHidden: !vis('kas-empty'),
        dashVisible: vis('kas-dashboard'),
        periode: t('kas-periode'), updated: t('kas-updated'),
        saldo: t('kas-saldo'), foot: t('kas-balance-foot'), badge: t('kas-saldo-badge'),
        pemasukan: t('kas-pemasukan'), pengeluaran: t('kas-pengeluaran'), saldoAwal: t('kas-saldo-awal'),
        saldoRowVisible: vis('kas-saldo-row'), saldoAwalVisible: vis('kas-saldo-awal-row'),
        chartVisible: vis('kas-flow-chart'), chartCols: document.querySelectorAll('#kas-chart-body .kas-chart-col').length,
        chartBars: document.querySelectorAll('#kas-chart-body .kas-bar').length,
        chartLabels: Array.from(document.querySelectorAll('#kas-chart-body .kas-chart-label')).map((e) => e.textContent),
        chartMeta: t('kas-chart-meta'), chartRows: document.querySelectorAll('#kas-chart-rows tr').length,
        chartDetailsVisible: vis('kas-chart-details'),
        compVisible: vis('kas-composition'), ringPct: t('kas-ring-pct'), ringLabel: t('kas-ring-label'),
        ringAria: (document.getElementById('kas-ring') || {}).getAttribute ? document.getElementById('kas-ring').getAttribute('aria-label') : '',
        compText: t('kas-comp-list'),
        transVisible: vis('kas-transactions'), transCount: document.querySelectorAll('#kas-trans-list .kas-trans-item').length,
        transHiddenExtra: extra.filter((e) => e.hidden).length, transMeta: t('kas-trans-meta'),
        transMoreHidden: document.getElementById('kas-trans-more').hidden, transMoreText: t('kas-trans-more'),
        transXssImg: document.querySelectorAll('#kas-trans-list img').length,
        arsipVisible: vis('kas-arsip'), arsipCount: document.querySelectorAll('#kas-arsip-list .kas-arsip-item').length,
        arsipText: t('kas-arsip-list'),
        docsVisible: vis('kas-docs'), docCount: document.querySelectorAll('#kas-doc-list .kas-doc-item').length,
        docLinks: Array.from(document.querySelectorAll('#kas-doc-list .kas-doc-item')).map((a) => ({ href: a.getAttribute('href'), target: a.getAttribute('target'), rel: a.getAttribute('rel'), text: a.textContent })),
        note: t('kas-keterangan'), noteHidden: document.getElementById('kas-keterangan').hidden,
        globalVisible: vis('kas-global'), globalIn: t('kas-global-in'), globalOut: t('kas-global-out'),
        globalNet: t('kas-global-net'), globalMeta: t('kas-global-meta'),
        globalNetNeg: document.getElementById('kas-global-net-row').classList.contains('is-neg'),
        noteBold: document.querySelectorAll('#kas-keterangan b').length,
        xss: window.__kasXss,
        siteHeader: (() => {
          const h = document.querySelector('body > header');
          const nv = document.getElementById('nv');
          if (!h || !nv) return null;
          const hr = h.getBoundingClientRect(), nr = nv.getBoundingClientRect();
          return { pos: getComputedStyle(h).position, navDisplay: getComputedStyle(nv).display, h: Math.round(hr.height), navH: Math.round(nr.height), navW: Math.round(nr.width) };
        })(),
        kasHeads: Array.from(document.querySelectorAll('#kas-home .kas-card-head')).map((h) => {
          const card = h.closest('.kas-card');
          const hr = h.getBoundingClientRect();
          const cr = card ? card.getBoundingClientRect() : null;
          return {
            pos: getComputedStyle(h).position,
            top: Math.round(hr.top),
            inCard: !!cr && hr.top >= cr.top - 1 && hr.bottom <= cr.bottom + 1 &&
              hr.left >= cr.left - 1 && hr.right <= cr.right + 1 && hr.width > 0 && hr.height > 0
          };
        }),
        kasHeadCover: (() => {
          const h = document.querySelector('body > header');
          const cards = Array.from(document.querySelectorAll('#kas-home .kas-card-head'));
          if (!h) return -1;
          const hr = h.getBoundingClientRect();
          return cards.filter((c) => { const r = c.getBoundingClientRect(); return r.top < hr.bottom && r.bottom > hr.top; }).length;
        })()
      };
    });
    rep.cek('publik lengkap: dashboard, ringkasan, saldo turunan, dan badge surplus', fullReady && full.dashVisible && full.emptyHidden &&
      full.periode === 'Januari \u2013 Februari 2026' && full.updated === 'Pembaruan terakhir: 10 Maret 2026' &&
      full.saldo === 'Rp 3.600.000' && /Dihitung dari saldo awal/.test(full.foot) && full.badge === 'Surplus' &&
      full.pemasukan === 'Rp 4.200.000' && full.pengeluaran === 'Rp 3.100.000' && full.saldoAwal === 'Rp 2.500.000' &&
      full.saldoRowVisible && full.saldoAwalVisible, JSON.stringify(full).slice(0, 700));
    rep.cek('publik lengkap: diagram arus kas bulanan + tabel rincian', full.chartVisible && full.chartCols === 2 &&
      full.chartBars === 4 && full.chartLabels.join('|') === 'Jan 2026|Feb 2026' &&
      full.chartRows === 3 && full.chartDetailsVisible && /2 bulan/.test(full.chartMeta), JSON.stringify(full).slice(0, 500));
    rep.cek('publik lengkap: komposisi kas 74% + surplus', full.compVisible && full.ringPct === '74%' &&
      full.ringLabel === 'dari pemasukan' && /pengeluaran 74% dari pemasukan/.test(full.ringAria) &&
      /Rp 4\.200\.000/.test(full.compText) && /Rp 3\.100\.000/.test(full.compText) && /Rp 1\.100\.000/.test(full.compText),
      JSON.stringify({ pct: full.ringPct, aria: full.ringAria, comp: full.compText }).slice(0, 400));
    rep.cek('publik lengkap: transaksi awal 8, tombol lihat semua menampilkan 12', full.transVisible && full.transCount === 12 &&
      full.transHiddenExtra === 4 && full.transMoreHidden === false && full.transMoreText === 'Lihat semua transaksi (12)' &&
      /12 transaksi/.test(full.transMeta), JSON.stringify({ c: full.transCount, ex: full.transHiddenExtra, more: full.transMoreText }));
    rep.cek('publik lengkap: riwayat impor dan dokumen PDF aman (dedupe, URL jahat diabaikan)', full.arsipVisible &&
      full.arsipCount === 2 && /Laporan Kas Februari\.xlsx/.test(full.arsipText) && /10 Mar 2026/.test(full.arsipText) &&
      full.docsVisible && full.docCount === 1 && full.docLinks[0] && full.docLinks[0].href === PDF_URL &&
      full.docLinks[0].target === '_blank' && /noopener/.test(full.docLinks[0].rel || '') &&
      /Laporan Keuangan Resmi\.pdf/.test(full.docLinks[0].text) && /1,2 MB/.test(full.docLinks[0].text),
      JSON.stringify({ arsip: full.arsipCount, docs: full.docLinks }).slice(0, 450));
    rep.cek('publik lengkap: total keseluruhan menjumlahkan seluruh periode tanpa dobel', full.globalVisible &&
      full.globalIn === 'Rp 4.200.000' && full.globalOut === 'Rp 3.100.000' &&
      full.globalNet === 'Rp 1.100.000' && /Akumulasi 2 periode laporan/.test(full.globalMeta) &&
      !full.globalNetNeg,
      JSON.stringify({ vis: full.globalVisible, i: full.globalIn, o: full.globalOut, n: full.globalNet, m: full.globalMeta, neg: full.globalNetNeg }).slice(0, 450));
    rep.cek('publik lengkap: teks berbahaya di-escape tanpa eksekusi', full.transXssImg === 0 && full.xss === undefined &&
      full.noteBold === 0 && /<b>Bukan HTML\.<\/b>/.test(full.note) && full.noteHidden === false,
      JSON.stringify({ img: full.transXssImg, xss: full.xss, bold: full.noteBold, note: full.note }).slice(0, 300));
    rep.cek('publik lengkap: header situs utuh & judul kartu kas tidak menutupi header',
      !!full.siteHeader && full.siteHeader.pos === 'fixed' && full.siteHeader.navDisplay !== 'none' &&
      full.siteHeader.navW > 0 && full.siteHeader.navH > 0 &&
      full.kasHeads.length === 6 && full.kasHeads.every((h) => h.pos === 'static' && h.inCard) &&
      full.kasHeadCover === 0,
      JSON.stringify({ siteHeader: full.siteHeader, kasHeads: full.kasHeads, cover: full.kasHeadCover }).slice(0, 600));

    await pFull.page.click('#kas-trans-more');
    const expanded = await waitFor(async () => pFull.page.evaluate(() =>
      Array.from(document.querySelectorAll('#kas-trans-list .kas-extra')).every((e) => !e.hidden) &&
      document.getElementById('kas-trans-more').hidden &&
      /semua ditampilkan/.test(document.getElementById('kas-trans-meta').textContent || '')
    ), 3000);
    rep.cek('publik lengkap: tombol lihat semua membuka seluruh transaksi', expanded, await pFull.page.evaluate(() => document.getElementById('kas-trans-meta').textContent));
    rep.cek('publik lengkap: tanpa error JS', pFull.errs.length === 0, pFull.errs.slice(0, 3).join(' | '));

    /* Responsif 390px: tidak ada overflow horizontal pada laporan kas */
    await pFull.page.setViewport({ width: 390, height: 844 });
    await sleep(250);
    const mob = await pFull.page.evaluate(() => {
      const over = Array.from(document.querySelectorAll('#kas-home .kas-head, #kas-home .kas-hero, #kas-home .kas-card, #kas-home .kas-balance, #kas-home .kas-empty'))
        .map((e) => { const r = e.getBoundingClientRect(); return { cls: e.className, left: Math.round(r.left), right: Math.round(r.right) }; })
        .filter((x) => x.left < -1 || x.right > window.innerWidth + 1);
      const sec = document.getElementById('kas-home');
      return { docW: document.documentElement.scrollWidth, winW: window.innerWidth, secW: sec ? sec.scrollWidth : 0, over };
    });
    rep.cek('publik lengkap: mobile 390px tanpa overflow horizontal', mob.docW <= mob.winW + 1 && mob.secW <= mob.winW + 1 && mob.over.length === 0,
      JSON.stringify(mob).slice(0, 400));
    await pFull.page.close();

    /* ===================== 2. PUBLIK: DATA LAMA MINIMAL ===================== */
    const pMin = await newMockPage(browser, web.base, { site_settings: [{ key: 'kas', value: LEGACY_KAS }] }, { width: 1024, height: 800 });
    await pMin.page.goto(web.base + '/?t=' + Date.now(), { waitUntil: 'domcontentloaded', timeout: 30000 });
    const minReady = await waitFor(async () => pMin.page.evaluate(() => {
      const s = document.getElementById('kas-home'); const el = document.getElementById('kas-pemasukan');
      return !!s && !s.hidden && !!el && el.textContent.indexOf('5.000.000') > -1;
    }), 12000);
    const minData = await pMin.page.evaluate(() => {
      const vis = (id) => { const e = document.getElementById(id); return !!e && !e.hidden && getComputedStyle(e).display !== 'none'; };
      const t = (id) => { const e = document.getElementById(id); return e ? (e.textContent || '').trim() : null; };
      const hero = document.getElementById('kas-hero');
      return {
        pemasukan: t('kas-pemasukan'), pengeluaran: t('kas-pengeluaran'),
        saldoHidden: !vis('kas-saldo-row'), saldoAwalHidden: !vis('kas-saldo-awal-row'),
        heroSolo: !!hero && hero.classList.contains('kas-hero--solo'),
        chartHidden: !vis('kas-flow-chart'), transHidden: !vis('kas-transactions'), arsipHidden: !vis('kas-arsip'),
        compVisible: vis('kas-composition'), ringPct: t('kas-ring-pct'),
        docsVisible: vis('kas-docs'), docHref: (document.querySelector('#kas-doc-list .kas-doc-item') || {}).getAttribute ? document.querySelector('#kas-doc-list .kas-doc-item').getAttribute('href') : '',
        note: t('kas-keterangan')
      };
    });
    rep.cek('publik data lama: angka tersedia tampil, saldo tidak dikarang, section lain tersembunyi', minReady &&
      minData.pemasukan === 'Rp 5.000.000' && minData.pengeluaran === 'Rp 2.000.000' &&
      minData.saldoHidden && minData.saldoAwalHidden && minData.heroSolo &&
      minData.chartHidden && minData.transHidden && minData.arsipHidden &&
      minData.compVisible && minData.ringPct === '40%' &&
      minData.docsVisible && minData.docHref === 'https://example.com/laporan-lama.pdf' &&
      minData.note === 'Catatan laporan lama.', JSON.stringify(minData).slice(0, 500));
    rep.cek('publik data lama: tanpa error JS', pMin.errs.length === 0, pMin.errs.slice(0, 3).join(' | '));
    await pMin.page.close();

    /* ===================== 2b. PUBLIK: RASIO EKSTREM ===================== */
    const extremeKas = {
      tampil: true,
      periode: 'November 2026',
      saldo: 8850143,
      pemasukan: 1,
      pengeluaran: 10000,
      keterangan: 'Uji rasio ekstrem.'
    };
    const pExt = await newMockPage(browser, web.base, { site_settings: [{ key: 'kas', value: extremeKas }] }, { width: 1366, height: 900 });
    await pExt.page.goto(web.base + '/?t=' + Date.now(), { waitUntil: 'domcontentloaded', timeout: 30000 });
    const extReady = await waitFor(async () => pExt.page.evaluate(() => {
      const s = document.getElementById('kas-home');
      const el = document.getElementById('kas-ring-pct');
      return !!s && !s.hidden && !!el && el.textContent.indexOf('>999%') > -1;
    }), 12000);
    const ext = await pExt.page.evaluate(() => {
      const pct = document.getElementById('kas-ring-pct');
      const hole = document.querySelector('.kas-ring-hole');
      const ring = document.getElementById('kas-ring');
      const pr = pct.getBoundingClientRect(), hr = hole.getBoundingClientRect();
      return {
        pct: (pct.textContent || '').trim(),
        aria: ring.getAttribute('aria-label') || '',
        overflowX: document.documentElement.scrollWidth > window.innerWidth + 1,
        fits: pr.left >= hr.left - 1 && pr.right <= hr.right + 1,
        pctW: Math.round(pr.width), holeW: Math.round(hr.width),
        compVisible: !document.getElementById('kas-composition').hidden
      };
    });
    rep.cek('publik rasio ekstrem: label ring diringkas >999% dan tidak meluber', extReady &&
      ext.pct === '>999%' && /lebih dari 999%/.test(ext.aria) && ext.compVisible &&
      ext.fits && !ext.overflowX,
      JSON.stringify(ext));
    rep.cek('publik rasio ekstrem: tanpa error JS', pExt.errs.length === 0, pExt.errs.slice(0, 3).join(' | '));
    await pExt.page.close();

    /* ===================== 2c. PUBLIK: TOTAL GLOBAL LINTAS PERIODE ===================== */
    const multiKas = {
      tampil: true,
      periode: 'Desember 2026',
      saldo_awal: 8850143,
      pemasukan: 500000,
      pengeluaran: 200000,
      saldo: 9150143,
      laporan: [
        { nama: 'Kas Desember.xlsx', diunggah: '2026-12-31', periode: 'Desember 2026', baris: 10, sumber: 'Transaksi', pemasukan: 500000, pengeluaran: 200000 },
        { nama: 'Kas November.xlsx', diunggah: '2026-11-30', periode: 'November 2026', baris: 12, sumber: 'Transaksi', pemasukan: 1, pengeluaran: 10000 },
        { nama: 'Kas November ulang.xlsx', diunggah: '2026-12-01', periode: 'November 2026', baris: 9, sumber: 'Transaksi', pemasukan: 999999, pengeluaran: 999999 }
      ]
    };
    const pMulti = await newMockPage(browser, web.base, { site_settings: [{ key: 'kas', value: multiKas }] }, { width: 1366, height: 900 });
    await pMulti.page.goto(web.base + '/?t=' + Date.now(), { waitUntil: 'domcontentloaded', timeout: 30000 });
    const multiReady = await waitFor(async () => pMulti.page.evaluate(() => {
      const s = document.getElementById('kas-global');
      return !!s && !s.hidden && (document.getElementById('kas-global-in').textContent || '').indexOf('500.001') > -1;
    }), 12000);
    const multi = await pMulti.page.evaluate(() => {
      const t = (id) => { const e = document.getElementById(id); return e ? (e.textContent || '').trim() : ''; };
      const row = document.getElementById('kas-global-net-row');
      return {
        in: t('kas-global-in'), out: t('kas-global-out'), net: t('kas-global-net'),
        meta: t('kas-global-meta'), neg: row.classList.contains('is-neg'),
        periodeHero: t('kas-periode')
      };
    });
    rep.cek('publik multi-periode: total global dijumlah otomatis & periode ganda tidak dihitung', multiReady &&
      multi.in === 'Rp 500.001' && multi.out === 'Rp 210.000' && multi.net === 'Rp 290.001' &&
      /Akumulasi 2 periode laporan/.test(multi.meta) && !multi.neg && multi.periodeHero === 'Desember 2026',
      JSON.stringify(multi));
    rep.cek('publik multi-periode: tanpa error JS', pMulti.errs.length === 0, pMulti.errs.slice(0, 3).join(' | '));
    await pMulti.page.close();

    /* ===================== 3. PUBLIK: KOSONG / NONAKTIF ===================== */
    const hiddenKas = Object.assign({}, fullKas(), { tampil: false });
    const pEmpty = await newMockPage(browser, web.base, { site_settings: [{ key: 'kas', value: hiddenKas }] }, { width: 1024, height: 800 });
    await pEmpty.page.goto(web.base + '/?t=' + Date.now(), { waitUntil: 'domcontentloaded', timeout: 30000 });
    const emptyReady = await waitFor(async () => pEmpty.page.evaluate(() => {
      const s = document.getElementById('kas-home');
      return !!s && !s.hidden && !document.getElementById('kas-empty').hidden;
    }), 12000);
    const emptyState = await pEmpty.page.evaluate(() => {
      const vis = (id) => { const e = document.getElementById(id); return !!e && !e.hidden && getComputedStyle(e).display !== 'none'; };
      const sec = document.getElementById('kas-home');
      return {
        emptyVisible: vis('kas-empty'), dashVisible: vis('kas-dashboard'), noteVisible: vis('kas-keterangan'),
        emptyText: (document.getElementById('kas-empty').textContent || '').trim(),
        leakedAmount: /3\.600\.000|4\.200\.000|Transaksi uji/.test(sec.textContent || '')
      };
    });
    rep.cek('publik nonaktif: empty state tampil tanpa angka/data bocor', emptyReady && emptyState.emptyVisible &&
      !emptyState.dashVisible && !emptyState.noteVisible && /belum dipublikasikan/i.test(emptyState.emptyText) &&
      !emptyState.leakedAmount, JSON.stringify(emptyState).slice(0, 400));
    await pEmpty.page.close();

    const pNone = await newMockPage(browser, web.base, { site_settings: [] }, { width: 1024, height: 800 });
    await pNone.page.goto(web.base + '/?t=' + Date.now(), { waitUntil: 'domcontentloaded', timeout: 30000 });
    const noneReady = await waitFor(async () => pNone.page.evaluate(() => {
      const s = document.getElementById('kas-home');
      return !!s && !s.hidden && !document.getElementById('kas-empty').hidden;
    }), 12000);
    rep.cek('publik tanpa site_settings kas: tetap empty state yang jujur', noneReady && pNone.errs.length === 0,
      await pNone.page.evaluate(() => JSON.stringify({ empty: !document.getElementById('kas-empty').hidden, dash: !document.getElementById('kas-dashboard').hidden })).catch(() => 'navigasi'));
    await pNone.page.close();

    /* ===================== 4. CMS: IMPOR EXCEL/CSV & SIMPAN ===================== */
    const csvName = 'Kas Uji Maret.csv';
    const csvPath = path.join(tmpDir, csvName);
    fs.writeFileSync(csvPath,
      'Tanggal,Uraian,Pemasukan,Pengeluaran,Kategori\r\n' +
      '2026-01-05,Iuran anggota,1500000,,Iuran\r\n' +
      '2026-01-20,Operasional kantor,,500000,Kantor\r\n' +
      '2026-01-21,Campuran dana,200000,100000,Lain\r\n', 'utf8');
    const xlsxName = 'Kas Uji April.xlsx';
    const xlsxPath = path.join(tmpDir, xlsxName);
    fs.writeFileSync(xlsxPath, buildXlsx([
      ['Tanggal', 'Uraian', 'Jenis', 'Jumlah'],
      ['2026-03-01', 'Iuran Maret', 'Masuk', 2000000],
      ['2026-03-05', 'Kegiatan sosial', 'Keluar', 750000]
    ], 'Transaksi'));
    const badPath = path.join(tmpDir, 'rusak.xlsx');
    fs.writeFileSync(badPath, 'ini bukan berkas excel sama sekali', 'utf8');

    const adminMock = { staff: [{ email: 'admin@uji.id', role: 'super_admin', nama: 'Admin Uji' }], settings: [{ key: 'kas', value: { tampil: false } }], saved: [], tables: {} };
    const adminPage = await browser.newPage();
    await adminPage.setViewport({ width: 1366, height: 950 });
    const adminErrs = [];
    adminPage.on('pageerror', (e) => adminErrs.push(e.message));
    await adminPage.evaluateOnNewDocument((sess) => {
      try { localStorage.setItem('sb-wvfcifqolohfipvepxss-auth-token', JSON.stringify(sess)); } catch (e) {}
    }, ADMIN_SESSION);
    await installAdminNet(adminPage, web.base, adminMock);
    await adminPage.goto(web.base + '/admin/#/set/kas', { waitUntil: 'domcontentloaded', timeout: 30000 });
    const adminReady = await waitFor(async () => adminPage.evaluate(() => {
      const f = document.getElementById('form');
      return !!f && !!document.querySelector('.xls-file') && !!document.querySelector('[data-k="transaksi"] .kasdata-body');
    }), 12000);
    rep.cek('CMS kas: formulir pengaturan memuat unggah Excel & ringkasan data', adminReady,
      await adminPage.evaluate(() => (document.querySelector('.main') || {}).textContent ? document.querySelector('.main').textContent.slice(0, 200) : ''));

    async function uploadKas(filePath) {
      const input = await adminPage.$('.xls-file');
      await input.uploadFile(filePath);
    }

    /* CSV */
    await uploadKas(csvPath);
    const csvPreviewReady = await waitFor(async () => adminPage.evaluate(() => {
      const box = document.querySelector('.xls-result');
      return box && !box.hidden && /Rp 1\.700\.000/.test(box.textContent || '') && /Rp 600\.000/.test(box.textContent || '') && !!box.querySelector('[data-act="xls-apply"]');
    }), 8000);
    const csvPreview = await adminPage.evaluate(() => {
      const box = document.querySelector('.xls-result');
      return { text: (box.textContent || '').trim(), rows: box.querySelectorAll('.xls-tx li').length, meta: (box.querySelector('.xls-head small') || {}).textContent || '' };
    });
    rep.cek('CMS CSV: pratinjau menampilkan ringkasan & contoh transaksi', csvPreviewReady &&
      /Kas Uji Maret\.csv/.test(csvPreview.text) && /Rp 1\.700\.000/.test(csvPreview.text) &&
      /Rp 600\.000/.test(csvPreview.text) && csvPreview.rows === 4 &&
      /4 baris data/.test(csvPreview.meta), JSON.stringify(csvPreview).slice(0, 500));

    const beforeApply = await adminPage.evaluate(() => ({
      pemasukan: document.querySelector('[data-k="pemasukan"] .in').value,
      trans: document.querySelector('[data-k="transaksi"] .in').value
    }));
    rep.cek('CMS CSV: data belum mengubah formulir sebelum klik Terapkan', beforeApply.pemasukan === '' && beforeApply.trans === '[]', JSON.stringify(beforeApply));

    await adminPage.click('[data-act="xls-apply"]');
    const csvApplied = await waitFor(async () => adminPage.evaluate(() => {
      const val = (k) => (document.querySelector('[data-k="' + k + '"] .in') || {}).value;
      try {
        const tx = JSON.parse(val('transaksi') || '[]'), ar = JSON.parse(val('arus_kas') || '[]'), lap = JSON.parse(val('laporan') || '[]');
        return val('pemasukan') === '1700000' && val('pengeluaran') === '600000' && val('periode') === 'Januari 2026' &&
          tx.length === 4 && ar.length === 1 && lap.length === 1 &&
          document.querySelectorAll('[data-k="transaksi"] .kasdata-row').length === 4;
      } catch (e) { return false; }
    }), 5000);
    const csvState = await adminPage.evaluate(() => {
      const val = (k) => (document.querySelector('[data-k="' + k + '"] .in') || {}).value;
      return {
        pemasukan: val('pemasukan'), pengeluaran: val('pengeluaran'), saldo_awal: val('saldo_awal'), saldo: val('saldo'),
        periode: val('periode'), transaksi: JSON.parse(val('transaksi')), arus: JSON.parse(val('arus_kas')), laporan: JSON.parse(val('laporan')),
        previewHidden: document.querySelector('.xls-result').hidden,
        transSummary: (document.querySelector('[data-k="transaksi"] .kasdata-sum') || {}).textContent || '',
        laporanSummary: (document.querySelector('[data-k="laporan"] .kasdata-body') || {}).textContent || ''
      };
    });
    rep.cek('CMS CSV: Terapkan mengisi angka, periode, transaksi, arus kas, dan arsip laporan', csvApplied &&
      csvState.saldo_awal === '' && csvState.saldo === '' && csvState.previewHidden &&
      csvState.transaksi.length === 4 && csvState.arus.length === 1 && csvState.laporan.length === 1 &&
      csvState.laporan[0].nama === csvName && csvState.laporan[0].baris === 4 &&
      /Rp 1\.700\.000/.test(csvState.transSummary) && /Rp 600\.000/.test(csvState.transSummary) &&
      /Kas Uji Maret\.csv/.test(csvState.laporanSummary), JSON.stringify(csvState).slice(0, 650));

    /* Hapus satu baris transaksi */
    await adminPage.click('[data-k="transaksi"] .kasdata-row [data-act="kasrowdel"]');
    const rowDeleted = await waitFor(async () => adminPage.evaluate(() => {
      try {
        return JSON.parse(document.querySelector('[data-k="transaksi"] .in').value || '[]').length === 3 &&
          document.querySelectorAll('[data-k="transaksi"] .kasdata-row').length === 3;
      } catch (e) { return false; }
    }), 3000);
    rep.cek('CMS: tombol hapus baris mengurangi data tersimpan di formulir', rowDeleted,
      await adminPage.evaluate(() => (document.querySelector('[data-k="transaksi"] .in') || {}).value));

    /* Berkas rusak */
    await uploadKas(badPath);
    const badShown = await waitFor(async () => adminPage.evaluate(() => {
      const box = document.querySelector('.xls-result');
      return !!box && !box.hidden && !!box.querySelector('.xls-error') && /tidak dapat dibaca|bukan Excel/i.test(box.textContent || '');
    }), 6000);
    rep.cek('CMS: berkas Excel rusak menampilkan pesan galat yang jelas', badShown,
      await adminPage.evaluate(() => (document.querySelector('.xls-result') || {}).textContent || ''));

    /* XLSX */
    await uploadKas(xlsxPath);
    const xlsxPreviewReady = await waitFor(async () => adminPage.evaluate(() => {
      const box = document.querySelector('.xls-result');
      return box && !box.hidden && /Kas Uji April\.xlsx/.test(box.textContent || '') && /Rp 2\.000\.000/.test(box.textContent || '') && !!box.querySelector('[data-act="xls-apply"]');
    }), 10000);
    rep.cek('CMS XLSX: parser membaca berkas .xlsx hasil ekspor Excel', xlsxPreviewReady,
      await adminPage.evaluate(() => (document.querySelector('.xls-result') || {}).textContent || ''));
    if (xlsxPreviewReady) {
      await adminPage.click('[data-act="xls-apply"]');
      await waitFor(async () => adminPage.evaluate(() => {
        try {
          const tx = JSON.parse(document.querySelector('[data-k="transaksi"] .in').value || '[]');
          const lap = JSON.parse(document.querySelector('[data-k="laporan"] .in').value || '[]');
          return tx.length === 2 && lap.length === 2 && document.querySelector('[data-k="pemasukan"] .in').value === '2000000';
        } catch (e) { return false; }
      }), 5000);
    }
    const afterXlsx = await adminPage.evaluate(() => {
      const val = (k) => (document.querySelector('[data-k="' + k + '"] .in') || {}).value;
      return {
        pemasukan: val('pemasukan'), pengeluaran: val('pengeluaran'), periode: val('periode'),
        transaksi: JSON.parse(val('transaksi') || '[]'), arus: JSON.parse(val('arus_kas') || '[]'),
        laporan: JSON.parse(val('laporan') || '[]'),
        arsipRows: document.querySelectorAll('[data-k="laporan"] .kasdata-row').length
      };
    });
    rep.cek('CMS XLSX: Terapkan mengganti data sebelumnya & menambah arsip impor terbaru', afterXlsx.pemasukan === '2000000' &&
      afterXlsx.pengeluaran === '750000' && afterXlsx.periode === 'Maret 2026' &&
      afterXlsx.transaksi.length === 2 && afterXlsx.arus.length === 1 && afterXlsx.arus[0].bulan === 'Mar 2026' &&
      afterXlsx.laporan.length === 2 && afterXlsx.laporan[0].nama === xlsxName && afterXlsx.laporan[1].nama === csvName &&
      afterXlsx.arsipRows === 2, JSON.stringify(afterXlsx).slice(0, 600));

    /* Centang tampil lalu Simpan */
    await adminPage.click('[data-k="tampil"] input.in');
    await adminPage.click('#save');
    const savedOk = await waitFor(async () => adminMock.saved.length > 0, 8000);
    const saved = adminMock.saved[0];
    const savedVal = saved && saved.body && saved.body.value;
    rep.cek('CMS kas: Simpan mengirim site_settings key kas tanpa field impor_excel', savedOk &&
      saved.body && saved.body.key === 'kas' && savedVal &&
      savedVal.tampil === true && savedVal.periode === 'Maret 2026' &&
      savedVal.pemasukan === 2000000 && savedVal.pengeluaran === 750000 &&
      Array.isArray(savedVal.transaksi) && savedVal.transaksi.length === 2 &&
      Array.isArray(savedVal.arus_kas) && savedVal.arus_kas.length === 1 &&
      Array.isArray(savedVal.laporan) && savedVal.laporan.length === 2 &&
      savedVal.laporan[0].nama === xlsxName &&
      !Object.prototype.hasOwnProperty.call(savedVal, 'impor_excel'),
      JSON.stringify(saved && saved.body).slice(0, 700));
    rep.cek('CMS kas: tanpa error JS selama alur impor & simpan', adminErrs.length === 0, adminErrs.slice(0, 3).join(' | '));

    /* Tampilan admin mobile tidak overflow */
    await adminPage.setViewport({ width: 390, height: 844 });
    await sleep(200);
    const adminMob = await adminPage.evaluate(() => ({ docW: document.documentElement.scrollWidth, winW: window.innerWidth }));
    rep.cek('CMS kas: formulir mobile 390px tidak overflow horizontal', adminMob.docW <= adminMob.winW + 1, JSON.stringify(adminMob));

    /* ===================== 4b. CMS: PERIODE LAMA TERARSIP & TIDAK DOBEL ===================== */
    const prevKas = { tampil: true, periode: 'November 2026', saldo_awal: 8860142, pemasukan: 1, pengeluaran: 10000, saldo: 8850143 };
    const mockPrev = { staff: [{ email: 'admin@uji.id', role: 'super_admin', nama: 'Admin Uji' }], settings: [{ key: 'kas', value: prevKas }], saved: [], tables: {} };
    const adminPage2 = await browser.newPage();
    await adminPage2.setViewport({ width: 1366, height: 950 });
    const adminErrs2 = [];
    adminPage2.on('pageerror', (e) => adminErrs2.push(e.message));
    await adminPage2.evaluateOnNewDocument((sess) => {
      try { localStorage.setItem('sb-wvfcifqolohfipvepxss-auth-token', JSON.stringify(sess)); } catch (e) {}
    }, ADMIN_SESSION);
    await installAdminNet(adminPage2, web.base, mockPrev);
    await adminPage2.goto(web.base + '/admin/#/set/kas', { waitUntil: 'domcontentloaded', timeout: 30000 });
    const prevReady = await waitFor(async () => adminPage2.evaluate(() => {
      const f = document.getElementById('form');
      return !!f && (document.querySelector('[data-k="periode"] .in') || {}).value === 'November 2026';
    }), 12000);
    const input2 = await adminPage2.$('.xls-file');
    await input2.uploadFile(csvPath);
    const preview2 = await waitFor(async () => adminPage2.evaluate(() => {
      const b = document.querySelector('.xls-result');
      return !!b && !b.hidden && !!b.querySelector('[data-act="xls-apply"]');
    }), 8000);
    if (preview2) await adminPage2.click('[data-act="xls-apply"]');
    const archived = await waitFor(async () => adminPage2.evaluate(() => {
      try {
        const lap = JSON.parse((document.querySelector('[data-k="laporan"] .in') || {}).value || '[]');
        return lap.length === 2 && lap.some((x) => x.periode === 'November 2026' && x.pemasukan === 1 && x.pengeluaran === 10000);
      } catch (e) { return false; }
    }), 5000);
    const prevState = await adminPage2.evaluate(() => {
      const val = (k) => (document.querySelector('[data-k="' + k + '"] .in') || {}).value || '';
      const lap = JSON.parse(val('laporan') || '[]');
      return { periode: val('periode'), lap: lap.map((x) => ({ periode: x.periode, pemasukan: x.pemasukan, pengeluaran: x.pengeluaran, nama: x.nama })) };
    });
    rep.cek('CMS periode baru: data periode lama otomatis diarsipkan untuk total keseluruhan', prevReady && preview2 && archived &&
      prevState.periode === 'Januari 2026' && prevState.lap[0].periode === 'Januari 2026' &&
      prevState.lap.some((x) => x.periode === 'November 2026' && x.pemasukan === 1 && x.pengeluaran === 10000),
      JSON.stringify(prevState).slice(0, 500));

    /* Impor ulang periode yang sama: baris diperbarui, jumlah laporan tetap 2 */
    const input3 = await adminPage2.$('.xls-file');
    await input3.uploadFile(csvPath);
    const preview3 = await waitFor(async () => adminPage2.evaluate(() => {
      const b = document.querySelector('.xls-result');
      return !!b && !b.hidden && !!b.querySelector('[data-act="xls-apply"]');
    }), 8000);
    if (preview3) await adminPage2.click('[data-act="xls-apply"]');
    const afterReimport = await waitFor(async () => adminPage2.evaluate(() => {
      try {
        const lap = JSON.parse((document.querySelector('[data-k="laporan"] .in') || {}).value || '[]');
        return lap.length === 2 && lap.filter((x) => x.periode === 'Januari 2026').length === 1;
      } catch (e) { return false; }
    }), 5000);
    const reState = await adminPage2.evaluate(() => {
      const lap = JSON.parse((document.querySelector('[data-k="laporan"] .in') || {}).value || '[]');
      return lap.map((x) => x.periode);
    });
    rep.cek('CMS impor ulang periode sama: riwayat tidak dobel', preview3 && afterReimport &&
      reState.filter((p) => p === 'Januari 2026').length === 1 && reState.filter((p) => p === 'November 2026').length === 1,
      JSON.stringify(reState));
    await adminPage2.click('#save');
    const saved2Ok = await waitFor(async () => mockPrev.saved.length > 0, 8000);
    const saved2Lap = saved2Ok ? (mockPrev.saved[0].body.value.laporan || []) : [];
    rep.cek('CMS periode baru: Simpan menyimpan riwayat dua periode tanpa error', saved2Ok &&
      saved2Lap.length === 2 && saved2Lap.some((x) => x.periode === 'November 2026') &&
      adminErrs2.length === 0, JSON.stringify({ n: saved2Lap.length, errs: adminErrs2.slice(0, 2) }));
    await adminPage2.close();
  } finally {
    try { await browser.close(); } catch (e) {}
    try { web.server.close(); } catch (e) {}
    try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch (e) {}
  }
  rep.finish('UJI LAPORAN KEUANGAN');
})().catch((e) => { console.error(e); process.exit(1); });
