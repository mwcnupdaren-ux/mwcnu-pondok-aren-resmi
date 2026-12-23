/* Uji handler SSR api/article-meta.js dengan mock Supabase (tanpa jaringan). */
const assert = require('assert');
const path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const handler = require(path.join(ROOT, 'api', 'article-meta.js'));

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
const realCwd = process.cwd();
process.chdir(ROOT);

const AUTHOR_ID = '11111111-2222-3333-4444-555555555555';
function wibDate(offsetDays) {
  return new Date(Date.now() + 7 * 3600000 + (offsetDays || 0) * 86400000).toISOString().slice(0, 10);
}
let mode = 'ok';
global.fetch = async (url) => {
  if (mode === 'fail') throw new Error('network down');
  if (String(url).indexOf('/rest/v1/content_items') > -1) {
    if (mode === 'missing') return { ok: true, json: async () => [] };
    const tanggal = mode === 'future' ? wibDate(3) : (mode === 'today' ? wibDate(0) : '2026-12-16');
    return {
      ok: true,
      json: async () => [{
        id: 'artikel-1',
        type: 'berita',
        data: {
          slug: 'judul-uji',
          judul: 'Judul <Uji> & "Kutip"',
          ringkasan: 'Ringkasan artikel uji.',
          isi: '## Subjudul\n\n**Tebal** dan <script>alert(1)</script>\n\n- butir satu\n- butir dua',
          kategori: 'Kegiatan',
          tanggal,
          penulis_id: AUTHOR_ID,
          foto: 'https://wvfcifqolohfipvepxss.supabase.co/storage/v1/object/public/media/berita/uji.webp'
        }
      }]
    };
  }
  if (String(url).indexOf('/rest/v1/author_profiles') > -1) {
    return { ok: true, json: async () => [{ nama: 'Tim Media MWCNU' }] };
  }
  return { ok: false, status: 500, json: async () => [] };
};

(async () => {
  await cek('GET slug valid: SSR lengkap dengan metadata dan konten kaya tersanitasi', async () => {
    mode = 'ok';
    const res = fakeRes();
    await handler({ method: 'GET', query: { slug: 'judul-uji' } }, res);
    assert.strictEqual(res.statusCode, 200);
    assert.match(res.headers['content-type'], /text\/html/);
    assert.match(res.headers['cache-control'], /s-maxage=300/);
    const h = res.body;
    assert.match(h, /<title>Judul &lt;Uji&gt; &amp; &quot;Kutip&quot; \| MWCNU Pondok Aren<\/title>/);
    assert.match(h, /<meta name="description" content="Ringkasan artikel uji\.">/);
    assert.match(h, /<link rel="canonical" href="https:\/\/www\.mwcnupondokaren\.or\.id\/berita\/judul-uji">/);
    assert.ok(h.indexOf('<a href="/berita">&larr; Kabar dan Berita</a>') > -1, 'crumb harus /berita');
    assert.ok(h.indexOf('href="#berita"') === -1, 'crumb "#berita" tidak boleh tersisa');
    assert.ok(h.indexOf('<h3>Subjudul</h3>') > -1);
    assert.ok(h.indexOf('<strong>Tebal</strong>') > -1);
    assert.ok(h.indexOf('&lt;script&gt;alert(1)&lt;/script&gt;') > -1, 'script dari konten harus ter-escape');
    assert.ok(h.indexOf('Tim Media MWCNU') > -1, 'nama penulis dari author_profiles');
    assert.ok(h.indexOf('window.__ARTICLE_SLUG__="judul-uji"') > -1);
    assert.ok(h.indexOf('data-server-rendered="true"') > -1);
    assert.ok(h.indexOf('Bagikan Artikel') > -1);
  });

  await cek('slug tidak valid ditolak 400', async () => {
    const res = fakeRes();
    await handler({ method: 'GET', query: { slug: 'Tidak Valid!' } }, res);
    assert.strictEqual(res.statusCode, 400);
  });

  await cek('metode selain GET ditolak 405', async () => {
    const res = fakeRes();
    await handler({ method: 'POST', query: { slug: 'judul-uji' } }, res);
    assert.strictEqual(res.statusCode, 405);
  });

  await cek('slug tidak ditemukan -> 404', async () => {
    mode = 'missing';
    const res = fakeRes();
    await handler({ method: 'GET', query: { slug: 'tidak-ada' } }, res);
    assert.strictEqual(res.statusCode, 404);
    mode = 'ok';
  });

  await cek('artikel terjadwal (tanggal terbit di masa depan WIB) -> 404', async () => {
    mode = 'future';
    const res = fakeRes();
    await handler({ method: 'GET', query: { slug: 'judul-uji' } }, res);
    assert.strictEqual(res.statusCode, 404);
    assert.match(res.headers['content-type'], /text\/plain/);
    mode = 'ok';
  });

  await cek('artikel bertanggal hari ini (WIB) tetap tampil -> 200', async () => {
    mode = 'today';
    const res = fakeRes();
    await handler({ method: 'GET', query: { slug: 'judul-uji' } }, res);
    assert.strictEqual(res.statusCode, 200);
    assert.match(res.body, /Judul &lt;Uji&gt;/);
    mode = 'ok';
  });

  await cek('Supabase gagal -> 500 (tanpa cache lama palsu)', async () => {
    mode = 'fail';
    const res = fakeRes();
    await handler({ method: 'GET', query: { slug: 'judul-uji' } }, res);
    assert.strictEqual(res.statusCode, 500);
    mode = 'ok';
  });

  global.fetch = realFetch;
  process.chdir(realCwd);
  if (failed) process.exit(1);
  console.log('\nSEMUA UJI ARTICLE-META LULUS');
})().catch((e) => { global.fetch = realFetch; process.chdir(realCwd); console.error(e); process.exit(1); });
