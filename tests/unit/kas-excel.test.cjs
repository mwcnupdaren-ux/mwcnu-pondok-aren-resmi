/* Uji logika pembaca laporan keuangan Excel/CSV (admin/excel.js) beserta
   penjaga statis integrasi CMS dan renderer publik laporan kas. */
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..', '..');
function plain(v) { return JSON.parse(JSON.stringify(v)); }
let failed = 0;
function cek(label, fn) {
  try { fn(); console.log('OK   ' + label); }
  catch (e) { failed++; console.log('GAGAL ' + label + ' -> ' + e.message); }
}
function read(rel) { return fs.readFileSync(path.join(ROOT, rel), 'utf8'); }

function loadExcel() {
  const ctx = { console };
  ctx.window = ctx;
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  vm.runInContext(read('admin/excel.js'), ctx, { filename: 'excel.js' });
  return ctx.MWCExcel;
}
function financeCsv(rows, sheetName) {
  const X = loadExcel();
  return X.extractFinance({ sheets: [{ name: sheetName || 'Laporan', rows: rows }] });
}
function financeCsvText(text, sheetName) {
  const X = loadExcel();
  return X.extractFinance({ sheets: [{ name: sheetName || 'Laporan', rows: X.parseCsv(text) }] });
}

const X = loadExcel();

cek('sintaks JS laporan kas valid', () => {
  for (const rel of ['admin/excel.js', 'admin/admin.js', 'js/app.js']) {
    const r = spawnSync(process.execPath, ['--check', rel], { cwd: ROOT, encoding: 'utf8' });
    assert.strictEqual(r.status, 0, rel + ': ' + (r.stderr || '') + (r.stdout || ''));
  }
});

cek('parseNumber membaca format angka Indonesia, mata uang, dan negatif', () => {
  assert.strictEqual(X.parseNumber('Rp 1.250.000'), 1250000);
  assert.strictEqual(X.parseNumber('Rp. 2.500.000'), 2500000);
  assert.strictEqual(X.parseNumber('1,250,000'), 1250000);
  assert.strictEqual(X.parseNumber('12.500,50'), 12500.5);
  assert.strictEqual(X.parseNumber('2,5'), 2.5);
  assert.strictEqual(X.parseNumber('(Rp 5.000)'), -5000);
  assert.strictEqual(X.parseNumber('5.000-'), -5000);
  assert.strictEqual(X.parseNumber('-1.000'), -1000);
  assert.strictEqual(X.parseNumber(750000), 750000);
  assert.strictEqual(X.parseNumber('Februari'), null);
  assert.strictEqual(X.parseNumber(''), null);
});

cek('parseDate mengenali ISO, tanggal Indonesia, nama bulan, dan serial Excel', () => {
  assert.strictEqual(X.parseDate('2026-01-31'), '2026-01-31');
  assert.strictEqual(X.parseDate('31/01/2026'), '2026-01-31');
  assert.strictEqual(X.parseDate('31-01-26'), '2026-01-31');
  assert.strictEqual(X.parseDate('31 Januari 2026'), '2026-01-31');
  assert.strictEqual(X.parseDate('5 Jan 26'), '2026-01-05');
  assert.strictEqual(X.parseDate('Jan 5, 2026'), '2026-01-05');
  assert.strictEqual(X.parseDate(46023), '2026-01-01');
  assert.strictEqual(X.parseDate(''), '');
  assert.strictEqual(X.parseDate('bukan tanggal'), 'bukan tanggal');
});

cek('parseCsv menangani BOM, pemisah titik koma, kutip, dan baris kosong', () => {
  const csv = '\ufeff"Tanggal";"Uraian";"Jenis";"Jumlah"\r\n31/01/2026;"Iuran; ""warga""";"Masuk";"Rp 1.250.000"\r\n\r\n';
  const rows = X.parseCsv(csv);
  assert.deepStrictEqual(plain(rows[0]), ['Tanggal', 'Uraian', 'Jenis', 'Jumlah']);
  assert.deepStrictEqual(plain(rows[1]), ['31/01/2026', 'Iuran; "warga"', 'Masuk', 'Rp 1.250.000']);
  assert.strictEqual(rows.length, 2);
  const tab = X.parseCsv('Bulan\tPemasukan\tPengeluaran\nJanuari 2026\t1000\t500');
  assert.deepStrictEqual(plain(tab[1]), ['Januari 2026', '1000', '500']);
});

