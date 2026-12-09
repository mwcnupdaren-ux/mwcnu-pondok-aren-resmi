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

  function objectUrl(file) {
    try { return global.URL.createObjectURL(file); } catch (e) { return ''; }
  }

  function revoke(url) {
    if (!url) return;
    try { global.URL.revokeObjectURL(url); } catch (e) {}
  }

  global.MWC_MEDIA = { compress: compress, objectUrl: objectUrl, revoke: revoke };
})(window);
