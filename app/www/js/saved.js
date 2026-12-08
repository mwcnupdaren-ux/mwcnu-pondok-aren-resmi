/* Bacaan tersimpan: artikel berita disimpan di perangkat agar dapat dibaca
   saat tidak ada koneksi. Isi disimpan sebagai salinan data artikel. */
(function (global) {
  'use strict';

  var KEY = 'mwc_app_saved';
  var MAX = 40;

  function read() {
    var arr = [];
    try {
      arr = JSON.parse(global.localStorage.getItem(KEY) || '[]');
    } catch (e) { arr = []; }
    return Array.isArray(arr) ? arr : [];
  }

  /* Bila kuota perangkat penuh, bacaan terlama dibuang sampai muat. */
  function write(arr) {
    var rows = arr.slice(0, MAX);
    for (;;) {
      try {
        global.localStorage.setItem(KEY, JSON.stringify(rows));
        return true;
      } catch (e) {
        if (rows.length <= 1) {
          try { global.localStorage.removeItem(KEY); } catch (e2) {}
          return false;
        }
        rows.pop();
      }
    }
  }

  function list() {
    return read().sort(function (a, b) { return (b.savedAt || 0) - (a.savedAt || 0); });
  }

  function get(slug) {
    var s = String(slug || '');
    var hit = read().filter(function (x) { return String(x.slug || '') === s; })[0];
    return hit ? hit.data : null;
  }

  function has(slug) {
    return !!get(slug);
  }

  function add(n) {
    if (!n || !n.slug) return false;
    var arr = read().filter(function (x) { return String(x.slug || '') !== String(n.slug); });
    arr.unshift({ slug: n.slug, savedAt: Date.now(), data: n });
    return write(arr);
  }

  function remove(slug) {
    var s = String(slug || '');
    write(read().filter(function (x) { return String(x.slug || '') !== s; }));
  }

  /* Hasil: true (tersimpan), false (dihapus), null (gagal menyimpan). */
  function toggle(n) {
    if (!n || !n.slug) return false;
    if (has(n.slug)) { remove(n.slug); return false; }
    return add(n) ? true : null;
  }

  function clear() { write([]); }

  function count() { return read().length; }

  global.MWC_SAVED = {
    list: list,
    get: get,
    has: has,
    add: add,
    remove: remove,
    toggle: toggle,
    clear: clear,
    count: count
  };
})(window);