cek('extractFinance: tabel transaksi Jenis/Jumlah, total, arus kas, & baris TOTAL diabaikan', () => {
  const csv = 'Tanggal,Uraian,Jenis,Jumlah\n' +
    '2026-01-05,Iuran anggota,Masuk,1500000\n' +
    '2026-01-12,Listrik kantor,Keluar,250000\n' +
    '2026-02-03,Iuran anggota,Masuk,1000000\n' +
    '2026-02-10,Santunan yatim,Keluar,350000\n' +
    'TOTAL,,,1900000\n';
  const r = financeCsvText(csv, 'Transaksi');
  assert.strictEqual(r.ok, true);
  assert.strictEqual(r.transaksiTotal, 4);
  assert.strictEqual(r.transaksi.length, 4);
  assert.strictEqual(r.pemasukan, 2500000);
  assert.strictEqual(r.pengeluaran, 600000);
  assert.strictEqual(r.saldo_awal, null);
  assert.strictEqual(r.saldo, null);
  assert.strictEqual(r.periode, 'Januari – Februari 2026');
  assert.strictEqual(r.arus_kas.length, 2);
  assert.deepStrictEqual(plain(r.arus_kas[0]), { bulan: 'Jan 2026', masuk: 1500000, keluar: 250000 });
  assert.deepStrictEqual(plain(r.arus_kas[1]), { bulan: 'Feb 2026', masuk: 1000000, keluar: 350000 });
  // Transaksi terbaru lebih dulu.
  assert.strictEqual(r.transaksi[0].tanggal, '2026-02-10');
  assert.ok(r.catatan.some((n) => /Saldo awal\/akhir tidak dicantumkan/.test(n)));
});

cek('extractFinance: kolom Pemasukan/Pengeluaran terpisah, satu baris dapat dua jenis', () => {
  const csv = 'Tanggal,Uraian,Pemasukan,Pengeluaran,Kategori\n' +
    '2026-01-05,Iuran,1500000,,Iuran\n' +
    '2026-01-20,Operasional,,500000,Kantor\n' +
    '2026-01-21,Campuran,200000,100000,Lain\n';
  const r = financeCsvText(csv);
  assert.strictEqual(r.transaksiTotal, 4);
  assert.strictEqual(r.pemasukan, 1700000);
  assert.strictEqual(r.pengeluaran, 600000);
  assert.strictEqual(r.arus_kas.length, 1);
  assert.deepStrictEqual(plain(r.arus_kas[0]), { bulan: 'Jan 2026', masuk: 1700000, keluar: 600000 });
  assert.strictEqual(r.transaksi.filter((t) => t.uraian === 'Campuran').length, 2);
  assert.strictEqual(r.transaksi.filter((t) => t.uraian === 'Campuran' && t.jenis === 'masuk')[0].kategori, 'Lain');
});

cek('extractFinance: tabel arus kas bulanan saja', () => {
  const csv = 'Bulan,Pemasukan,Pengeluaran\nJanuari 2026,1500000,250000\nFebruari 2026,1000000,350000\n';
  const r = financeCsvText(csv, 'Arus Kas');
  assert.strictEqual(r.transaksiTotal, 0);
  assert.strictEqual(r.arus_kas.length, 2);
  assert.strictEqual(r.pemasukan, 2500000);
  assert.strictEqual(r.pengeluaran, 600000);
  assert.strictEqual(r.sumber, 'Arus Kas');
  assert.ok(r.catatan.some((n) => /tabel arus kas bulanan/.test(n)));
});

cek('extractFinance: lembar ringkasan (saldo awal, total, saldo akhir, periode)', () => {
  const csv = 'Laporan Kas MWCNU\nPeriode,Januari - Maret 2026\nSaldo Awal,2500000\nTotal Pemasukan,9000000\nTotal Pengeluaran,7000000\nSaldo Akhir,4500000\n';
  const r = financeCsvText(csv, 'Ringkasan');
  assert.strictEqual(r.pemasukan, 9000000);
  assert.strictEqual(r.pengeluaran, 7000000);
  assert.strictEqual(r.saldo_awal, 2500000);
  assert.strictEqual(r.saldo, 4500000);
  assert.strictEqual(r.periode, 'Januari - Maret 2026');
  assert.strictEqual(r.sumber, 'Ringkasan');
});

cek('extractFinance: saldo dihitung hanya bila saldo awal tersedia', () => {
  const rows = [
    ['Saldo Awal', '1.000.000'],
    ['Tanggal', 'Uraian', 'Jenis', 'Jumlah'],
    ['2026-01-02', 'Iuran', 'Masuk', '500.000'],
    ['2026-01-03', 'Konsumsi', 'Keluar', '200.000']
  ];
  const r = financeCsv(rows, 'Kas');
  assert.strictEqual(r.saldo_awal, 1000000);
  assert.strictEqual(r.saldo, 1300000);
  assert.ok(r.catatan.some((n) => /Saldo akhir dihitung/.test(n)));
});

