/* Pemeriksaan statis: sinkronisasi versi aset, SEO, rewrite, dan konfigurasi CI. */
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..', '..');
let failed = 0;
function cek(label, fn) {
  try {
    fn();
    console.log('OK   ' + label);
  } catch (e) {
    failed++;
    console.log('GAGAL ' + label + ' -> ' + e.message);
  }
}
function read(rel) { return fs.readFileSync(path.join(ROOT, rel), 'utf8'); }
function json(rel) { return JSON.parse(read(rel)); }

cek('versi aset sinkron (scripts/sync-version.js --check)', () => {
  const r = spawnSync(process.execPath, ['scripts/sync-version.js', '--check'], { cwd: ROOT, encoding: 'utf8' });
  assert.strictEqual(r.status, 0, (r.stdout || '') + (r.stderr || ''));
  assert.match(r.stdout, /sinkron/i);
});

cek('hash versi aset memakai isi LF sehingga sama di Windows dan CI Linux', () => {
  const crypto = require('crypto');
  const lfHash = (rel) => crypto.createHash('sha256')
    .update(read(rel).replace(/\r\n/g, '\n'), 'utf8')
    .digest('hex').slice(0, 10);
  assert.ok(read('index.html').indexOf('/js/content.js?v=' + lfHash('js/content.js')) > -1, 'versi content.js di index.html tidak cocok hash LF');
  assert.ok(read('js/content.js').indexOf('/js/app.js?v=' + lfHash('js/app.js')) > -1, 'versi app.js di content.js tidak cocok hash LF');
  assert.ok(read('index.html').indexOf('/css/style.css?v=' + lfHash('css/style.css')) > -1, 'versi style.css di index.html tidak cocok hash LF');
});

cek('robots.txt melengkapi Disallow /admin, /v/, /api/ dan Sitemap', () => {
  const t = read('robots.txt');
  assert.match(t, /^User-agent:\s*\*/mi);
  assert.match(t, /^Disallow:\s*\/admin\s*$/mi);
  assert.match(t, /^Disallow:\s*\/v\/\s*$/mi);
  assert.match(t, /^Disallow:\s*\/api\/\s*$/mi);
  assert.match(t, /^Sitemap:\s*https:\/\/www\.mwcnupondokaren\.or\.id\/sitemap\.xml\s*$/mi);
});

