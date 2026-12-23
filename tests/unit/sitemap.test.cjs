/* Uji handler sitemap dinamis dengan mock Supabase (tanpa jaringan). */
const assert = require('assert');
const path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const handler = require(path.join(ROOT, 'api', 'sitemap.js'));

function fakeRes() {
  return {
    statusCode: 200,
    headers: {},
    body: '',
    status(n) { this.statusCode = n; return this; },
    setHeader(k, v) { this.headers[String(k).toLowerCase()] = v; return this; },
    send(b) { this.body = b == null ? '' : String(b); return this; }
  };
}

let failed = 0;
async function cek(label, fn) {
  try { await fn(); console.log('OK   ' + label); }
  catch (e) { failed++; console.log('GAGAL ' + label + ' -> ' + e.message); }
}
const realFetch = global.fetch;
function stubFetch(impl) { global.fetch = impl; }
function restoreFetch() { global.fetch = realFetch; }

(async () => {
  const future = new Date(Date.now() + 7 * 3600000 + 3 * 86400000).toISOString().slice(0, 10);
  await cek('GET menghasilkan XML rute statis + berita valid, dedupe, lastmod, escape', async () => {
    const rows = [
      { slug: 'satu-berita', updated_at: '2026-01-03T10:00:00Z', tanggal: '2026-01-02' },
      { slug: 'satu-berita', updated_at: '2026-01-04T10:00:00Z' },
      { slug: 'Slug Tidak Valid!', updated_at: '2026-01-01T00:00:00Z' },
      { slug: 'dua-berita', updated_at: null, tanggal: '2025-12-31' },
      { slug: 'tiga-berita' },
      { slug: 'terjadwal-tanggal', updated_at: '2026-01-04T10:00:00Z', tanggal: future },
      { slug: 'terjadwal-data', updated_at: '2026-01-04T10:00:00Z', data: { tanggal: future } },
      { slug: '', updated_at: '2026-01-01T00:00:00Z' }
    ];
    stubFetch(async () => ({ ok: true, json: async () => rows }));
    const res = fakeRes();
    await handler({ method: 'GET' }, res);
    restoreFetch();

    assert.strictEqual(res.statusCode, 200);
    assert.match(res.headers['content-type'], /application\/xml/);
    assert.match(res.headers['cache-control'], /s-maxage=3600/);
    assert.match(res.body, /^<\?xml version="1\.0" encoding="UTF-8"\?>/);
    assert.match(res.body, /xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9"/);
    assert.ok(res.body.indexOf('<loc>https://www.mwcnupondokaren.or.id/</loc>') > -1);
    assert.ok(res.body.indexOf('<loc>https://www.mwcnupondokaren.or.id/berita</loc>') > -1);
    assert.ok(res.body.indexOf('<loc>https://www.mwcnupondokaren.or.id/berita/satu-berita</loc>') > -1);
    assert.ok(res.body.indexOf('<loc>https://www.mwcnupondokaren.or.id/berita/dua-berita</loc>') > -1);
    assert.ok(res.body.indexOf('<loc>https://www.mwcnupondokaren.or.id/berita/tiga-berita</loc>') > -1);
    assert.ok(res.body.indexOf('terjadwal-tanggal') === -1, 'artikel terjadwal belum boleh masuk sitemap');
    assert.ok(res.body.indexOf('terjadwal-data') === -1, 'tanggal terjadwal di data belum boleh masuk sitemap');
    assert.strictEqual((res.body.match(/\/berita\/satu-berita</g) || []).length, 1, 'slug duplikat harus sekali');
    assert.ok(res.body.indexOf('Slug Tidak Valid') === -1, 'slug tidak valid tidak boleh masuk');
    assert.match(res.body, /<loc>https:\/\/www\.mwcnupondokaren\.or\.id\/berita\/satu-berita<\/loc>\s*<lastmod>2026-01-03<\/lastmod>/);
    assert.match(res.body, /<loc>https:\/\/www\.mwcnupondokaren\.or\.id\/berita\/dua-berita<\/loc>\s*<lastmod>2025-12-31<\/lastmod>/);
  });

  await cek('Supabase gagal: tetap 200 dengan rute statis (tanpa /berita/<slug>)', async () => {
    stubFetch(async () => { throw new Error('network down'); });
    const res = fakeRes();
    await handler({ method: 'GET' }, res);
    restoreFetch();
    assert.strictEqual(res.statusCode, 200);
    assert.ok(res.body.indexOf('<loc>https://www.mwcnupondokaren.or.id/konsultasi</loc>') > -1);
    assert.ok(res.body.indexOf('/berita/satu-berita') === -1);
  });

  await cek('respons Supabase non-OK: tetap 200 dengan rute statis', async () => {
    stubFetch(async () => ({ ok: false, status: 500, json: async () => [] }));
    const res = fakeRes();
    await handler({ method: 'GET' }, res);
    restoreFetch();
    assert.strictEqual(res.statusCode, 200);
    assert.ok(res.body.indexOf('<url>') > -1);
  });

  await cek('HEAD mengembalikan header XML tanpa body', async () => {
    stubFetch(async () => ({ ok: true, json: async () => [] }));
    const res = fakeRes();
    await handler({ method: 'HEAD' }, res);
    restoreFetch();
    assert.strictEqual(res.statusCode, 200);
    assert.match(res.headers['content-type'], /application\/xml/);
    assert.strictEqual(res.body, '');
  });

  await cek('metode selain GET/HEAD ditolak 405', async () => {
    const res = fakeRes();
    await handler({ method: 'POST' }, res);
    assert.strictEqual(res.statusCode, 405);
  });

  if (failed) process.exit(1);
  console.log('\nSEMUA UJI SITEMAP LULUS');
})().catch((e) => { restoreFetch(); console.error(e); process.exit(1); });
