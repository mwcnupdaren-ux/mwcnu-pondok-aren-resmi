/* Uji logika modul pemeriksaan pembaruan APK (app/www/js/update.js) tanpa
   DOM/browser: pembandingan versionCode, validasi manifes, dan pesan sheet. */
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..', '..');
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'app-version.json'), 'utf8'));

let failed = 0;
async function cek(label, fn) {
  try { await fn(); console.log('OK   ' + label); }
  catch (e) { failed++; console.log('GAGAL ' + label + ' -> ' + e.message); }
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function makeContext() {
  const toasts = [];
  const sheets = [];
  const opened = [];
  const ctx = {
    console,
    setTimeout,
    clearTimeout,
    U: {
      toast: (m) => toasts.push(m),
      sheet: (title, html) => sheets.push({ title, html }),
      closeSheet: () => {},
      ic: () => '',
      esc: (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
      openExternal: (u) => opened.push(u)
    },
    document: { getElementById: () => null }
  };
  ctx.window = ctx;
  ctx.__toasts = toasts;
  ctx.__sheets = sheets;
  ctx.__opened = opened;
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'app/www/js/config.js'), 'utf8'), ctx, { filename: 'config.js' });
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'app/www/js/update.js'), 'utf8'), ctx, { filename: 'update.js' });
  return ctx;
}

(async () => {
  await cek('versi kerja di config.js sesuai package.json dan tidak tertinggal dari manifes rilis', async () => {
    const ctx = makeContext();
    const cur = ctx.MWC_UPDATE.current();
    const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'app/package.json'), 'utf8'));
    assert.strictEqual(cur.versionName, pkg.version);
    assert.ok(cur.versionCode >= manifest.versionCode, 'config.js lebih lama dari manifes rilis');
    const nextCode = cur.versionCode + 1;
    assert.ok(nextCode > manifest.versionCode);
  });

  await cek('manifes lebih baru -> hasUpdate true; sama -> false', async () => {
    const ctx = makeContext();
    const nextCode = ctx.MWC_UPDATE.current().versionCode + 1;
    let requested = '';
    ctx.fetch = (url, opts) => {
      requested = url;
      return Promise.resolve({ ok: true, json: () => Promise.resolve(Object.assign({}, manifest, { versionCode: nextCode })) });
    };
    const info = await ctx.MWC_UPDATE.latest();
    assert.ok(requested.indexOf('/app-version.json?t=') > -1);
    assert.strictEqual(ctx.MWC_UPDATE.compare(info).hasUpdate, true);
    ctx.fetch = () => Promise.resolve({ ok: true, json: () => Promise.resolve(Object.assign({}, manifest, { versionCode: ctx.MWC_UPDATE.current().versionCode })) });
    const same = await ctx.MWC_UPDATE.latest();
    assert.strictEqual(ctx.MWC_UPDATE.compare(same).hasUpdate, false);
  });

  await cek('manifes tanpa URL HTTPS/ditandatangani ditolak', async () => {
    const ctx = makeContext();
    for (const bad of [
      Object.assign({}, manifest, { downloadUrl: 'http://example.com/app.apk' }),
      Object.assign({}, manifest, { downloadUrl: '' }),
      Object.assign({}, manifest, { versionCode: 0 })
    ]) {
      ctx.fetch = () => Promise.resolve({ ok: true, json: () => Promise.resolve(bad) });
      let rejected = false;
      try { await ctx.MWC_UPDATE.latest(); } catch (e) { rejected = true; }
      assert.strictEqual(rejected, true, 'manifes tidak valid lolos: ' + JSON.stringify(bad.downloadUrl));
    }
  });

  await cek('check() menampilkan sheet pembaruan dengan tombol unduh resmi', async () => {
    const ctx = makeContext();
    ctx.fetch = () => Promise.resolve({ ok: true, json: () => Promise.resolve(Object.assign({}, manifest, { versionCode: ctx.MWC_UPDATE.current().versionCode + 1 })) });
    ctx.MWC_UPDATE.check();
    await sleep(30);
    assert.strictEqual(ctx.__sheets.length, 1);
    const s = ctx.__sheets[0];
    assert.strictEqual(s.title, 'Pembaruan tersedia');
    assert.ok(s.html.indexOf('upd-dl') > -1, 'tombol unduh tidak ada di sheet');
    assert.ok(s.html.indexOf(ctx.MWC_UPDATE.sizeLabel(manifest.sizeBytes)) > -1, 'ukuran tidak tampil di sheet');
    assert.ok(s.html.indexOf(manifest.notes[0]) > -1, 'catatan rilis tidak ada di sheet');
    assert.ok(ctx.__toasts.some((t) => /Memeriksa pembaruan/.test(t)));
    ctx.MWC_UPDATE.openDownload(manifest.downloadUrl);
    ctx.MWC_UPDATE.openDownload('http://tidak-aman.example/app.apk');
    assert.deepStrictEqual(ctx.__opened, [manifest.downloadUrl]);
  });

  await cek('check() versi terbaru menampilkan "versi terbaru" tanpa tombol unduh', async () => {
    const ctx = makeContext();
    ctx.fetch = () => Promise.resolve({ ok: true, json: () => Promise.resolve(manifest) });
    ctx.MWC_UPDATE.check();
    await sleep(30);
    assert.strictEqual(ctx.__sheets.length, 1);
    assert.ok(/versi terbaru/i.test(ctx.__sheets[0].html));
    assert.ok(ctx.__sheets[0].html.indexOf('upd-dl') === -1);
  });

  await cek('check() saat jaringan gagal memberi toast galat dan tidak macet', async () => {
    const ctx = makeContext();
    ctx.fetch = () => Promise.reject(new Error('offline'));
    ctx.MWC_UPDATE.check();
    await sleep(30);
    assert.ok(ctx.__toasts.some((t) => /Belum dapat memeriksa pembaruan/.test(t)));
    ctx.fetch = () => Promise.resolve({ ok: true, json: () => Promise.resolve(manifest) });
    ctx.MWC_UPDATE.check();
    await sleep(30);
    assert.strictEqual(ctx.__sheets.length, 1);
  });

  await cek('sizeLabel memformat ukuran dengan benar', async () => {
    const ctx = makeContext();
    assert.strictEqual(ctx.MWC_UPDATE.sizeLabel(2541945), '2,4 MB');
    assert.strictEqual(ctx.MWC_UPDATE.sizeLabel(2048), '2 KB');
    assert.strictEqual(ctx.MWC_UPDATE.sizeLabel(0), '');
  });

  if (failed) process.exit(1);
  console.log('\nSEMUA UJI PEMBARUAN APK LULUS');
})().catch((e) => { console.error(e); process.exit(1); });