cek('app-ads.txt memuat baris Google DIRECT yang cocok dengan App ID AdMob', () => {
  const lines = read('app-ads.txt').trim().split(/\r?\n/)
    .map((x) => x.trim())
    .filter((x) => x && !x.startsWith('#'));
  assert.strictEqual(lines.length, 1);
  assert.match(lines[0], /^google\.com,\s*pub-\d{16},\s*DIRECT,\s*f08c47fec0942fa0$/);
  const manifest = read('app/android/app/src/main/AndroidManifest.xml');
  const m = manifest.match(/com\.google\.android\.gms\.ads\.APPLICATION_ID"\s+android:value="ca-app-pub-(\d{16})~\d+"\s*\/>/);
  assert.ok(m, 'meta-data APPLICATION_ID AdMob tidak ditemukan di AndroidManifest.xml');
  assert.strictEqual(lines[0].split(',')[1].trim(), 'pub-' + m[1]);
});

cek('vercel.json: sitemap dinamis, detail konsultasi, dan cache immutable aset berversi', () => {
  const v = json('vercel.json');
  const find = (src) => (v.rewrites || []).find((r) => r.source === src);
  assert.deepStrictEqual(find('/sitemap.xml'), { source: '/sitemap.xml', destination: '/api/sitemap' });
  assert.deepStrictEqual(find('/konsultasi/:slug'), { source: '/konsultasi/:slug', destination: '/' });
  assert.deepStrictEqual(find('/konsultasi'), { source: '/konsultasi', destination: '/' });
  assert.deepStrictEqual(find('/berita/:slug'), { source: '/berita/:slug', destination: '/api/article-meta?slug=:slug' });
  for (const src of ['/js/(.*)', '/css/(.*)']) {
    const h = (v.headers || []).find((x) => x.source === src);
    assert.ok(h, 'header tidak ada: ' + src);
    const cc = h.headers.find((x) => x.key === 'Cache-Control');
    assert.ok(cc && /immutable/.test(cc.value) && /max-age=31536000/.test(cc.value), 'Cache-Control salah: ' + src);
  }
  /* Semua aset lokal di HTML harus memakai ?v= */
  for (const rel of ['index.html', 'admin/index.html', 'konsultasi-staf.html', 'verifikasi.html', 'privasi.html']) {
    const html = read(rel);
    const re = /(?:src|href)=["'](\/(?:js|css|admin)\/[^"'?#]+\.(?:js|css))(?:\?v=[^"'#]*)?["']/gi;
    let m;
    while ((m = re.exec(html))) {
      const local = m[1].replace(/^\/+/, '');
      if (!fs.existsSync(path.join(ROOT, local))) continue;
      assert.match(m[0], /\?v=[A-Za-z0-9._-]+/, rel + ' memuat aset tanpa versi: ' + m[1]);
    }
  }
});

cek('sitemap.xml statis sudah diganti api/sitemap.js', () => {
  assert.strictEqual(fs.existsSync(path.join(ROOT, 'sitemap.xml')), false);
  assert.strictEqual(fs.existsSync(path.join(ROOT, 'api', 'sitemap.js')), true);
});

cek('crumb berita di jalur SSR dan SPA memakai /berita (bukan #berita)', () => {
  for (const rel of ['api/article-meta.js', 'js/app.js']) {
    const t = read(rel);
    assert.ok(t.indexOf('href="#berita"') === -1, rel + ' masih memuat href="#berita"');
    assert.ok(t.indexOf('href="/berita"') > -1, rel + ' tidak memuat href="/berita"');
  }
});

cek('detail konsultasi dan mode tampilan tersedia di index.html, js/app.js, css/style.css', () => {
  assert.ok(read('index.html').indexOf('id="ka-detail"') > -1);
  const app = read('js/app.js');
  assert.ok(app.indexOf('konsultasi/:slug') > -1 || app.indexOf('konsultasi\\/([A-Za-z0-9_-]+)') > -1 || app.indexOf('konsultasi\\/') > -1);
  assert.ok(app.indexOf('__mwcKonsulDetail') > -1);
  assert.ok(app.indexOf('data-ka-more') > -1);
  assert.ok(app.indexOf('konsultasi/') > -1);
  const css = read('css/style.css');
  assert.ok(css.indexOf('mode-detail') > -1);
});

cek('tidak ada tautan rute berbasis "#" di sumber HTML utama', () => {
  const html = read('index.html');
  /* Anchor dalam halaman (mis. #ka-online, #mt-dir) boleh; rute utama tidak. */
  const routeHashes = /href="#(?:program|banom|struktur|struktur-organisasi|pengurus|ranting|agenda|berita|baca|galeri|video|sejarah|visi|visi-misi|layanan|majelis|konsultasi|kontak|ambulans|zis|daftar|profil)"/g;
  const m = html.match(routeHashes) || [];
  assert.deepStrictEqual(m, []);
});

cek('aksesibilitas navigasi SPA: skip-link, live region, judul rute, aria-current', () => {
  const html = read('index.html');
  assert.match(html, /<a class="skip-link" href="#top">/);
  assert.ok(html.indexOf('<a class="skip-link"') < html.indexOf('<div class="topbar"'), 'skip-link harus menjadi elemen fokus pertama');
  assert.match(html, /<main id="top" tabindex="-1">/);
  assert.match(html, /id="route-live"[^>]*aria-live="polite"/);
  const app = read('js/app.js');
  assert.ok(app.indexOf('aria-current') > -1);
  assert.ok(app.indexOf('function a11yAfterRoute') > -1);
  assert.ok(app.indexOf('var ROUTE_TITLES=') > -1);
  const css = read('css/style.css');
  assert.ok(css.indexOf('.skip-link{') > -1);
  assert.ok(css.indexOf('.sr-only{') > -1);
});

cek('PWA: manifest, ikon, service worker, dan pendaftaran tersedia', () => {
  const m = json('manifest.webmanifest');
  assert.strictEqual(m.id, '/');
  assert.strictEqual(m.start_url, '/');
  assert.strictEqual(m.scope, '/');
  assert.strictEqual(m.display, 'standalone');
  assert.strictEqual(m.lang, 'id');
  assert.match(m.theme_color, /^#[0-9A-Fa-f]{6}$/);
  assert.match(m.background_color, /^#[0-9A-Fa-f]{6}$/);
  assert.ok(Array.isArray(m.icons) && m.icons.some((i) => i.sizes === '192x192') && m.icons.some((i) => i.sizes === '512x512' && /maskable/.test(i.purpose || '')));
  const pngSize = (rel) => {
    const b = fs.readFileSync(path.join(ROOT, rel));
    assert.strictEqual(b.slice(0, 8).toString('hex'), '89504e470d0a1a0a', 'bukan PNG valid: ' + rel);
    return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
  };
  for (const ic of m.icons) {
    const rel = ic.src.replace(/^\//, '');
    assert.ok(fs.existsSync(path.join(ROOT, rel)), 'ikon tidak ada: ' + ic.src);
    const dim = ic.sizes.split('x').map(Number);
    assert.deepStrictEqual(pngSize(rel), { w: dim[0], h: dim[1] }, 'ukuran ikon salah: ' + ic.src);
  }
  const html = read('index.html');
  assert.match(html, /<link rel="manifest" href="\/manifest\.webmanifest">/);
  assert.match(html, /<link rel="apple-touch-icon" href="\/assets\/img\/icon-192\.png">/);
  const sw = read('sw.js');
  assert.ok(sw.indexOf("OFFLINE_URL = '/offline.html'") > -1);
  assert.ok(sw.indexOf("req.mode === 'navigate'") > -1);
  assert.ok(sw.indexOf('url.origin !== self.location.origin') > -1);
  assert.ok(sw.indexOf("pathname === '/admin'") > -1);
  assert.ok(sw.indexOf("pathname === '/api'") > -1);
  assert.ok(fs.existsSync(path.join(ROOT, 'offline.html')));
  assert.ok(read('js/app.js').indexOf("serviceWorker.register('/sw.js'") > -1);
});

cek('kinerja: app.js dipraload dan skrip bawah memakai defer', () => {
  const html = read('index.html');
  assert.match(html, /<link rel="preload" as="script" href="\/js\/app\.js\?v=[a-f0-9]{10}">/);
  for (const f of ['vendor/qrcode.js', 'config.js', 'direktori.js', 'content.js', 'konsultasi.js']) {
    assert.ok(html.indexOf('<script defer src="/js/' + f + '?v=') > -1, 'skrip tanpa defer: ' + f);
  }
  const app = read('js/app.js');
  assert.ok(app.indexOf('window.MWC_KARTU={draw:draw') > -1, 'pratinjau kartu tidak deferred');
  assert.ok(app.indexOf('function initGal()') > -1, 'grid galeri tidak deferred');
});

cek('vercel.json: sw.js no-cache dan manifest ber-content-type benar', () => {
  const v = json('vercel.json');
  const find = (src) => (v.headers || []).find((x) => x.source === src);
  const sw = find('/sw.js');
  assert.ok(sw, 'header /sw.js tidak ada');
  const swCc = sw.headers.find((x) => x.key === 'Cache-Control');
  assert.ok(swCc && /no-cache/.test(swCc.value), 'Cache-Control sw.js harus no-cache');
  const mf = find('/manifest.webmanifest');
  assert.ok(mf, 'header /manifest.webmanifest tidak ada');
  const ct = mf.headers.find((x) => x.key === 'Content-Type');
  assert.ok(ct && /application\/manifest\+json/.test(ct.value), 'Content-Type manifest salah');
});

cek('.vercelignore mengecualikan tests/ dan scripts/', () => {
  const t = read('.vercelignore');
  assert.match(t, /^tests\/\s*$/m);
  assert.match(t, /^scripts\/\s*$/m);
});

cek('package.json punya skrip test dan version:check; workflow CI menjalankan keduanya', () => {
  const pkg = json('package.json');
  assert.ok(pkg.scripts && /node tests\/run\.cjs/.test(pkg.scripts.test || ''));
  assert.ok(/sync-version\.js --check/.test(pkg.scripts['version:check'] || ''));
  const wf = read('.github/workflows/ci.yml');
  assert.match(wf, /npm ci/);
  assert.match(wf, /npm run version:check/);
  assert.match(wf, /npm test/);
});

cek('manifes rilis APK sinkron dengan config/version.properties dan jalur /unduh', () => {
  const v = json('app-version.json');
  const conf = read('app/www/js/config.js');
  const props = read('app/android/version.properties');
  const pkg = json('app/package.json');
  const vm = props.match(/^versionCode=(\d+)\s*$/m);
  const vn = props.match(/^versionName=([^\s]+)\s*$/m);
  assert.ok(vm && vn, 'version.properties tidak lengkap');
  const workCode = Number(vm[1]);
  /* Versi kerja (version.properties, config.js, package.json) boleh lebih
     baru dari manifes rilis selama APK baru belum diunggah. Manifes rilis
     tidak boleh lebih baru dari versi kerja. */
  assert.strictEqual(pkg.version, vn[1]);
  assert.match(conf, new RegExp("version: '" + vn[1].replace(/\./g, '\\.') + "'"));
  assert.match(conf, new RegExp('versionCode:\\s*' + workCode + '\\b'));
  assert.ok(Number.isInteger(v.versionCode) && v.versionCode > 0);
  assert.ok(v.versionCode <= workCode, 'manifes rilis lebih baru dari versi kerja');
  if (v.versionCode === workCode) assert.strictEqual(v.versionName, vn[1]);
  assert.match(v.downloadUrl, /^https:\/\/github\.com\/mwcnupdaren-ux\/mwcnu-pondok-aren-resmi\/releases\/download\/v[0-9.]+\/[a-z0-9.-]+\.apk$/);
  assert.ok(v.downloadUrl.indexOf(v.versionName) > -1);
  assert.ok(Number.isInteger(v.sizeBytes) && v.sizeBytes > 0);
  assert.match(v.sha256, /^[a-f0-9]{64}$/);
  assert.ok(Array.isArray(v.notes) && v.notes.length > 0);
  const ver = json('vercel.json');
  assert.ok((ver.rewrites || []).some((r) => r.source === '/unduh' && r.destination === '/'));
  const avh = (ver.headers || []).find((x) => x.source === '/app-version.json');
  assert.ok(avh && avh.headers.some((h) => h.key === 'Cache-Control' && /no-cache/.test(h.value)));
  const html = read('index.html');
  assert.match(html, /<section id="unduh"/);
  assert.match(html, /<script defer src="\/js\/unduh\.js\?v=[a-f0-9]{10}"><\/script>/);
  assert.match(html, /href="\/unduh"/);
  const appHtml = read('app/www/index.html');
  assert.ok(appHtml.indexOf('<script src="js/update.js"></script>') > -1);
  assert.ok(read('js/app.js').indexOf("'unduh'") > -1);
  assert.ok(read('js/unduh.js').indexOf('/app-version.json') > -1);
});

cek('inbox pendaftaran layanan: modul admin terhubung, aman, dan sinkron versi', () => {
  const html = read('admin/index.html');
  assert.match(html, /<script src="\/admin\/layanan\.js\?v=[a-f0-9]{10}"><\/script>/);
  const js = read('admin/layanan.js');
  assert.ok(js.indexOf('window.MWCLAYANAN') > -1, 'modul tidak mengekspor MWCLAYANAN');
  assert.ok(js.indexOf("'super_admin', 'admin', 'pengurus', 'editor'") > -1, 'guard peran UI tidak sesuai');
  assert.ok(js.indexOf(".from(") === -1, 'modul inbox tidak boleh mengakses tabel Supabase langsung');
  assert.ok(js.indexOf('getSession()') > -1, 'modul harus memakai token sesi segar');
  assert.ok(js.indexOf('HAPUS') > -1, 'hapus permanen harus memakai konfirmasi ketik HAPUS');
  const admin = read('admin/admin.js');
  assert.ok(admin.indexOf('window.MWCLAYANAN.nav(active)') > -1, 'menu inbox tidak terpasang di shell');
  assert.ok(admin.indexOf("p[0] === 'pendaftaran'") > -1, 'rute #/pendaftaran tidak terdaftar');
  assert.ok(admin.indexOf('window.MWCLAYANAN.stop()') > -1, 'modul inbox tidak dihentikan saat pindah rute');
  assert.ok(admin.indexOf('window.MWCLAYANAN.summary()') > -1, 'kartu ringkasan beranda tidak terhubung');
  const css = read('admin/admin.css');
  assert.ok(css.indexOf('.ly-panel{') > -1, 'gaya inbox layanan tidak ada');
  const r = spawnSync(process.execPath, ['--check', 'admin/layanan.js'], { cwd: ROOT, encoding: 'utf8' });
  assert.strictEqual(r.status, 0, (r.stderr || '') + (r.stdout || ''));
  const r2 = spawnSync(process.execPath, ['--check', 'admin/admin.js'], { cwd: ROOT, encoding: 'utf8' });
  assert.strictEqual(r2.status, 0, (r2.stderr || '') + (r2.stdout || ''));
});

cek('inbox pendaftaran layanan: migrasi 010 idempotent, rollback, ACL service_role, Edge verify_jwt', () => {
  const sql = read('supabase/consultation/consultation_010_inbox_layanan.sql');
  const rb = read('supabase/consultation/consultation_010_rollback.sql');
  assert.match(sql, /add column if not exists diarsipkan_at/);
  assert.match(sql, /create table if not exists public\.layanan_admin_audit/);
  assert.match(sql, /enable row level security/);
  assert.match(sql, /from public, anon, authenticated;/);
  assert.match(sql, /to service_role;/);
  assert.ok(!/drop\s+table\s+(if\s+exists\s+)?public\.(majelis_registrations|ambulance_requests)/i.test(sql), 'migrasi 010 tidak boleh menghapus tabel 009');
  for (const fn of [
    'consultation_svc_layanan_peran',
    'consultation_svc_layanan_daftar',
    'consultation_svc_layanan_detail',
    'consultation_svc_layanan_status',
    'consultation_svc_layanan_arsip',
    'consultation_svc_layanan_hapus',
  ]) {
    assert.ok(sql.indexOf(fn) > -1, 'RPC tidak ada di migrasi 010: ' + fn);
    assert.ok(rb.indexOf(fn) > -1, 'rollback 010 tidak membatalkan: ' + fn);
  }
  assert.ok(rb.indexOf('begin;') > -1 && rb.indexOf('commit;') > -1);
  assert.ok(rb.indexOf('to_regprocedure') > -1 && rb.indexOf('to_regclass') > -1);
  const cfg = read('supabase/config.toml');
  assert.match(cfg, /\[functions\.service-registration-admin\]\r?\nverify_jwt\s*=\s*true/);
  const edge = read('supabase/functions/service-registration-admin/index.ts');
  assert.ok(edge.indexOf('authenticateLayananStaff') > -1, 'Edge tidak memakai autentikasi pengelola layanan');
  assert.ok(edge.indexOf('guardRateLimit') > -1, 'Edge tidak memakai rate limit');
  assert.ok(edge.indexOf('layanan-admin-tulis') > -1 && edge.indexOf('layanan-admin-baca') > -1, 'kebijakan rate limit inbox belum dipakai');
  for (const fn of [
    'consultation_svc_layanan_daftar',
    'consultation_svc_layanan_detail',
    'consultation_svc_layanan_status',
    'consultation_svc_layanan_arsip',
    'consultation_svc_layanan_hapus',
  ]) {
    assert.ok(edge.indexOf(fn) > -1, 'Edge tidak memanggil RPC: ' + fn);
  }
});

cek('GTM ditunda setelah load/idle dan cuplikan AdSense resmi terpasang di head', () => {
  const html = read('index.html');
  const head = html.slice(0, html.indexOf('</head>'));
  assert.ok(!/<script[^>]+src=["']https:\/\/www\.googletagmanager\.com/i.test(head), 'GTM masih dimuat eager di head');
  assert.ok(html.indexOf('https://www.googletagmanager.com/gtm.js?id=GTM-KH6JG9FF') > -1, 'GTM hilang dari pemuat tertunda');
  assert.ok(html.indexOf('requestIdleCallback') > -1 && html.indexOf("addEventListener('load'") > -1, 'pemuat tertunda tidak menunggu load/idle');
  const ads = head.match(/<script\b[^>]*src=["']https:\/\/pagead2\.googlesyndication\.com\/pagead\/js\/adsbygoogle\.js\?client=ca-pub-9830488868765281["'][^>]*>/g) || [];
  assert.strictEqual(ads.length, 1, 'cuplikan AdSense resmi harus ada tepat satu kali di head');
  assert.ok(/\basync\b/.test(ads[0]), 'cuplikan AdSense harus async');
  assert.ok(/\bcrossorigin=["']anonymous["']/.test(ads[0]), 'cuplikan AdSense harus crossorigin anonymous');
  assert.ok(/id=["']mwc-adsense-loader["']/.test(ads[0]), 'cuplikan AdSense harus memakai id mwc-adsense-loader');
  assert.ok(read('js/app.js').indexOf("getElementById('mwc-adsense-loader')") > -1, 'app.js tidak berbagi loader AdSense');
});

cek('backup database tersedia lewat npm run backup:db dan folder backup di-ignore', () => {
  const pkg = json('package.json');
  assert.ok(pkg.scripts && /backup-db\.cjs/.test(pkg.scripts['backup:db'] || ''), 'skrip backup:db belum ada');
  assert.ok(fs.existsSync(path.join(ROOT, 'scripts', 'backup-db.cjs')), 'scripts/backup-db.cjs tidak ada');
  assert.match(read('.gitignore'), /^\/backups\/\s*$/m);
  assert.ok(fs.existsSync(path.join(ROOT, 'docs', 'staging-observability-dan-performa.md')), 'dokumen operasional staging tidak ada');
});

cek('jadwal terbit artikel & thumbnail video YouTube terpasang di web, APK, CSS, dan CMS', () => {
  const content = read('js/content.js');
  assert.ok(content.indexOf('function isFutureDate') > -1 && content.indexOf('function visibleData') > -1, 'filter jadwal web belum ada');
  assert.ok(content.indexOf('todayWIB') > -1, 'filter jadwal harus memakai tanggal WIB');
  const apk = read('app/www/js/api.js');
  assert.ok(apk.indexOf('function isFutureDate') > -1 && apk.indexOf('function hideScheduled') > -1, 'filter jadwal APK belum ada');
  assert.ok(apk.indexOf('cachedContent: function () { return hideScheduled') > -1, 'cache APK harus ikut menyaring artikel terjadwal');
  const meta = read('api/article-meta.js');
  assert.ok(meta.indexOf('if(isFutureDate(d.tanggal))') > -1, 'SSR artikel harus menolak artikel terjadwal');
  const sm = read('api/sitemap.js');
  assert.ok(sm.indexOf('if (isFutureDate(tanggal)) continue;') > -1, 'sitemap harus melewati artikel terjadwal');
  const admin = read('admin/admin.js');
  assert.ok(admin.indexOf("scheduled: { l: 'Terjadwal'") > -1, 'status Terjadwal di CMS belum ada');
  assert.ok(admin.indexOf("'Simpan & jadwalkan'") > -1, 'label simpan terjadwal belum ada');
  assert.ok(admin.indexOf("x.type === 'berita'") > -1 && admin.indexOf('tanggal:data->>tanggal') > -1, 'status terjadwal harus khusus berita dan dashboard membaca tanggal');
  const app = read('js/app.js');
  assert.ok(app.indexOf('class="avid-thumb"') > -1, 'thumbnail video artikel belum dirender');
  assert.ok(app.indexOf('/hqdefault.jpg" alt="" loading="lazy"') > -1, 'gambar thumbnail YouTube belum dipakai');
  const css = read('css/style.css');
  assert.ok(css.indexOf('.avid-thumb{') > -1 && css.indexOf('.avid-thumb img{') > -1, 'gaya thumbnail video belum ada');
  const ver = json('vercel.json');
  const csp = (ver.headers || []).flatMap((h) => h.headers || []).find((x) => x.key === 'Content-Security-Policy');
  assert.ok(csp && /img-src[^;]*https:/.test(csp.value), 'CSP harus mengizinkan gambar https (i.ytimg.com)');
});

cek('persiapan Fase 2E sinkron dengan public.content_items dan tanpa sisa heredoc', () => {
  const dir = path.join(ROOT, 'PHASE-2E-BACKFILL-PREPARATION');
  for (const f of fs.readdirSync(dir)) {
    const t = read('PHASE-2E-BACKFILL-PREPARATION/' + f);
    assert.ok(!/\bSQLEOF\b|^echo done\s*$/m.test(t), 'sisa heredoc di ' + f);
  }
  const mapping = json('PHASE-2E-BACKFILL-PREPARATION/05-APPROVED-MAPPING.json');
  assert.strictEqual(mapping.mappings.length, 13);
  assert.strictEqual(mapping.mappings.filter((m) => m.action === 'backfill').length, 12);
  assert.strictEqual(mapping.mappings.filter((m) => m.action === 'preserve').length, 1);
  for (const f of ['01-PRECHECK.sql', '02-BACKFILL.sql', '03-POSTCHECK.sql', '04-ROLLBACK.sql', '05-PRODUCTION-EXECUTE.sql']) {
    const sql = read('PHASE-2E-BACKFILL-PREPARATION/' + f);
    assert.ok(sql.indexOf('public.content_items') > -1, f + ' tidak menargetkan public.content_items');
    assert.ok(!/public\.articles\b/.test(sql), f + ' masih menargetkan articles');
  }
  const schema = read('supabase/schema.sql');
  assert.ok(schema.indexOf('create table if not exists public.content_items') > -1);
  const sitemap = read('api/sitemap.js');
  assert.ok(sitemap.indexOf("data->>'slug'") > -1 || sitemap.indexOf("data-%3E%3Eslug") > -1, 'sitemap tidak membaca data->>\'slug\'');
});

if (failed) process.exit(1);
console.log('\nSEMUA UJI STATIS LULUS');
