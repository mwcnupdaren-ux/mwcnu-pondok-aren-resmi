/* Helper bersama untuk uji browser lokal (Puppeteer) tanpa bergantung data produksi.
   Semua panggilan Supabase dicegat dan dijawab fixture; jaringan eksternal lain
   (font/iklan) diblokir agar uji cepat dan deterministik. */
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8'
};

function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }

function createReporter(title) {
  let failed = 0;
  return {
    cek(label, ok, info) {
      console.log((ok ? 'OK   ' : 'GAGAL ') + label + (ok ? '' : ' -> ' + (info == null ? '' : String(info).slice(0, 300))));
      if (!ok) failed++;
    },
    finish(msg) {
      console.log(failed ? '\nADA ' + failed + ' UJI GAGAL (' + title + ')' : '\nSEMUA ' + msg + ' LULUS');
      process.exit(failed ? 1 : 0);
    }
  };
}

function startServer(root) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const url = decodeURIComponent(String(req.url || '/').split('?')[0]);
      let file = path.join(root, url);
      let ok = false;
      try {
        const st = fs.statSync(file);
        if (st.isDirectory()) file = path.join(file, 'index.html');
        ok = fs.statSync(file).isFile();
      } catch (e) { ok = false; }
      if (!ok) file = path.join(root, 'index.html');
      let type = TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream';
      res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-store' });
      if (req.method === 'HEAD') { res.end(); return; }
      fs.createReadStream(file).on('error', () => res.end()).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => {
      const base = 'http://127.0.0.1:' + server.address().port;
      resolve({ server, base });
    });
  });
}

function findChrome() {
  const env = [process.env.CHROME_PATH, process.env.PUPPETEER_EXECUTABLE_PATH];
  const candidates = [];
  env.forEach((p) => { if (p) candidates.push(p); });
  if (process.platform === 'win32') {
    candidates.push(
      'C:/Program Files/Google/Chrome/Application/chrome.exe',
      'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
      path.join(process.env.LOCALAPPDATA || '', 'Google/Chrome/Application/chrome.exe'),
      'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
      'C:/Program Files/Microsoft/Edge/Application/msedge.exe'
    );
  } else if (process.platform === 'darwin') {
    candidates.push(
      '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
      '/Applications/Chromium.app/Contents/MacOS/Chromium',
      '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge'
    );
  } else {
    candidates.push(
      '/usr/bin/google-chrome',
      '/usr/bin/google-chrome-stable',
      '/usr/bin/chromium',
      '/usr/bin/chromium-browser',
      '/snap/bin/chromium'
    );
  }
  for (const p of candidates) {
    try { if (p && fs.statSync(p).isFile()) return p; } catch (e) {}
  }
  return null;
}

async function launchBrowser() {
  const puppeteer = require('puppeteer');
  const os = require('os');
  /* Profil unik per proses uji: sisa Chrome dari uji sebelumnya tidak boleh
     membuat peluncuran berikutnya gagal karena kunci profil yang tertinggal. */
  const profileDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mwc-chrome-'));
  const opts = { headless: 'new', userDataDir: profileDir };
  const exe = findChrome();
  if (exe) opts.executablePath = exe;
  if (process.env.CI || process.platform === 'linux') {
    opts.args = ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'];
  }
  let browser;
  try {
    browser = await puppeteer.launch(opts);
  } catch (e) {
    try { fs.rmSync(profileDir, { recursive: true, force: true }); } catch (err) {}
    throw e;
  }
  const close = browser.close.bind(browser);
  browser.close = async function () {
    try { await close(); } catch (e) {}
    try { const p = browser.process(); if (p) p.kill('SIGKILL'); } catch (e) {}
    try { fs.rmSync(profileDir, { recursive: true, force: true }); } catch (e) {}
  };
  return browser;
}

function corsHeaders(extra) {
  return Object.assign({
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'apikey, authorization, content-type, x-client-info, x-supabase-api-version, prefer, accept-profile, content-profile',
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, PUT, DELETE, OPTIONS'
  }, extra || {});
}

/* mock: {
     content_items, site_settings, author_profiles, directory_rows, units,
     consultation(payload) -> objek respons JSON (atau { __status, body })
   } */
