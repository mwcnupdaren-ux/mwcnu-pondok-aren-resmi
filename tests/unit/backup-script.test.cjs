/* Uji skrip backup database tanpa koneksi nyata: validasi konfigurasi,
   mode dry-run tidak membocorkan kredensial, dan pesan pg_dump hilang. */
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..', '..');
const SCRIPT = path.join(ROOT, 'scripts', 'backup-db.cjs');

function run(args, extraEnv) {
  const env = Object.assign({}, process.env);
  delete env.DATABASE_URL;
  delete env.DIRECT_URL;
  delete env.SUPABASE_DB_URL;
  delete env.BACKUP_DIR;
  Object.assign(env, extraEnv || {});
  return spawnSync(process.execPath, [SCRIPT].concat(args || []), { cwd: ROOT, env, encoding: 'utf8' });
}

(async () => {
  let failed = 0;
  const cek = (label, fn) => {
    try { fn(); console.log('OK   ' + label); }
    catch (e) { failed++; console.log('GAGAL ' + label + ' -> ' + e.message); }
  };

  cek('tanpa DATABASE_URL -> exit 2 dengan pesan jelas', () => {
    const r = run(['--dry-run']);
    assert.strictEqual(r.status, 2);
    assert.match(r.stderr || '', /DATABASE_URL belum diatur/);
  });

  cek('URL bukan postgresql ditolak', () => {
    const r = run(['--dry-run'], { DATABASE_URL: 'https://example.com/db' });
    assert.strictEqual(r.status, 2);
    assert.match(r.stderr || '', /postgresql:\/\//);
  });

  cek('dry-run valid: target backup dilaporkan tanpa membocorkan sandi', () => {
    const secret = 'SandiRahasiaUji123';
    const r = run(['--dry-run'], { DATABASE_URL: 'postgresql://user:' + secret + '@db.example.supabase.co:5432/postgres?sslmode=require' });
    assert.strictEqual(r.status, 0, r.stderr || '');
    assert.match(r.stdout || '', /Dry-run: konfigurasi database valid/);
    assert.match(r.stdout || '', /backups[\\/]+mwcnu-db-\d{8}T\d{6}Z\.dump/);
    assert.ok((r.stdout + r.stderr).indexOf(secret) === -1, 'sandi bocor ke output');
    assert.ok((r.stdout + r.stderr).indexOf('db.example.supabase.co') === -1, 'host bocor ke output');
  });

  cek('backup nyata tanpa pg_dump dianggap gagal terkendali', () => {
    const tmp = path.join(ROOT, '.tmp-backup-test-' + Date.now());
    try {
      const r = run([], {
        DATABASE_URL: 'postgresql://user:pass@127.0.0.1:5432/postgres',
        BACKUP_DIR: tmp,
        PATH: path.join(ROOT, '.tmp-path-kosong-' + Date.now())
      });
      assert.ok(r.status === 1 || r.status === 2, 'status tidak terduga: ' + r.status);
      assert.match(r.stderr || '', /pg_dump/i);
    } finally {
      try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (e) {}
    }
  });

  if (failed) {
    console.log('\nADA ' + failed + ' UJI GAGAL (BACKUP DATABASE)');
    process.exit(1);
  }
  console.log('\nSEMUA BACKUP DATABASE LULUS');
})();
