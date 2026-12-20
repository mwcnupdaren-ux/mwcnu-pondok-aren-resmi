/* Layar Konsultasi Agama: formulir tiket, cek status, percakapan, lampiran,
   dan persetujuan publikasi. Kontraknya sama dengan js/konsultasi.js di situs
   (Edge Functions consultation-*), sehingga tiket yang dibuat di aplikasi
   dapat dibuka di situs dan sebaliknya. */
(function (global) {
  'use strict';

  var C = global.MWC_APP || {};
  var FN = C.supabaseUrl ? String(C.supabaseUrl).replace(/\/+$/, '') + '/functions/v1/' : '';

  var LIM = { judulMin: 5, judulMax: 150, isiMin: 10, isiMax: 10000, namaMin: 2, namaMax: 120, pesanMax: 10000, fileMax: 5 * 1024 * 1024 };
  var MIME_OK = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
  var NOMOR_RE = /^KON-[0-9]{6}-[0-9A-HJKMNP-TV-Z]{1,12}$/;
  var SECRET_RE = /^[0-9A-HJKMNP-TV-Z]{32}$/;
  var WA_RE = /^\+?[0-9]{8,15}$/;
  var EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

  var KAT_ST = [
    { kode: 'ibadah', nama: 'Ibadah' },
    { kode: 'akidah', nama: 'Akidah' },
    { kode: 'akhlak_tasawuf', nama: 'Akhlak & tasawuf' },
    { kode: 'muamalah', nama: 'Muamalah' },
    { kode: 'keluarga', nama: 'Keluarga' },
    { kode: 'waris_wasiat', nama: 'Waris & wasiat' },
    { kode: 'amaliyah_nu', nama: 'Amaliyah NU' },
    { kode: 'lainnya', nama: 'Lainnya' }
  ];
  var STATUS_LABEL = {
    baru: 'Baru', diverifikasi: 'Terverifikasi', ditolak: 'Ditolak',
    menunggu_penugasan: 'Menunggu penugasan', ditugaskan: 'Sedang ditangani konsultan',
    menunggu_informasi: 'Menunggu informasi dari Anda', menunggu_review: 'Menunggu review',
    terjawab: 'Terjawab', selesai: 'Selesai'
  };
  var PENGIRIM_LABEL = { pemohon: 'Anda', konsultan: 'Konsultan', reviewer: 'Reviewer', admin_konsultasi: 'Admin' };
  var SELESAI = { selesai: 1, ditolak: 1 };
  var KRED_KEY = 'mwc_app_konsul_kred';

  var S = { tab: 'baru', kred: null, akun: null, akunList: [], data: null, cats: null, loadingCats: false, lastCreated: null };
  var alive = false;

  /* ------------------------------------------------------------- util lokal */
  function fmtTgl(iso) {
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    try {
      return d.toLocaleString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    } catch (e) { return String(iso || ''); }
  }

  function fmtUkuran(n) {
    n = Number(n) || 0;
    if (n >= 1048576) return (Math.round(n / 1048576 * 10) / 10) + ' MB';
    if (n >= 1024) return Math.ceil(n / 1024) + ' KB';
    return n + ' B';
  }

  function pesanUmum(st) {
    return st >= 500
      ? 'Layanan sedang bermasalah. Coba beberapa saat lagi.'
      : 'Permintaan tidak dapat diproses. Periksa isian Anda, lalu coba lagi.';
  }

  function setMsg(el, text, bad) {
    if (!el) return;
    el.textContent = text || '';
    el.className = 'form-msg' + (bad ? ' bad' : '');
  }

  function busy(btn, on, label) {
    if (!btn) return;
    if (on) {
      if (!btn.getAttribute('data-old')) btn.setAttribute('data-old', btn.innerHTML);
      btn.disabled = true;
      btn.innerHTML = '<span class="spin"></span>' + (label || 'Memproses...');
    } else {
      btn.disabled = false;
      var old = btn.getAttribute('data-old');
      if (old) btn.innerHTML = old;
    }
  }

  function copyText(text) {
    function done() { U.toast('Nomor tiket dan kode akses disalin.'); }
    if (global.navigator && navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () {});
      return;
    }
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      done();
    } catch (e) {}
  }

  /* ------------------------------------------------------- kredensial tiket */
  function simpanKred(k) { try { sessionStorage.setItem(KRED_KEY, JSON.stringify(k)); } catch (e) {} }
  function bacaKred() {
    try {
      var s = sessionStorage.getItem(KRED_KEY);
      if (!s) return null;
      var k = JSON.parse(s);
      return k && k.nomor && k.secret ? k : null;
    } catch (e) { return null; }
  }
  function hapusKred() { try { sessionStorage.removeItem(KRED_KEY); } catch (e) {} }

  function normNomor(v) { return String(v || '').trim().toUpperCase(); }
  function normSecret(v) { return String(v || '').trim().toUpperCase().replace(/[\s-]/g, ''); }

  /* ----------------------------------------------------- panggilan server */
  function headers(json) {
    var h = {};
    if (json) h['Content-Type'] = 'application/json';
    if (C.supabaseKey) h.apikey = C.supabaseKey;
    return h;
  }

  function api(name, body) {
    return fetch(FN + name, {
      method: 'POST',
      cache: 'no-store',
      headers: headers(true),
      body: JSON.stringify(body)
    });
  }

  async function baca(r) {
    var j = null;
    try { j = await r.json(); } catch (e) {}
    if (r.status === 429) {
      var d = (j && j.details) || {};
      var t = Number(d.retry_after) || 60;
      return { err: 'Terlalu banyak permintaan dari perangkat ini. Tunggu sekitar ' + t + ' detik, lalu coba lagi.' };
    }
    if (!r.ok) return { err: (j && j.message) || pesanUmum(r.status) };
    return { ok: j && Object.prototype.hasOwnProperty.call(j, 'data') ? j.data : j };
  }

  /* --------------------------------------------------------- akun warga */
  function mwcApi() { return (global.MWC && global.MWC.api) || {}; }
  function adaAkun() { return !!(mwcApi().hasSession && mwcApi().hasSession()); }
  function sesiAkun() { try { return mwcApi().session ? mwcApi().session() : null; } catch (e) { return null; } }

  function apiAkun(body) {
    var api = mwcApi();
    if (!adaAkun() || !api.token) {
      return Promise.resolve({ err: 'Sesi akun diperlukan. Silakan masuk melalui menu Kartu Anggota.' });
    }
    return Promise.resolve(api.token()).then(function (tok) {
      if (!tok) return { err: 'Sesi akun berakhir. Silakan masuk kembali melalui menu Kartu Anggota.' };
      var h = headers(true);
      h.Authorization = 'Bearer ' + tok;
      return fetch(FN + 'consultation-account', {
        method: 'POST', cache: 'no-store', headers: h, body: JSON.stringify(body)
      });
    }).then(function (r) {
      if (r && r.err) return r;
      return baca(r);
    }).then(function (res) {
      if (res && (res.err === 'Sesi akun diperlukan' || res.err === 'Sesi tidak valid atau kedaluwarsa')) {
        res.err = 'Sesi akun berakhir. Silakan masuk kembali melalui menu Kartu Anggota.';
      }
      return res;
    }).catch(function () { return { err: pesanUmum(0) }; });
  }

  function akunHTML() {
    if (!adaAkun()) return '';
    var s = sesiAkun() || {};
    var email = s.user && s.user.email ? String(s.user.email) : '';
    return '<div class="kx-acc" id="kx-akun-panel" style="margin-bottom:14px">' +
      '<p class="fine">Masuk sebagai akun warga' + (email ? ' <b>' + U.esc(email) + '</b>' : '') +
        '. Tiket yang tertaut ke akun Anda dapat dibuka tanpa kode akses.</p>' +
      '<button type="button" class="btn block" id="kx-akun-muat">' + U.ic('ticket') + 'Lihat tiket akun saya</button>' +
      '<div id="kx-akun-daftar"></div>' +
      '<div style="margin-top:12px">' +
        '<label class="fld"><span>Tautkan tiket lama ke akun</span><input id="kx-akun-nomor" placeholder="KON-000000-KODE" autocomplete="off" autocapitalize="characters" spellcheck="false"></label>' +
        '<label class="fld"><span>Kode akses tiket</span><input id="kx-akun-secret" placeholder="32 karakter, tanpa spasi" autocomplete="off" autocapitalize="characters" spellcheck="false"></label>' +
        '<button type="button" class="btn out block" id="kx-akun-tautkan">' + U.ic('ticket') + 'Tautkan ke akun</button>' +
      '</div>' +
      '<p class="form-msg" id="kx-akun-msg" role="status"></p>' +
    '</div>';
  }

  function renderDaftarAkun(el) {
    var box = el.querySelector('#kx-akun-daftar');
    if (!box) return;
    if (!S.akunList.length) {
      box.innerHTML = '<p class="kx-kosong">Belum ada tiket yang tertaut ke akun ini. Tautkan tiket lama dengan nomor tiket dan kode akses di bawah.</p>';
      return;
    }
    box.innerHTML = '<div class="kx-lamp">' + S.akunList.map(function (t) {
      var st = STATUS_LABEL[t.status] || t.status || '-';
      var cls = t.status === 'ditolak' ? 'bad' : (t.status === 'baru' ? '' : 'ok');
      return '<div class="kx-lamp-row"><span class="grow"><b>' + U.esc(t.judul || t.nomor_tiket || 'Tiket') + '</b>' +
        '<small>' + U.esc(t.nomor_tiket || '') + ' &middot; <span class="kx-badge ' + cls + '">' + U.esc(st) + '</span></small></span>' +
        '<button type="button" class="btn sm out" data-akun-buka="' + U.attr(t.id) + '">Buka</button></div>';
    }).join('') + '</div>';
  }

  function muatAkunTiket(el) {
    var msg = el.querySelector('#kx-akun-msg');
    var btn = el.querySelector('#kx-akun-muat');
    setMsg(msg, '');
    busy(btn, true, 'Memuat...');
    apiAkun({ action: 'list' }).then(function (res) {
      busy(btn, false);
      if (!alive) return;
      if (res.err) { setMsg(msg, res.err, true); return; }
      S.akunList = (res.ok && res.ok.tiket) || [];
      renderDaftarAkun(el);
    });
  }

  function tautkanAkunTiket(el) {
    var msg = el.querySelector('#kx-akun-msg');
    var nEl = el.querySelector('#kx-akun-nomor');
    var sEl = el.querySelector('#kx-akun-secret');
    var btn = el.querySelector('#kx-akun-tautkan');
    setMsg(msg, '');
    if (nEl) nEl.classList.remove('err');
    if (sEl) sEl.classList.remove('err');
    var nomor = normNomor(nEl ? nEl.value : '');
    var secret = normSecret(sEl ? sEl.value : '');
    if (!NOMOR_RE.test(nomor)) {
      if (nEl) { nEl.classList.add('err'); nEl.focus(); }
      setMsg(msg, 'Nomor tiket tidak valid. Format: KON-000000-KODE.', true);
      return;
    }
    if (!SECRET_RE.test(secret)) {
      if (sEl) { sEl.classList.add('err'); sEl.focus(); }
      setMsg(msg, 'Kode akses tidak valid (32 karakter, tanpa spasi).', true);
      return;
    }
    busy(btn, true, 'Menautkan...');
    apiAkun({ action: 'link', nomor: nomor, secret: secret }).then(function (res) {
      busy(btn, false);
      if (!alive) return;
      if (res.err) { setMsg(msg, res.err, true); return; }
      if (nEl) nEl.value = '';
      if (sEl) sEl.value = '';
      var d = res.ok || {};
      setMsg(msg, d.sudah_tertaut ? 'Tiket tersebut sudah tertaut ke akun Anda.' : 'Tiket ' + nomor + ' berhasil ditautkan ke akun Anda.');
      apiAkun({ action: 'list' }).then(function (r2) {
        if (!alive || r2.err) return;
        S.akunList = (r2.ok && r2.ok.tiket) || [];
        renderDaftarAkun(el);
      });
    });
  }

  function bukaTiketAkun(el, id, btn) {
    var msg = el.querySelector('#kx-akun-msg');
    setMsg(msg, '');
    if (!/^[0-9a-f-]{36}$/i.test(String(id || ''))) return;
    busy(btn, true, 'Memuat...');
    apiAkun({ action: 'view', ticket: id }).then(function (res) {
      busy(btn, false);
      if (!alive) return;
      if (res.err) { setMsg(msg, res.err, true); return; }
      S.akun = { id: id };
      S.kred = null;
      S.data = res.ok;
      renderTicket(el);
      var slotT = el.querySelector('#kx-ticket');
      if (slotT && slotT.scrollIntoView) { try { slotT.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (err) {} }
    });
  }

  /* -------------------------------------------------------------- kategori */
  function kategoriList() { return S.cats && S.cats.length ? S.cats : KAT_ST; }

  function kategoriOptions(selected) {
    return '<option value="">Pilih topik</option>' + kategoriList().map(function (k) {
      return '<option value="' + U.attr(k.kode) + '"' + (k.kode === selected ? ' selected' : '') + '>' +
        U.esc(k.nama) + '</option>';
    }).join('');
  }

  function muatKategori(el) {
    if (!FN || S.cats || S.loadingCats) return;
    S.loadingCats = true;
    api('consultation-public', { action: 'categories' }).then(function (r) {
      return r.ok ? r.json() : null;
    }).then(function (j) {
      var d = j && j.data;
      /* Kategori dari database menggantikan daftar cadangan; kode tetap
         divalidasi ulang oleh server. */
      if (!d || !d.length) return;
      S.cats = d.map(function (k) { return { kode: k.kode, nama: k.nama }; });
      if (!alive) return;
      var sel = el.querySelector('#kx-kat');
      if (sel) {
        var cur = sel.value;
        sel.innerHTML = kategoriOptions(cur);
      }
    }).catch(function () {}).then(function () { S.loadingCats = false; });
  }

  /* ------------------------------------------------------------------ HTML */
  function intro() {
    return '<div class="guest small">' +
      '<div class="box">' + U.ic('chat') + '</div>' +
      '<h3>Konsultasi agama</h3>' +
      '<p>Tanyakan persoalan ibadah, keluarga, waris, muamalah, atau amaliyah NU. ' +
      'Pertanyaan Anda diteruskan ke sekretariat dan konsultan; jawaban dapat dipantau lewat nomor tiket.</p>' +
    '</div>';
  }

  function formHTML() {
    return '<form class="form pad-x" id="kx-form" novalidate>' +
      '<label class="kx-chk"><input type="checkbox" id="kx-anon"> Sampaikan sebagai Hamba Allah (tanpa nama)</label>' +
      '<label class="fld"><span>Nama</span><input id="kx-nama" maxlength="' + LIM.namaMax + '" autocomplete="name" placeholder="Nama Anda (boleh dikosongkan)"></label>' +
      '<label class="fld"><span>Nomor WhatsApp</span><input id="kx-wa" type="tel" inputmode="tel" autocomplete="tel" placeholder="08xx-xxxx-xxxx"></label>' +
      '<label class="fld"><span>Email</span><input id="kx-em" type="email" inputmode="email" autocomplete="email" placeholder="nama@email.com"></label>' +
      '<p class="fine">Isi minimal salah satu: nomor WhatsApp atau email.</p>' +
      '<label class="fld"><span>Topik *</span><select id="kx-kat" required>' + kategoriOptions('') + '</select></label>' +
      '<label class="fld"><span>Judul pertanyaan *</span><input id="kx-judul" maxlength="' + LIM.judulMax + '" placeholder="Ringkas: 5-' + LIM.judulMax + ' karakter" autocomplete="off"></label>' +
      '<label class="fld"><span>Uraian pertanyaan *</span><textarea id="kx-isi" rows="6" maxlength="' + LIM.isiMax + '" placeholder="Tuliskan pertanyaan beserta konteks singkat (minimal 10 karakter)"></textarea>' +
        '<small class="kx-count" id="kx-cnt">0 / ' + LIM.isiMax + '</small></label>' +
      '<label class="kx-chk"><input type="checkbox" id="kx-priv"> Saya menyetujui pemrosesan data saya untuk menjawab pertanyaan ini *</label>' +
      '<label class="kx-chk"><input type="checkbox" id="kx-pub"> Saya bersedia jika pertanyaan dan jawabannya ditampilkan di Tanya Jawab (tanpa nama)</label>' +
      '<div class="kx-trap" aria-hidden="true"><label>Biarkan kosong<input type="text" name="website" tabindex="-1" autocomplete="off"></label></div>' +
      '<p class="form-msg" id="kx-msg" role="status"></p>' +
      '<button type="submit" class="btn block" id="kx-send">' + U.ic('chat') + 'Kirim konsultasi online</button>' +
      '<p class="fine">Kode akses hanya ditampilkan sekali. Simpan nomor tiket dan kode akses untuk memantau jawaban.</p>' +
    '</form>';
  }

  function accessHTML() {
    return '<form class="form pad-x" id="kx-access" novalidate>' +
      '<p class="fine">Masukkan nomor tiket dan kode akses yang Anda terima saat mengirim konsultasi.</p>' +
      '<label class="fld"><span>Nomor tiket *</span><input id="kx-nomor" placeholder="KON-000000-KODE" autocomplete="off" autocapitalize="characters" spellcheck="false"></label>' +
      '<label class="fld"><span>Kode akses *</span><input id="kx-secret" placeholder="32 karakter, tanpa spasi" autocomplete="off" autocapitalize="characters" spellcheck="false"></label>' +
      '<label class="kx-chk"><input type="checkbox" id="kx-ingat"> Ingat kredensial di sesi aplikasi ini</label>' +
      '<p class="form-msg" id="kx-open-msg" role="status"></p>' +
      '<button type="submit" class="btn block" id="kx-open">' + U.ic('ticket') + 'Buka tiket</button>' +
    '</form>';
  }

  function ticketHTML(d, kred) {
    var t = d.ticket || {};
    var pub = d.publikasi;
    var status = STATUS_LABEL[t.status] || t.status || '-';
    var stCls = t.status === 'ditolak' ? 'bad' : (t.status === 'baru' ? '' : 'ok');
    var tutup = !!SELESAI[t.status];
    var h = '<div class="kx-ticket">' +
      '<div class="kx-info">' +
        '<div class="kx-row"><span>Nomor tiket</span><b>' + U.esc(t.nomor_tiket || (kred && kred.nomor) || '') + '</b></div>' +
        '<div class="kx-row"><span>Judul</span><b>' + U.esc(t.judul || '-') + '</b></div>' +
        '<div class="kx-row"><span>Status</span><span class="kx-badge ' + stCls + '">' + U.esc(status) + '</span></div>' +
        '<div class="kx-row"><span>Dibuat</span><b>' + U.esc(fmtTgl(t.created_at)) + '</b></div>' +
        '<div class="kx-row"><span>Terakhir diperbarui</span><b>' + U.esc(fmtTgl(t.updated_at)) + '</b></div>' +
        (t.sla_deadline ? '<div class="kx-row"><span>Batas layanan (SLA)</span><b>' + U.esc(fmtTgl(t.sla_deadline)) + '</b></div>' : '') +
      '</div>';

    var pesan = d.pesan || [];
    h += '<h3 class="kx-h">Percakapan</h3><div class="kx-chat">';
    if (!pesan.length) h += '<p class="kx-kosong">Belum ada balasan. Pertanyaan Anda akan diproses sekretariat.</p>';
    pesan.forEach(function (p) {
      var me = p.pengirim_jenis === 'pemohon';
      h += '<div class="kx-b' + (me ? ' me' : '') + '">' +
        '<span class="kx-b-h">' + U.esc(PENGIRIM_LABEL[p.pengirim_jenis] || 'Staf') + ' &middot; ' + U.esc(fmtTgl(p.created_at)) + '</span>' +
        '<p>' + U.esc(p.isi || '') + '</p></div>';
    });
    h += '</div>';

    if (tutup) {
      h += '<p class="fine">Tiket sudah ditutup (' + U.esc(status) + '). Pesan lanjutan tidak dapat dikirim.</p>';
    } else {
      h += '<div class="form" style="margin-top:12px">' +
        '<label class="fld"><span>Kirim pesan lanjutan</span>' +
        '<textarea id="kx-pesan" rows="3" maxlength="' + LIM.pesanMax + '" placeholder="Tulis pesan tambahan untuk sekretariat / konsultan"></textarea></label>' +
        '<button type="button" class="btn out" id="kx-psn">' + U.ic('chat') + 'Kirim pesan</button></div>';
    }

    var lamp = d.lampiran || [];
    h += '<h3 class="kx-h">Lampiran</h3>';
    if (lamp.length) {
      h += '<div class="kx-lamp">' + lamp.map(function (a) {
        return '<div class="kx-lamp-row"><span class="grow"><b>' + U.esc(a.nama_file || 'lampiran') + '</b>' +
          '<small>' + U.esc(a.mime || '') + ' &middot; ' + U.esc(fmtUkuran(a.size_bytes)) + ' &middot; ' + U.esc(fmtTgl(a.created_at)) + '</small></span>' +
          '<button type="button" class="btn sm out" data-lamp="' + U.attr(a.id) + '">Unduh</button></div>';
      }).join('') + '</div>';
    } else {
      h += '<p class="kx-kosong">Belum ada lampiran.</p>';
    }
    if (!tutup) {
      if (kred && !S.akun) {
        h += '<div class="form" style="margin-top:12px">' +
          '<label class="fld"><span>Unggah lampiran (JPEG, PNG, WEBP, atau PDF - maks. 5 MB)</span>' +
          '<input type="file" id="kx-file" accept=".jpg,.jpeg,.png,.webp,.pdf"></label>' +
          '<button type="button" class="btn out" id="kx-up">' + U.ic('plus') + 'Unggah lampiran</button></div>';
      } else {
        h += '<p class="fine">Unggah lampiran tersedia saat membuka tiket dengan nomor tiket dan kode akses.</p>';
      }
    }

    h += '<h3 class="kx-h">Tanya jawab publik</h3>';
    if (!pub) {
      h += '<p class="kx-kosong">Jawaban Anda belum diajukan untuk publikasi.</p>';
    } else {
      var stPub = pub.published ? 'Terbit di Tanya Jawab' : (pub.dicabut ? 'Publikasi dicabut' : (pub.disetujui_admin ? 'Menunggu waktu terbit' : 'Dalam proses persetujuan'));
      var stCls2 = pub.published ? 'ok' : (pub.dicabut ? 'bad' : '');
      h += '<div class="kx-info">' +
        '<div class="kx-row"><span>Status jawaban</span><span class="kx-badge ' + stCls2 + '">' + U.esc(stPub) + '</span></div>' +
        '<div class="kx-row"><span>Persetujuan Anda (tanpa nama)</span><b>' + (pub.persetujuan_pemohon ? 'Diberikan' : 'Belum diberikan') + '</b></div>' +
      '</div>' +
      '<div class="kx-actions"><button type="button" class="btn out" id="kx-consent">' +
        (pub.persetujuan_pemohon ? 'Tarik persetujuan publikasi' : 'Setujui ditampilkan di Tanya Jawab') + '</button></div>' +
      '<p class="fine">Pertanyaan dan jawaban hanya ditampilkan tanpa nama bila Anda menyetujuinya. Menarik persetujuan akan menarik jawaban dari halaman publik.</p>';
    }

    h += '<div class="kx-actions"><button type="button" class="btn out" id="kx-refresh">' + U.ic('clock') + 'Muat ulang</button>' +
      '<button type="button" class="btn out" id="kx-keluar">' + U.ic('lock') + 'Keluar</button></div>' +
      '<p class="form-msg" id="kx-tiket-msg" role="status"></p>' +
    '</div>';
    return h;
  }

  function doneHTML(d) {
    return '<div class="kx-done">' +
      '<h3>' + U.ic('check') + ' Konsultasi terkirim</h3>' +
      '<p>Tiket Anda telah dibuat. Simpan dua data berikut. <b>Kode akses hanya ditampilkan sekali</b> dan tidak dapat dipulihkan.</p>' +
      '<div class="kx-codes">' +
        '<div><small>NOMOR TIKET</small><b class="kx-code">' + U.esc(d.nomor_tiket || '') + '</b></div>' +
        '<div><small>KODE AKSES</small><b class="kx-code">' + U.esc(d.secret || '') + '</b></div>' +
      '</div>' +
      '<div class="kx-actions"><button type="button" class="btn" id="kx-buka">Buka tiket saya</button>' +
        '<button type="button" class="btn out" id="kx-salin">Salin</button></div>' +
      '<p class="fine">Membuka tiket kembali: buka tab "Cek tiket", lalu masukkan nomor tiket dan kode akses.</p>' +
    '</div>';
  }

  function render() {
    if (!S.kred) S.tab = 'baru';
    var html = '<div class="scroll" id="scroll">' +
      '<div class="seg kx-seg" role="tablist">' +
        '<button type="button" role="tab" data-ktab="baru" aria-selected="' + (S.tab === 'baru') + '">Konsultasi baru</button>' +
        '<button type="button" role="tab" data-ktab="tiket" aria-selected="' + (S.tab === 'tiket') + '">Cek tiket</button>' +
      '</div>' +
      '<div data-kpane="baru"' + (S.tab === 'baru' ? '' : ' hidden') + '>' +
        intro() +
        '<div class="kx-topics" role="group" aria-label="Pilih topik pertanyaan">' +
          KAT_ST.map(function (k) {
            return '<button type="button" class="kx-topic" data-topik="' + U.attr(k.kode) + '">' + U.esc(k.nama) + '</button>';
          }).join('') +
        '</div>' +
        '<div class="kx-done-slot" id="kx-done-slot"></div>' +
        formHTML() +
      '</div>' +
      '<div data-kpane="tiket"' + (S.tab === 'tiket' ? '' : ' hidden') + '>' +
        '<div id="kx-access-slot">' + akunHTML() + accessHTML() + '</div>' +
        '<div id="kx-ticket"></div>' +
      '</div>' +
      '<div class="pad" style="margin-top:14px"><button type="button" class="btn out block" data-go="/tanya">' +
        U.ic('qa') + 'Lihat tanya jawab terbit</button></div>' +
      '<div class="pad" style="margin-top:8px"><button type="button" class="btn out block" data-act="wa">' +
        U.ic('chat') + 'Tanya lewat WhatsApp sekretariat</button></div>' +
      UI.note('Pertanyaan boleh disampaikan sebagai Hamba Allah. Hindari mengirim data pribadi yang sensitif. ' +
        'Persoalan waris atau sengketa mungkin memerlukan konsultasi langsung dengan dokumen pendukung.') +
      '<div style="height:24px"></div></div>';
    return R.bar({ back: true, title: 'Konsultasi Agama', eyebrow: 'Tanya & bimbingan' }) + html;
  }

  /* ---------------------------------------------------------- interaksi UI */
  function applyTab(el) {
    el.querySelectorAll('[data-ktab]').forEach(function (b) {
      b.setAttribute('aria-selected', String(b.getAttribute('data-ktab') === S.tab));
    });
    el.querySelectorAll('[data-kpane]').forEach(function (p) {
      p.hidden = p.getAttribute('data-kpane') !== S.tab;
    });
  }

  function showDone(el, d) {
    var slot = el.querySelector('#kx-done-slot');
    if (!slot) return;
    slot.innerHTML = doneHTML(d);
    slot.hidden = false;
    S.lastCreated = d;
    try { slot.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {}
  }

  function validasiFld(field, bad, info) {
    if (!field) return;
    field.classList.toggle('err', !!bad);
    if (bad && !info.f) info.f = field;
    if (bad) info.n++;
  }

  function kirimForm(el) {
    var msg = el.querySelector('#kx-msg');
    if (!FN) { setMsg(msg, 'Layanan konsultasi belum tersambung. Periksa koneksi internet Anda.', true); return; }
    var anon = el.querySelector('#kx-anon');
    var namaEl = el.querySelector('#kx-nama');
    var waEl = el.querySelector('#kx-wa');
    var emEl = el.querySelector('#kx-em');
    var katEl = el.querySelector('#kx-kat');
    var judulEl = el.querySelector('#kx-judul');
    var isiEl = el.querySelector('#kx-isi');
    var priv = el.querySelector('#kx-priv');
    var pub = el.querySelector('#kx-pub');
    var trap = el.querySelector('[name="website"]');
    var info = { f: null, n: 0 };

    var nm = anon && anon.checked ? '' : String(namaEl.value || '').trim();
    var waV = String(waEl.value || '').replace(/[\s().-]/g, '').trim();
    var emV = String(emEl.value || '').trim();
    var judul = String(judulEl.value || '').trim();
    var isi = String(isiEl.value || '').trim();

    validasiFld(katEl, !String(katEl.value || '').trim(), info);
    validasiFld(judulEl, judul.length < LIM.judulMin || judul.length > LIM.judulMax, info);
    validasiFld(isiEl, isi.length < LIM.isiMin || isi.length > LIM.isiMax, info);
    if (nm !== '') validasiFld(namaEl, nm.length < LIM.namaMin || nm.length > LIM.namaMax, info);
    validasiFld(waEl, waV !== '' && !WA_RE.test(waV), info);
    validasiFld(emEl, emV !== '' && (emV.length > 254 || !EMAIL_RE.test(emV)), info);
    if (waV === '' && emV === '') { validasiFld(waEl, true, info); validasiFld(emEl, true, info); }
    if (priv && !priv.checked) {
      setMsg(msg, 'Persetujuan pemrosesan data wajib diberikan.', true);
      priv.focus();
      return;
    }
    if (info.f) {
      setMsg(msg, 'Mohon periksa kembali isian bertanda merah (topik, judul, pertanyaan, kontak).', true);
      info.f.focus();
      return;
    }

    var btn = el.querySelector('#kx-send');
    busy(btn, true, 'Mengirim...');
    setMsg(msg, '');
    api('consultation-ticket-create', {
      kategori: String(katEl.value || '').trim().toLowerCase(),
      judul: judul,
      isi: String(isiEl.value || '').replace(/\r\n/g, '\n').trim(),
      nama: nm,
      whatsapp: waV,
      email: emV,
      persetujuan_privasi: true,
      persetujuan_publikasi: !!(pub && pub.checked),
      website: trap ? trap.value : ''
    }).then(baca).then(function (res) {
      busy(btn, false);
      if (!alive) return;
      if (res.err) { setMsg(msg, res.err, true); return; }
      el.querySelector('#kx-form').reset();
      var cnt = el.querySelector('#kx-cnt');
      if (cnt) cnt.textContent = '0 / ' + LIM.isiMax;
      showDone(el, res.ok || {});
    }).catch(function () {
      busy(btn, false);
      if (alive) setMsg(msg, pesanUmum(0), true);
    });
  }

  function goTiket(el, kred) {
    S.kred = { nomor: kred.nomor, secret: kred.secret };
    S.akun = null;
    S.tab = 'tiket';
    applyTab(el);
    openTicket(el);
    try { el.querySelector('.kx-seg').scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {}
  }

  function openTicket(el) {
    var msg = el.querySelector('#kx-open-msg');
    var nomorEl = el.querySelector('#kx-nomor');
    var secretEl = el.querySelector('#kx-secret');
    if (!nomorEl || !secretEl) return;
    var nomor = normNomor(nomorEl.value);
    var secret = normSecret(secretEl.value);
    setMsg(msg, '');
    nomorEl.classList.remove('err');
    secretEl.classList.remove('err');
    if (!NOMOR_RE.test(nomor)) {
      nomorEl.classList.add('err');
      setMsg(msg, 'Nomor tiket tidak valid. Format: KON-000000-KODE.', true);
      nomorEl.focus();
      return;
    }
    if (!SECRET_RE.test(secret)) {
      secretEl.classList.add('err');
      setMsg(msg, 'Kode akses tidak valid (32 karakter, tanpa spasi).', true);
      secretEl.focus();
      return;
    }
    var btn = el.querySelector('#kx-open');
    busy(btn, true, 'Memeriksa...');
    api('consultation-ticket-access', { action: 'view', nomor: nomor, secret: secret })
      .then(baca).then(function (res) {
        busy(btn, false);
        if (!alive) return;
        if (res.err) {
          setMsg(msg, res.err === 'Kredensial tiket tidak valid' ? 'Nomor tiket atau kode akses salah.' : 'Verifikasi gagal: ' + res.err, true);
          return;
        }
        S.kred = { nomor: nomor, secret: secret };
        S.akun = null;
        if (el.querySelector('#kx-ingat').checked) simpanKred(S.kred); else hapusKred();
        S.data = res.ok;
        renderTicket(el);
      }).catch(function () {
        busy(btn, false);
        if (alive) setMsg(msg, pesanUmum(0), true);
      });
  }

  function renderTicket(el) {
    var slot = el.querySelector('#kx-ticket');
    var access = el.querySelector('#kx-access-slot');
    if (!slot) return;
    if ((!S.kred && !S.akun) || !S.data) {
      slot.innerHTML = '';
      if (access) access.hidden = false;
      return;
    }
    if (access) access.hidden = true;
    slot.innerHTML = ticketHTML(S.data, S.kred);
  }

  function refreshTicket(el, silent) {
    if (!S.kred && !S.akun) return Promise.resolve();
    var msg = el.querySelector('#kx-tiket-msg');
    if (!silent) setMsg(msg, 'Memuat ulang...');
    var req = S.akun
      ? apiAkun({ action: 'view', ticket: S.akun.id })
      : api('consultation-ticket-access', { action: 'view', nomor: S.kred.nomor, secret: S.kred.secret }).then(baca);
    return req.then(function (res) {
      if (!alive) return;
      if (res.err) { setMsg(msg, 'Gagal memuat ulang: ' + res.err, true); return; }
      S.data = res.ok;
      renderTicket(el);
    }).catch(function () {
      if (alive) setMsg(el.querySelector('#kx-tiket-msg'), pesanUmum(0), true);
    });
  }

  function kirimPesan(el) {
    var t = el.querySelector('#kx-pesan');
    var msg = el.querySelector('#kx-tiket-msg');
    if (!t) return;
    var isi = String(t.value || '').replace(/\r\n/g, '\n').trim();
    if (!isi) { setMsg(msg, 'Pesan tidak boleh kosong.', true); t.focus(); return; }
    if (isi.length > LIM.pesanMax) { setMsg(msg, 'Pesan maksimal ' + LIM.pesanMax + ' karakter.', true); return; }
    var btn = el.querySelector('#kx-psn');
    busy(btn, true, 'Mengirim...');
    var req = S.akun
      ? apiAkun({ action: 'message', ticket: S.akun.id, isi: isi })
      : api('consultation-ticket-message', { action: 'message', nomor: S.kred.nomor, secret: S.kred.secret, isi: isi }).then(baca);
    req.then(function (res) {
        busy(btn, false);
        if (!alive) return;
        if (res.err) { setMsg(msg, res.err, true); return; }
        t.value = '';
        refreshTicket(el, true).then(function () {
          if (alive) setMsg(el.querySelector('#kx-tiket-msg'), 'Pesan terkirim.');
        });
      }).catch(function () {
        busy(btn, false);
        if (alive) setMsg(msg, pesanUmum(0), true);
      });
  }

  function ubahPersetujuan(el, setuju) {
    var msg = el.querySelector('#kx-tiket-msg');
    var btn = el.querySelector('#kx-consent');
    busy(btn, true, 'Memproses...');
    var req = S.akun
      ? apiAkun({ action: 'consent', ticket: S.akun.id, setuju: !!setuju })
      : api('consultation-ticket-message', { action: 'consent', nomor: S.kred.nomor, secret: S.kred.secret, setuju: !!setuju }).then(baca);
    req.then(function (res) {
        busy(btn, false);
        if (!alive) return;
        if (res.err) { setMsg(msg, res.err, true); return; }
        refreshTicket(el, true).then(function () {
          if (alive) setMsg(el.querySelector('#kx-tiket-msg'), setuju ? 'Persetujuan publikasi diberikan.' : 'Persetujuan publikasi ditarik.');
        });
      }).catch(function () {
        busy(btn, false);
        if (alive) setMsg(msg, pesanUmum(0), true);
      });
  }

  function unggahLampiran(el) {
    var f = el.querySelector('#kx-file');
    var msg = el.querySelector('#kx-tiket-msg');
    var btn = el.querySelector('#kx-up');
    if (!f || !S.kred) return;
    var file = f.files && f.files[0];
    if (!file) { setMsg(msg, 'Pilih berkas terlebih dahulu.', true); return; }
    if (file.size < 1 || file.size > LIM.fileMax) { setMsg(msg, 'Ukuran berkas maksimal 5 MB.', true); return; }
    if (MIME_OK.indexOf(file.type) < 0) { setMsg(msg, 'Jenis berkas tidak diizinkan (JPEG, PNG, WEBP, atau PDF).', true); return; }
    busy(btn, true, 'Mengunggah...');
    var fd = new FormData();
    fd.append('nomor', S.kred.nomor);
    fd.append('secret', S.kred.secret);
    fd.append('file', file, file.name);
    fetch(FN + 'consultation-attachment', { method: 'POST', cache: 'no-store', headers: headers(false), body: fd })
      .then(baca).then(function (res) {
        busy(btn, false);
        if (!alive) return;
        f.value = '';
        if (res.err) { setMsg(msg, res.err, true); return; }
        refreshTicket(el, true).then(function () {
          if (alive) setMsg(el.querySelector('#kx-tiket-msg'), 'Lampiran terkirim.');
        });
      }).catch(function () {
        busy(btn, false);
        if (alive) setMsg(msg, pesanUmum(0), true);
      });
  }

  function unduhLampiran(el, id) {
    var msg = el.querySelector('#kx-tiket-msg');
    var req = S.akun
      ? apiAkun({ action: 'lampiran', ticket: S.akun.id, attachment: id })
      : api('consultation-attachment', { action: 'download', nomor: S.kred.nomor, secret: S.kred.secret, attachment: id }).then(baca);
    req.then(function (res) {
        if (!alive) return;
        if (res.err) { setMsg(msg, res.err, true); return; }
        if (res.ok && res.ok.url) U.openExternal(res.ok.url);
      }).catch(function () {
        if (alive) setMsg(msg, pesanUmum(0), true);
      });
  }

  function keluarTiket(el) {
    hapusKred();
    S.kred = null;
    S.akun = null;
    S.data = null;
    var access = el.querySelector('#kx-access-slot');
    var slot = el.querySelector('#kx-ticket');
    var nomor = el.querySelector('#kx-nomor');
    var secret = el.querySelector('#kx-secret');
    var ingat = el.querySelector('#kx-ingat');
    if (nomor) nomor.value = '';
    if (secret) secret.value = '';
    if (ingat) ingat.checked = false;
    if (slot) slot.innerHTML = '';
    if (access) access.hidden = false;
    S.tab = 'tiket';
    applyTab(el);
    setMsg(el.querySelector('#kx-open-msg'), 'Anda telah keluar dari tiket.');
  }

  /* Pesan WhatsApp memakai isian yang sedang diketik, seperti formulir
     WhatsApp di situs: topik, nama (atau Hamba Allah), pertanyaan, kontak. */
  function waText(el) {
    var katEl = el.querySelector('#kx-kat');
    var kat = '';
    if (katEl && katEl.value) {
      var opt = katEl.options[katEl.selectedIndex];
      kat = opt ? opt.textContent : '';
    }
    var anon = el.querySelector('#kx-anon');
    var nama = anon && anon.checked ? 'Hamba Allah' : String((el.querySelector('#kx-nama') || {}).value || '').trim();
    var wa = String((el.querySelector('#kx-wa') || {}).value || '').trim();
    var judul = String((el.querySelector('#kx-judul') || {}).value || '').trim();
    var isi = String((el.querySelector('#kx-isi') || {}).value || '').trim();
    var out = ['Assalamualaikum, saya ingin berkonsultasi tentang persoalan agama.'];
    if (kat) out.push('Topik: ' + kat);
    if (nama) out.push('Nama: ' + nama);
    if (wa) out.push('Nomor WhatsApp: ' + wa);
    if (judul) out.push('Judul: ' + judul);
    out.push('');
    out.push(isi || 'Pertanyaan saya:');
    return out.join('\n');
  }

  /* ------------------------------------------------------------------ mount */
  function mount(el) {
    alive = true;
    muatKategori(el);

    /* Isi kredensial tersimpan, lalu buka otomatis seperti di situs. */
    var kred = bacaKred();
    var nomorEl = el.querySelector('#kx-nomor');
    var secretEl = el.querySelector('#kx-secret');
    if (kred) {
      if (nomorEl && !nomorEl.value) nomorEl.value = kred.nomor;
      if (secretEl && !secretEl.value) secretEl.value = kred.secret;
      var ingat = el.querySelector('#kx-ingat');
      if (ingat) ingat.checked = true;
    }
    if (S.akun && S.data) {
      S.tab = 'tiket';
      applyTab(el);
      renderTicket(el);
    } else if (S.kred && S.data) {
      S.tab = 'tiket';
      applyTab(el);
      renderTicket(el);
    } else if (kred) {
      S.kred = kred;
      S.tab = 'tiket';
      applyTab(el);
      openTicket(el);
    }

    el.addEventListener('click', function (e) {
      var tab = e.target.closest('[data-ktab]');
      if (tab) {
        S.tab = tab.getAttribute('data-ktab');
        applyTab(el);
        return;
      }
      if (e.target.closest('#kx-salin')) {
        var d = S.lastCreated || {};
        copyText('Nomor tiket: ' + (d.nomor_tiket || '') + '\nKode akses: ' + (d.secret || ''));
        return;
      }
      if (e.target.closest('#kx-buka')) {
        var d2 = S.lastCreated || {};
        var nn = el.querySelector('#kx-nomor');
        var ns = el.querySelector('#kx-secret');
        if (nn) nn.value = d2.nomor_tiket || '';
        if (ns) ns.value = d2.secret || '';
        var slot = el.querySelector('#kx-done-slot');
        if (slot) { slot.innerHTML = ''; slot.hidden = true; }
        goTiket(el, { nomor: d2.nomor_tiket || '', secret: d2.secret || '' });
        return;
      }
      if (e.target.closest('#kx-akun-muat')) { muatAkunTiket(el); return; }
      if (e.target.closest('#kx-akun-tautkan')) { tautkanAkunTiket(el); return; }
      var akunBuka = e.target.closest('[data-akun-buka]');
      if (akunBuka) { bukaTiketAkun(el, akunBuka.getAttribute('data-akun-buka'), akunBuka); return; }
      if (e.target.closest('#kx-refresh')) {
        var b = e.target.closest('#kx-refresh');
        busy(b, true, 'Memuat...');
        refreshTicket(el, true).then(function () { busy(b, false); });
        return;
      }
      if (e.target.closest('#kx-keluar')) { keluarTiket(el); return; }
      if (e.target.closest('#kx-psn')) { kirimPesan(el); return; }
      if (e.target.closest('#kx-up')) { unggahLampiran(el); return; }
      if (e.target.closest('#kx-consent')) {
        var pub = S.data && S.data.publikasi;
        ubahPersetujuan(el, !(pub && pub.persetujuan_pemohon));
        return;
      }
      var lamp = e.target.closest('[data-lamp]');
      if (lamp) { unduhLampiran(el, lamp.getAttribute('data-lamp')); return; }
      var chip = e.target.closest('.kx-topic');
      if (chip) {
        var sel = el.querySelector('#kx-kat');
        if (sel) {
          sel.value = chip.getAttribute('data-topik');
          sel.classList.remove('err');
        }
        var form = el.querySelector('#kx-form');
        if (form) {
          try { form.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (err) {}
          var isi = el.querySelector('#kx-isi');
          if (isi) setTimeout(function () { try { isi.focus({ preventScroll: true }); } catch (err) {} }, 350);
        }
        return;
      }
      if (e.target.closest('[data-act="wa"]')) {
        U.openExternal(U.waSekretariat(waText(el)));
      }
    });

    el.addEventListener('submit', function (e) {
      if (e.target.id === 'kx-form') { e.preventDefault(); kirimForm(el); return; }
      if (e.target.id === 'kx-access') { e.preventDefault(); openTicket(el); return; }
    });

    el.addEventListener('input', function (e) {
      if (e.target.id === 'kx-isi') {
        var cnt = el.querySelector('#kx-cnt');
        if (cnt) cnt.textContent = e.target.value.length + ' / ' + LIM.isiMax;
      }
      if (e.target.id === 'kx-nomor' || e.target.id === 'kx-secret') {
        e.target.classList.remove('err');
        setMsg(el.querySelector('#kx-open-msg'), '');
      }
      if (e.target.id === 'kx-akun-nomor' || e.target.id === 'kx-akun-secret') {
        e.target.classList.remove('err');
        setMsg(el.querySelector('#kx-akun-msg'), '');
      }
      if (e.target.closest && e.target.closest('#kx-form')) e.target.classList.remove('err');
    });

    el.addEventListener('change', function (e) {
      if (e.target.id === 'kx-anon') {
        var nama = el.querySelector('#kx-nama');
        if (nama) {
          nama.disabled = e.target.checked;
          if (e.target.checked) nama.value = '';
          nama.placeholder = e.target.checked ? 'Hamba Allah' : 'Nama Anda (boleh dikosongkan)';
        }
      }
    });
  }

  function unmount() {
    alive = false;
  }

  global.KonsultasiScreen = { render: render, mount: mount, unmount: unmount };
})(window);
