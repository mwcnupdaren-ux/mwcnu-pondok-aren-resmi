/* Kartu anggota: gambar kanvas, QR, unduhan PNG/PDF, dan bagikan.
   Dipakai layar KTA; tidak bergantung pada DOM kartu di layar. */
(function (global) {
  'use strict';

  var W = 1012, H = 638; /* 85,6 x 54 mm pada 300 dpi */
  var SITE = (global.MWC_APP && global.MWC_APP.siteUrl) || 'https://www.mwcnupondokaren.or.id';

  function rr(c, x, y, w, h, r) {
    var k = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + k, y);
    c.arcTo(x + w, y, x + w, y + h, k);
    c.arcTo(x + w, y + h, x, y + h, k);
    c.arcTo(x, y + h, x, y, k);
    c.arcTo(x, y, x + w, y, k);
    c.closePath();
  }

  function text(c, s, x, y, font, color, align) {
    c.font = font;
    c.fillStyle = color;
    c.textAlign = align || 'left';
    c.textBaseline = 'alphabetic';
    c.fillText(String(s == null ? '' : s), x, y);
  }

  function wrap(c, s, x, y, maxW, lh, font, color) {
    c.font = font;
    c.fillStyle = color;
    c.textAlign = 'left';
    var words = String(s || '').split(/\s+/), line = '', yy = y;
    for (var i = 0; i < words.length; i++) {
      var test = line ? line + ' ' + words[i] : words[i];
      if (c.measureText(test).width > maxW && line) {
        c.fillText(line, x, yy);
        line = words[i];
        yy += lh;
      } else line = test;
    }
    if (line) c.fillText(line, x, yy);
    return yy;
  }

  function initials(name) { return U.initials(name); }

  function loadLogo() {
    return new Promise(function (resolve) {
      var img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = function () { resolve(null); };
      img.src = 'assets/logo.png';
    });
  }

  function whiteLogo(img) {
    if (!img) return null;
    var cv = document.createElement('canvas');
    cv.width = img.width; cv.height = img.height;
    var c = cv.getContext('2d');
    c.drawImage(img, 0, 0);
    c.globalCompositeOperation = 'source-in';
    c.fillStyle = '#F1F7F3';
    c.fillRect(0, 0, cv.width, cv.height);
    return cv;
  }

  function dots(c) {
    c.save();
    c.fillStyle = 'rgba(255,255,255,.055)';
    for (var y = 0; y < H; y += 22) {
      for (var x = (y / 22) % 2 ? 11 : 0; x < W; x += 22) {
        c.beginPath(); c.arc(x, y, 1.4, 0, 6.2832); c.fill();
      }
    }
    c.restore();
  }

  function header(c, logo, tag) {
    if (logo) c.drawImage(logo, 48, 38, 76, 76);
    text(c, 'MWCNU', 142, 64, '800 25px "Plus Jakarta Sans", sans-serif', '#EAF5EF');
    text(c, 'PONDOK AREN', 142, 94, '800 25px "Plus Jakarta Sans", sans-serif', '#EAF5EF');
    c.strokeStyle = 'rgba(199,154,30,.55)';
    c.lineWidth = 2;
    rr(c, W - 260, 44, 212, 46, 10);
    c.stroke();
    text(c, tag, W - 154, 74, '800 17px "Plus Jakarta Sans", sans-serif', '#E9C766', 'center');
  }

  function qrCanvas(value, size) {
    var cv = document.createElement('canvas');
    cv.width = size; cv.height = size;
    var c = cv.getContext('2d');
    c.fillStyle = '#FFFFFF'; c.fillRect(0, 0, size, size);
    try {
      var q = global.qrcode(0, 'M');
      q.addData(value);
      q.make();
      var n = q.getModuleCount(), pad = Math.round(size * 0.06);
      var k = Math.floor((size - pad * 2) / n), ox = Math.floor((size - k * n) / 2), oy = ox;
      c.fillStyle = '#07271C';
      for (var r = 0; r < n; r++) {
        for (var s = 0; s < n; s++) {
          if (q.isDark(r, s)) c.fillRect(ox + s * k, oy + r * k, k, k);
        }
      }
    } catch (e) {
      c.fillStyle = '#4F6459';
      c.font = '600 18px sans-serif';
      c.textAlign = 'center';
      c.fillText('QR belum tersedia', size / 2, size / 2);
    }
    return cv;
  }

  function verified(profile) { return profile && profile.status === 'verified' && profile.nia; }

  function drawFront(data) {
    var p = data.profile || {};
    var c = document.createElement('canvas');
    c.width = W; c.height = H;
    var x = c.getContext('2d');

    var g = x.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#17573E'); g.addColorStop(.5, '#0C3B2B'); g.addColorStop(1, '#07271C');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    var glow = x.createRadialGradient(W, 0, 20, W, 0, 520);
    glow.addColorStop(0, 'rgba(199,154,30,.42)');
    glow.addColorStop(1, 'rgba(199,154,30,0)');
    x.fillStyle = glow; x.fillRect(0, 0, W, H);
    dots(x);

    header(x, data.logo, 'KARTU ANGGOTA');

    /* foto */
    x.save();
    rr(x, 48, 148, 196, 250, 18);
    x.clip();
    var pg = x.createLinearGradient(48, 148, 244, 398);
    pg.addColorStop(0, '#D9E7DF'); pg.addColorStop(1, '#AFC7B9');
    x.fillStyle = pg; x.fillRect(48, 148, 196, 250);
    text(x, initials(p.nama), 146, 300, '800 66px "Plus Jakarta Sans", sans-serif', '#2C4A3B', 'center');
    x.restore();
    x.strokeStyle = 'rgba(255,255,255,.3)';
    x.lineWidth = 2;
    rr(x, 48, 148, 196, 250, 18); x.stroke();

    /* identitas */
    var nx = 278;
    text(x, 'NAMA', nx, 168, '800 16px "Plus Jakarta Sans", sans-serif', '#A9C6B7');
    var name = p.nama || 'Anggota MWCNU';
    var fs = 38;
    x.font = '800 ' + fs + 'px "Plus Jakarta Sans", sans-serif';
    while (x.measureText(name).width > 450 && fs > 24) {
      fs -= 2;
      x.font = '800 ' + fs + 'px "Plus Jakarta Sans", sans-serif';
    }
    text(x, name, nx, 210, '800 ' + fs + 'px "Plus Jakarta Sans", sans-serif', '#F4FAF6');

    text(x, 'NOMOR INDUK', nx, 262, '800 16px "Plus Jakarta Sans", sans-serif', '#A9C6B7');
    text(x, verified(p) ? p.nia : 'BELUM DITERBITKAN', nx, 300, '800 28px "Plus Jakarta Sans", sans-serif', verified(p) ? '#F0D489' : '#D8E5DD');

    var place = [p.wadah, p.tingkat === 'PRNU' && p.ranting ? 'PRNU ' + p.ranting : ''].filter(Boolean).join(' · ');
    text(x, place || 'Jama’ah MWCNU Pondok Aren', nx, 340, '600 20px "Inter", sans-serif', '#CFE2D6');

    text(x, 'Masa khidmat 2025–2030', nx, 380, '600 17px "Inter", sans-serif', '#9FBEAE');

    /* QR */
    x.fillStyle = '#FFFFFF';
    rr(x, W - 238, 148, 190, 190, 16); x.fill();
    if (verified(p)) {
      x.drawImage(qrCanvas(SITE + '/v/' + encodeURIComponent(p.nia), 158), W - 222, 164, 158, 158);
    } else {
      text(x, 'TERKUNCI', W - 143, 250, '800 18px "Plus Jakarta Sans", sans-serif', '#8AA294', 'center');
    }

    if (!verified(p)) {
      x.save();
      x.translate(W / 2, H / 2);
      x.rotate(-0.22);
      x.fillStyle = 'rgba(199,154,30,.16)';
      x.fillRect(-W, -34, W * 2, 68);
      x.strokeStyle = 'rgba(199,154,30,.45)';
      x.lineWidth = 2;
      x.strokeRect(-W, -34, W * 2, 68);
      text(x, 'BELUM TERVERIFIKASI', 0, 9, '800 24px "Plus Jakarta Sans", sans-serif', '#F4D88C', 'center');
      x.restore();
    }

    x.strokeStyle = 'rgba(255,255,255,.14)';
    x.lineWidth = 2;
    x.beginPath(); x.moveTo(48, 552); x.lineTo(W - 48, 552); x.stroke();
    text(x, 'mwcnupondokaren.or.id', 48, 594, '600 17px "Inter", sans-serif', '#9FBEAE');
    text(x, 'Kartu anggota digital', W - 48, 594, '600 17px "Inter", sans-serif', '#9FBEAE', 'right');

    return c;
  }

  function drawBack(data) {
    var p = data.profile || {};
    var c = document.createElement('canvas');
    c.width = W; c.height = H;
    var x = c.getContext('2d');

    var g = x.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#17573E'); g.addColorStop(.5, '#0C3B2B'); g.addColorStop(1, '#07271C');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    var glow = x.createRadialGradient(0, H, 20, 0, H, 480);
    glow.addColorStop(0, 'rgba(199,154,30,.3)');
    glow.addColorStop(1, 'rgba(199,154,30,0)');
    x.fillStyle = glow; x.fillRect(0, 0, W, H);
    dots(x);

    header(x, data.logo, 'KETENTUAN');

    var y = wrap(x,
      'Kartu ini adalah bukti keanggotaan Nahdlatul Ulama di lingkungan MWCNU Pondok Aren. ' +
      'Tunjukkan kartu atau QR verifikasi saat mengikuti kegiatan resmi jam’iyyah.',
      48, 178, 560, 30, '500 20px "Inter", sans-serif', '#CFE2D6');
    y = wrap(x,
      'Keabsahan kartu dapat diperiksa di halaman verifikasi publik tanpa perlu masuk. ' +
      'Kartu tidak dapat dipindahtangankan.',
      48, y + 30, 560, 30, '500 20px "Inter", sans-serif', '#CFE2D6');

    var pejabat = (data.settings && data.settings.kartu && data.settings.kartu.pejabat) || [];
    var p1 = pejabat[0] || { j: 'Rois Syuriyah', n: '—' };
    var p2 = pejabat[1] || { j: 'Ketua Tanfidziyah', n: '—' };
    var sy = 448;
    [[48, p1], [360, p2]].forEach(function (item) {
      var sx = item[0], pp = item[1];
      x.strokeStyle = 'rgba(255,255,255,.3)';
      x.lineWidth = 2;
      x.beginPath(); x.moveTo(sx, sy); x.lineTo(sx + 280, sy); x.stroke();
      text(x, pp.j || '', sx, sy + 28, '600 17px "Inter", sans-serif', '#A9C6B7');
      text(x, pp.n || '', sx, sy + 56, '800 19px "Plus Jakarta Sans", sans-serif', '#F1F7F3');
    });

    x.save();
    x.translate(W - 150, 476);
    x.rotate(-0.14);
    x.strokeStyle = 'rgba(199,154,30,.6)';
    x.lineWidth = 4;
    x.beginPath(); x.arc(0, 0, 66, 0, 6.2832); x.stroke();
    x.lineWidth = 2;
    x.beginPath(); x.arc(0, 0, 56, 0, 6.2832); x.stroke();
    text(x, 'STEMPEL', 0, -8, '800 15px "Plus Jakarta Sans", sans-serif', 'rgba(199,154,30,.85)', 'center');
    text(x, 'RESMI', 0, 12, '800 15px "Plus Jakarta Sans", sans-serif', 'rgba(199,154,30,.85)', 'center');
    text(x, 'MWCNU', 0, 32, '800 13px "Plus Jakarta Sans", sans-serif', 'rgba(199,154,30,.85)', 'center');
    x.restore();

    x.strokeStyle = 'rgba(255,255,255,.14)';
    x.lineWidth = 2;
    x.beginPath(); x.moveTo(48, 552); x.lineTo(W - 48, 552); x.stroke();
    var kontak = (data.settings && data.settings.kontak) || {};
    text(x, kontak.wa_tampil ? 'Sekretariat ' + kontak.wa_tampil : 'Sekretariat MWCNU', 48, 594, '600 16px "Inter", sans-serif', '#9FBEAE');
    text(x, SITE.replace(/^https?:\/\//, ''), W - 48, 594, '600 16px "Inter", sans-serif', '#9FBEAE', 'right');

    return c;
  }

  async function prepare(data) {
    try {
      if (document.fonts && document.fonts.load) {
        await Promise.all([
          document.fonts.load('800 40px "Plus Jakarta Sans"'),
          document.fonts.load('600 20px "Inter"')
        ]);
      }
    } catch (e) {}
    var logo = whiteLogo(await loadLogo());
    return { profile: data.profile, settings: data.settings, logo: logo };
  }

  function canvasBlob(cv, type, q) {
    return new Promise(function (resolve) { cv.toBlob(function (b) { resolve(b); }, type || 'image/png', q); });
  }

  function bytes(blob) {
    return blob.arrayBuffer().then(function (b) { return new Uint8Array(b); });
  }

  function pdf(pages, pw, ph) {
    var enc = new TextEncoder(), parts = [], off = 0, xr = [], K = 72 / 25.4;
    function put(v) {
      var b = typeof v === 'string' ? enc.encode(v) : v;
      parts.push(b); off += b.length;
    }
    function obj(n, body) { xr[n] = off; put(n + ' 0 obj\n' + body + '\nendobj\n'); }
    function so(n, dict, b) {
      xr[n] = off;
      put(n + ' 0 obj\n<< ' + dict + ' /Length ' + b.length + ' >>\nstream\n');
      put(b); put('\nendstream\nendobj\n');
    }
    var n = 4, pg = pages.map(function (p) {
      var o = { p: n++, c: n++, im: p.imgs.map(function () { return n++; }) };
      return o;
    });
    function f(v) { return v.toFixed(3); }
    put('%PDF-1.4\n');
    put(new Uint8Array([37, 226, 227, 207, 211, 10]));
    obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
    obj(2, '<< /Type /Pages /Kids [' + pg.map(function (o) { return o.p + ' 0 R'; }).join(' ') + '] /Count ' + pg.length + ' >>');
    obj(3, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
    pages.forEach(function (p, i) {
      var o = pg[i], cs = '';
      p.imgs.forEach(function (m, j) {
        cs += 'q ' + f(m.mw * K) + ' 0 0 ' + f(m.mh * K) + ' ' + f(m.x * K) + ' ' + f((ph - m.y - m.mh) * K) + ' cm /Im' + j + ' Do Q\n';
      });
      obj(o.p, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + f(pw * K) + ' ' + f(ph * K) + '] /Resources << /Font << /F1 3 0 R >> /XObject << ' +
        o.im.map(function (x, j) { return '/Im' + j + ' ' + x + ' 0 R'; }).join(' ') + ' >> >> /Contents ' + o.c + ' 0 R >>');
      so(o.c, '', enc.encode(cs));
      p.imgs.forEach(function (m, j) {
        so(o.im[j], '/Type /XObject /Subtype /Image /Width ' + m.w + ' /Height ' + m.h +
          ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode', m.b);
      });
    });
    var xo = off;
    put('xref\n0 ' + n + '\n0000000000 65535 f \n');
    for (var i = 1; i < n; i++) put(('0000000000' + xr[i]).slice(-10) + ' 00000 n \n');
    put('trailer\n<< /Size ' + n + ' /Root 1 0 R >>\nstartxref\n' + xo + '\n%%EOF\n');
    return new Blob(parts, { type: 'application/pdf' });
  }

  function slug(name) {
    return String(name || 'anggota').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'anggota';
  }

  function blobBase64(blob) {
    return new Promise(function (resolve, reject) {
      var fr = new FileReader();
      fr.onload = function () {
        var s = String(fr.result || '');
        resolve(s.slice(s.indexOf(',') + 1));
      };
      fr.onerror = reject;
      fr.readAsDataURL(blob);
    });
  }

  async function saveBlob(blob, filename) {
    var FS = global.Capacitor && global.Capacitor.Plugins && global.Capacitor.Plugins.Filesystem;
    var Share = global.Capacitor && global.Capacitor.Plugins && global.Capacitor.Plugins.Share;
    if (FS && Share) {
      try {
        var b64 = await blobBase64(blob);
        var res = await FS.writeFile({ path: filename, data: b64, directory: 'CACHE' });
        await Share.share({ title: filename, url: res.uri, dialogTitle: 'Simpan atau bagikan kartu' });
        return 'shared';
      } catch (e) {
        if (String(e && e.message || e).toLowerCase().indexOf('cancel') > -1) return 'cancelled';
      }
    }
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 2500);
    return 'downloaded';
  }

  var Card = {
    drawFront: drawFront,
    drawBack: drawBack,

    async png(profile, settings) {
      var d = await prepare({ profile: profile, settings: settings });
      var a = drawFront(d), b = drawBack(d);
      var cv = document.createElement('canvas');
      cv.width = W; cv.height = H * 2 + 40;
      var c = cv.getContext('2d');
      c.fillStyle = '#FFFFFF'; c.fillRect(0, 0, cv.width, cv.height);
      c.drawImage(a, 0, 0);
      c.drawImage(b, 0, H + 40);
      var blob = await canvasBlob(cv, 'image/png');
      return saveBlob(blob, 'kartu-anggota-' + slug(profile.nama) + '.png');
    },

    async pdf(profile, settings) {
      var d = await prepare({ profile: profile, settings: settings });
      var a = await canvasBlob(drawFront(d), 'image/jpeg', .94);
      var b = await canvasBlob(drawBack(d), 'image/jpeg', .94);
      var page = function (blob) {
        return bytes(blob).then(function (u8) {
          return { imgs: [{ b: u8, w: W, h: H, x: 0, y: 0, mw: 85.6, mh: 54 }] };
        });
      };
      var pages = await Promise.all([page(a), page(b)]);
      return saveBlob(pdf(pages, 85.6, 54), 'kartu-anggota-' + slug(profile.nama) + '.pdf');
    },

    async share(profile, settings) {
      var d = await prepare({ profile: profile, settings: settings });
      var blob = await canvasBlob(drawFront(d), 'image/png');
      var name = 'kartu-anggota-' + slug(profile.nama) + '.png';
      var FS = global.Capacitor && global.Capacitor.Plugins && global.Capacitor.Plugins.Filesystem;
      var Share = global.Capacitor && global.Capacitor.Plugins && global.Capacitor.Plugins.Share;
      if (FS && Share) {
        var res = await FS.writeFile({ path: name, data: await blobBase64(blob), directory: 'CACHE' });
        await Share.share({ title: 'Kartu anggota MWCNU Pondok Aren', url: res.uri, dialogTitle: 'Bagikan kartu' });
        return;
      }
      await U.share({
        title: 'Kartu anggota MWCNU Pondok Aren',
        text: (profile.nama || '') + ' · ' + (profile.nia || ''),
        url: SITE + '/v/' + encodeURIComponent(profile.nia || '')
      });
    }
  };

  global.Card = Card;
})(window);
