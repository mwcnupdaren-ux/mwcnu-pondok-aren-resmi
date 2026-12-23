/* Kompresi gambar di perangkat sebelum diunggah.
   Foto linimasa dan foto profil diperkecil ke ukuran standar ponsel agar
   hemat kuota, tetapi tetap tajam di layar beresolusi tinggi. */
(function (global) {
  'use strict';

  var MAKS_BERKAS = 20 * 1024 * 1024;

  function decode(file) {
    if (global.createImageBitmap) {
      return global.createImageBitmap(file, { imageOrientation: 'from-image' }).catch(function () {
        return decodeWithImage(file);
      });
    }
    return decodeWithImage(file);
  }

  function decodeWithImage(file) {
    return new Promise(function (resolve, reject) {
      var fr = new FileReader();
      fr.onerror = function () { reject(new Error('Foto tidak dapat dibaca.')); };
      fr.onload = function () {
        var im = new Image();
        im.onerror = function () { reject(new Error('Berkas bukan foto yang valid.')); };
        im.onload = function () { resolve(im); };
        im.src = fr.result;
      };
      fr.readAsDataURL(file);
    });
  }

  function toBlob(canvas, type, quality) {
    return new Promise(function (resolve, reject) {
      function fallback() {
        try {
          var data = canvas.toDataURL(type, quality);
          var raw = atob(data.split(',')[1] || '');
          var bytes = new Uint8Array(raw.length);
          for (var i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
          resolve(new Blob([bytes], { type: type }));
        } catch (e) { reject(new Error('Foto gagal diproses.')); }
      }
      if (!canvas.toBlob) { fallback(); return; }
      canvas.toBlob(function (blob) {
        if (blob) resolve(blob);
        else fallback();
      }, type, quality);
    });
  }

  /* opts:
     max      sisi terpanjang (px), bawaan 1280
     square   bila diisi, foto dipotong persegi di tengah (px)
     quality  mutu JPEG 0..1, bawaan .84
     type     mime keluaran, bawaan image/jpeg */
  function compress(file, opts) {
    opts = opts || {};
    var max = Math.max(160, Math.round(opts.max || 1280));
    var square = opts.square ? Math.max(96, Math.round(opts.square)) : 0;
    var quality = Math.min(0.95, Math.max(0.5, opts.quality || 0.84));
    var type = opts.type || 'image/jpeg';

    if (!file) return Promise.reject(new Error('Pilih foto terlebih dahulu.'));
    if (!/^image\//i.test(file.type || '')) return Promise.reject(new Error('Berkas yang dipilih bukan foto.'));
    if (file.size > MAKS_BERKAS) return Promise.reject(new Error('Ukuran foto maksimal 20 MB.'));

    return decode(file).then(function (src) {
      var w = src.width || src.naturalWidth;
      var h = src.height || src.naturalHeight;
      if (!w || !h) throw new Error('Ukuran foto tidak dikenali.');

      var sx = 0, sy = 0, sw = w, sh = h;
      if (square) {
        var sisi = Math.min(w, h);
        sx = Math.round((w - sisi) / 2);
        sy = Math.round((h - sisi) / 2);
        sw = sh = sisi;
      }
      var skala = Math.min(1, max / Math.max(sw, sh));
      var cw = Math.max(1, Math.round(sw * skala));
      var ch = Math.max(1, Math.round(sh * skala));

      var cv = document.createElement('canvas');
      cv.width = cw;
      cv.height = ch;
      var ctx = cv.getContext('2d');
      /* Latar putih mencegah bagian transparan menjadi hitam saat JPEG. */
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, cw, ch);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(src, sx, sy, sw, sh, 0, 0, cw, ch);
      if (src.close) { try { src.close(); } catch (e) {} }

      return toBlob(cv, type, quality).then(function (blob) {
        return { blob: blob, width: cw, height: ch, type: type };
      });
    });
  }

  /* Validasi latar putih dan proporsi subjek pada foto yang sudah dipotong 3×4.
     Sampel diambil dari pita atas dan sisi kiri/kanan (area latar pas foto),
     lalu bagian tengah diperiksa agar bukan bidang putih kosong. */
  function periksaPasFoto(ctx, w, h) {
    var d;
    try { d = ctx.getImageData(0, 0, w, h).data; }
    catch (e) { return { putih: true, subjek: true, backgroundRatio: 1, subjectRatio: 1 }; }
    function isWhite(x, y) {
      var i = (y * w + x) * 4, r = d[i], g = d[i + 1], b = d[i + 2];
      var lum = 0.299 * r + 0.587 * g + 0.114 * b;
      var chroma = Math.max(r, g, b) - Math.min(r, g, b);
      return lum >= 190 && chroma <= 42;
    }
    var bgTotal = 0, bgWhite = 0;
    function sampleArea(x0, y0, x1, y1) {
      var stepX = Math.max(1, Math.floor((x1 - x0) / 40));
      var stepY = Math.max(1, Math.floor((y1 - y0) / 40));
      for (var y = y0; y < y1; y += stepY) {
        for (var x = x0; x < x1; x += stepX) {
          bgTotal++;
          if (isWhite(x, y)) bgWhite++;
        }
      }
    }
    sampleArea(0, 0, w, Math.round(h * 0.08));
    sampleArea(0, 0, Math.round(w * 0.11), Math.round(h * 0.58));
    sampleArea(w - Math.round(w * 0.11), 0, w, Math.round(h * 0.58));
    sampleArea(0, Math.round(h * 0.08), Math.round(w * 0.07), Math.round(h * 0.3));
    sampleArea(w - Math.round(w * 0.07), Math.round(h * 0.08), w, Math.round(h * 0.3));
    var backgroundRatio = bgTotal ? bgWhite / bgTotal : 1;
    var subTotal = 0, subInk = 0;
    var cx0 = Math.round(w * 0.18), cx1 = Math.round(w * 0.82);
    var cy0 = Math.round(h * 0.12), cy1 = Math.round(h * 0.86);
    for (var yy = cy0; yy < cy1; yy += 4) {
      for (var xx = cx0; xx < cx1; xx += 4) {
        var k = (yy * w + xx) * 4, rr = d[k], gg = d[k + 1], bb = d[k + 2];
        var lum = 0.299 * rr + 0.587 * gg + 0.114 * bb;
        var chroma2 = Math.max(rr, gg, bb) - Math.min(rr, gg, bb);
        subTotal++;
        if (lum < 175 || chroma2 > 55) subInk++;
      }
    }
    var subjectRatio = subTotal ? subInk / subTotal : 0;
    return {
      putih: backgroundRatio >= 0.55,
      subjek: subjectRatio >= 0.07,
      backgroundRatio: backgroundRatio,
      subjectRatio: subjectRatio
    };
  }

  /* Pas foto KTA 3×4: potong tengah ke rasio 3:4, periksa latar putih dan
     subjek, lalu hasilkan JPEG siap unggah (bawaan 600×800 px). */
  function passport(file, opts) {
    opts = opts || {};
    var outW = Math.max(240, Math.round(opts.width || 600));
    var outH = Math.round(outW * 4 / 3);
    var quality = Math.min(0.95, Math.max(0.6, opts.quality || 0.86));
    if (!file) return Promise.reject(new Error('Pilih foto terlebih dahulu.'));
    if (!/^image\//i.test(file.type || '')) return Promise.reject(new Error('Berkas yang dipilih bukan foto.'));
    if (file.size > MAKS_BERKAS) return Promise.reject(new Error('Ukuran foto maksimal 20 MB.'));

    return decode(file).then(function (src) {
      var w = src.width || src.naturalWidth;
      var h = src.height || src.naturalHeight;
      if (!w || !h) throw new Error('Ukuran foto tidak dikenali.');
      if (w > h * 1.04) throw new Error('Gunakan foto berorientasi tegak (portrait) untuk pas foto 3×4.');
      var target = 3 / 4, sw = w, sh = h, sx = 0, sy = 0;
      if (w / h > target) {
        sw = Math.round(h * target);
        sx = Math.round((w - sw) / 2);
      } else {
        sh = Math.round(w / target);
        sy = Math.round((h - sh) / 2);
      }
      if (sw < 210 || sh < 280) throw new Error('Resolusi foto terlalu kecil. Gunakan foto minimal 3×4 dari kamera.');

      var cv = document.createElement('canvas');
      cv.width = outW;
      cv.height = outH;
      var ctx = cv.getContext('2d', { willReadFrequently: true });
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, outW, outH);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(src, sx, sy, sw, sh, 0, 0, outW, outH);
      if (src.close) { try { src.close(); } catch (e) {} }

      var stats = periksaPasFoto(ctx, outW, outH);
      if (!stats.putih) throw new Error('Latar belakang foto belum putih polos. Gunakan foto dengan latar belakang putih bersih dan pencahayaan merata.');
      if (!stats.subjek) throw new Error('Wajah atau badan tidak terlihat jelas. Gunakan pas foto menghadap depan dengan kepala dan bahu terlihat.');

      return toBlob(cv, 'image/jpeg', quality).then(function (blob) {
        return {
          blob: blob,
          width: outW,
          height: outH,
          type: 'image/jpeg',
          backgroundRatio: stats.backgroundRatio,
          subjectRatio: stats.subjectRatio
        };
      });
    });
  }

  /* Foto profil bebas: potong tengah persegi lalu kompres JPEG (bawaan
     512×512 px). Tidak ada syarat latar putih; foto KTA tetap memakai
     passport() dengan aturan pas foto formal 3×4 latar putih. */
  function avatar(file, opts) {
    opts = opts || {};
    var sisi = Math.max(160, Math.round(opts.size || 512));
    var quality = Math.min(0.95, Math.max(0.55, opts.quality || 0.85));
    if (!file) return Promise.reject(new Error('Pilih foto terlebih dahulu.'));
    if (!/^image\//i.test(file.type || '')) return Promise.reject(new Error('Berkas yang dipilih bukan foto.'));
    if (file.size > MAKS_BERKAS) return Promise.reject(new Error('Ukuran foto maksimal 20 MB.'));

    return decode(file).then(function (src) {
      var w = src.width || src.naturalWidth;
      var h = src.height || src.naturalHeight;
      if (!w || !h) throw new Error('Ukuran foto tidak dikenali.');
      if (Math.min(w, h) < 160) throw new Error('Resolusi foto terlalu kecil. Pilih foto yang lebih jelas.');
      var potong = Math.min(w, h);
      var sx = Math.round((w - potong) / 2);
      var sy = Math.round((h - potong) / 2);

      var cv = document.createElement('canvas');
      cv.width = sisi;
      cv.height = sisi;
      var ctx = cv.getContext('2d');
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, sisi, sisi);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(src, sx, sy, potong, potong, 0, 0, sisi, sisi);
      if (src.close) { try { src.close(); } catch (e) {} }

      return toBlob(cv, 'image/jpeg', quality).then(function (blob) {
        return { blob: blob, width: sisi, height: sisi, type: 'image/jpeg' };
      });
    });
  }

  /* Sidik jari foto untuk mendeteksi foto yang sama antara foto profil dan
     foto KTA. Diambil dari potongan persegi tengah lalu diperkecil ke 20×20,
     sehingga tetap cocok meski satu foto dipotong persegi (profil) dan
     satunya lagi 3×4 (KTA). */
  function signature(source) {
    if (!source) return Promise.reject(new Error('Pilih foto terlebih dahulu.'));
    var load = (typeof source === 'object' && source.tagName === 'IMG')
      ? Promise.resolve(source)
      : decode(source);
    return load.then(function (src) {
      var w = src.width || src.naturalWidth;
      var h = src.height || src.naturalHeight;
      if (!w || !h) throw new Error('Ukuran foto tidak dikenali.');
      var sisi = Math.min(w, h);
      var sx = Math.round((w - sisi) / 2);
      var sy = Math.round((h - sisi) / 2);
      var N = 20;
      var cv = document.createElement('canvas');
      cv.width = N;
      cv.height = N;
      var ctx = cv.getContext('2d', { willReadFrequently: true });
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, N, N);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(src, sx, sy, sisi, sisi, 0, 0, N, N);
      if (src.close) { try { src.close(); } catch (e) {} }
      var d = ctx.getImageData(0, 0, N, N).data;
      var out = [];
      for (var i = 0; i < d.length; i += 4) out.push(d[i], d[i + 1], d[i + 2]);
      return out;
    });
  }

  function sameSignature(a, b) {
    if (!a || !b || a.length !== b.length || !a.length) return false;
    var total = 0;
    for (var i = 0; i < a.length; i++) total += Math.abs(a[i] - b[i]);
    return total / a.length <= 8;
  }

  function signatureFromUrl(url) {
    var s = String(url || '').trim();
    if (!s) return Promise.resolve(null);
    function viaImage() {
      return new Promise(function (resolve, reject) {
        var im = new Image();
        im.crossOrigin = 'anonymous';
        im.onload = function () { resolve(im); };
        im.onerror = function () { reject(new Error('Foto tidak dapat dibaca.')); };
        im.src = s;
      }).then(signature);
    }
    function viaFetch() {
      return fetch(s, { cache: 'no-store' }).then(function (r) {
        if (!r.ok) throw new Error('Foto tidak dapat diambil.');
        return r.blob();
      }).then(signature);
    }
    return viaImage().catch(viaFetch).catch(function () { return null; });
  }

  /* true bila foto baru sama dengan foto lain yang tersimpan di URL. Bila
     foto pembanding tidak dapat dimuat, pemeriksaan dilewati (false) agar
     tidak menghalangi pengguna; server tetap menolak URL yang sama. */
  function sameAsPhoto(source, url) {
    if (!url) return Promise.resolve(false);
    return Promise.all([signature(source), signatureFromUrl(url)]).then(function (r) {
      return sameSignature(r[0], r[1]);
    }).catch(function () { return false; });
  }

  function objectUrl(file) {
    try { return global.URL.createObjectURL(file); } catch (e) { return ''; }
  }

  function revoke(url) {
    if (!url) return;
    try { global.URL.revokeObjectURL(url); } catch (e) {}
  }

  global.MWC_MEDIA = {
    compress: compress,
    avatar: avatar,
    passport: passport,
    signature: signature,
    sameAsPhoto: sameAsPhoto,
    objectUrl: objectUrl,
    revoke: revoke
  };
})(window);
