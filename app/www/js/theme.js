/* Tema tampilan aplikasi: mengikuti sistem, terang, atau gelap.
   Pilihan disimpan di localStorage dan diterapkan sebelum halaman digambar
   agar tidak ada kedipan warna. */
(function (global) {
  'use strict';

  var KEY = 'mwc_app_theme';
  var MEDIA = global.matchMedia ? global.matchMedia('(prefers-color-scheme: dark)') : null;

  function simpan(v) {
    try { global.localStorage.setItem(KEY, v); } catch (e) {}
  }

  function pilihan() {
    var v = '';
    try { v = global.localStorage.getItem(KEY) || ''; } catch (e) {}
    return v === 'light' || v === 'dark' ? v : 'system';
  }

  function gelap() {
    var p = pilihan();
    if (p === 'dark') return true;
    if (p === 'light') return false;
    return !!(MEDIA && MEDIA.matches);
  }

  function terapkan() {
    var dark = gelap();
    var p = pilihan();

    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
    document.documentElement.style.colorScheme = dark ? 'dark' : 'light';

    var meta = document.getElementById('theme-color');
    if (meta) meta.setAttribute('content', dark ? '#0A1310' : '#0C3B2B');
    var skema = document.getElementById('color-scheme');
    if (skema) skema.setAttribute('content', dark ? 'dark' : 'light');

    try {
      document.dispatchEvent(new global.CustomEvent('mwc:theme', { detail: { mode: p, dark: dark } }));
    } catch (e) {}
    return dark;
  }

  function set(mode) {
    var v = mode === 'light' || mode === 'dark' ? mode : 'system';
    simpan(v);
    terapkan();
    return v;
  }

  function label(mode) {
    return mode === 'light' ? 'Terang' : mode === 'dark' ? 'Gelap' : 'Mengikuti sistem';
  }

  if (MEDIA) {
    var ubah = function () { if (pilihan() === 'system') terapkan(); };
    if (MEDIA.addEventListener) MEDIA.addEventListener('change', ubah);
    else if (MEDIA.addListener) MEDIA.addListener(ubah);
  }

  global.MWC_THEME = {
    get: pilihan,
    dark: gelap,
    set: set,
    apply: terapkan,
    label: label
  };
})(window);
