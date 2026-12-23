/* Pemeriksaan statis pemisahan foto profil dan foto KTA:
   - migrasi social_003 (kolom, pemindahan foto lama, constraint, RPC)
   - media.js (avatar bebas, passport latar putih, deteksi foto sama)
   - api.js (kolom foto_kta_url, upload prefix kta, RPC set_kta_photo)
   - layar profil/KTA/kartu (sumber foto terpisah) dan admin (dua foto). */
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

cek('sintaks JS berkas foto profil/KTA valid', () => {
  for (const rel of [
    'admin/admin.js',
    'app/www/js/api.js',
    'app/www/js/media.js',
    'app/www/js/card.js',
    'app/www/js/screens/profil.js',
    'app/www/js/screens/kta.js',
  ]) {
    const r = spawnSync(process.execPath, ['--check', rel], { cwd: ROOT, encoding: 'utf8' });
    assert.strictEqual(r.status, 0, rel + ': ' + (r.stderr || '') + (r.stdout || ''));
  }
});

cek('migrasi social_003: kolom foto_kta_url, pindah foto lama, constraint, RPC terpisah', () => {
  const sql = read('supabase/social_003_foto_profil_kta.sql');
  assert.match(sql, /alter table public\.profiles add column if not exists foto_kta_url text;/);
  assert.match(sql, /update public\.profiles\s+set foto_kta_url = btrim\(foto_url\),\s+foto_url = null/);
  assert.match(sql, /where foto_kta_url is null\s+and foto_url is not null/);
  assert.match(sql, /drop constraint if exists profiles_foto_beda/);
  assert.match(sql, /add constraint profiles_foto_beda/);
  assert.match(sql, /btrim\(foto_url\) <> btrim\(foto_kta_url\)/);
  assert.match(sql, /create or replace function public\.set_profile_photo\(p_url text\)/);
  assert.match(sql, /create or replace function public\.set_kta_photo\(p_url text\)/);
  assert.match(sql, /Foto profil tidak boleh sama dengan foto KTA/);
  assert.match(sql, /Foto KTA tidak boleh sama dengan foto profil/);
  /* Validasi URL & kepemilikan folder <uid>/ di kedua RPC. */
  const ownerChecks = sql.match(/strpos\(v, '\/komunitas\/' \|\| uid::text \|\| '\/'\) = 0/g) || [];
  assert.ok(ownerChecks.length >= 2, 'pemeriksaan folder pemilik kurang: ' + ownerChecks.length);
  const revokes = sql.match(/revoke all on function public\.set_(?:profile|kta)_photo\(text\) from public, anon;/g) || [];
  assert.strictEqual(revokes.length, 2, 'revoke kedua RPC kurang');
  const grants = sql.match(/grant execute on function public\.set_(?:profile|kta)_photo\(text\) to authenticated, service_role;/g) || [];
  assert.strictEqual(grants.length, 2, 'grant kedua RPC kurang');
  assert.ok(!/drop\s+table\s+(if\s+exists\s+)?public\.profiles/i.test(sql), 'migrasi tidak boleh menghapus profiles');
  assert.ok(!/service_role\s+key|eyJ[A-Za-z0-9_-]{20,}/.test(sql), 'tidak boleh memuat kredensial');
  assert.match(sql, /begin;/);
  assert.match(sql, /commit;/);
});

cek('media.js: avatar bebas, passport 3×4 latar putih, deteksi foto sama', () => {
  const m = read('app/www/js/media.js');
  assert.match(m, /function avatar\(file, opts\)/);
  assert.match(m, /function passport\(file, opts\)/);
  assert.match(m, /function periksaPasFoto\(ctx, w, h\)/);
  assert.match(m, /Latar belakang foto belum putih polos/);
  assert.match(m, /function sameAsPhoto\(source, url\)/);
  assert.match(m, /function signature\(source\)/);
  assert.match(m, /function sameSignature\(a, b\)/);
  assert.match(m, /avatar:\s*avatar/);
  assert.match(m, /passport:\s*passport/);
  assert.match(m, /sameAsPhoto:\s*sameAsPhoto/);
  /* avatar tidak memakai pemeriksaan latar putih/passport. */
  const av = m.slice(m.indexOf('function avatar(file, opts)'), m.indexOf('function signature(source)'));
  assert.ok(av.indexOf('periksaPasFoto') === -1 && av.indexOf('Latar belakang') === -1, 'avatar harus bebas latar');
});