async function installMock(page, base, mock) {
  mock = mock || {};
  await page.setRequestInterception(true);
  page.on('request', (req) => {
    const url = req.url();
    if (url.startsWith(base + '/')) {
      let localUrl = null;
      try { localUrl = new URL(url); } catch (e) {}
      if (localUrl && localUrl.pathname === '/app-version.json' && mock.appVersion !== undefined) {
        let av = typeof mock.appVersion === 'function' ? mock.appVersion(req) : mock.appVersion;
        if (av === 'abort') { req.abort().catch(() => {}); return; }
        const status = av && av.__status ? av.__status : 200;
        const body = av && av.__status ? av.body : av;
        req.respond({
          status,
          contentType: 'application/json',
          headers: { 'Cache-Control': 'no-store' },
          body: JSON.stringify(body == null ? {} : body)
        }).catch(() => {});
        return;
      }
      req.continue().catch(() => {}); return;
    }
    let u;
    try { u = new URL(url); } catch (e) { req.abort().catch(() => {}); return; }
    if (/(^|\.)supabase\.co$/i.test(u.hostname)) {
      if (req.method() === 'OPTIONS') {
        req.respond({ status: 204, headers: corsHeaders(), body: '' }).catch(() => {});
        return;
      }
      if (u.pathname.startsWith('/rest/v1/')) {
        const table = u.pathname.slice('/rest/v1/'.length).split('/')[0];
        let body = [];
        if (table === 'content_items') body = mock.content_items || [];
        else if (table === 'site_settings') body = mock.site_settings || [];
        else if (table === 'author_profiles') body = mock.author_profiles || [];
        else if (table === 'directory_public') body = mock.directory_rows || [];
        else if (table === 'organizational_units') body = mock.units || [];
        req.respond({ status: 200, contentType: 'application/json', headers: corsHeaders(), body: JSON.stringify(body) }).catch(() => {});
        return;
      }
      if (u.pathname.indexOf('/functions/v1/consultation-public') > -1) {
        let payload = {};
        try { payload = JSON.parse(req.postData() || '{}'); } catch (e) {}
        let out = { ok: true, data: { items: [], limit: payload.limit || 12, offset: payload.offset || 0 } };
        if (typeof mock.consultation === 'function') {
          const r = mock.consultation(payload, req);
          if (r) out = r;
        }
        if (out && out.__status) {
          req.respond({ status: out.__status, contentType: 'application/json', headers: corsHeaders(), body: JSON.stringify(out.body == null ? {} : out.body) }).catch(() => {});
        } else {
          req.respond({ status: 200, contentType: 'application/json', headers: corsHeaders(), body: JSON.stringify(out) }).catch(() => {});
        }
        return;
      }
      if (u.pathname.indexOf('/functions/v1/consultation-account') > -1) {
        let payload = {};
        try { payload = JSON.parse(req.postData() || '{}'); } catch (e) {}
        let out = { ok: true, data: { tiket: [] } };
        if (typeof mock.consultationAccount === 'function') {
          const r = mock.consultationAccount(payload, req);
          if (r) out = r;
        }
        if (out && out.__status) {
          req.respond({ status: out.__status, contentType: 'application/json', headers: corsHeaders(), body: JSON.stringify(out.body == null ? {} : out.body) }).catch(() => {});
        } else {
          req.respond({ status: 200, contentType: 'application/json', headers: corsHeaders(), body: JSON.stringify(out) }).catch(() => {});
        }
        return;
      }
      req.respond({ status: 404, contentType: 'application/json', headers: corsHeaders(), body: '{}' }).catch(() => {});
      return;
    }
    req.abort().catch(() => {});
  });
}

async function newMockPage(browser, base, mock, viewport) {
  const page = await browser.newPage();
  if (viewport) await page.setViewport(viewport);
  const errs = [];
  page.on('pageerror', (e) => errs.push(e.message));
  await installMock(page, base, mock);
  return { page, errs };
}

async function waitFor(fn, timeout, interval) {
  timeout = timeout || 8000;
  interval = interval || 100;
  const start = Date.now();
  while (Date.now() - start < timeout) {
    try { if (await fn()) return true; } catch (e) {}
    await sleep(interval);
  }
  return false;
}

module.exports = {
  ROOT,
  sleep,
  createReporter,
  startServer,
  findChrome,
  launchBrowser,
  installMock,
  newMockPage,
  waitFor
};
