/* Service worker PWA MWCNU Pondok Aren.
   Tujuan: shell situs dan halaman publik yang pernah dibuka tetap tersedia
   saat luring ringan. Permintaan ke admin, API, verifikasi, dan seluruh
   domain eksternal (Supabase, iklan, analytics, font) tidak pernah disentuh.
   Naikkan VERSION bila strategi cache berubah agar cache lama dibersihkan. */
const VERSION = 'v1';
const CACHE_PREFIX = 'mwc-pwa-';
const CACHE_NAME = CACHE_PREFIX + VERSION;
const OFFLINE_URL = '/offline.html';
const SHELL_URLS = [
  '/offline.html',
  '/manifest.webmanifest',
  '/assets/img/icon-192.png',
  '/assets/img/icon-512.png'
];

function isBypassed(pathname) {
  if (pathname === '/admin' || pathname.indexOf('/admin/') === 0) return true;
  if (pathname === '/api' || pathname.indexOf('/api/') === 0) return true;
  if (pathname.indexOf('/v/') === 0) return true;
  if (pathname === '/konsultasi-staf' || pathname === '/konsultasi-staf.html') return true;
  if (pathname === '/verifikasi' || pathname === '/verifikasi.html') return true;
  return false;
}

async function cacheUrl(cache, url) {
  try {
    const res = await fetch(new Request(url, { cache: 'reload' }));
    if (res && res.ok && res.type === 'basic') {
      await cache.put(url, res.clone());
      return res;
    }
  } catch (e) {}
  return null;
}

/* Simpan shell HTML beserta aset berversi yang dirujuknya, app.js yang
   dirujuk content.js, dan gambar lokal dari CSS (logo) agar tampilan awal
   tetap utuh saat luring. Kegagalan satu aset tidak menggagalkan instalasi. */
async function precacheShell(cache) {
  await Promise.all(SHELL_URLS.map(function (u) { return cacheUrl(cache, u); }));
  const home = await cacheUrl(cache, '/');
  if (!home) return;
  let html = '';
  try { html = await home.text(); } catch (e) { return; }
  const assetRe = /(?:href|src)=["'](\/(?:css|js|assets)\/[^"'?#]+(?:\?[^"'#]*)?)["']/g;
  const urls = [];
  let m;
  while ((m = assetRe.exec(html))) {
    if (urls.indexOf(m[1]) < 0) urls.push(m[1]);
  }
  await Promise.all(urls.map(function (u) { return cacheUrl(cache, u); }));
  const contentUrl = urls.find(function (u) { return u.indexOf('/js/content.js') === 0; });
  if (contentUrl) {
    try {
      const cRes = await cache.match(contentUrl);
      if (cRes) {
        const text = await cRes.text();
        const appMatch = /\/js\/app\.js\?v=[A-Za-z0-9._-]+/.exec(text);
        if (appMatch) await cacheUrl(cache, appMatch[0]);
      }
    } catch (e) {}
  }
  const cssUrl = urls.find(function (u) { return u.indexOf('/css/') === 0; });
  if (cssUrl) {
    try {
      const cssRes = await cache.match(cssUrl);
      if (cssRes) {
        const css = await cssRes.text();
        const imgRe = /url\(["']?(\/assets\/[^"')?#]+(?:\?[^"')#]*)?)["']?\)/g;
        const imgs = [];
        let im;
        while ((im = imgRe.exec(css))) {
          if (imgs.indexOf(im[1]) < 0) imgs.push(im[1]);
        }
        await Promise.all(imgs.slice(0, 40).map(function (u) { return cacheUrl(cache, u); }));
      }
    } catch (e) {}
  }
}

self.addEventListener('install', function (event) {
  event.waitUntil(caches.open(CACHE_NAME).then(precacheShell));
  self.skipWaiting();
});

self.addEventListener('activate', function (event) {
  event.waitUntil((async function () {
    const keys = await caches.keys();
    await Promise.all(keys.filter(function (k) {
      return k.indexOf(CACHE_PREFIX) === 0 && k !== CACHE_NAME;
    }).map(function (k) { return caches.delete(k); }));
    await self.clients.claim();
  })());
});

/* Navigasi: jaringan lebih dulu agar konten selalu segar; salinan halaman
   disimpan per path (tanpa query) untuk fallback luring. Bila halaman belum
   pernah dibuka, tampilkan halaman luring ringan. */
async function handleNavigate(req, url) {
  const cache = await caches.open(CACHE_NAME);
  const key = url.origin + url.pathname;
  try {
    const res = await fetch(req);
    if (res && res.ok && res.type === 'basic') {
      cache.put(key, res.clone()).catch(function () {});
    }
    return res;
  } catch (e) {
    const cached = await cache.match(key);
    if (cached) return cached;
    const offline = await cache.match(OFFLINE_URL);
    if (offline) return offline;
    return Response.error();
  }
}

/* Aset statis: pakai cache bila ada sambil memperbarui di latar
   (stale-while-revalidate). URL CSS/JS berversi hash sehingga aman. */
async function handleAsset(req) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(req);
  const network = fetch(req).then(function (res) {
    if (res && res.ok && res.type === 'basic') {
      cache.put(req, res.clone()).catch(function () {});
    }
    return res;
  });
  if (cached) {
    network.catch(function () {});
    return cached;
  }
  return network;
}

self.addEventListener('fetch', function (event) {
  const req = event.request;
  if (req.method !== 'GET') return;
  let url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;
  if (isBypassed(url.pathname)) return;
  if (req.mode === 'navigate') {
    event.respondWith(handleNavigate(req, url));
    return;
  }
  if (/^\/(?:css|js|assets)\//.test(url.pathname)) {
    event.respondWith(handleAsset(req));
  }
});