cek('api.js: foto_kta_url dipetakan, upload kta-, RPC setKtaPhoto', () => {
  const api = read('app/www/js/api.js');
  assert.match(api, /foto_kta_url:\s*p\.foto_kta_url \|\| ''/);
  assert.match(api, /kind === 'kta' \? 'kta' : 'post'/);
  assert.match(api, /function setKtaPhoto\(url\)/);
  assert.match(api, /'\/rest\/v1\/rpc\/set_kta_photo'/);
  assert.match(api, /setKtaPhoto:\s*setKtaPhoto/);
  assert.match(api, /<uid>\/kta-\.\.\.\.jpg/);
});

cek('profil.js: foto profil bebas, tolak sama dengan foto KTA, RPC set_profile_photo', () => {
  const p = read('app/www/js/screens/profil.js');
  assert.ok(p.indexOf('MWC_MEDIA.avatar(file)') > -1, 'profil harus memakai avatar()');
  assert.ok(p.indexOf('MWC_MEDIA.passport') === -1, 'profil tidak boleh memakai passport()');
  assert.ok(p.indexOf("MWC.api.uploadImage(hasil.blob, 'avatar')") > -1);
  assert.ok(p.indexOf('MWC.api.setProfilePhoto(unggah.url)') > -1);
  assert.ok(p.indexOf('foto_kta_url') > -1);
  assert.ok(p.indexOf('Foto profil tidak boleh sama dengan foto KTA') > -1);
  assert.ok(p.indexOf('Ganti foto profil') > -1);
  assert.ok(p.indexOf('UI.avatar(p.nama || ST.displayName(), \'lg\', p.foto_url)') > -1);
});

cek('kta.js: foto KTA formal, tolak sama dengan foto profil, upload kta- & RPC set_kta_photo', () => {
  const k = read('app/www/js/screens/kta.js');
  assert.ok(k.indexOf('MWC_MEDIA.passport(file)') > -1, 'KTA harus memakai passport()');
  assert.ok(k.indexOf('p.foto_kta_url') > -1, 'panel/kartu memakai foto_kta_url');
  assert.ok(k.indexOf('MWC.api.uploadImage(hasil.blob, \'kta\')') > -1);
  assert.ok(k.indexOf('MWC.api.setKtaPhoto(unggah.url)') > -1);
  assert.ok(k.indexOf('Foto KTA tidak boleh sama dengan foto profil') > -1);
  assert.ok(k.indexOf('pas foto formal 3×4') > -1);
  assert.ok(k.indexOf('Harus berbeda dari foto profil') > -1);
  assert.ok(k.indexOf('setProfilePhoto') === -1, 'layar KTA tidak boleh menulis foto profil');
});

cek('card.js & feed.js: kartu memakai foto KTA, avatar linimasa tetap foto profil', () => {
  const card = read('app/www/js/card.js');
  assert.match(card, /foto:\s*p\.foto_kta_url \|\| ''/);
  assert.match(card, /mediaSrc\(profile && profile\.foto_kta_url\)/);
  assert.ok(card.indexOf('profile && profile.foto_url') === -1, 'kartu tidak boleh memakai foto profil');
  const feed = read('app/www/js/feed.js');
  assert.match(feed, /ST\.profile\.foto_url/);
});

cek('admin: dialog menampilkan foto profil & foto KTA terpisah dengan keterangan', () => {
  const admin = read('admin/admin.js');
  assert.match(admin, /var fotoProfil = safeMediaURL\(p\.foto_url \|\| ''\)/);
  assert.match(admin, /var fotoKta = safeMediaURL\(p\.foto_kta_url \|\| ''\)/);
  assert.ok(admin.indexOf('Foto profil (bebas)') > -1);
  assert.ok(admin.indexOf('Foto KTA (wajib formal 3×4, latar putih)') > -1);
  assert.ok(admin.indexOf('alt="Foto profil anggota"') > -1);
  assert.ok(admin.indexOf('alt="Foto KTA anggota"') > -1);
  assert.ok(admin.indexOf('Periksa foto KTA sebelum verifikasi') > -1);
  const css = read('admin/admin.css');
  assert.match(css, /\.tbl-photos\{/);
  assert.match(css, /\.tbl-photo\{/);
});

if (failed) process.exit(1);
console.log('\nSEMUA UJI FOTO PROFIL & KTA LULUS');
