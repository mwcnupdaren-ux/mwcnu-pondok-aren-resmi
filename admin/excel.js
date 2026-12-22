/* Pembaca laporan keuangan dari berkas Excel (.xlsx) dan CSV untuk CMS.
   Berkas dibaca sepenuhnya di peramban pengelola; tidak ada berkas yang
   diunggah ke penyimpanan. Hasilnya berupa data terstruktur yang disimpan
   pada pengaturan situs (site_settings key "kas").

   Format yang dikenali:
   - Tabel transaksi: Tanggal | Uraian | Jenis | Jumlah
     atau Tanggal | Uraian | Pemasukan | Pengeluaran (kolom terpisah).
   - Tabel arus kas bulanan: Bulan | Pemasukan | Pengeluaran.
   - Lembar ringkasan (opsional): Saldo Awal, Saldo Akhir, Total Pemasukan,
     Total Pengeluaran, Periode. */
(function (global) {
  'use strict';

  var MAX_FILE_SIZE = 8 * 1024 * 1024;
  var MAX_ROWS = 5000;
  var MAX_COLS = 40;
  var MAX_KEEP_TX = 500;
  var MAX_CELL_LEN = 300;
  var MAX_UNZIP_ENTRY = 30 * 1024 * 1024;

  var BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  var BULAN_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  var MONTH_NAMES = {
    jan: 1, feb: 2, mar: 3, apr: 4, mei: 5, may: 5, jun: 6, jul: 7,
    agu: 8, ags: 8, aug: 8, sep: 9, okt: 10, oct: 10, nov: 11, des: 12, dec: 12
  };

  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  function parseNumber(value) {
    if (typeof value === 'number') return isFinite(value) ? value : null;
    if (value === null || value === undefined) return null;
    var s = String(value).trim();
    if (!s) return null;
    var neg = false;
    if (/^\(.*\)$/.test(s)) { neg = true; s = s.slice(1, -1); }
    s = s.replace(/^(rp\.?|idr)\s*/i, '').replace(/\s+/g, '');
    if (s.charAt(0) === '-') { neg = true; s = s.slice(1); }
    else if (s.charAt(0) === '+') s = s.slice(1);
    if (s.charAt(s.length - 1) === '-') { neg = true; s = s.slice(0, -1); }
    if (!s || !/^[0-9.,]+$/.test(s)) return null;
    var lastComma = s.lastIndexOf(','), lastDot = s.lastIndexOf('.');
    if (lastComma > -1 && lastDot > -1) {
      if (lastComma > lastDot) s = s.replace(/\./g, '').replace(',', '.');
      else s = s.replace(/,/g, '');
    } else if (lastComma > -1) {
      if (/^\d{1,3}(,\d{3})+$/.test(s)) s = s.replace(/,/g, '');
      else s = s.replace(',', '.');
    } else if (lastDot > -1) {
      if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
    }
    if (!/^[0-9]+(?:\.[0-9]+)?$/.test(s)) return null;
    var n = parseFloat(s);
    if (!isFinite(n)) return null;
    return neg ? -n : n;
  }

  function serialToISO(n) {
    if (!isFinite(n) || n <= 0) return '';
    var d = new Date(Math.round((n - 25569) * 86400000));
    if (isNaN(d.getTime())) return '';
    return d.getUTCFullYear() + '-' + pad2(d.getUTCMonth() + 1) + '-' + pad2(d.getUTCDate());
  }

  function makeISO(y, m, d) {
    y = +y; m = +m; d = +d;
    if (y < 100) y += 2000;
    if (y < 1900 || y > 2200 || m < 1 || m > 12 || d < 1 || d > 31) return '';
    var dt = new Date(Date.UTC(y, m - 1, d));
    if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return '';
    return y + '-' + pad2(m) + '-' + pad2(d);
  }

  function parseDate(value) {
    if (typeof value === 'number') {
      if (value >= 20000 && value <= 80000) return serialToISO(value);
      return '';
    }
    if (value === null || value === undefined) return '';
    var s = String(value).trim();
    if (!s) return '';
    var m = /^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})/.exec(s);
    if (m) return makeISO(m[1], m[2], m[3]) || s;
    m = /^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})$/.exec(s);
    if (m) return makeISO(m[3], m[2], m[1]) || s;
    m = /^(\d{1,2})[\s\-\/]+([A-Za-z]+)[\s\-\/]+(\d{2,4})$/.exec(s);
    if (m) {
      var mon = MONTH_NAMES[m[2].slice(0, 3).toLowerCase()];
      if (mon) return makeISO(m[3], mon, m[1]) || s;
    }
    m = /^([A-Za-z]+)\s+(\d{1,2}),?\s+(\d{2,4})$/.exec(s);
    if (m) {
      var mon2 = MONTH_NAMES[m[1].slice(0, 3).toLowerCase()];
      if (mon2) return makeISO(m[3], mon2, m[2]) || s;
    }
    return s;
  }

  function dateMs(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || ''));
    if (!m) return NaN;
    return Date.UTC(+m[1], +m[2] - 1, +m[3]);
  }

  function monthFromISO(iso) {
    var m = /^(\d{4})-(\d{2})-\d{2}/.exec(String(iso || ''));
    if (!m) return null;
    var mi = +m[2];
    if (mi < 1 || mi > 12) return null;
    return { key: m[1] + '-' + pad2(mi), label: BULAN_SHORT[mi - 1] + ' ' + m[1] };
  }

  function parseMonthLabel(value) {
    var s = String(value === null || value === undefined ? '' : value).trim();
    if (!s) return null;
    var iso = parseDate(s);
    if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) return monthFromISO(iso);
    var m;
    if ((m = /^(\d{4})[-\s\/](\d{1,2})$/.exec(s))) {
      var mo = +m[2]; if (mo >= 1 && mo <= 12) return { key: m[1] + '-' + pad2(mo), label: BULAN_SHORT[mo - 1] + ' ' + m[1] };
    }
    if ((m = /^(\d{1,2})[-\/](\d{4})$/.exec(s))) {
      var mo2 = +m[1]; if (mo2 >= 1 && mo2 <= 12) return { key: m[2] + '-' + pad2(mo2), label: BULAN_SHORT[mo2 - 1] + ' ' + m[2] };
    }
    if ((m = /^([A-Za-z]{3,9})[\s\-\/]+['"]?(\d{2,4})$/.exec(s))) {
      var mon = MONTH_NAMES[m[1].slice(0, 3).toLowerCase()];
      var yr = +m[2]; if (yr < 100) yr += 2000;
      if (mon && yr >= 1900 && yr <= 2200) return { key: yr + '-' + pad2(mon), label: BULAN_SHORT[mon - 1] + ' ' + yr };
    }
    return null;
  }

  function periodFromDates(dates) {
    var valid = dates.map(dateMs).filter(function (n) { return !isNaN(n); }).sort(function (a, b) { return a - b; });
    if (!valid.length) return '';
    var a = new Date(valid[0]), b = new Date(valid[valid.length - 1]);
    var ay = a.getUTCFullYear(), am = a.getUTCMonth() + 1, by = b.getUTCFullYear(), bm = b.getUTCMonth() + 1;
    if (ay === by && am === bm) return BULAN[am - 1] + ' ' + ay;
    if (ay === by) return BULAN[am - 1] + ' \u2013 ' + BULAN[bm - 1] + ' ' + ay;
    return BULAN[am - 1] + ' ' + ay + ' \u2013 ' + BULAN[bm - 1] + ' ' + by;
  }

  /* ---------- PEMBACA CSV ---------- */
  function detectDelimiter(text) {
    var lines = String(text || '').split(/\r?\n/);
    var line = '';
    for (var k = 0; k < lines.length; k++) { if (lines[k].trim()) { line = lines[k]; break; } }
    var counts = { ',': 0, ';': 0, '\t': 0 }, inQ = false;
    for (var i = 0; i < line.length; i++) {
      var ch = line.charAt(i);
      if (ch === '"') inQ = !inQ;
      else if (!inQ && counts[ch] !== undefined) counts[ch]++;
    }
    var best = ',';
    [';', '\t'].forEach(function (d) { if (counts[d] > counts[best]) best = d; });
    return best;
  }

  function parseCsv(text) {
    text = String(text || '').replace(/^\uFEFF/, '');
    var delim = detectDelimiter(text), rows = [], row = [], cell = '', inQ = false;
    for (var i = 0; i < text.length; i++) {
      var ch = text.charAt(i);
      if (inQ) {
        if (ch === '"') {
          if (text.charAt(i + 1) === '"') { cell += '"'; i++; }
          else inQ = false;
        } else cell += ch;
      } else if (ch === '"') inQ = true;
      else if (ch === delim) { row.push(cell); cell = ''; }
      else if (ch === '\n' || ch === '\r') {
        if (ch === '\r' && text.charAt(i + 1) === '\n') i++;
        row.push(cell); cell = '';
        rows.push(row); row = [];
        if (rows.length >= MAX_ROWS) break;
      } else cell += ch;
    }
    if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
    return rows.slice(0, MAX_ROWS).map(function (r) {
      var out = r.slice(0, MAX_COLS).map(function (c) { return String(c === null || c === undefined ? '' : c).trim().slice(0, MAX_CELL_LEN); });
      while (out.length && out[out.length - 1] === '') out.pop();
      return out;
    }).filter(function (r) { return r.length > 0; });
  }

  /* ---------- PEMBACA XLSX (ZIP + XML) ---------- */
  function u16(dv, o) { return dv.getUint16(o, true); }
  function u32(dv, o) { return dv.getUint32(o, true); }

  async function inflateRaw(bytes) {
    if (typeof DecompressionStream === 'undefined') {
      throw new Error('Peramban ini belum mendukung pembacaan .xlsx. Simpan Excel sebagai CSV lalu unggah kembali.');
    }
    var ds = new DecompressionStream('deflate-raw');
    var stream = new Blob([bytes]).stream().pipeThrough(ds);
    return new Uint8Array(await new Response(stream).arrayBuffer());
  }

  async function unzipXlsx(buffer) {
    var u8 = new Uint8Array(buffer), dv = new DataView(buffer), len = u8.length;
    var eocd = -1;
    for (var i = len - 22; i >= Math.max(0, len - 65557); i--) {
      if (u8[i] === 0x50 && u8[i + 1] === 0x4b && u8[i + 2] === 0x05 && u8[i + 3] === 0x06) { eocd = i; break; }
    }
    if (eocd < 0) throw new Error('Berkas bukan Excel .xlsx yang valid.');
    var count = u16(dv, eocd + 10), cdSize = u32(dv, eocd + 12), cdOff = u32(dv, eocd + 16);
    if (cdOff === 0xffffffff || cdSize === 0xffffffff || count === 0xffff) throw new Error('Berkas Excel memakai ZIP64 yang tidak didukung. Simpan ulang sebagai .xlsx biasa atau CSV.');
    var files = {}, decoder = new TextDecoder('utf-8'), p = cdOff;
    for (var n = 0; n < count; n++) {
      if (u32(dv, p) !== 0x02014b50) break;
      var method = u16(dv, p + 10), csize = u32(dv, p + 20), usize = u32(dv, p + 24);
      var nlen = u16(dv, p + 28), elen = u16(dv, p + 30), clen = u16(dv, p + 32), loff = u32(dv, p + 42);
      var name = decoder.decode(u8.subarray(p + 46, p + 46 + nlen));
      p += 46 + nlen + elen + clen;
      if (csize === 0xffffffff || usize === 0xffffffff || loff === 0xffffffff) continue;
      if (/^xl\//.test(name) && usize <= MAX_UNZIP_ENTRY) {
        var lnlen = u16(dv, loff + 26), lelen = u16(dv, loff + 28);
        var start = loff + 30 + lnlen + lelen;
        var comp = u8.subarray(start, start + csize), bytes = null;
        if (method === 0) bytes = comp;
        else if (method === 8) bytes = await inflateRaw(comp);
        if (bytes) files[name] = bytes;
      }
    }
    return files;
  }

  function xmlDoc(bytes) {
    var text = new TextDecoder('utf-8').decode(bytes);
    var doc = new DOMParser().parseFromString(text, 'application/xml');
    if (doc.getElementsByTagName('parsererror').length) throw new Error('Struktur XML di dalam berkas Excel tidak dapat dibaca.');
    return doc;
  }
  function byTag(node, name) {
    if (!node) return [];
    var list = node.getElementsByTagNameNS ? node.getElementsByTagNameNS('*', name) : node.getElementsByTagName(name);
    return [].slice.call(list);
  }
  function attr(el, name) { return (el && el.getAttribute(name)) || ''; }
  function localName(el) { return el && (el.localName || el.nodeName || ''); }

  function isDateFmt(id, code) {
    var builtin = { 14: 1, 15: 1, 16: 1, 17: 1, 18: 1, 19: 1, 20: 1, 21: 1, 22: 1, 27: 1, 28: 1, 29: 1, 30: 1, 31: 1, 32: 1, 33: 1, 34: 1, 35: 1, 36: 1, 45: 1, 46: 1, 47: 1, 50: 1, 51: 1, 52: 1, 53: 1, 54: 1, 55: 1, 56: 1, 57: 1, 58: 1 };
    if (builtin[id]) return true;
    var c = String(code || '').replace(/"[^"]*"/g, '').replace(/\[[^\]]*\]/g, '').replace(/\\./g, '');
    return (/[dy]/i.test(c) || /mmm/i.test(c)) && !/#/.test(c);
  }

  function parseSharedStrings(bytes) {
    if (!bytes) return [];
    var doc = xmlDoc(bytes);
    return byTag(doc, 'si').map(function (si) {
      var text = '';
      byTag(si, 't').forEach(function (t) {
        var p = t.parentNode;
        if (p && localName(p) === 'rPh') return;
        text += t.textContent || '';
      });
      return text;
    });
  }

  function parseDateStyles(bytes) {
    if (!bytes) return [];
    var doc = xmlDoc(bytes), custom = {};
    byTag(doc, 'numFmt').forEach(function (n) { custom[attr(n, 'numFmtId')] = attr(n, 'formatCode'); });
    var xfs = byTag(doc, 'cellXfs')[0];
    if (!xfs) return [];
    var out = [];
    [].forEach.call(xfs.children, function (xf) {
      if (localName(xf) !== 'xf') return;
      var id = +attr(xf, 'numFmtId') || 0;
      out.push(isDateFmt(id, custom[id] || ''));
    });
    return out;
  }

  function colIndex(ref) {
    var m = /^([A-Z]+)/i.exec(String(ref || ''));
    if (!m) return -1;
    var s = m[1].toUpperCase(), n = 0;
    for (var i = 0; i < s.length; i++) n = n * 26 + (s.charCodeAt(i) - 64);
    return n - 1;
  }

  function parseSheetXml(bytes, shared, dateStyles) {
    var doc = xmlDoc(bytes), rows = [];
    var rowEls = byTag(doc, 'row');
    for (var r = 0; r < rowEls.length && rows.length < MAX_ROWS; r++) {
      var rowEl = rowEls[r], arr = [], cells = [];
      for (var k = 0; k < rowEl.children.length; k++) {
        if (localName(rowEl.children[k]) === 'c') cells.push(rowEl.children[k]);
      }
      var auto = 0;
      cells.forEach(function (c) {
        var ci = colIndex(attr(c, 'r'));
        if (ci < 0) ci = auto;
        auto = ci + 1;
        if (ci >= MAX_COLS) return;
        var t = attr(c, 't'), sIdx = +attr(c, 's') || 0, vEl = null, isEl = null;
        for (var j = 0; j < c.children.length; j++) {
          var cc = c.children[j];
          if (localName(cc) === 'v') vEl = cc;
          else if (localName(cc) === 'is') isEl = cc;
        }
        var val = '';
        if (t === 'inlineStr' && isEl) {
          val = byTag(isEl, 't').map(function (x) { return x.textContent || ''; }).join('');
        } else if (t === 's' && vEl) {
          var si = +vEl.textContent;
          val = shared[si] != null ? shared[si] : '';
        } else if (t === 'b' && vEl) {
          val = vEl.textContent === '1' ? 'TRUE' : 'FALSE';
        } else if (t === 'e') {
          val = '';
        } else if (vEl) {
          var raw = vEl.textContent || '';
          if (dateStyles[sIdx] && raw !== '' && isFinite(Number(raw))) val = serialToISO(Number(raw));
          else val = raw;
        }
        if (typeof val === 'string') val = val.trim();
        if (val.length > MAX_CELL_LEN) val = val.slice(0, MAX_CELL_LEN);
        if (val !== '') arr[ci] = val;
      });
      while (arr.length && (arr[arr.length - 1] === undefined || arr[arr.length - 1] === '')) arr.pop();
      rows.push(arr);
    }
    while (rows.length && !rows[rows.length - 1].length) rows.pop();
    return rows;
  }

  async function readXlsx(buffer) {
    var files = await unzipXlsx(buffer), lower = {};
    Object.keys(files).forEach(function (k) { lower[k.toLowerCase()] = files[k]; });
    function get(name) {
      var key = String(name || '').replace(/^\/+/, '');
      if (files[key]) return files[key];
      return lower[key.toLowerCase()] || null;
    }
    if (!get('xl/workbook.xml')) throw new Error('Berkas Excel tidak memiliki lembar kerja yang dikenali.');
    var wbDoc = xmlDoc(get('xl/workbook.xml'));
    var rels = {};
    var relBytes = get('xl/_rels/workbook.xml.rels');
    if (relBytes) {
      byTag(xmlDoc(relBytes), 'Relationship').forEach(function (rel) {
        var id = attr(rel, 'Id'), target = attr(rel, 'Target');
        if (!id || !target) return;
        var t;
        if (target.charAt(0) === '/') t = target.slice(1);
        else if (target.indexOf('xl/') === 0) t = target;
        else {
          var parts = ('xl/' + target).split('/'), out = [];
          parts.forEach(function (p) { if (p === '..') out.pop(); else if (p !== '.' && p !== '') out.push(p); });
          t = out.join('/');
        }
        rels[id] = t;
      });
    }
    var shared = parseSharedStrings(get('xl/sharedStrings.xml'));
    var dateStyles = parseDateStyles(get('xl/styles.xml'));
    var sheets = [];
    byTag(wbDoc, 'sheet').forEach(function (sh) {
      var name = attr(sh, 'name') || ('Lembar ' + (sheets.length + 1));
      var rid = '';
      try { rid = sh.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id') || ''; } catch (e) {}
      if (!rid) rid = attr(sh, 'r:id');
      var target = rels[rid];
      if (!target) return;
      var bytes = get(target);
      if (!bytes) return;
      sheets.push({ name: name, rows: parseSheetXml(bytes, shared, dateStyles) });
    });
    if (!sheets.length) throw new Error('Lembar kerja Excel tidak dapat dibaca.');
    return { sheets: sheets };
  }

  /* ---------- PEMETAAN KE DATA KEUANGAN ---------- */
  function normHeader(s) {
    return String(s === null || s === undefined ? '' : s).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  }

  function detectHeader(rows) {
    var limit = Math.min(rows.length, 15);
    for (var r = 0; r < limit; r++) {
      var row = rows[r] || [], cols = {};
      for (var c = 0; c < row.length; c++) {
        var h = normHeader(row[c]);
        if (!h) continue;
        if (cols.date === undefined && /tanggal|tgl|^date\b|waktu transaksi/.test(h)) { cols.date = c; continue; }
        if (cols.month === undefined && /^bulan\b|^periode\b|^month\b/.test(h)) { cols.month = c; continue; }
        if (cols.desc === undefined && /uraian|keterangan|deskripsi|rincian|transaksi|keperluan|kegiatan|^item\b|nama transaksi/.test(h)) { cols.desc = c; continue; }
        if (cols.type === undefined && /^jenis\b|^tipe\b|^type\b|^masuk keluar$/.test(h) && !/pemasukan|pengeluaran/.test(h)) { cols.type = c; continue; }
        if (cols.category === undefined && /kategori|bidang|sumber dana|program/.test(h)) { cols.category = c; continue; }
        if (cols.inCol === undefined && /^(pemasukan|masuk|penerimaan|debit|dana masuk|total masuk)\b/.test(h)) { cols.inCol = c; continue; }
        if (cols.outCol === undefined && /^(pengeluaran|keluar|kredit|dana keluar|total keluar)\b/.test(h)) { cols.outCol = c; continue; }
        if (cols.amount === undefined && /^(jumlah|nominal|nilai|amount|mutasi|total)\b/.test(h) && !/pemasukan|pengeluaran/.test(h)) { cols.amount = c; continue; }
      }
      var isMonthly = cols.month !== undefined && cols.inCol !== undefined && cols.outCol !== undefined && cols.desc === undefined;
      var isTx = (cols.amount !== undefined && (cols.desc !== undefined || cols.date !== undefined)) ||
        (cols.inCol !== undefined && cols.outCol !== undefined && cols.desc !== undefined);
      if (isMonthly) return { row: r, cols: cols, kind: 'bulanan' };
      if (isTx) return { row: r, cols: cols, kind: 'transaksi' };
    }
    return null;
  }

  function isBlankRow(row) {
    for (var i = 0; i < row.length; i++) if (String(row[i] === null || row[i] === undefined ? '' : row[i]).trim() !== '') return false;
    return true;
  }

  function parseTransactionRows(rows, header) {
    var cols = header.cols, out = [];
    for (var r = header.row + 1; r < rows.length; r++) {
      var row = rows[r] || [];
      if (isBlankRow(row)) continue;
      var descRaw = cols.desc !== undefined ? String(row[cols.desc] === undefined ? '' : row[cols.desc]).trim() : '';
      var dateRaw = cols.date !== undefined ? row[cols.date] : '';
      var firstCell = String(row[0] === undefined ? '' : row[0]).trim();
      if (!dateRaw && /^(total|jumlah|subtotal|grand\s*total)\b/i.test(descRaw || firstCell)) continue;
      if (/^(total|jumlah|subtotal|grand\s*total)$/i.test(descRaw) || /^(total|jumlah|subtotal|grand\s*total)$/i.test(firstCell)) continue;
      var parts = [];
      var vin = null, vout = null;
      if (cols.inCol !== undefined) vin = parseNumber(row[cols.inCol]);
      if (cols.outCol !== undefined) vout = parseNumber(row[cols.outCol]);
      if (vin !== null && vin > 0) parts.push({ jenis: 'masuk', amount: vin });
      if (vout !== null && vout > 0) parts.push({ jenis: 'keluar', amount: vout });
      if (!parts.length && cols.amount !== undefined) {
        var amt = parseNumber(row[cols.amount]);
        if (amt !== null && amt !== 0) {
          var tRaw = cols.type !== undefined ? String(row[cols.type] === undefined ? '' : row[cols.type]).trim().toLowerCase() : '';
          var jenis = '';
          if (/keluar|pengeluaran|kredit|out|expense|biaya/.test(tRaw)) jenis = 'keluar';
          else if (/masuk|pemasukan|debit|in|income|penerimaan/.test(tRaw)) jenis = 'masuk';
          else jenis = amt < 0 ? 'keluar' : 'masuk';
          parts.push({ jenis: jenis, amount: Math.abs(amt) });
        }
      }
      if (!parts.length) continue;
      if (!descRaw && !dateRaw) continue;
      var tgl = dateRaw !== undefined && dateRaw !== null && String(dateRaw).trim() !== '' ? parseDate(dateRaw) : '';
      var uraian = descRaw || 'Tanpa uraian';
      if (uraian.length > 160) uraian = uraian.slice(0, 160);
      var kat = '';
      if (cols.category !== undefined) {
        kat = String(row[cols.category] === undefined ? '' : row[cols.category]).trim();
        if (kat.length > 60) kat = kat.slice(0, 60);
      }
      parts.forEach(function (p) {
        if (!p.amount || !isFinite(p.amount) || p.amount <= 0) return;
        var item = { tanggal: tgl, uraian: uraian, jenis: p.jenis, jumlah: Math.round(p.amount) };
        if (kat) item.kategori = kat;
        out.push(item);
      });
    }
    return { items: out, total: out.length };
  }

  function parseMonthlyRows(rows, header) {
    var cols = header.cols, out = [];
    var labelCol = cols.month !== undefined ? cols.month : (cols.date !== undefined ? cols.date : 0);
    for (var r = header.row + 1; r < rows.length; r++) {
      var row = rows[r] || [];
      if (isBlankRow(row)) continue;
      var rawLabel = String(row[labelCol] === undefined ? '' : row[labelCol]).trim();
      if (!rawLabel || /^(total|jumlah|subtotal|grand\s*total)\b/i.test(rawLabel)) continue;
      var masuk = cols.inCol !== undefined ? parseNumber(row[cols.inCol]) : null;
      var keluar = cols.outCol !== undefined ? parseNumber(row[cols.outCol]) : null;
      masuk = masuk !== null && masuk > 0 ? masuk : 0;
      keluar = keluar !== null && keluar > 0 ? keluar : 0;
      if (!masuk && !keluar) continue;
      var parsed = parseMonthLabel(rawLabel);
      out.push({ bulan: parsed ? parsed.label : rawLabel, masuk: Math.round(masuk), keluar: Math.round(keluar), key: parsed ? parsed.key : '' });
    }
    var indexed = out.map(function (x, i) { return { x: x, i: i }; });
    indexed.sort(function (a, b) {
      if (a.x.key && b.x.key) return a.x.key.localeCompare(b.x.key);
      return a.i - b.i;
    });
    return indexed.map(function (o) { return { bulan: o.x.bulan, masuk: o.x.masuk, keluar: o.x.keluar }; });
  }

  function extractSummary(rows, stopRow) {
    var out = {}, limit = Math.min(stopRow === undefined || stopRow === null ? rows.length : stopRow, 60);
    for (var r = 0; r < limit; r++) {
      var row = rows[r] || [];
      for (var c = 0; c < Math.min(row.length, 10); c++) {
        var label = normHeader(row[c]);
        if (!label) continue;
        var val = '', idx = -1;
        for (var j = c + 1; j < row.length; j++) {
          if (String(row[j] === undefined || row[j] === null ? '' : row[j]).trim() !== '') { idx = j; break; }
        }
        if (idx < 0) continue;
        val = row[idx];
        if (/^(saldo awal|kas awal|saldo awal periode|saldo bulan lalu)$/.test(label)) {
          var n = parseNumber(val); if (n !== null && out.saldo_awal === undefined) out.saldo_awal = n;
        } else if (/^(saldo akhir|kas akhir|saldo akhir periode|saldo saat ini)$/.test(label)) {
          var n2 = parseNumber(val); if (n2 !== null && out.saldo_akhir === undefined) out.saldo_akhir = n2;
        } else if (/^(total pemasukan|jumlah pemasukan|total penerimaan|pemasukan)$/.test(label)) {
          var n3 = parseNumber(val); if (n3 !== null && out.pemasukan === undefined) out.pemasukan = n3;
        } else if (/^(total pengeluaran|jumlah pengeluaran|pengeluaran)$/.test(label)) {
          var n4 = parseNumber(val); if (n4 !== null && out.pengeluaran === undefined) out.pengeluaran = n4;
        } else if (/^(periode|periode laporan)$/.test(label) && parseNumber(val) === null && String(val).trim()) {
          if (!out.periode) out.periode = String(val).trim().slice(0, 80);
        }
      }
    }
    return out;
  }

  function arusFromTransactions(tx) {
    var map = {}, keys = [];
    tx.forEach(function (t) {
      if (!t.tanggal) return;
      var info = monthFromISO(t.tanggal);
      if (!info) return;
      if (!map[info.key]) { map[info.key] = { bulan: info.label, masuk: 0, keluar: 0 }; keys.push(info.key); }
      if (t.jenis === 'keluar') map[info.key].keluar += t.jumlah;
      else map[info.key].masuk += t.jumlah;
    });
    keys.sort();
    return keys.map(function (k) { return { bulan: map[k].bulan, masuk: Math.round(map[k].masuk), keluar: Math.round(map[k].keluar) }; });
  }

  function extractFinance(workbook) {
    var sheets = workbook && Array.isArray(workbook.sheets) ? workbook.sheets : [];
    if (!sheets.length) throw new Error('Berkas tidak memiliki lembar kerja yang dapat dibaca.');
    var headers = [], summary = {};
    sheets.forEach(function (sh, idx) {
      var rows = Array.isArray(sh.rows) ? sh.rows : [];
      var h = detectHeader(rows);
      headers[idx] = h;
      if (!h) Object.assign(summary, extractSummary(rows, null));
      else if (h.row > 0) Object.assign(summary, extractSummary(rows, h.row));
    });

    /* Pilih tabel transaksi terbaik (utamakan lembar bernama transaksi). */
    var txChoice = null;
    sheets.forEach(function (sh, idx) {
      var h = headers[idx];
      if (!h || h.kind !== 'transaksi') return;
      var parsed = parseTransactionRows(sh.rows || [], h);
      if (!parsed.items.length) return;
      var priority = /transaksi|rincian|mutasi|jurnal/i.test(sh.name) ? 2 : 1;
      if (!txChoice || priority > txChoice.priority) txChoice = { sheet: sh.name, parsed: parsed, priority: priority };
    });
    var monthlyChoice = null;
    sheets.forEach(function (sh, idx) {
      var h = headers[idx];
      if (!h || h.kind !== 'bulanan') return;
      var items = parseMonthlyRows(sh.rows || [], h);
      if (!items.length) return;
      var priority = /arus|kas|bulan|cash/i.test(sh.name) ? 2 : 1;
      if (!monthlyChoice || priority > monthlyChoice.priority) monthlyChoice = { sheet: sh.name, items: items, priority: priority };
    });

    var txFull = txChoice ? txChoice.parsed.items : [];
    var arus = monthlyChoice ? monthlyChoice.items : arusFromTransactions(txFull);
    var notes = [];
    var sumIn = txFull.reduce(function (s, t) { return s + (t.jenis === 'masuk' ? t.jumlah : 0); }, 0);
    var sumOut = txFull.reduce(function (s, t) { return s + (t.jenis === 'keluar' ? t.jumlah : 0); }, 0);
    var pemasukan = null, pengeluaran = null;
    if (txFull.length) {
      pemasukan = sumIn; pengeluaran = sumOut;
      if (summary.pemasukan !== undefined && Math.abs(summary.pemasukan - sumIn) > 1) notes.push('Total pemasukan di lembar ringkasan berbeda dari jumlah baris transaksi; situs memakai jumlah baris transaksi.');
      if (summary.pengeluaran !== undefined && Math.abs(summary.pengeluaran - sumOut) > 1) notes.push('Total pengeluaran di lembar ringkasan berbeda dari jumlah baris transaksi; situs memakai jumlah baris transaksi.');
    } else if (arus.length) {
      pemasukan = arus.reduce(function (s, m) { return s + m.masuk; }, 0);
      pengeluaran = arus.reduce(function (s, m) { return s + m.keluar; }, 0);
      if (summary.pemasukan !== undefined) pemasukan = summary.pemasukan;
      if (summary.pengeluaran !== undefined) pengeluaran = summary.pengeluaran;
      notes.push('Data diambil dari tabel arus kas bulanan; rincian transaksi tidak tersedia.');
    } else if (summary.pemasukan !== undefined || summary.pengeluaran !== undefined || summary.saldo_awal !== undefined || summary.saldo_akhir !== undefined) {
      pemasukan = summary.pemasukan !== undefined ? Math.round(summary.pemasukan) : null;
      pengeluaran = summary.pengeluaran !== undefined ? Math.round(summary.pengeluaran) : null;
      notes.push('Data diambil dari lembar ringkasan; rincian transaksi dan grafik bulanan tidak tersedia.');
    } else {
      throw new Error('Tidak menemukan tabel keuangan. Gunakan baris judul: Tanggal | Uraian | Jenis | Jumlah (atau Tanggal | Uraian | Pemasukan | Pengeluaran), atau Bulan | Pemasukan | Pengeluaran.');
    }

    if (pemasukan !== null) pemasukan = Math.round(pemasukan);
    if (pengeluaran !== null) pengeluaran = Math.round(pengeluaran);
    var saldoAwal = summary.saldo_awal !== undefined ? Math.round(summary.saldo_awal) : null;
    var saldo = summary.saldo_akhir !== undefined ? Math.round(summary.saldo_akhir) : null;
    if (saldo === null && saldoAwal !== null && (pemasukan !== null || pengeluaran !== null)) {
      saldo = saldoAwal + (pemasukan || 0) - (pengeluaran || 0);
      notes.push('Saldo akhir dihitung dari saldo awal + pemasukan \u2212 pengeluaran.');
    }

    /* Simpan 500 transaksi terbaru (bila tanggal tersedia), total tetap dari semua baris. */
    var ordered = txFull.slice();
    if (ordered.some(function (t) { return !isNaN(dateMs(t.tanggal)); })) {
      ordered = ordered.map(function (t, i) { return { t: t, i: i, ms: dateMs(t.tanggal) }; });
      ordered.sort(function (a, b) {
        var av = !isNaN(a.ms), bv = !isNaN(b.ms);
        if (av && bv && a.ms !== b.ms) return b.ms - a.ms;
        if (av && !bv) return -1;
        if (!av && bv) return 1;
        return a.i - b.i;
      });
      ordered = ordered.map(function (o) { return o.t; });
    }
    var kept = ordered.slice(0, MAX_KEEP_TX);
    if (txFull.length > MAX_KEEP_TX) notes.push('Menampilkan ' + MAX_KEEP_TX + ' transaksi terbaru dari ' + txFull.length + ' baris; total dihitung dari seluruh baris.');

    var periode = summary.periode || periodFromDates(txFull.map(function (t) { return t.tanggal; }));
    if (!periode && arus.length) {
      var first = arus[0].bulan, last = arus[arus.length - 1].bulan;
      periode = first === last ? first : first + ' \u2013 ' + last;
    }
    if (saldo === null && saldoAwal === null) notes.push('Saldo awal/akhir tidak dicantumkan di berkas; isi kolom Saldo awal atau Saldo akhir bila ingin menampilkan kartu saldo.');

    var sumber = txFull.length ? (monthlyChoice ? 'Transaksi & Arus Kas' : 'Transaksi') : (arus.length ? 'Arus Kas' : 'Ringkasan');
    return {
      ok: true,
      sumber: sumber,
      sheet: (txChoice && txChoice.sheet) || (monthlyChoice && monthlyChoice.sheet) || (sheets[0] && sheets[0].name) || '',
      transaksi: kept,
      transaksiTotal: txFull.length,
      arus_kas: arus,
      baris: txFull.length || arus.length,
      pemasukan: pemasukan,
      pengeluaran: pengeluaran,
      saldo_awal: saldoAwal,
      saldo: saldo,
      periode: periode || '',
      catatan: notes
    };
  }

  async function parseFile(file) {
    if (!file) throw new Error('Pilih berkas Excel terlebih dahulu.');
    var nama = String(file.name || '');
    if (file.size > MAX_FILE_SIZE) throw new Error('Ukuran berkas maksimal 8 MB.');
    var ext = (/\.([a-z0-9]+)$/i.exec(nama) || [])[1];
    ext = ext ? ext.toLowerCase() : '';
    if (ext === 'xls') throw new Error('Format .xls lama tidak didukung. Simpan ulang sebagai .xlsx atau CSV.');
    if (ext === 'xlsx' || ext === 'xlsm') {
      var buffer = await file.arrayBuffer();
      var wb = await readXlsx(buffer);
      var res = extractFinance(wb);
      res.fileName = nama;
      res.fileSize = file.size;
      return res;
    }
    if (ext === 'csv' || ext === 'txt') {
      var text = await file.text();
      var wb2 = { sheets: [{ name: 'CSV', rows: parseCsv(text) }] };
      var res2 = extractFinance(wb2);
      res2.fileName = nama;
      res2.fileSize = file.size;
      return res2;
    }
    throw new Error('Hanya berkas .xlsx atau .csv yang didukung.');
  }

  global.MWCExcel = {
    parseFile: parseFile,
    extractFinance: extractFinance,
    parseCsv: parseCsv,
    parseNumber: parseNumber,
    parseDate: parseDate,
    readXlsx: readXlsx
  };
})(typeof window !== 'undefined' ? window : globalThis);
