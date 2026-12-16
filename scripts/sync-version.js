#!/usr/bin/env node
/* Sinkronisasi versi aset lokal (?v=<hash>) di HTML dan js/content.js.
   Versi = 10 karakter pertama SHA-256 isi berkas, jadi berubah otomatis
   hanya bila isi berkas berubah (tidak perlu naikkan angka manual).

   Pakai:
     node scripts/sync-version.js          -> tulis perubahan
     node scripts/sync-version.js --check  -> gagal (exit 1) bila ada yang usang
*/
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.resolve(__dirname, '..');
const CHECK = process.argv.includes('--check');
const HTML_FILES = [
  'index.html',
  'admin/index.html',
  'konsultasi-staf.html',
  'verifikasi.html',
  'privasi.html'
];

/* Hash dihitung dari isi berakhiran LF. Git menyimpan blob dengan LF,
   sedangkan checkout Windows dapat memakai CRLF; tanpa normalisasi ini
   versi di mesin pengembang berbeda dari runner CI Linux. */
function hashText(s) {
  return crypto.createHash('sha256')
    .update(String(s).replace(/\r\n/g, '\n'), 'utf8')
    .digest('hex').slice(0, 10);
}
function hashFile(rel) {
  return hashText(fs.readFileSync(path.join(ROOT, rel), 'utf8'));
}

/* content.js memuat app.js lewat string, jadi perbarui dulu sebelum HTML
   di-hash (index.html merujuk ?v=<hash isi content.js>). */
function updateContentJs() {
  const rel = 'js/content.js';
  const before = fs.readFileSync(path.join(ROOT, rel), 'utf8');
  const appVer = hashFile('js/app.js');
  const after = before.replace(
    /(['"])(\/?js\/app\.js)(?:\?v=[A-Za-z0-9._-]+)?(['"])/g,
    (m, q1, base, q2) => q1 + base + '?v=' + appVer + q2
  );
  return { rel, before, after };
}

function updateHtml(rel, pendingHashes) {
  const before = fs.readFileSync(path.join(ROOT, rel), 'utf8');
  const after = before.replace(
    /((?:src|href)=["'])(\/(?:js|css|admin)\/[^"'?#]+\.(?:js|css))(?:\?v=[^"'#]*)?(["'])/gi,
    (m, pre, url, post) => {
      const local = url.replace(/^\/+/, '');
      if (!fs.existsSync(path.join(ROOT, local))) return m;
      const ver = pendingHashes.get(local) || hashFile(local);
      return pre + url + '?v=' + ver + post;
    }
  );
  return { rel, before, after };
}

const contentTarget = updateContentJs();
const pendingHashes = new Map();
if (contentTarget.before !== contentTarget.after) {
  pendingHashes.set(contentTarget.rel, hashText(contentTarget.after));
}
const targets = [contentTarget, ...HTML_FILES.map((rel) => updateHtml(rel, pendingHashes))];
let stale = 0;
for (const t of targets) {
  if (t.before === t.after) continue;
  stale++;
  if (CHECK) {
    console.log('USANG  ' + t.rel);
  } else {
    fs.writeFileSync(path.join(ROOT, t.rel), t.after, 'utf8');
    console.log('DIPERBARUI  ' + t.rel);
  }
}
if (CHECK) {
  if (stale) {
    console.log('\n' + stale + ' berkas punya versi aset usang. Jalankan: npm run version:sync');
    process.exit(1);
  }
  console.log('Semua versi aset sinkron.');
} else if (!stale) {
  console.log('Semua versi aset sudah sinkron.');
}
