#!/usr/bin/env node
/* Backup logis database PostgreSQL/Supabase memakai pg_dump (format custom).

   Kredensial TIDAK disimpan di repo dan tidak ditaruh di argumen proses:
   skrip membaca DATABASE_URL (atau DIRECT_URL / SUPABASE_DB_URL), memecahnya
   menjadi variabel lingkungan libpq untuk proses anak, lalu menghapus berkas
   setengah jadi bila pg_dump gagal.

   Pakai:
     DATABASE_URL="postgresql://..." node scripts/backup-db.cjs
     node scripts/backup-db.cjs --dry-run   (hanya cek konfigurasi & lokasi)

   Hasil: backups/mwcnu-db-<UTC>.dump + .sha256 (folder di-ignore git). */
'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');

function fail(message, code) {
  console.error(message);
  process.exit(code == null ? 1 : code);
}

if (args.includes('--help') || args.includes('-h')) {
  console.log('Pakai: DATABASE_URL="postgresql://..." node scripts/backup-db.cjs [--dry-run]');
  process.exit(0);
}

const rawUrl = String(process.env.DATABASE_URL || process.env.DIRECT_URL || process.env.SUPABASE_DB_URL || '').trim();
if (!rawUrl) {
  fail('DATABASE_URL belum diatur. Contoh: DATABASE_URL="postgresql://..." node scripts/backup-db.cjs', 2);
}

let u;
try {
  u = new URL(rawUrl);
} catch (e) {
  fail('DATABASE_URL bukan URL valid. Gunakan format postgresql://user:pass@host:port/db?sslmode=require.', 2);
}
if (!/^postgres(ql)?:$/i.test(u.protocol)) {
  fail('DATABASE_URL harus memakai skema postgresql:// atau postgres://.', 2);
}
if (!u.hostname || !u.pathname || u.pathname === '/') {
  fail('DATABASE_URL tidak memuat host atau nama database.', 2);
}

const outDir = process.env.BACKUP_DIR ? path.resolve(process.env.BACKUP_DIR) : path.join(ROOT, 'backups');
const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
const baseName = 'mwcnu-db-' + stamp;
const dumpPath = path.join(outDir, baseName + '.dump');

if (dryRun) {
  console.log('Dry-run: konfigurasi database valid. Target backup: ' + path.relative(ROOT, dumpPath));
  process.exit(0);
}

fs.mkdirSync(outDir, { recursive: true });

const env = Object.assign({}, process.env, {
  PGHOST: u.hostname,
  PGPORT: u.port || '5432',
  PGDATABASE: decodeURIComponent(u.pathname.replace(/^\//, ''))
});
if (u.username) env.PGUSER = decodeURIComponent(u.username);
if (u.password) env.PGPASSWORD = decodeURIComponent(u.password);
const sslmode = u.searchParams.get('sslmode') || u.searchParams.get('ssl');
if (sslmode) env.PGSSLMODE = sslmode;
else env.PGSSLMODE = 'require';
/* Variabel DATABASE_URL tidak perlu diteruskan ke proses pg_dump. */
delete env.DATABASE_URL;
delete env.DIRECT_URL;
delete env.SUPABASE_DB_URL;

const result = spawnSync('pg_dump', ['--format=custom', '--no-owner', '--no-privileges', '--file', dumpPath], {
  env,
  stdio: ['ignore', 'inherit', 'inherit']
});

if (result.error) {
  if (result.error.code === 'ENOENT') {
    fail('pg_dump tidak ditemukan. Pasang PostgreSQL client tools (pg_dump) lalu jalankan ulang.', 2);
  }
  fail('Gagal menjalankan pg_dump: ' + result.error.code, 1);
}
if (result.status !== 0) {
  try { fs.rmSync(dumpPath, { force: true }); } catch (e) {}
  fail('pg_dump gagal (exit ' + result.status + '). Berkas parsial dihapus.', 1);
}

let size = 0;
try {
  size = fs.statSync(dumpPath).size;
} catch (e) {
  fail('Berkas backup tidak ditemukan setelah pg_dump selesai.', 1);
}
if (!size) {
  try { fs.rmSync(dumpPath, { force: true }); } catch (e) {}
  fail('Berkas backup kosong; proses dihentikan.', 1);
}

const hash = crypto.createHash('sha256').update(fs.readFileSync(dumpPath)).digest('hex');
fs.writeFileSync(dumpPath + '.sha256', hash + '  ' + path.basename(dumpPath) + '\n', 'utf8');

console.log('Backup tersimpan: ' + path.relative(ROOT, dumpPath) + ' (' + size + ' byte)');
console.log('SHA-256: ' + hash);
