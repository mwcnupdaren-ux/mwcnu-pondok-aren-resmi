/* Utilitas tampilan: format, markdown ringan, lembar dialog, dan tautan luar. */
(function (global) {
  'use strict';

  var BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  var BULAN_P = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  var HARI = ['Ahad', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function attr(s) { return esc(s); }

  function ic(name, cls) {
    var fn = global.MWCICON;
    return fn ? fn(name, cls) : '';
  }

  /* Ikon 3D untuk ubin besar; kembali ke ikon garis bila belum tersedia. */
  function ic3d(name, cls) {
    var fn = global.MWCICON3D;
    var out = fn ? fn(name, cls) : '';
    return out || ic(name, cls);
  }

  /* --------------------------------------------------------------- tanggal */
  function dateOf(v) {
    if (!v) return null;
    if (v instanceof Date) return isNaN(v) ? null : v;
    var s = String(v).trim();
    var m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (m) return new Date(+m[1], +m[2] - 1, +m[3]);
    m = s.match(/^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})/);
    if (m) {
      var i = BULAN.map(function (b) { return b.toLowerCase(); }).indexOf(m[2].toLowerCase());
      if (i < 0) i = BULAN_P.map(function (b) { return b.toLowerCase(); }).indexOf(m[2].toLowerCase().slice(0, 3));
      if (i >= 0) return new Date(+m[3], i, +m[1]);
    }
    var d = new Date(s);
    return isNaN(d) ? null : d;
  }

  function isoOf(v) {
    var d = dateOf(v);
    if (!d) return '';
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }

  function fmtDate(v) {
    var d = dateOf(v);
    if (!d) return String(v || '');
    return d.getDate() + ' ' + BULAN[d.getMonth()] + ' ' + d.getFullYear();
  }

  function fmtShort(v) {
    var d = dateOf(v);
    if (!d) return String(v || '');
    return d.getDate() + ' ' + BULAN_P[d.getMonth()] + ' ' + d.getFullYear();
  }

  function dayMonth(v) {
    var d = dateOf(v);
    if (!d) return { d: '', m: '' };
    return { d: ('0' + d.getDate()).slice(-2), m: BULAN_P[d.getMonth()].toUpperCase() };
  }

  function rel(v) {
    var d = dateOf(v);
    if (!d) return fmtShort(v);
    var now = new Date();
    var a = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    var b = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    var n = Math.round((b - a) / 86400000);
    if (n === 0) return 'Hari ini';
    if (n === 1) return 'Kemarin';
    if (n > 1 && n < 7) return n + ' hari lalu';
    if (n > 7 && n < 30) return Math.round(n / 7) + ' pekan lalu';
    return fmtShort(d);
  }

  function isPast(v) {
    var d = dateOf(v);
    if (!d) return false;
    var now = new Date();
    return d < new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }

  function isToday(v) {
    var d = dateOf(v);
    if (!d) return false;
    var now = new Date();
    return d.getDate() === now.getDate() && d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  }

  function dayName(v) {
    var d = dateOf(v);
    return d ? HARI[d.getDay()] : '';
  }

  /* ---------------------------------------------------------------- angka */
  function num(v) {
    var n = Number(v);
    if (!isFinite(n)) return '0';
    return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }

  function rupiah(v) {
    var n = Number(v);
    if (!isFinite(n)) n = 0;
    return 'Rp' + num(n);
  }

  function shortMoney(v) {
    var n = Number(v) || 0;
    if (n >= 1e9) return 'Rp' + (n / 1e9).toFixed(1).replace('.', ',') + ' M';
    if (n >= 1e6) return 'Rp' + (n / 1e6).toFixed(1).replace('.', ',') + ' jt';
    if (n >= 1e3) return 'Rp' + (n / 1e3).toFixed(0) + ' rb';
    return rupiah(n);
  }

  /* ------------------------------------------------------------------ aset */
  function img(src) {
    var s = String(src || '').trim();
    if (!s) return '';
    if (/^https?:\/\//i.test(s) || /^data:/i.test(s)) return s;
    var base = (global.MWC_APP && global.MWC_APP.siteUrl) || '';
    if (s.charAt(0) === '/') return base + s;
    return base + '/' + s;
  }

  function initials(name) {
    var p = String(name || '').trim().split(/\s+/).filter(Boolean);
    if (!p.length) return '?';
    if (p.length === 1) return p[0].slice(0, 2).toUpperCase();
    return (p[0].charAt(0) + p[p.length - 1].charAt(0)).toUpperCase();
  }

  /* ------------------------------------------------------------- tautan luar */
  function plugin(name) {
    return global.Capacitor && global.Capacitor.Plugins && global.Capacitor.Plugins[name];
  }

  function openExternal(url) {
    var u = String(url || '').trim();
    if (!u) return;
    if (u.charAt(0) === '#') { global.location.hash = u; return; }
    if (/^https?:\/\//i.test(u)) {
      var Browser = plugin('Browser');
      if (Browser) { Browser.open({ url: u }).catch(function () { global.open(u, '_system'); }); return; }
      global.open(u, '_system');
      return;
    }
    global.open(u, '_system');
  }

  function wa(number, text) {
    var d = String(number || '').replace(/\D/g, '');
    if (d.charAt(0) === '0') d = '62' + d.slice(1);
    return 'https://wa.me/' + d + (text ? '?text=' + encodeURIComponent(text) : '');
  }

  function contact() {
    var st = global.ST;
    var k = (st && st.settings && st.settings.kontak) || {};
    var wa = k.wa || '6285161033689';
    /* Nomor telepon boleh berbeda dari WhatsApp. Bila CMS belum mengisi,
       jatuh ke nomor WhatsApp agar perilaku lama tetap berjalan. */
    var telp = k.telp || k.telepon || wa;
    return {
      wa: wa,
      email: k.email || '',
      alamat: k.alamat || '',
      waTampil: k.wa_tampil || '',
      telp: telp,
      telpTampil: k.telp_tampil || k.telepon_tampil || k.wa_tampil || telp
    };
  }

  function waSekretariat(text) { return wa(contact().wa, text); }

  /* -------------------------------------------------------------- markdown */
  /* Penanda <size=NN>...</size> dan <align=...>...</align> dari CMS bisa
     membungkus beberapa baris sekaligus, dan penutupnya kadang tidak berpasangan
     rapi (mis. `**<size=18>** ... **</size>**`). Parser lama hanya mengenali tag
     yang berpasangan dalam satu baris, sehingga tag mentah tampil di artikel.
     Versi ini memakai stack seperti js/content.js di situs: tag yang tidak
     ditutup diakhiri otomatis, penutup yatim dibuang. */
  function inline(value) {
    var marks = [];
    var raw = String(value == null ? '' : value);
    var token = /<(size=(\d{2})|align=(left|center|right))>|<\/(size|align)>/g;
    var pairs = [], badCloses = [], stack = [], m;
    while ((m = token.exec(raw))) {
      var opening = m[1] != null;
      var jenis = opening ? (m[1].indexOf('size=') === 0 ? 'size' : 'align') : m[4];
      var sah = opening && (jenis === 'size' ? (+m[2] >= 12 && +m[2] <= 72) : true);
      if (opening && sah) {
        stack.push({ jenis: jenis, start: m.index, end: token.lastIndex, nilai: jenis === 'size' ? +m[2] : m[3] });
      } else if (!opening) {
        if (stack.length && stack[stack.length - 1].jenis === jenis) {
          pairs.push({ open: stack.pop(), start: m.index, end: token.lastIndex });
        } else {
          badCloses.push({ start: m.index, end: token.lastIndex });
        }
      }
    }
    function ubah(op) {
      marks.push(op.jenis === 'size'
        ? '<span style="font-size:' + op.nilai + 'px">'
        : '<span style="display:block;text-align:' + op.nilai + '">');
      return { mark: '\u0001' + (marks.length - 1) + '\u0001', op: op };
    }
    var ganti = [];
    pairs.forEach(function (pair) {
      var buka = ubah(pair.open);
      ganti.push({ start: buka.op.start, end: buka.op.end, teks: buka.mark });
      ganti.push({ start: pair.start, end: pair.end, teks: '\u0002' });
    });
    stack.forEach(function (op) {
      var buka = ubah(op);
      ganti.push({ start: buka.op.start, end: buka.op.end, teks: buka.mark });
    });
    badCloses.forEach(function (c) { ganti.push({ start: c.start, end: c.end, teks: '' }); });
    if (stack.length) ganti.push({ start: raw.length, end: raw.length, teks: new Array(stack.length + 1).join('\u0002') });
    ganti.sort(function (a, b) { return b.start - a.start; }).forEach(function (g) {
      raw = raw.slice(0, g.start) + g.teks + raw.slice(g.end);
    });
    return esc(raw)
      .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
      .replace(/\*\*([\s\S]+?)\*\*/g, '<strong>$1</strong>')
      .replace(/~~([\s\S]+?)~~/g, '<s>$1</s>')
      .replace(/(^|[\s(])\*([^*\n]+)\*/g, '$1<em>$2</em>')
      .replace(/\u0001(\d+)\u0001/g, function (_, i) { return marks[+i] || ''; })
      .replace(/\u0002/g, '</span>')
      .replace(/\*/g, '')
      .replace(/\n/g, '<br>');
  }

  function tableRow(line) {
    var s = String(line || '').trim();
    if (s.charAt(0) === '|') s = s.slice(1);
    if (s.charAt(s.length - 1) === '|') s = s.slice(0, -1);
    var out = [], cur = '', escp = false;
    for (var i = 0; i < s.length; i++) {
      var ch = s.charAt(i);
      if (escp) { cur += ch; escp = false; }
      else if (ch === '\\') escp = true;
      else if (ch === '|') { out.push(cur.trim()); cur = ''; }
      else cur += ch;
    }
    out.push(cur.trim());
    return out;
  }

  function tableHTML(lines) {
    if (!lines || lines.length < 2) return '';
    var rows = lines.map(tableRow);
    var width = rows[0].length;
    if (width < 2 || !rows.every(function (r) { return r.length === width; })) return '';
    if (!rows[1].every(function (c) { return /^:?-{3,}:?$/.test(c); })) return '';
    var aligns = rows[1].map(function (c) {
      var t = String(c).trim(), l = t.charAt(0) === ':', r = t.charAt(t.length - 1) === ':';
      return l && r ? 'center' : r ? 'right' : l ? 'left' : '';
    });
    var head = rows[0], body = rows.slice(2);
    function cls(i) { return aligns[i] ? ' class="ta-' + aligns[i].charAt(0) + '"' : ''; }
    return '<div class="table-wrap" tabindex="0"><table><thead><tr>' +
      head.map(function (c, i) { return '<th' + cls(i) + '>' + inline(c) + '</th>'; }).join('') +
      '</tr></thead><tbody>' +
      body.map(function (r) {
        return '<tr>' + r.map(function (c, i) { return '<td' + cls(i) + '>' + inline(c) + '</td>'; }).join('') + '</tr>';
      }).join('') +
      '</tbody></table></div>';
  }

  function lineList(lines) {
    var out = '', buf = [];
    function flush() { if (buf.length) { out += '<p>' + inline(buf.join('\n')) + '</p>'; buf = []; } }
    for (var i = 0; i < lines.length; i++) {
      var l = lines[i], items;
      if (/^\s*[-*•–—]\s+/.test(l)) {
        flush(); items = [];
        while (i < lines.length && /^\s*[-*•–—]\s+/.test(lines[i])) { items.push(lines[i].replace(/^\s*[-*•–—]\s+/, '')); i++; }
        i--;
        out += '<ul>' + items.map(function (t) { return '<li>' + inline(t) + '</li>'; }).join('') + '</ul>';
      } else if (/^\s*\d+[.)]\s+/.test(l)) {
        flush(); items = [];
        while (i < lines.length && /^\s*\d+[.)]\s+/.test(lines[i])) { items.push(lines[i].replace(/^\s*\d+[.)]\s+/, '')); i++; }
        i--;
        out += '<ol>' + items.map(function (t) { return '<li>' + inline(t) + '</li>'; }).join('') + '</ol>';
      } else buf.push(l);
    }
    flush();
    return out;
  }

  function rich(src) {
    var blocks = String(src || '').replace(/\r/g, '').split(/\n\s*\n/).filter(function (b) { return b.trim(); });
    return blocks.map(function (block) {
      var lines = block.split('\n').map(function (x) { return x.trim(); }).filter(Boolean);
      if (!lines.length) return '';
      /* Butir yang menempel di paragraf (termasuk "** ") tetap jadi daftar. */
      lines = lines.map(function (l) { return l.replace(/^\*{2,}\s+/, '* '); });
      var m = lines[0].match(/^#{2,4}\s+(.+)$/);
      if (m) return '<h3>' + inline(m[1]) + '</h3>' + (lines.length > 1 ? lineList(lines.slice(1)) : '');
      if (lines.length >= 2 && /^\|/.test(lines[0]) && /^\|?[\s:|-]+\|/.test(lines[1])) {
        var t = tableHTML(lines);
        if (t) return t;
      }
      if (lines.every(function (l) { return /^\s*>\s?/.test(l); })) {
        return '<blockquote><p>' + inline(lines.map(function (l) { return l.replace(/^\s*>\s?/, ''); }).join('\n')) + '</p></blockquote>';
      }
      return lineList(lines);
    }).join('');
  }

  /* ---------------------------------------------------------------- toast */
  var toastTimer = null;
  function toast(message) {
    var el = document.getElementById('toast');
    if (!el) return;
    el.textContent = message;
    el.hidden = false;
    el.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.classList.remove('on');
      setTimeout(function () { el.hidden = true; }, 220);
    }, 3200);
  }

  /* ---------------------------------------------------------------- sheet */
  var sheetResolve = null;
  var sheetTimer = null;

  function sheet(title, bodyHTML) {
    var wrap = document.getElementById('sheet');
    if (!wrap) return;
    /* Batalkan pembersihan sheet sebelumnya: alur "tutup menu lalu buka
       dialog lain" harus langsung tampil, bukan terhapus 220 ms kemudian. */
    if (sheetTimer) { clearTimeout(sheetTimer); sheetTimer = null; }
    wrap.hidden = false;
    document.getElementById('sheet-title').textContent = title || '';
    document.getElementById('sheet-body').innerHTML = bodyHTML || '';
    document.body.classList.add('sheet-open');
    requestAnimationFrame(function () { wrap.classList.add('on'); });
    /* Fokus ke dialog, bukan ke tombol pertama: cincin fokus pada ubin
       pertama terlihat seperti tombol yang sedang aktif. */
    var dialog = wrap.querySelector('.sheet');
    if (dialog) setTimeout(function () { try { dialog.focus({ preventScroll: true }); } catch (e) {} }, 60);
  }

  function closeSheet() {
    var wrap = document.getElementById('sheet');
    if (!wrap || wrap.hidden) return;
    wrap.classList.remove('on');
    document.body.classList.remove('sheet-open');
    if (sheetTimer) clearTimeout(sheetTimer);
    sheetTimer = setTimeout(function () {
      sheetTimer = null;
      wrap.hidden = true;
      document.getElementById('sheet-body').innerHTML = '';
    }, 220);
    if (sheetResolve) { var r = sheetResolve; sheetResolve = null; r(false); }
  }

  function confirmSheet(opts) {
    return new Promise(function (resolve) {
      sheetResolve = resolve;
      var ok = opts.ok || 'Lanjutkan';
      var danger = opts.danger ? ' danger' : '';
      sheet(opts.title || 'Konfirmasi',
        '<p class="sheet-text">' + esc(opts.text || '') + '</p>' +
        '<div class="sheet-actions">' +
          '<button type="button" class="btn out" data-sheet-close>' + esc(opts.cancel || 'Batal') + '</button>' +
          '<button type="button" class="btn' + danger + '" data-sheet-ok>' + esc(ok) + '</button>' +
        '</div>');
      var body = document.getElementById('sheet-body');
      body.querySelector('[data-sheet-ok]').addEventListener('click', function () {
        var r = sheetResolve; sheetResolve = null;
        closeSheet();
        if (r) r(true);
      });
      body.querySelectorAll('[data-sheet-close]').forEach(function (b) {
        b.addEventListener('click', function () { closeSheet(); });
      });
    });
  }

  /* --------------------------------------------------------------- potongan */
  function skeleton(lines) {
    var out = '';
    for (var i = 0; i < (lines || 3); i++) out += '<div class="skel" style="width:' + (88 - i * 11) + '%"></div>';
    return '<div class="skel-box">' + out + '</div>';
  }

  function empty(icon, title, text, action) {
    return '<div class="empty">' +
      '<span class="box">' + ic(icon || 'news') + '</span>' +
      '<h3>' + esc(title || 'Belum ada data') + '</h3>' +
      (text ? '<p>' + esc(text) + '</p>' : '') +
      (action || '') + '</div>';
  }

  function debounce(fn, ms) {
    var t;
    return function () {
      var a = arguments, c = this;
      clearTimeout(t);
      t = setTimeout(function () { fn.apply(c, a); }, ms || 220);
    };
  }

  function base64Utf8(text) {
    var bytes = new TextEncoder().encode(String(text || ''));
    var out = '';
    for (var i = 0; i < bytes.length; i++) out += String.fromCharCode(bytes[i]);
    return btoa(out);
  }

  /* Simpan berkas teks: pakai Filesystem + Share bila berjalan di aplikasi
     Android, atau unduhan biasa di peramban. */
  async function saveText(filename, text, mime) {
    var Filesystem = plugin('Filesystem');
    var Share = plugin('Share');
    if (Filesystem && Share) {
      try {
        var res = await Filesystem.writeFile({ path: filename, data: base64Utf8(text), directory: 'CACHE' });
        await Share.share({ title: filename, url: res.uri, dialogTitle: 'Simpan atau bagikan berkas' });
        return 'shared';
      } catch (e) {
        if (String(e && e.message || e).toLowerCase().indexOf('cancel') > -1) return 'cancelled';
      }
    }
    var blob = new Blob([String(text || '')], { type: mime || 'text/plain;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 2500);
    return 'downloaded';
  }

  async function share(data) {
    var Share = plugin('Share');
    if (Share) {
      try { await Share.share(data); return true; } catch (e) { if (String(e && e.message || e).indexOf('cancel') > -1) return false; }
    }
    if (global.navigator.share) {
      try { await global.navigator.share(data); return true; } catch (e) { if (e && e.name === 'AbortError') return false; }
    }
    var text = [data.title, data.text, data.url].filter(Boolean).join('\n');
    try {
      await global.navigator.clipboard.writeText(text);
      toast('Tautan disalin.');
      return true;
    } catch (e) {
      global.prompt('Salin tautan ini:', text);
      return false;
    }
  }

  global.U = {
    esc: esc, attr: attr, ic: ic, ic3d: ic3d,
    dateOf: dateOf, isoOf: isoOf, fmtDate: fmtDate, fmtShort: fmtShort, dayMonth: dayMonth,
    rel: rel, isPast: isPast, isToday: isToday, dayName: dayName,
    num: num, rupiah: rupiah, shortMoney: shortMoney,
    img: img, initials: initials,
    openExternal: openExternal, wa: wa, waSekretariat: waSekretariat, contact: contact,
    rich: rich, inline: inline,
    toast: toast, sheet: sheet, closeSheet: closeSheet, confirm: confirmSheet,
    skeleton: skeleton, empty: empty, debounce: debounce, share: share, saveText: saveText
  };
})(window);
