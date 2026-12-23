/* Kartu anggota: kanvas yang sama dengan situs web (85,6 x 54 mm),
   QR, unduhan PNG/PDF, dan bagikan. Dipakai layar KTA. */
(function (global) {
  'use strict';

  var W = 1011, H = 638;
  var SITE = (global.MWC_APP && global.MWC_APP.siteUrl) || 'https://www.mwcnupondokaren.or.id';
  var BL = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  var HF = '"Plus Jakarta Sans", system-ui, sans-serif';
  var BF = '"Inter", system-ui, sans-serif';
  var S = { imgs: null };
  var CFG = null;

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

  function txt(c, t, x, y, font, col, ls, al) {
    c.font = font;
    c.fillStyle = col;
    c.textAlign = al || 'left';
    if ('letterSpacing' in c) c.letterSpacing = (ls || 0) + 'px';
    c.fillText(t, x, y);
    if ('letterSpacing' in c) c.letterSpacing = '0px';
  }

  function fitF(c, t, maxW, fam, wt, max, min) {
    var s = max;
    while (s > min) {
      c.font = wt + ' ' + s + 'px ' + fam;
      if (c.measureText(t).width <= maxW) break;
      s--;
    }
    return wt + ' ' + s + 'px ' + fam;
  }

  function fitC(c, t, maxW, fam, wt, max, min) {
    t = String(t == null ? '' : t);
    var f = fitF(c, t, maxW, fam, wt, max, min);
    c.font = f;
    if (c.measureText(t).width <= maxW) return t;
    var s = t;
    while (s.length && c.measureText(s + '\u2026').width > maxW) s = s.slice(0, -1);
    return s + '\u2026';
  }

  function wrap(c, t, maxW, maxL, font) {
    c.font = font;
    var w = String(t).split(/\s+/).filter(Boolean), L = [], cur = '';
    w.forEach(function (x) {
      var tr = cur ? cur + ' ' + x : x;
      if (c.measureText(tr).width > maxW && cur) { L.push(cur); cur = x; }
      else cur = tr;
    });
    if (cur) L.push(cur);
    if (L.length > maxL) {
      L = L.slice(0, maxL);
      var l = L[maxL - 1];
      while (l.length && c.measureText(l + '\u2026').width > maxW) l = l.slice(0, -1);
      L[maxL - 1] = l + '\u2026';
    }
    return L;
  }

  function glow(c, x, y, r, col) {
    var g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, col);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  }

  function dots(c, col, gap) {
    c.fillStyle = col;
    for (var y = 18; y < H; y += gap) {
      for (var x = 18; x < W; x += gap) {
        c.beginPath(); c.arc(x, y, 1.5, 0, 6.2832); c.fill();
      }
    }
  }

  function bar(c, y, h) {
    var g = c.createLinearGradient(0, 0, W, 0);
    g.addColorStop(0, '#FFC94A');
    g.addColorStop(.55, '#E4761B');
    g.addColorStop(1, '#2BD9A0');
    c.fillStyle = g;
    c.fillRect(0, y, W, h);
  }

  function logo(c, img, x, y, h) {
    if (!img) return 0;
    var w = h * img.width / img.height;
    c.drawImage(img, x, y, w, h);
    return w;
  }

  function lbl(c, t, x, y, col) {
    txt(c, t, x, y, '700 13px ' + BF, col || '#8FE9C6', 2);
  }

  function photo(c, x, y, w, h) {
    c.save();
    rr(c, x, y, w, h, 20);
    c.clip();
    var p = S.imgs && S.imgs.photo;
    if (p) {
      c.fillStyle = '#FFFFFF';
      c.fillRect(x, y, w, h);
      var sc = Math.max(w / p.width, h / p.height);
      var dw = p.width * sc, dh = p.height * sc;
      c.imageSmoothingEnabled = true;
      c.imageSmoothingQuality = 'high';
      c.drawImage(p, x + (w - dw) / 2, y + (h - dh) / 2 - (dh - h) * .08, dw, dh);
    } else {
      c.fillStyle = '#1C4A38';
      c.fillRect(x, y, w, h);
      c.fillStyle = '#2E6B52';
      c.beginPath(); c.arc(x + w / 2, y + h * .38, w * .2, 0, 6.2832); c.fill();
      c.beginPath(); c.ellipse(x + w / 2, y + h * .95, w * .42, h * .3, 0, 0, 6.2832); c.fill();
      txt(c, 'FOTO 3\u00d74', x + w / 2, y + h - 18, '700 14px ' + BF, 'rgba(255,255,255,.55)', 2, 'center');
    }
    c.restore();
  }

  function front(c, d) {
    var g = c.createLinearGradient(0, 0, W, 530);
    g.addColorStop(0, '#0F3B2C');
    g.addColorStop(1, '#0A2A20');
    c.fillStyle = g;
    c.fillRect(0, 0, W, 530);
    glow(c, 140, 40, 440, 'rgba(43,217,160,.30)');
    glow(c, W - 70, 470, 380, 'rgba(228,118,27,.27)');
    dots(c, 'rgba(255,255,255,.07)', 26);
    c.strokeStyle = 'rgba(255,255,255,.06)';
    c.lineWidth = 2;
    [170, 250, 330].forEach(function (r) {
      c.beginPath(); c.arc(W - 30, 150, r, 0, 6.2832); c.stroke();
    });
    bar(c, 0, 10);
    var lw = logo(c, S.imgs.lw, 40, 28, 66), tx = 40 + lw + 20;
    txt(c, 'KARTU ANGGOTA', tx, 52, '700 21px ' + HF, '#FFC94A', 3);
    txt(c, 'MWCNU PONDOK AREN', tx, 90, '700 38px ' + HF, '#FFFFFF', .5);
    txt(c, 'Majelis Wakil Cabang Nahdlatul Ulama \u00b7 Kec. Pondok Aren', tx, 115, '500 15px ' + BF, 'rgba(255,255,255,.72)');
    var hl = c.createLinearGradient(40, 0, W - 40, 0);
    hl.addColorStop(0, 'rgba(255,201,74,.9)');
    hl.addColorStop(1, 'rgba(255,201,74,0)');
    c.fillStyle = hl;
    c.fillRect(40, 132, W - 80, 2);

    var px = 40, py = 150, pw = 210, ph = 280;
    c.save();
    c.shadowColor = 'rgba(0,0,0,.45)';
    c.shadowBlur = 22;
    c.shadowOffsetY = 9;
    var bg = c.createLinearGradient(px, py, px + pw, py + ph);
    bg.addColorStop(0, '#FFC94A');
    bg.addColorStop(1, '#2BD9A0');
    c.fillStyle = bg;
    rr(c, px - 6, py - 6, pw + 12, ph + 12, 26);
    c.fill();
    c.restore();
    photo(c, px, py, pw, ph);
    c.fillStyle = '#FFC94A';
    rr(c, px, py + ph + 14, pw, 38, 19);
    c.fill();
    txt(c, (d.wadah || 'WADAH KHIDMAH').toUpperCase(), px + pw / 2, py + ph + 39, '700 16px ' + BF, '#06241A', 1.5, 'center');

    var x0 = 282, mw = W - 44 - x0;
    lbl(c, 'NOMOR INDUK ANGGOTA', x0, 164);
    var niaTxt = d.nia || 'BELUM DITERBITKAN';
    txt(c, fitC(c, niaTxt, mw, HF, '700', 34, 20), x0, 200, fitF(c, niaTxt, mw, HF, '700', 34, 20), d.nia ? '#FFFFFF' : 'rgba(255,255,255,.45)', 1);
    lbl(c, 'NAMA LENGKAP', x0, 240);
    var nm = d.nama || 'Nama lengkap';
    txt(c, fitC(c, nm, mw, HF, '700', 38, 22), x0, 278, fitF(c, nm, mw, HF, '700', 38, 22), d.nama ? '#FFFFFF' : 'rgba(255,255,255,.4)');
    lbl(c, 'TEMPAT, TANGGAL LAHIR', x0, 316);
    var ttl = (d.tmp || d.tgl) ? [d.tmp, d.tgl].filter(Boolean).join(', ') : 'Tempat, tanggal lahir';
    txt(c, fitC(c, ttl, mw, BF, '600', 23, 16), x0, 346, fitF(c, ttl, mw, BF, '600', 23, 16), d.tmp && d.tgl ? '#FFFFFF' : 'rgba(255,255,255,.4)');
    lbl(c, 'ALAMAT', x0, 382);
    var al = wrap(c, d.alamat || 'Alamat lengkap', mw, 2, '500 22px ' + BF);
    al.forEach(function (l, i) {
      txt(c, l, x0, 412 + i * 26, '500 22px ' + BF, d.alamat ? '#FFFFFF' : 'rgba(255,255,255,.4)');
    });
    lbl(c, 'WILAYAH', x0, 474);
    var wl = d.wilayah || '-';
    txt(c, fitC(c, wl, 340, BF, '600', 23, 15), x0, 504, fitF(c, wl, 340, BF, '600', 23, 15), '#FFFFFF');
    lbl(c, 'PEKERJAAN', x0 + 376, 474);
    var kj = d.kerja || '-';
    txt(c, fitC(c, kj, mw - 376, BF, '600', 23, 15), x0 + 376, 504, fitF(c, kj, mw - 376, BF, '600', 23, 15), '#FFFFFF');

    if (d.status !== 'verified') {
      c.save();
      c.translate(W / 2, 330);
      c.rotate(-Math.PI / 9);
      c.textAlign = 'center';
      c.font = '800 64px ' + HF;
      c.fillStyle = 'rgba(255,201,74,.20)';
      c.fillText('BELUM TERVERIFIKASI', 0, 0);
      c.font = '700 22px ' + BF;
      c.fillStyle = 'rgba(255,201,74,.30)';
      c.fillText('Kartu belum sah sebagai bukti keanggotaan', 0, 40);
      c.restore();
    }

    c.fillStyle = '#FBF8F0';
    c.fillRect(0, 530, W, H - 530);
    c.fillStyle = '#E4761B';
    c.fillRect(0, 530, W, 3);
    txt(c, 'Tradisi, Harmoni, Masa Depan', 44, 570, 'italic 600 16px ' + HF, '#0E6B45');
    txt(c, 'Terbit ' + d.terbit + '  \u00b7  Berlaku selamanya', 44, 596, '500 14px ' + BF, '#5B6F65');
    txt(c, 'mwcnupondokaren.or.id', 44, 620, '700 14px ' + BF, '#1E4D3A', .4);

    CFG.pejabat.forEach(function (p, i) {
      var xc = i ? 812 : 472;
      txt(c, String(p.j || '').toUpperCase(), xc, 552, '700 11px ' + BF, '#7A8A80', 1.4, 'center');
      var sg = S.imgs.ttd[i];
      if (sg) {
        var k = Math.min(150 / sg.width, 32 / sg.height), sw = sg.width * k, sh = sg.height * k;
        c.drawImage(sg, xc - sw / 2, 588 - sh, sw, sh);
      }
      c.fillStyle = '#C9D4CC';
      c.fillRect(xc - 84, 590, 168, 1.5);
      txt(c, fitC(c, p.n, 215, HF, '700', 18, 12), xc, 617, fitF(c, p.n, 215, HF, '700', 18, 12), '#17352A', 0, 'center');
    });

    if (d.status === 'verified' && S.imgs.stempel) {
      var sp = S.imgs.stempel, k2 = Math.min(94 / sp.width, 94 / sp.height);
      if (k2 > 0) {
        var sw2 = sp.width * k2, sh2 = sp.height * k2;
        c.save();
        c.globalAlpha = .95;
        c.translate(636, 566);
        c.rotate(-.16);
        c.drawImage(sp, -sw2 / 2, -sh2 / 2, sw2, sh2);
        c.restore();
      }
    }
    bar(c, H - 6, 6);
  }

  function qr(c, text, x, y, size) {
    var q = global.qrcode(0, 'M');
    q.addData(text);
    q.make();
    var n = q.getModuleCount(), k = Math.floor(size / n);
    var ox = x + Math.floor((size - k * n) / 2), oy = y + Math.floor((size - k * n) / 2);
    c.fillStyle = '#0A2118';
    for (var r = 0; r < n; r++) {
      for (var s = 0; s < n; s++) {
        if (q.isDark(r, s)) c.fillRect(ox + s * k, oy + r * k, k, k);
      }
    }
  }

  function back(c, d) {
    c.fillStyle = '#FAF9F5';
    c.fillRect(0, 0, W, H);
    dots(c, 'rgba(30,77,58,.08)', 26);
    var g = c.createLinearGradient(0, 0, W, 0);
    g.addColorStop(0, '#0F3B2C');
    g.addColorStop(1, '#1E4D3A');
    c.fillStyle = g;
    c.fillRect(0, 0, W, 88);
    glow(c, W - 60, 10, 280, 'rgba(43,217,160,.25)');
    bar(c, 84, 5);
    var lw = logo(c, S.imgs.lw, 40, 14, 60), tx = 40 + lw + 18;
    txt(c, 'KARTU ANGGOTA', tx, 40, '700 19px ' + HF, '#FFC94A', 3);
    txt(c, 'MWCNU PONDOK AREN', tx, 76, '700 33px ' + HF, '#FFFFFF', .5);

    c.save();
    c.shadowColor = 'rgba(8,32,26,.22)';
    c.shadowBlur = 20;
    c.shadowOffsetY = 7;
    c.fillStyle = '#FFFFFF';
    rr(c, 40, 112, 264, 264, 22);
    c.fill();
    c.restore();
    c.strokeStyle = '#E3E7E1';
    c.lineWidth = 2;
    rr(c, 40, 112, 264, 264, 22);
    c.stroke();

    if (d.status !== 'verified') {
      c.save();
      c.translate(W / 2, H / 2);
      c.rotate(-Math.PI / 9);
      c.textAlign = 'center';
      c.font = '800 58px ' + HF;
      c.fillStyle = 'rgba(15,59,44,.16)';
      c.fillText('BELUM TERVERIFIKASI', 0, 0);
      c.restore();
    }

    if (d.nia) {
      qr(c, CFG.domain + '/v/' + d.nia, 60, 132, 224);
      txt(c, 'PINDAI UNTUK VERIFIKASI', 172, 412, '700 14px ' + BF, '#1E4D3A', 1, 'center');
      txt(c, d.nia, 172, 444, fitF(c, d.nia, 250, HF, '700', 22, 14), '#17352A', .5, 'center');
      txt(c, CFG.web, 172, 470, '500 14px ' + BF, '#5B6F65', 0, 'center');
    } else {
      txt(c, 'QR DITERBITKAN', 172, 226, '700 19px ' + HF, '#8A6400', 1, 'center');
      txt(c, 'SETELAH VERIFIKASI', 172, 256, '700 19px ' + HF, '#8A6400', 1, 'center');
      var nb = 'Nomor induk belum diterbitkan pengurus.';
      txt(c, fitC(c, nb, 250, BF, '600', 14, 11), 172, 412, fitF(c, nb, 250, BF, '600', 14, 11), '#8A6400', 0, 'center');
    }

    var x0 = 340, mw = W - 44 - x0, ink = '#17352A', mut = '#4A5F55';
    lbl(c, 'FUNGSI KARTU', x0, 136, '#1E4D3A');
    ['Verifikasi keanggotaan', 'Absensi kegiatan', 'Layanan jam\u2019iyyah'].forEach(function (t, i) {
      var y = 182 + i * 44;
      c.fillStyle = '#E4761B';
      c.beginPath(); c.arc(x0 + 11, y - 7, 11, 0, 6.2832); c.fill();
      c.strokeStyle = '#FFFFFF';
      c.lineWidth = 3;
      c.lineCap = 'round';
      c.lineJoin = 'round';
      c.beginPath();
      c.moveTo(x0 + 5.5, y - 7);
      c.lineTo(x0 + 9.5, y - 3);
      c.lineTo(x0 + 17, y - 12);
      c.stroke();
      txt(c, t, x0 + 34, y, '700 21px ' + BF, ink);
    });
    c.fillStyle = 'rgba(30,77,58,.18)';
    c.fillRect(x0, 300, mw, 1.5);
    lbl(c, 'SEKRETARIAT', x0, 336, '#1E4D3A');
    wrap(c, CFG.alamat, x0, 368, mw, 2, '500 18px ' + BF).forEach(function (l, i) {
      txt(c, l, x0, 368 + i * 25, '500 18px ' + BF, mut);
    });
    txt(c, CFG.kontak, x0, 438, '600 18px ' + BF, ink);
    txt(c, CFG.web, x0, 468, '500 18px ' + BF, '#1E4D3A');
    c.fillStyle = 'rgba(30,77,58,.06)';
    rr(c, 40, 498, W - 80, 104, 18);
    c.fill();
    txt(c, 'Kartu ini milik MWCNU Pondok Aren dan hanya berlaku bagi pemegang yang tercantum.', 64, 538, '700 18px ' + BF, ink);
    txt(c, 'Berlaku setelah diverifikasi pengurus \u00b7 hubungi sekretariat bila menemukan kartu ini.', 64, 568, '500 17px ' + BF, mut);
    bar(c, H - 6, 6);
  }

  /* --------------------------------------------------------------- bantuan */
  function mediaSrc(s) {
    s = String(s || '').trim();
    if (/^\/(?!\/)[^\\"'<>]*$/.test(s)) return (global.MWC_APP && global.MWC_APP.siteUrl || '') + s;
    try {
      var u = new URL(s, SITE);
      if (u.protocol === 'https:' || u.protocol === 'http:' || u.protocol === 'data:') return u.href;
    } catch (e) {}
    return '';
  }

  function li(src) {
    return new Promise(function (resolve) {
      if (!src) return resolve(null);
      var i = new Image();
      if (/^https?:/i.test(src)) i.crossOrigin = 'anonymous';
      i.onload = function () { resolve(i); };
      i.onerror = function () { resolve(null); };
      i.src = src;
    });
  }

  function ink(im, tone) {
    if (!im) return null;
    var cv = document.createElement('canvas');
    cv.width = im.width;
    cv.height = im.height;
    var x = cv.getContext('2d');
    x.drawImage(im, 0, 0);
    var t = tone || [255, 255, 255];
    try {
      var d = x.getImageData(0, 0, cv.width, cv.height), p = d.data;
      for (var i = 0; i < p.length; i += 4) {
        var l = (0.299 * p[i] + 0.587 * p[i + 1] + 0.114 * p[i + 2]) / 255;
        p[i + 3] = Math.round(p[i + 3] * (1 - l));
        p[i] = t[0];
        p[i + 1] = t[1];
        p[i + 2] = t[2];
      }
      x.putImageData(d, 0, 0);
    } catch (e) {}
    return cv;
  }

  function fmt(d) {
    return d.getDate() + ' ' + BL[d.getMonth()] + ' ' + d.getFullYear();
  }

  function fmtIso(s) {
    var a = String(s || '').split('-');
    return a.length === 3 && a[0] ? parseInt(a[2], 10) + ' ' + BL[parseInt(a[1], 10) - 1] + ' ' + a[0] : '';
  }

  function config(settings) {
    var k = (settings && settings.kartu) || {};
    var c = (settings && settings.kontak) || {};
    var pj = Array.isArray(k.pejabat) && k.pejabat.length
      ? k.pejabat
      : [{ j: 'Rois Syuriyah', n: 'K.H. Mohommad Toha, S.Ag', ttd: '' }, { j: 'Ketua Tanfidziyah', n: 'H. Fathur Rahman', ttd: '' }];
    var wa = c.wa_tampil || c.wa || '0851-6103-3689';
    return {
      domain: SITE.replace(/\/+$/, ''),
      pejabat: pj,
      stempel: mediaSrc(k.stempel),
      alamat: c.alamat || 'Jl. Garuda Raya No. 107A, Jurangmangu Timur, Kec. Pondok Aren, Kota Tangerang Selatan',
      kontak: 'WA ' + wa + (c.email ? '  |  ' + c.email : ''),
      web: 'mwcnupondokaren.or.id'
    };
  }

  function profileData(p) {
    p = p || {};
    var tingkat = String(p.tingkat || '');
    return {
      nia: p.nia || '',
      nama: p.nama || '',
      jk: p.jk || '',
      tmp: p.tempat_lahir || '',
      tgl: fmtIso(p.tanggal_lahir),
      alamat: p.alamat || '',
      rt: p.ranting || '',
      wilayah: tingkat === 'MWCNU' ? 'MWCNU Kec. Pondok Aren'
        : tingkat === 'PRNU' ? ('PRNU' + (p.ranting ? ' ' + p.ranting : '')) : '',
      kerja: p.pekerjaan || '',
      wadah: p.wadah || '',
      hp: p.hp || '',
      foto: p.foto_kta_url || '',
      terbit: fmt(p.issued_at ? new Date(p.issued_at) : new Date()),
      status: p.status || 'pending'
    };
  }

  async function prepare(profile, settings) {
    CFG = config(settings);
    S.imgs = null;
    try {
      if (document.fonts && document.fonts.load) {
        await Promise.all([
          document.fonts.load('700 30px "Plus Jakarta Sans"'),
          document.fonts.load('500 20px "Inter"'),
          document.fonts.load('700 20px "Inter"'),
          document.fonts.load('italic 600 17px "Plus Jakarta Sans"')
        ]);
      }
    } catch (e) {}
    var p0 = CFG.pejabat[0] || {};
    var p1 = CFG.pejabat[1] || p0;
    var lw = await li('assets/logo-kta.png');
    var ttd = [];
    var t0 = await li(mediaSrc(p0.ttd));
    var t1 = p1 === p0 ? t0 : await li(mediaSrc(p1.ttd));
    ttd = [ink(t0, [23, 53, 42]), ink(t1, [23, 53, 42])];
    var stempel = await li(CFG.stempel);
    var foto = await li(mediaSrc(profile && profile.foto_kta_url));
    S.imgs = { lw: lw, ttd: ttd, stempel: stempel, photo: foto };
    return profileData(profile);
  }

  function canvas(draw, d) {
    var cv = document.createElement('canvas');
    cv.width = W;
    cv.height = H;
    draw(cv.getContext('2d'), d);
    return cv;
  }

  async function pair(profile, settings) {
    var d = await prepare(profile, settings);
    return { front: canvas(front, d), back: canvas(back, d) };
  }

  async function paint(frontCv, backCv, profile, settings) {
    var res = await pair(profile, settings);
    if (frontCv) {
      frontCv.width = W; frontCv.height = H;
      frontCv.getContext('2d').drawImage(res.front, 0, 0);
    }
    if (backCv) {
      backCv.width = W; backCv.height = H;
      backCv.getContext('2d').drawImage(res.back, 0, 0);
    }
    return res;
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
      parts.push(b);
      off += b.length;
    }
    function obj(n, body) { xr[n] = off; put(n + ' 0 obj\n' + body + '\nendobj\n'); }
    function so(n, dict, b) {
      xr[n] = off;
      put(n + ' 0 obj\n<< ' + dict + ' /Length ' + b.length + ' >>\nstream\n');
      put(b);
      put('\nendstream\nendobj\n');
    }
    var n = 4, pg = pages.map(function (p) {
      return { p: n++, c: n++, im: p.imgs.map(function () { return n++; }) };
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
      (p.lines || []).forEach(function (l) {
        cs += '0.25 w 0.2 G ' + f(l[0] * K) + ' ' + f((ph - l[1]) * K) + ' m ' + f(l[2] * K) + ' ' + f((ph - l[3]) * K) + ' l S\n';
      });
      (p.texts || []).forEach(function (t) {
        cs += 'BT /F1 ' + t.s + ' Tf ' + (t.g || 0.25) + ' g ' + f(t.x * K) + ' ' + f((ph - t.y) * K) + ' Td (' + String(t.t).replace(/[\\()]/g, '\\$&') + ') Tj ET\n';
      });
      obj(o.p, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + f(pw * K) + ' ' + f(ph * K) + '] /Resources << /Font << /F1 3 0 R >> /XObject << ' +
        o.im.map(function (x, j) { return '/Im' + j + ' ' + x + ' 0 R'; }).join(' ') + ' >> /Contents ' + o.c + ' 0 R >>');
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
    paint: paint,
    pair: pair,

    async png(profile, settings) {
      var res = await pair(profile, settings);
      var cv = document.createElement('canvas');
      cv.width = W;
      cv.height = H * 2 + 40;
      var c = cv.getContext('2d');
      c.fillStyle = '#FFFFFF';
      c.fillRect(0, 0, cv.width, cv.height);
      c.drawImage(res.front, 0, 0);
      c.drawImage(res.back, 0, H + 40);
      var blob = await canvasBlob(cv, 'image/png');
      return saveBlob(blob, 'kartu-anggota-' + slug(profile.nama) + '.png');
    },

    async pdf(profile, settings) {
      var res = await pair(profile, settings);
      var a = await canvasBlob(res.front, 'image/jpeg', .94);
      var b = await canvasBlob(res.back, 'image/jpeg', .94);
      var page = function (blob) {
        return bytes(blob).then(function (u8) {
          return { imgs: [{ b: u8, w: W, h: H, x: 0, y: 0, mw: 85.6, mh: 54 }] };
        });
      };
      var pages = await Promise.all([page(a), page(b)]);
      return saveBlob(pdf(pages, 85.6, 54), 'kartu-anggota-' + slug(profile.nama) + '.pdf');
    },

    /* A4 siap potong: depan dan belakang berdampingan dengan tanda sudut,
       sama seperti tombol "Unduh PDF A4" di situs web. */
    async a4(profile, settings) {
      var res = await pair(profile, settings);
      var a = await canvasBlob(res.front, 'image/jpeg', .94);
      var b = await canvasBlob(res.back, 'image/jpeg', .94);
      var cw = 85.6, ch = 54, x1 = 13.4, x2 = x1 + cw + 12, y = 48, L = [];
      [x1, x2].forEach(function (x) {
        var xs = [x, x + cw], ys = [y, y + ch];
        xs.forEach(function (px, i) {
          ys.forEach(function (py, j) {
            var sx = i ? 1 : -1, sy = j ? 1 : -1;
            L.push([px + sx * 2, py, px + sx * 6, py]);
            L.push([px, py + sy * 2, px, py + sy * 6]);
          });
        });
      });
      var pages = [{
        imgs: [
          { b: await bytes(a), w: W, h: H, x: x1, y: y, mw: cw, mh: ch },
          { b: await bytes(b), w: W, h: H, x: x2, y: y, mw: cw, mh: ch }
        ],
        lines: L,
        texts: [
          { t: 'Kartu Anggota MWCNU Pondok Aren', x: 13.4, y: 22, s: 14, g: 0.1 },
          { t: 'Cetak pada ukuran 100% (jangan pilih Fit to Page), lalu potong mengikuti tanda sudut.', x: 13.4, y: 30, s: 8 },
          { t: 'DEPAN', x: x1 + 4, y: y - 7, s: 7 },
          { t: 'BELAKANG', x: x2 + 4, y: y - 7, s: 7 },
          { t: CFG.web, x: 13.4, y: 285, s: 7 }
        ]
      }];
      return saveBlob(pdf(pages, 210, 297), 'kartu-anggota-' + slug(profile.nama) + '-A4.pdf');
    },

    async share(profile, settings) {
      var res = await pair(profile, settings);
      var blob = await canvasBlob(res.front, 'image/png');
      var name = 'kartu-anggota-' + slug(profile.nama) + '.png';
      var FS = global.Capacitor && global.Capacitor.Plugins && global.Capacitor.Plugins.Filesystem;
      var Share = global.Capacitor && global.Capacitor.Plugins && global.Capacitor.Plugins.Share;
      if (FS && Share) {
        var written = await FS.writeFile({ path: name, data: await blobBase64(blob), directory: 'CACHE' });
        await Share.share({ title: 'Kartu anggota MWCNU Pondok Aren', url: written.uri, dialogTitle: 'Bagikan kartu' });
        return;
      }
      await U.share({
        title: 'Kartu anggota MWCNU Pondok Aren',
        text: (profile.nama || '') + ' \u00b7 ' + (profile.nia || ''),
        url: SITE + '/v/' + encodeURIComponent(profile.nia || '')
      });
    }
  };

  global.Card = Card;
})(window);
