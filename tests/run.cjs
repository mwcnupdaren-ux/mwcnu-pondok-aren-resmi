/* Penjalan uji: unit (Node murni) lalu browser (Puppeteer).
   Setiap berkas dijalankan sebagai proses terpisah agar kegagalan atau
   browser yang menggantung tidak menjatuhkan seluruh rangkaian.
   Gunakan TEST_SKIP_BROWSER=1 untuk menjalankan unit saja (mis. mesin tanpa
   Chrome); CI tetap menjalankan keduanya. */
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const UNIT_DIR = path.join(__dirname, 'unit');
const BROWSER_DIR = path.join(__dirname, 'browser');

function listTests(dir, label) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir)
    .filter((f) => /\.test\.cjs$/.test(f))
    .sort()
    .map((f) => ({ file: path.join(dir, f), rel: label + '/' + f, label }));
}

const tests = listTests(UNIT_DIR, 'unit');
if (process.env.TEST_SKIP_BROWSER !== '1' && process.env.TEST_ONLY !== 'unit') {
  tests.push(...listTests(BROWSER_DIR, 'browser'));
}

if (!tests.length) {
  console.error('Tidak ada berkas uji di tests/.');
  process.exit(1);
}

let failed = 0;
const started = Date.now();
for (const t of tests) {
  console.log('\n=== ' + t.rel + ' ===');
  const r = spawnSync(process.execPath, [t.file], {
    cwd: ROOT,
    stdio: 'inherit',
    env: process.env,
    timeout: t.label === 'browser' ? 300000 : 120000
  });
  if (r.error && r.error.code === 'ETIMEDOUT') {
    failed++;
    console.error('WAKTU HABIS: ' + t.rel);
  } else if (r.status !== 0) {
    failed++;
    console.error('GAGAL: ' + t.rel + ' (exit ' + r.status + ')');
  }
}

const secs = ((Date.now() - started) / 1000).toFixed(1);
if (failed) {
  console.error('\n' + failed + ' dari ' + tests.length + ' berkas uji GAGAL (' + secs + ' detik).');
  process.exit(1);
}
console.log('\nSEMUA ' + tests.length + ' BERKAS UJI LULUS (' + secs + ' detik).');
