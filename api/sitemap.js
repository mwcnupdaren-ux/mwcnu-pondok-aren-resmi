/* Sitemap dinamis MWCNU Pondok Aren.
   Rute bersih statis + seluruh artikel berita yang sudah terbit di CMS.
   Bila Supabase gagal dihubungi, sitemap tetap dikirim dengan rute statis
   (tidak pernah 500 hanya karena CMS sedang bermasalah). */
const SUPABASE_URL = process.env.SUPABASE_URL || 'https://wvfcifqolohfipvepxss.supabase.co';
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || 'sb_publishable_ZFDHQDhZfHmKeH7elEOv7g_UV83GXR7';
const ORIGIN = 'https://www.mwcnupondokaren.or.id';

/* Daftar ini harus sejalan dengan RUTE_PATH/PATH_RUTE di js/app.js dan
   rewrite di vercel.json. /admin dan /v/:nia sengaja tidak dimasukkan
   (noindex / bukan halaman publik di mesin pencari). */
const STATIC_ROUTES = [
  '/',
  '/program',
  '/banom',
  '/struktur',
  '/struktur-organisasi',
  '/pengurus',
  '/ranting',
  '/agenda',
  '/berita',
  '/galeri',
  '/video',
  '/sejarah',
  '/visi-misi',
  '/layanan',
  '/majelis',
  '/konsultasi',
  '/unduh',
  '/kontak',
  '/ambulans',
  '/zis',
  '/daftar',
  '/profil',
  '/privasi'
];

function escXml(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;'
  }[c]));
}
function validSlug(s) {
  return typeof s === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s) && s.length <= 120;
}
function validDate(s) {
  return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}/.test(s) ? s.slice(0, 10) : '';
}
function isFutureDate(s) {
  const t = String(s || '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(t)) return false;
  const today = new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);
  return t > today;
}

async function fetchNews() {
  try {
    const url = `${SUPABASE_URL}/rest/v1/content_items?select=slug:data-%3E%3Eslug,tanggal:data-%3E%3Etanggal,updated_at&type=eq.berita&published=eq.true&order=updated_at.desc&limit=1000`;
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 8000);
    let r;
    try {
      r = await fetch(url, {
        headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` },
        signal: ctl.signal
      });
    } finally {
      clearTimeout(timer);
    }
    if (!r.ok) return [];
    const rows = await r.json();
    if (!Array.isArray(rows)) return [];
    return rows;
  } catch (e) {
    return [];
  }
}

function urlEntry(loc, lastmod) {
  return `  <url>\n    <loc>${escXml(ORIGIN + loc)}</loc>\n` +
    (lastmod ? `    <lastmod>${escXml(lastmod)}</lastmod>\n` : '') +
    `  </url>\n`;
}

module.exports = async (req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.status(405).setHeader('Content-Type', 'text/plain; charset=utf-8').send('Method Not Allowed');
    return;
  }

  let xml = '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n';
  for (const r of STATIC_ROUTES) xml += urlEntry(r, '');

  const rows = await fetchNews();
  const seen = new Set();
  for (const row of rows) {
    const tanggal = row && (row.tanggal || (row.data && row.data.tanggal));
    if (isFutureDate(tanggal)) continue;
    const slug = row && (row.slug || (row.data && row.data.slug));
    if (!validSlug(slug) || seen.has(slug)) continue;
    seen.add(slug);
    const lastmod = validDate(row.updated_at) || validDate(row.tanggal) || validDate(row.data && row.data.tanggal);
    xml += urlEntry(`/berita/${slug}`, lastmod);
  }
  xml += '</urlset>\n';

  res.status(200)
    .setHeader('Content-Type', 'application/xml; charset=utf-8')
    .setHeader('Cache-Control', 'public, max-age=600, s-maxage=3600, stale-while-revalidate=86400')
    .send(req.method === 'HEAD' ? '' : xml);
};