cek('extractFinance: lebih dari 500 baris menyimpan 500 terbaru, total tetap semua baris', () => {
  const rows = [['Tanggal', 'Uraian', 'Jenis', 'Jumlah']];
  const start = Date.UTC(2025, 0, 1);
  for (let i = 0; i < 620; i++) {
    const d = new Date(start + i * 86400000).toISOString().slice(0, 10);
    rows.push([d, 'Transaksi ' + i, i % 2 ? 'Masuk' : 'Keluar', '1000']);
  }
  const r = financeCsv(rows);
  assert.strictEqual(r.transaksiTotal, 620);
  assert.strictEqual(r.transaksi.length, 500);
  assert.strictEqual(r.transaksi[0].uraian, 'Transaksi 619');
  assert.strictEqual(r.pemasukan, 310000);
  assert.strictEqual(r.pengeluaran, 310000);
  assert.ok(r.catatan.some((n) => /500 transaksi terbaru dari 620 baris/.test(n)));
});

cek('extractFinance: berkas tanpa tabel keuangan yang dikenali ditolak', () => {
  assert.throws(() => financeCsv([['Nama', 'Alamat'], ['Ahmad', 'Tangerang']]), /Tidak menemukan tabel keuangan/);
  assert.throws(() => X.extractFinance({ sheets: [] }), /tidak memiliki lembar kerja/);
});

cek('pendaftaran CMS: field Excel, data kas, dan preferensi impor tidak tersimpan', () => {
  const admin = read('admin/admin.js');
  const html = read('admin/index.html');
  assert.ok(html.indexOf('/admin/excel.js') > -1, 'admin/index.html belum memuat excel.js');
  for (const token of ["T('impor_excel'", "T('transaksi'", "T('arus_kas'", "T('laporan'", "T('saldo_awal'", "T('laporan_pdf'", "t:'excel'", "t:'kasdata'", 'MWCExcel']) {
    assert.ok(admin.indexOf(token) > -1, 'token tidak ada di admin.js: ' + token);
  }
  assert.ok(admin.indexOf("if (f.t === 'excel') return undefined;") > -1, 'readField belum melewati field excel');
  assert.ok(admin.indexOf("if (f.t === 'kasdata')") > -1, 'readField belum membaca kasdata');
  assert.ok(/MAX_FILE_SIZE\s*=\s*8\s*\*\s*1024\s*\*\s*1024/.test(read('admin/excel.js')), 'batas 8 MB tidak ada');
  for (const token of ['kasLaporanUpsert', 'kasArchiveCurrent', 'kasSyncCurrent', 'kasLaporanSummary']) {
    assert.ok(admin.indexOf(token) > -1, 'helper riwayat periode tidak ada di admin.js: ' + token);
  }
});

cek('renderer publik: diagram, transaksi, arsip, dokumen, & escape aman', () => {
  const app = read('js/app.js');
  const html = read('index.html');
  for (const id of ['kas-home', 'kas-hero', 'kas-saldo', 'kas-flow-chart', 'kas-chart-body', 'kas-chart-rows', 'kas-composition', 'kas-ring', 'kas-transactions', 'kas-trans-list', 'kas-trans-more', 'kas-global', 'kas-global-in', 'kas-global-out', 'kas-global-net', 'kas-arsip', 'kas-arsip-list', 'kas-docs', 'kas-doc-list', 'kas-keterangan']) {
    assert.ok(html.indexOf('id="' + id + '"') > -1, 'elemen tidak ada di index.html: ' + id);
  }
  for (const token of ['kas-chart-col', 'kas-comp-list', 'laporan_pdf', 'data.laporan', 'data.transaksi', 'saldoDerived', 'escText(', 'kas-global-in', 'gPeriods']) {
    assert.ok(app.indexOf(token) > -1, 'token tidak ada di app.js: ' + token);
  }
  /* Judul kartu laporan tidak boleh memakai <header>: situs memakai pemilih
     elemen global "header" untuk header utama, sehingga <header> di dalam
     kartu akan ikut menjadi position:fixed dan menutupi header situs. */
  assert.ok(!/<header\b[^>]*kas-card-head/i.test(html), 'kas-card-head tidak boleh memakai elemen <header>');
  assert.ok((html.match(/<div class="kas-card-head">/g) || []).length === 6, 'kas-card-head harus berupa <div>');
  /* Rasio ekstrem ditampilkan ringkas agar tidak meluber keluar ring. */
  assert.ok(app.indexOf("ratio>999?'>999%':pctLabel+'%'") > -1, 'pembatas persentase ring tidak ada');
});

if (failed) process.exit(1);
console.log('\nSEMUA UJI PARSER EXCEL & LAPORAN KAS LULUS');
