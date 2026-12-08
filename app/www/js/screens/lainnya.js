/* Layar pelengkap: kegiatan, pencarian, dan halaman tidak ditemukan. */
(function () {
  'use strict';

  function kegiatanScreen() {
    var rows = ST.activities();
    function render() {
      return R.bar({ back: true, title: 'Kegiatan', eyebrow: 'Dokumentasi jam’iyyah' }) +
        '<div class="scroll" id="scroll">' +
        (rows.length ? '<div class="list">' + rows.map(function (k) {
          return '<button type="button" class="keg" data-act="keg" data-src="' + U.attr(U.img(k.foto)) + '" data-judul="' + U.attr(k.judul || '') + '" data-lok="' + U.attr(k.lokasi || '') + '" data-tgl="' + U.attr(k.tanggal || '') + '">' +
            '<span class="cover">' + (k.foto ? '<img src="' + U.attr(U.img(k.foto)) + '" alt="" loading="lazy" onerror="this.remove()">' : '') + '</span>' +
            '<span class="body"><b>' + U.esc(k.judul || '') + '</b>' +
            '<small>' + U.esc([k.tanggal, k.lokasi].filter(Boolean).join(' · ')) + '</small></span></button>';
        }).join('') + '</div>' : U.empty('calendar', 'Belum ada kegiatan', 'Dokumentasi kegiatan akan tampil di sini.')) +
        '<div style="height:20px"></div></div>';
    }
    function mount(el) {
      el.addEventListener('click', function (e) {
        var b = e.target.closest('[data-act="keg"]');
        if (!b) return;
        U.sheet(b.getAttribute('data-judul') || 'Kegiatan',
          '<figure class="lightbox"><img src="' + U.attr(b.getAttribute('data-src')) + '" alt=""></figure>' +
          '<p class="sheet-text">' + U.esc([b.getAttribute('data-tgl'), b.getAttribute('data-lok')].filter(Boolean).join(' · ')) + '</p>');
      });
    }
    R.route('/kegiatan', { title: 'Kegiatan', tabs: false, render: render, mount: mount });
  }

  function cariScreen() {
    function offlineNote() {
      var off = ST.fromCache || (typeof navigator !== 'undefined' && navigator.onLine === false);
      return off ? '<div class="pad-x">' + UI.note('Mode luring: pencarian memakai konten yang tersimpan di perangkat.') + '</div>' : '';
    }

    function render() {
      return R.bar({ back: true, title: 'Cari', eyebrow: 'Semua isi aplikasi' }) +
        '<div class="scroll" id="scroll">' +
        '<label class="search">' + U.ic('search') + '<input id="cari-q" type="search" placeholder="Cari berita, pengurus, ranting, layanan" aria-label="Cari" autofocus></label>' +
        '<div id="cari-list">' + offlineNote() + '<div class="pad-x">' + UI.note('Ketik minimal dua huruf untuk mencari di seluruh konten.') + '</div></div>' +
        '<div style="height:20px"></div></div>';
    }

    function results(q) {
      q = q.toLowerCase().trim();
      if (q.length < 2) return offlineNote() + '<div class="pad-x">' + UI.note('Ketik minimal dua huruf untuk mencari di seluruh konten.') + '</div>';
      var groups = [];

      /* Artikel yang tersimpan untuk dibaca luring ditampilkan lebih dulu. */
      var savedHit = (window.MWC_SAVED ? MWC_SAVED.list() : []).filter(function (r) {
        var n = r.data || {};
        return ((n.judul || '') + ' ' + (n.ringkasan || '') + ' ' + (n.isi || '')).toLowerCase().indexOf(q) > -1;
      }).slice(0, 5);
      var savedSet = {};
      savedHit.forEach(function (r) { savedSet[r.slug] = 1; });
      if (savedHit.length) groups.push(['Tersimpan di perangkat', savedHit.map(function (r) {
        var n = r.data || {};
        return { icon: 'bookmark', tone: 'kabar', title: n.judul, sub: 'Tersedia luring · ' + U.fmtShort(n.tanggal), path: '/berita/' + encodeURIComponent(r.slug) };
      })]);

      var news = ST.news().filter(function (n) {
        if (savedSet[n.slug]) return false;
        return ((n.judul || '') + ' ' + (n.ringkasan || '') + ' ' + (n.isi || '')).toLowerCase().indexOf(q) > -1;
      }).slice(0, 6);
      if (news.length) groups.push(['Berita', news.map(function (n) {
        return { icon: 'news', tone: 'kabar', title: n.judul, sub: U.fmtShort(n.tanggal), path: '/berita/' + encodeURIComponent(n.slug || '') };
      })]);

      var ag = ST.agenda().filter(function (a) {
        return ((a.judul || '') + ' ' + (a.lokasi || '')).toLowerCase().indexOf(q) > -1;
      }).slice(0, 5);
      if (ag.length) groups.push(['Agenda', ag.map(function (a) {
        return { icon: 'calendar', tone: 'kabar', title: a.judul, sub: U.fmtDate(a.tanggal), path: '/agenda' };
      })]);

      var peng = ST.items('pengurus').filter(function (p) {
        return ((p.nama || '') + ' ' + (p.jabatan || '') + ' ' + (p.bagian || '')).toLowerCase().indexOf(q) > -1;
      }).slice(0, 6);
      if (peng.length) groups.push(['Pengurus', peng.map(function (p) {
        return { icon: 'users', tone: 'org', title: p.nama, sub: [p.jabatan, p.bagian].filter(Boolean).join(' · '), path: '/pengurus' };
      })]);

      var rt = ST.items('ranting').filter(function (r) {
        return ((r.kelurahan || '') + ' ' + (r.ketua || '')).toLowerCase().indexOf(q) > -1;
      }).slice(0, 6);
      if (rt.length) groups.push(['Ranting', rt.map(function (r) {
        return { icon: 'pin', tone: 'org', title: 'PRNU ' + r.kelurahan, sub: 'Ketua: ' + (r.ketua || '—'), path: '/ranting' };
      })]);

      var ban = ST.items('banom').filter(function (b) {
        return ((b.nama || '') + ' ' + (b.nama_lengkap || '') + ' ' + (b.bidang || '')).toLowerCase().indexOf(q) > -1;
      }).slice(0, 5);
      if (ban.length) groups.push(['Badan Otonom', ban.map(function (b) {
        var slug = String(b.nama_lengkap || b.nama || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
        return { icon: 'network', tone: 'org', title: b.nama_lengkap || b.nama, sub: b.bidang, path: '/banom/' + encodeURIComponent(slug) };
      })]);

      var hal = ST.items('halaman').filter(function (h) {
        return ((h.judul || '') + ' ' + (h.isi || '')).toLowerCase().indexOf(q) > -1;
      }).slice(0, 5);
      if (hal.length) groups.push(['Halaman', hal.map(function (h) {
        return { icon: 'book', tone: 'org', title: h.judul, sub: 'Profil organisasi', path: '/halaman/' + encodeURIComponent(h.slug) };
      })]);

      var lay = ST.items('layanan').filter(function (l) {
        return ((l.judul || '') + ' ' + (l.deskripsi || '')).toLowerCase().indexOf(q) > -1;
      }).slice(0, 5);
      if (lay.length) groups.push(['Layanan', lay.map(function (l) {
        return { icon: 'bell', tone: 'lay', title: l.judul, sub: l.deskripsi, path: '/layanan' };
      })]);

      if (!groups.length) return U.empty('search', 'Tidak ditemukan', 'Coba kata kunci lain, misalnya “ambulans”, “Ansor”, atau “zakat”.');

      return groups.map(function (g) {
        return UI.sec(g[0]) + '<div class="list">' + g[1].map(function (r) {
          return UI.row({ icon: r.icon, tone: r.tone, title: r.title, sub: r.sub, path: r.path });
        }).join('') + '</div>';
      }).join('') + '<div style="height:16px"></div>';
    }

    function mount(el) {
      var input = el.querySelector('#cari-q');
      el.addEventListener('input', U.debounce(function (e) {
        if (e.target.id !== 'cari-q') return;
        el.querySelector('#cari-list').innerHTML = results(e.target.value);
      }, 180));
      if (input) setTimeout(function () { try { input.focus({ preventScroll: true }); } catch (e) {} }, 120);
    }

    R.route('/cari', { title: 'Cari', tabs: false, render: render, mount: mount });
  }

  function notFound() {
    return R.bar({ back: true, title: 'Tidak ditemukan' }) + '<div class="scroll">' +
      U.empty('compass', 'Halaman tidak ditemukan', 'Tautan mungkin sudah berubah atau salah ketik.',
        '<button type="button" class="btn" data-go="/beranda">Kembali ke beranda</button>') + '</div>';
  }

  kegiatanScreen();
  cariScreen();
  window.MWC_NOT_FOUND = notFound;
})();
