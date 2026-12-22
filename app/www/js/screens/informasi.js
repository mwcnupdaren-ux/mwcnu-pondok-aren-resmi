/* Layar Informasi: kabar, agenda, galeri, video, dan profil organisasi. */
(function () {
  'use strict';

  var view = { seg: 'kabar', chip: 'Semua', q: '' };

  /* Tautan internal dari konten CMS memakai anchor situs (#berita, #zis, …).
     Terjemahkan ke rute aplikasi supaya tombol program/kartu tidak selalu
     kembali ke beranda. */
  function programRoute(u) {
    var t = String(u || '').replace(/^#\/?/, '').replace(/\/+$/, '').toLowerCase();
    var map = {
      beranda: '/beranda', berita: '/berita', agenda: '/agenda', galeri: '/galeri',
      video: '/video', pengurus: '/pengurus', struktur: '/pengurus', banom: '/banom',
      ranting: '/ranting', program: '/program', sambutan: '/sambutan',
      ambulans: '/ambulans', zis: '/zakat', zakat: '/zakat', majelis: '/majelis',
      konsultasi: '/konsultasi', kontak: '/kontak', daftar: '/kta', kta: '/kta',
      profil: '/profil', tanya: '/tanya', kas: '/kas', undang: '/undang',
      sejarah: '/halaman/sejarah', visi: '/halaman/visi', informasi: '/informasi'
    };
    return map[t] || '/beranda';
  }

  function slugify(s) {
    return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  }

  function ytId(v) {
    var s = String(v || '').trim();
    var m = s.match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([\w-]{11})/);
    return m ? m[1] : (/^[\w-]{11}$/.test(s) ? s : '');
  }

  function videoCard(v) {
    var id = ytId(v.youtube);
    var thumb = id ? 'https://i.ytimg.com/vi/' + id + '/hqdefault.jpg' : '';
    return '<button type="button" class="media-card" data-act="video" data-id="' + U.attr(id) + '">' +
      '<span class="cover">' + (thumb ? '<img src="' + U.attr(thumb) + '" alt="" loading="lazy" onerror="this.remove()">' : '') +
        '<span class="play">' + U.ic('play') + '</span></span>' +
      '<span class="body"><span class="kicker">Video</span><b>' + U.esc(v.judul || '') + '</b>' +
      '<small>' + U.esc(U.fmtShort(v.tanggal)) + '</small></span></button>';
  }

  function galeriCard(g) {
    return '<button type="button" class="gal-card" data-act="foto" data-src="' + U.attr(U.img(g.foto)) + '" data-cap="' + U.attr(g.judul || '') + '">' +
      '<span class="cover">' + (g.foto ? '<img src="' + U.attr(U.img(g.foto)) + '" alt="" loading="lazy" onerror="this.remove()">' : '') + '</span>' +
      '<span class="cap"><b>' + U.esc(g.judul || '') + '</b><small>' + U.esc(g.kegiatan || 'Galeri') + '</small></span></button>';
  }

  /* Lightbox galeri: geser kiri/kanan untuk berpindah foto, dengan penghitung,
     keterangan, dan tombol bagikan. Daftar diambil dari kartu yang tampil. */
  function openGallery(items, index) {
    var i = Math.max(0, Math.min(index || 0, items.length - 1));
    var body = document.getElementById('sheet-body');
    if (!body || !items.length) return;

    function html() {
      var it = items[i] || {};
      return '<div class="gal-view">' +
        '<figure class="gal-stage" tabindex="0">' +
          '<img src="' + U.attr(it.src) + '" alt="' + U.attr(it.cap) + '">' +
          '<figcaption class="gal-cap">' + U.esc(it.cap || 'Galeri MWCNU Pondok Aren') + '</figcaption>' +
        '</figure>' +
        '<div class="gal-bar">' +
          '<button type="button" class="btn sm out" data-gal="prev"' + (i === 0 ? ' disabled' : '') + '>' + U.ic('arrowleft') + 'Sebelumnya</button>' +
          '<span class="gal-count">' + (i + 1) + ' / ' + items.length + '</span>' +
          '<button type="button" class="btn sm out" data-gal="next"' + (i === items.length - 1 ? ' disabled' : '') + '>Berikutnya' + U.ic('chevron') + '</button>' +
        '</div>' +
        '<div class="gal-acts"><button type="button" class="btn block" data-gal="share">' + U.ic('share') + 'Bagikan foto</button></div>' +
        '<p class="fine" style="text-align:center">Geser foto atau gunakan tombol untuk berpindah.</p>' +
      '</div>';
    }

    function move(d) {
      var n = i + d;
      if (n < 0 || n >= items.length) return;
      i = n;
      paint();
    }

    function paint() {
      body.innerHTML = html();
      bind();
    }

    function bind() {
      body.querySelectorAll('[data-gal]').forEach(function (b) {
        b.addEventListener('click', function () {
          var act = b.getAttribute('data-gal');
          if (act === 'prev') move(-1);
          else if (act === 'next') move(1);
          else if (act === 'share') {
            var it = items[i] || {};
            U.share({ title: it.cap || 'Galeri MWCNU Pondok Aren', url: it.src });
          }
        });
      });
      var stage = body.querySelector('.gal-stage');
      if (!stage) return;
      var x0 = null;
      stage.addEventListener('touchstart', function (e) {
        if (!e.touches || !e.touches.length) return;
        x0 = e.touches[0].clientX;
      }, { passive: true });
      stage.addEventListener('touchend', function (e) {
        if (x0 === null || !e.changedTouches || !e.changedTouches.length) return;
        var dx = e.changedTouches[0].clientX - x0;
        x0 = null;
        if (Math.abs(dx) > 40) move(dx < 0 ? 1 : -1);
      });
    }

    U.sheet('Galeri', html());
    bind();
  }

  function openGalleryFrom(root, card) {
    var cards = Array.prototype.slice.call(root.querySelectorAll('[data-act="foto"]'));
    var idx = cards.indexOf(card);
    if (idx < 0) idx = 0;
    openGallery(cards.map(function (b) {
      return { src: b.getAttribute('data-src') || '', cap: b.getAttribute('data-cap') || '' };
    }), idx);
  }

  function feedItems() {
    var q = view.q.toLowerCase().trim();
    var out = [];
    function match(o) {
      if (!q) return true;
      return ((o.judul || '') + ' ' + (o.ringkasan || '') + ' ' + (o.kategori || '') + ' ' + (o.lokasi || '')).toLowerCase().indexOf(q) > -1;
    }
    if (view.chip === 'Semua' || view.chip === 'Berita') {
      ST.news().forEach(function (n) { if (match(n)) out.push({ t: 'berita', d: n, at: U.dateOf(n.tanggal) }); });
    }
    if (view.chip === 'Semua' || view.chip === 'Agenda') {
      ST.agenda().forEach(function (a) { if (match(a)) out.push({ t: 'agenda', d: a, at: U.dateOf(a.tanggal) }); });
    }
    if (view.chip === 'Semua' || view.chip === 'Galeri') {
      ST.gallery().forEach(function (g) { if (match(g)) out.push({ t: 'galeri', d: g, at: null }); });
    }
    if (view.chip === 'Semua' || view.chip === 'Video') {
      ST.videos().forEach(function (v) { if (match(v)) out.push({ t: 'video', d: v, at: U.dateOf(v.tanggal) }); });
    }
    out.sort(function (a, b) { return (b.at ? b.at.getTime() : 0) - (a.at ? a.at.getTime() : 0); });
    return out;
  }

  function feedHTML() {
    var items = feedItems();
    if (!items.length) return U.empty('search', 'Tidak ditemukan', 'Coba kata kunci lain atau pilih kategori berbeda.');

    var featured = null;
    if (view.chip === 'Semua' && !view.q && items[0] && items[0].t === 'berita') {
      featured = items.shift().d;
    }

    var cards = items.map(function (it) {
      if (it.t === 'berita') return UI.news(it.d);
      if (it.t === 'agenda') return UI.agenda(it.d);
      if (it.t === 'galeri') return galeriCard(it.d);
      return videoCard(it.d);
    }).join('');

    return (featured ? UI.featured(featured) + '<div class="sec-head"><h2>Kabar lainnya</h2></div>' : '') +
      (cards ? '<div class="list">' + cards + '</div>' : '') +
      '<div style="height:16px"></div>';
  }

  function kabarBody() {
    var chips = ['Semua', 'Berita', 'Agenda', 'Galeri', 'Video'];
    return '<label class="search">' + U.ic('search') +
        '<input id="info-q" type="search" placeholder="Cari berita, agenda, kegiatan" aria-label="Cari informasi" value="' + U.attr(view.q) + '"></label>' +
      '<div class="chipbar">' + chips.map(function (c) {
        return UI.chip(c, view.chip === c, 'data-chip="' + c + '"');
      }).join('') + '</div>' +
      '<div id="feed">' + feedHTML() + '</div>';
  }

  function organisasiBody() {
    var items = [
      ['speech', 'Sambutan Ketua', '/sambutan'],
      ['book', 'Sejarah', '/halaman/sejarah'],
      ['compass', 'Visi & Misi', '/halaman/visi'],
      ['users', 'Susunan Pengurus', '/pengurus'],
      ['sitemap', 'Struktur Organisasi', '/pengurus'],
      ['sprout', 'Program Khidmat', '/program'],
      ['network', 'Badan Otonom', '/banom'],
      ['pin', 'Direktori Ranting', '/ranting']
    ];
    var count = ST.items('ranting').length || 11;
    var banom = ST.items('banom').length || 0;
    return '<div class="grid3">' + items.map(function (it) {
        return UI.tile(it[0], it[1], 'org', it[2]);
      }).join('') + '</div>' +
      UI.note('<b>' + count + ' PRNU</b> di Kecamatan Pondok Aren, ' + banom + ' badan otonom, dan program khidmat tiap bidang. ' +
        'Semua isi mengikuti data CMS — tidak perlu memperbarui aplikasi.') +
      '<div class="list">' +
        UI.row({ icon: 'users', title: 'Susunan pengurus 2025–2030', sub: 'Rois Syuriyah, Tanfidziyah, dan lembaga', tone: 'org', path: '/pengurus' }) +
        UI.row({ icon: 'network', title: 'GP Ansor · Fatayat · IPNU · IPPNU', sub: 'Profil dan kegiatan badan otonom', tone: 'org', path: '/banom' }) +
        UI.row({ icon: 'pin', title: 'Direktori ranting', sub: 'Kontak pengurus di 11 kelurahan', tone: 'org', path: '/ranting' }) +
      '</div><div style="height:16px"></div>';
  }

  function render() {
    var seg = '<div class="seg" role="tablist" aria-label="Jenis informasi">' +
      '<button type="button" role="tab" data-seg="kabar" aria-selected="' + (view.seg === 'kabar') + '">Kabar</button>' +
      '<button type="button" role="tab" data-seg="organisasi" aria-selected="' + (view.seg === 'organisasi') + '">Organisasi</button></div>';

    return R.bar({
      title: 'Informasi',
      eyebrow: 'Kabar & profil organisasi',
      actions: '<button type="button" class="iconbtn" data-go="/berita" aria-label="Cari berita">' + U.ic('search') + '</button>'
    }) + '<div class="scroll" id="scroll">' + seg + '<div id="info-body">' +
      (view.seg === 'kabar' ? kabarBody() : organisasiBody()) + '</div></div>';
  }

  function paint(el) {
    var body = el.querySelector('#info-body');
    if (body) body.innerHTML = view.seg === 'kabar' ? kabarBody() : organisasiBody();
  }

  function mount(el) {
    var scroll = el.querySelector('#scroll');
    scroll.addEventListener('click', function (e) {
      var seg = e.target.closest('[data-seg]');
      if (seg) {
        view.seg = seg.getAttribute('data-seg');
        el.querySelectorAll('[data-seg]').forEach(function (b) {
          b.setAttribute('aria-selected', String(b.getAttribute('data-seg') === view.seg));
        });
        paint(el);
        return;
      }
      var chip = e.target.closest('[data-chip]');
      if (chip) {
        view.chip = chip.getAttribute('data-chip');
        el.querySelectorAll('[data-chip]').forEach(function (b) {
          b.setAttribute('aria-pressed', String(b.getAttribute('data-chip') === view.chip));
        });
        var feed = el.querySelector('#feed');
        if (feed) feed.innerHTML = feedHTML();
        return;
      }
      var foto = e.target.closest('[data-act="foto"]');
      if (foto) {
        openGalleryFrom(el, foto);
        return;
      }
      var video = e.target.closest('[data-act="video"]');
      if (video) {
        var id = video.getAttribute('data-id');
        if (id) U.openExternal('https://www.youtube.com/watch?v=' + id);
      }
    });
    scroll.addEventListener('input', U.debounce(function (e) {
      if (e.target.id !== 'info-q') return;
      view.q = e.target.value;
      var feed = el.querySelector('#feed');
      if (feed) feed.innerHTML = feedHTML();
    }, 180));
  }

  /* ------------------------------------------------------------------ daftar */
  function listScreen(opts) {
    return function () {
      var body = '<div class="scroll" id="scroll">' + opts.body() + '<div style="height:16px"></div></div>';
      return R.bar({ back: true, title: opts.title, eyebrow: opts.eyebrow || '', actions: opts.actions || '' }) + body;
    };
  }

  function newsList() {
    var q = '';
    var cats = ['Semua'];
    ST.news().forEach(function (n) { if (n.kategori && cats.indexOf(n.kategori) < 0) cats.push(n.kategori); });
    var cat = 'Semua';
    function list() {
      var arr = ST.news().filter(function (n) {
        if (cat !== 'Semua' && n.kategori !== cat) return false;
        if (!q) return true;
        return ((n.judul || '') + ' ' + (n.ringkasan || '') + ' ' + (n.isi || '')).toLowerCase().indexOf(q.toLowerCase()) > -1;
      });
      return arr.length ? '<div class="list">' + arr.map(function (n) { return UI.news(n); }).join('') + '</div>'
        : U.empty('news', 'Belum ada berita', 'Coba kategori atau kata kunci lain.');
    }
    function render() {
      return R.bar({
        back: true,
        title: 'Berita',
        eyebrow: 'Kabar MWCNU Pondok Aren',
        actions: '<button type="button" class="iconbtn" data-go="/tersimpan" aria-label="Bacaan tersimpan">' + U.ic('bookmark') + '</button>'
      }) +
        '<div class="scroll" id="scroll">' +
          '<label class="search">' + U.ic('search') + '<input id="news-q" type="search" placeholder="Cari berita" aria-label="Cari berita"></label>' +
          '<div class="chipbar">' + cats.map(function (c) { return UI.chip(c, cat === c, 'data-cat="' + U.attr(c) + '"'); }).join('') + '</div>' +
          '<div id="news-list">' + list() + '</div><div style="height:16px"></div></div>';
    }
    function mount(el) {
      var scroll = el.querySelector('#scroll');
      scroll.addEventListener('click', function (e) {
        var b = e.target.closest('[data-cat]');
        if (!b) return;
        cat = b.getAttribute('data-cat');
        el.querySelectorAll('[data-cat]').forEach(function (x) { x.setAttribute('aria-pressed', String(x.getAttribute('data-cat') === cat)); });
        el.querySelector('#news-list').innerHTML = list();
      });
      scroll.addEventListener('input', U.debounce(function (e) {
        if (e.target.id !== 'news-q') return;
        q = e.target.value;
        el.querySelector('#news-list').innerHTML = list();
      }, 180));
    }
    R.route('/berita', { title: 'Berita', tabs: false, render: render, mount: mount });
  }

  /* Bacaan tersimpan: daftar artikel yang disimpan untuk dibaca luring. */
  function savedScreen() {
    function render() {
      var rows = window.MWC_SAVED ? MWC_SAVED.list() : [];
      var body;
      if (!rows.length) {
        body = U.empty('bookmark', 'Belum ada bacaan tersimpan',
          'Simpan artikel dari halaman berita agar bisa dibaca saat tidak ada koneksi.',
          '<button type="button" class="btn" data-go="/berita">Jelajahi berita</button>');
      } else {
        body = '<div class="list">' + rows.map(function (r) {
          var n = r.data || {};
          var meta = U.fmtShort(n.tanggal) + ' · disimpan ' + U.fmtShort(new Date(r.savedAt).toISOString());
          return '<div class="saved-item">' +
            UI.news(n, { meta: meta }) +
            '<button type="button" class="iconbtn sav-del" data-del="' + U.attr(r.slug) + '" aria-label="Hapus bacaan">' + U.ic('x') + '</button>' +
          '</div>';
        }).join('') + '</div>' +
        UI.note('Teks artikel tersimpan di perangkat ini. Foto tetap memerlukan koneksi internet.') +
        '<div class="pad" style="margin-top:10px"><button type="button" class="btn out block" data-go="/berita">Tambah dari berita</button></div>';
      }
      return R.bar({
        back: true,
        title: 'Bacaan tersimpan',
        eyebrow: rows.length + ' artikel',
        actions: rows.length ? '<button type="button" class="iconbtn" data-act="clear" aria-label="Hapus semua bacaan">' + U.ic('x') + '</button>' : ''
      }) + '<div class="scroll" id="scroll">' + body + '<div style="height:20px"></div></div>';
    }
    function mount(el) {
      el.addEventListener('click', function (e) {
        var del = e.target.closest('[data-del]');
        if (del) {
          if (window.MWC_SAVED) MWC_SAVED.remove(del.getAttribute('data-del'));
          U.toast('Bacaan dihapus.');
          R.rerender();
          return;
        }
        if (e.target.closest('[data-act="clear"]') && window.MWC_SAVED) {
          MWC_SAVED.clear();
          U.toast('Semua bacaan tersimpan dihapus.');
          R.rerender();
        }
      });
    }
    R.route('/tersimpan', { title: 'Bacaan tersimpan', tabs: false, render: render, mount: mount });
  }

  function agendaList() {
    var BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
    var HARI = ['Ah', 'Sn', 'Sl', 'Rb', 'Km', 'Jm', 'Sb'];
    var now = new Date();
    var CAL = { y: now.getFullYear(), m: now.getMonth(), day: '' };

    function pad2(n) { return ('0' + n).slice(-2); }
    function monthEvents() {
      return ST.agenda().filter(function (a) {
        var d = U.dateOf(a.tanggal);
        return d && d.getFullYear() === CAL.y && d.getMonth() === CAL.m;
      }).sort(function (a, b) {
        return (U.dateOf(a.tanggal) || 0) - (U.dateOf(b.tanggal) || 0);
      });
    }
    function dayEvents() {
      var all = monthEvents();
      return CAL.day ? all.filter(function (a) { return U.isoOf(a.tanggal) === CAL.day; }) : all;
    }

    function calendarHTML() {
      var first = new Date(CAL.y, CAL.m, 1);
      var total = new Date(CAL.y, CAL.m + 1, 0).getDate();
      var byDay = {};
      monthEvents().forEach(function (a) {
        var k = U.isoOf(a.tanggal);
        if (k) byDay[k] = true;
      });
      var todayKey = U.isoOf(now);
      var cells = '';
      for (var i = 0; i < first.getDay(); i++) cells += '<span class="cal-pad" aria-hidden="true"></span>';
      for (var d = 1; d <= total; d++) {
        var key = CAL.y + '-' + pad2(CAL.m + 1) + '-' + pad2(d);
        cells += '<button type="button" class="cal-day' +
          (CAL.day === key ? ' sel' : '') + (todayKey === key ? ' today' : '') + (byDay[key] ? ' has' : '') +
          '" data-cal-day="' + key + '" aria-label="' + d + ' ' + BULAN[CAL.m] + ' ' + CAL.y + (byDay[key] ? ', ada agenda' : '') + '">' +
          d + (byDay[key] ? '<i aria-hidden="true"></i>' : '') + '</button>';
      }
      return '<div class="cal">' +
        '<div class="cal-head">' +
          '<button type="button" class="cal-nav" data-cal="-1" aria-label="Bulan sebelumnya">' + U.ic('arrowleft') + '</button>' +
          '<b>' + BULAN[CAL.m] + ' ' + CAL.y + '</b>' +
          '<button type="button" class="cal-nav" data-cal="1" aria-label="Bulan berikutnya">' + U.ic('chevron') + '</button>' +
        '</div>' +
        '<div class="cal-week">' + HARI.map(function (h) { return '<span>' + h + '</span>'; }).join('') + '</div>' +
        '<div class="cal-grid">' + cells + '</div>' +
        '<p class="cal-legend"><i></i> Tanggal dengan agenda</p>' +
      '</div>';
    }

    function listHTML() {
      var ev = dayEvents();
      var head = '<div class="sec-head"><h2>' +
        (CAL.day ? U.fmtDate(CAL.day) : 'Agenda ' + BULAN[CAL.m] + ' ' + CAL.y) + '</h2>' +
        (CAL.day ? '<button type="button" class="link" data-cal-clear>Semua</button>' : '') + '</div>';
      return head + (ev.length ? '<div class="list">' + ev.map(function (a) { return UI.agenda(a); }).join('') + '</div>'
        : U.note(CAL.day ? 'Tidak ada agenda pada tanggal ini.' : 'Belum ada agenda pada bulan ini.'));
    }

    function bodyHTML() {
      var ev = dayEvents();
      return calendarHTML() + listHTML() +
        (ev.length ? '<div class="pad" style="margin-top:12px"><button type="button" class="btn out block" data-act="ics-month">' +
          U.ic('download') + 'Unduh ' + (CAL.day ? 'agenda ini' : 'agenda bulan ini') + ' (.ics)</button></div>' : '');
    }

    function paint() {
      var box = document.getElementById('ag-body');
      if (box) box.innerHTML = bodyHTML();
    }

    function render() {
      return R.bar({ back: true, title: 'Agenda', eyebrow: 'Kegiatan jam’iyyah' }) +
        '<div class="scroll" id="scroll"><div id="ag-body">' + bodyHTML() + '</div>' +
        '<div style="height:16px"></div></div>';
    }

    function mount(el) {
      var scroll = el.querySelector('#scroll');
      if (!scroll) return;
      scroll.addEventListener('click', function (e) {
        var nav = e.target.closest('[data-cal]');
        if (nav) {
          var step = Number(nav.getAttribute('data-cal')) || 0;
          var m = CAL.m + step;
          CAL.y += Math.floor(m / 12);
          CAL.m = ((m % 12) + 12) % 12;
          CAL.day = '';
          paint();
          return;
        }
        var day = e.target.closest('[data-cal-day]');
        if (day) {
          var key = day.getAttribute('data-cal-day');
          CAL.day = CAL.day === key ? '' : key;
          paint();
          return;
        }
        if (e.target.closest('[data-cal-clear]')) { CAL.day = ''; paint(); return; }
        if (e.target.closest('[data-act="ics-month"]')) {
          var list = dayEvents();
          var text = window.MWC_ICS ? MWC_ICS.calendar(list) : '';
          if (!text) { U.toast('Tidak ada agenda untuk diunduh.'); return; }
          U.saveText('agenda-mwcnupondokaren-' + CAL.y + '-' + pad2(CAL.m + 1) + '.ics',
            text, 'text/calendar;charset=utf-8');
        }
      });
    }

    R.route('/agenda', { title: 'Agenda', tabs: false, render: render, mount: mount });
  }

  function galleryScreen() {
    function render() {
      var g = ST.gallery();
      return R.bar({ back: true, title: 'Galeri', eyebrow: 'Dokumentasi kegiatan' }) +
        '<div class="scroll" id="scroll">' +
        (g.length ? '<div class="gal-grid">' + g.map(galeriCard).join('') + '</div>'
          : U.empty('gallery', 'Belum ada foto', 'Dokumentasi kegiatan akan tampil di sini.')) +
        '<div style="height:16px"></div></div>';
    }
    function mount(el) {
      el.addEventListener('click', function (e) {
        var f = e.target.closest('[data-act="foto"]');
        if (!f) return;
        openGalleryFrom(el, f);
      });
    }
    R.route('/galeri', { title: 'Galeri', tabs: false, render: render, mount: mount });
  }

  function videoScreen() {
    function render() {
      var v = ST.videos();
      return R.bar({ back: true, title: 'Video', eyebrow: 'TVNU Pondok Aren' }) +
        '<div class="scroll" id="scroll">' +
        (v.length ? '<div class="list">' + v.map(videoCard).join('') + '</div>'
          : U.empty('play', 'Belum ada video', 'Kanal video akan tampil di sini.')) +
        '<div style="height:16px"></div></div>';
    }
    function mount(el) {
      el.addEventListener('click', function (e) {
        var b = e.target.closest('[data-act="video"]');
        if (!b) return;
        var id = b.getAttribute('data-id');
        if (id) U.openExternal('https://www.youtube.com/watch?v=' + id);
      });
    }
    R.route('/video', { title: 'Video', tabs: false, render: render, mount: mount });
  }

  /* --------------------------------------------------------------- artikel */
  function readingTime(n) {
    var text = [n.lead, n.ringkasan, n.isi].filter(Boolean).join(' ')
      .replace(/<[^>]+>/g, ' ').replace(/[#*|>\-]+/g, ' ');
    var words = text.trim().split(/\s+/).filter(Boolean).length;
    return Math.max(1, Math.round(words / 200));
  }

  function relatedRow(x, i) {
    return '<button type="button" class="art-rel" data-go="/berita/' + encodeURIComponent(x.slug || '') + '">' +
      '<span class="art-rel-num">' + ('0' + (i + 1)).slice(-2) + '</span>' +
      '<span class="grow"><span class="kicker">' + U.esc(x.kategori || 'Berita') + '</span>' +
      '<b>' + U.esc(x.judul || '') + '</b>' +
      '<small>' + U.esc(U.fmtShort(x.tanggal)) + '</small></span>' +
      U.ic('chevron', 'chev') + '</button>';
  }

  function article(params) {
    var n = ST.findNews(params.slug) || (window.MWC_SAVED ? MWC_SAVED.get(params.slug) : null);
    if (!n) {
      return R.bar({ back: true, title: 'Berita' }) + '<div class="scroll">' +
        U.empty('news', 'Berita tidak ditemukan', 'Tautan mungkin sudah berubah.', '<button class="btn" data-go="/berita">Lihat semua berita</button>') + '</div>';
    }
    var mins = readingTime(n);
    var src = U.img(n.foto);
    var hero = '<figure class="art-hero' + (src ? '' : ' art-hero-empty') + '"' +
      (src ? ' data-act="cover" data-src="' + U.attr(src) + '"' : '') + '>' +
      (src ? '<img src="' + U.attr(src) + '" alt="" onerror="this.style.display=\'none\'">'
        : '<img class="art-hero-logo" src="assets/logo.png" alt="">') +
      '<span class="art-cat">' + U.esc(n.kategori || 'Berita') + '</span>' +
      '<span class="art-hero-read">' + U.ic('clock') + mins + ' menit baca</span>' +
    '</figure>';

    var info = '';
    if (Array.isArray(n.info) && n.info.length) {
      info = '<div class="art-info">' + n.info.map(function (row) {
        var a = Array.isArray(row) ? row : [row.label, row.value];
        return '<div><span>' + U.esc(a[0] || '') + '</span><b>' + U.esc(a[1] || '') + '</b></div>';
      }).join('') + '</div>';
    }
    var extra = '';
    if (Array.isArray(n.foto_tambahan) && n.foto_tambahan.length) {
      extra = '<div class="art-photos">' + n.foto_tambahan.map(function (f) {
        return '<img src="' + U.attr(U.img(f)) + '" alt="" loading="lazy" onerror="this.remove()">';
      }).join('') + '</div>';
    }
    var tags = String(n.tag || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean);
    var tagHTML = tags.length ? '<div class="art-tags">' + tags.map(function (t) {
      return '<span class="art-tag">#' + U.esc(t) + '</span>';
    }).join('') + '</div>' : '';
    var bodySrc = String(n.isi || n.ringkasan || '');
    /* Tipografi mengikuti CMS: Sans/Serif per artikel + huruf awal besar
       hanya bila opsi artikel/global diaktifkan. */
    var fontCls = n.font_artikel === 'Sans' ? ' art-sans' : n.font_artikel === 'Serif' ? ' art-serif' : '';
    var dropOn = n.dropcap_art === true || /^(true|1|ya|yes)$/i.test(String(n.dropcap_art == null ? '' : n.dropcap_art).trim()) ||
      !!(ST.setting && ST.setting('tipografi') && ST.setting('tipografi').dropcap);
    var dropcap = dropOn ? ' dropcap' : '';
    var penulis = String(n.penulis || '').trim();
    if (!penulis || /^admin$/i.test(penulis)) penulis = 'Redaksi MWCNU Pondok Aren';
    var related = ST.news().filter(function (x) { return x.slug !== n.slug; }).slice(0, 3);

    var html = '<div class="readbar" id="readbar" aria-hidden="true"><i></i></div>' +
      '<div class="scroll" id="scroll"><article class="article">' + hero +
        '<div class="art-body">' +
          '<h1>' + U.esc(n.judul || '') + '</h1>' +
          '<div class="art-byline">' +
            '<span class="avatar">' + U.esc(U.initials(penulis)) + '</span>' +
            '<span class="grow"><b>' + U.esc(penulis) + '</b>' +
              '<small>' + U.esc(U.fmtDate(n.tanggal)) + ' · ' + mins + ' menit baca</small></span>' +
            '<button type="button" class="sharebtn" data-act="share" aria-label="Bagikan artikel">' + U.ic('share') + '</button>' +
          '</div>' +
          (n.caption ? '<p class="art-caption">' + U.esc(n.caption) + '</p>' : '') +
          info +
          '<div class="prose' + fontCls + dropcap + '">' + U.rich(bodySrc) + '</div>' +
          extra + tagHTML +
          '<div class="art-share"><b>Bagikan</b>' +
            '<div class="art-share-btns">' +
              '<button type="button" class="sharebtn wa" data-act="share-wa" aria-label="Bagikan ke WhatsApp">' + U.ic('chat') + '</button>' +
              '<button type="button" class="sharebtn" data-act="copy" aria-label="Salin tautan">' + U.ic('clipboard') + '</button>' +
              '<button type="button" class="sharebtn" data-act="share" aria-label="Bagikan">' + U.ic('share') + '</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</article>' +
      '<div class="ad-slot" data-ad-slot="artikel" aria-hidden="true"></div>' +
      (related.length ? UI.sec('Baca juga') + '<div class="art-related">' + related.map(relatedRow).join('') + '</div>' : '') +
      '<div style="height:20px"></div></div>' +
      '<button type="button" class="to-top" id="to-top" data-act="top" aria-label="Kembali ke atas">' + U.ic('chevron') + '</button>';

    return R.bar({
      back: true,
      title: 'Berita',
      actions: '<button type="button" class="iconbtn' + (window.MWC_SAVED && MWC_SAVED.has(n.slug) ? ' saved' : '') + '" id="art-save" data-act="save" aria-pressed="' + (window.MWC_SAVED && MWC_SAVED.has(n.slug) ? 'true' : 'false') + '" aria-label="Simpan untuk dibaca luring">' + U.ic('bookmark') + '</button>' +
        '<button type="button" class="iconbtn" data-act="share" aria-label="Bagikan">' + U.ic('share') + '</button>'
    }) + html;
  }

  function articleMount(el, params) {
    var n = ST.findNews(params.slug) || (window.MWC_SAVED ? MWC_SAVED.get(params.slug) : null);
    if (!n) return;
    var url = (window.MWC_APP.siteUrl || '') + '/berita/' + encodeURIComponent(n.slug || '');
    var text = [n.ringkasan || n.lead || '', url].filter(Boolean).join('\n\n');

    var saveBtn = el.querySelector('#art-save');
    function paintSave() {
      if (!saveBtn || !window.MWC_SAVED) return;
      var on = MWC_SAVED.has(n.slug);
      saveBtn.classList.toggle('saved', on);
      saveBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
      saveBtn.setAttribute('aria-label', on ? 'Hapus dari bacaan tersimpan' : 'Simpan untuk dibaca luring');
    }
    paintSave();

    function copyLink() {
      var done = function () { U.toast('Tautan artikel disalin.'); };
      if (window.navigator.clipboard) {
        window.navigator.clipboard.writeText(url).then(done, function () { U.toast('Gagal menyalin tautan.'); });
      } else {
        U.toast(url);
      }
    }

    el.addEventListener('click', function (e) {
      if (e.target.closest('[data-act="save"]')) {
        if (!window.MWC_SAVED) return;
        var on = MWC_SAVED.toggle(n);
        paintSave();
        U.toast(on === null ? 'Penyimpanan perangkat penuh. Hapus bacaan lain dulu.'
          : (on ? 'Disimpan untuk dibaca luring.' : 'Dihapus dari bacaan tersimpan.'));
        return;
      }
      if (e.target.closest('[data-act="share"]')) {
        U.share({ title: n.judul, text: n.ringkasan || n.lead || '', url: url });
        return;
      }
      if (e.target.closest('[data-act="share-wa"]')) {
        U.openExternal('https://wa.me/?text=' + encodeURIComponent((n.judul || '') + '\n\n' + text));
        return;
      }
      if (e.target.closest('[data-act="copy"]')) { copyLink(); return; }
      if (e.target.closest('[data-act="top"]')) {
        var sc = el.querySelector('#scroll');
        if (sc) sc.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      var cover = e.target.closest('[data-act="cover"]');
      if (cover) {
        U.sheet('Foto berita', '<figure class="lightbox"><img src="' + U.attr(cover.getAttribute('data-src')) + '" alt=""></figure>');
      }
    });

    var sc = el.querySelector('#scroll');
    var bar = el.querySelector('#readbar i');
    var top = el.querySelector('#to-top');
    function onScroll() {
      var max = sc.scrollHeight - sc.clientHeight;
      var pct = max > 0 ? Math.min(1, sc.scrollTop / max) : 0;
      if (bar) bar.style.width = (pct * 100).toFixed(1) + '%';
      if (top) top.classList.toggle('on', sc.scrollTop > 480);
    }
    sc.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* -------------------------------------------------------------- organisasi */
  function pengurusScreen() {
    function render() {
      var rows = ST.items('pengurus');
      if (!rows.length) {
        return R.bar({ back: true, title: 'Susunan Pengurus' }) + '<div class="scroll">' +
          U.empty('users', 'Data pengurus belum tersedia') + '</div>';
      }
      var groups = [], map = {};
      rows.forEach(function (p) {
        var g = p.bagian || 'Pengurus';
        if (!map[g]) { map[g] = []; groups.push(g); }
        map[g].push(p);
      });
      var body = groups.map(function (g) {
        return '<div class="sec-head"><h2>' + U.esc(g) + '</h2><span class="count">' + map[g].length + '</span></div>' +
          '<div class="list">' + map[g].map(function (p) {
            return '<div class="person">' + UI.avatar(p.nama) +
              '<span class="grow"><b>' + U.esc(p.nama || '') + '</b><small>' + U.esc(p.jabatan || g) + '</small></span></div>';
          }).join('') + '</div>';
      }).join('');
      return R.bar({ back: true, title: 'Susunan Pengurus', eyebrow: 'Masa khidmat 2025–2030' }) +
        '<div class="scroll" id="scroll">' + body + '<div style="height:16px"></div></div>';
    }
    R.route('/pengurus', { title: 'Susunan Pengurus', tabs: false, render: render });
  }

  function banomList() {
    function render() {
      var b = ST.items('banom');
      return R.bar({ back: true, title: 'Badan Otonom', eyebrow: 'Banom NU Pondok Aren' }) +
        '<div class="scroll" id="scroll">' +
        (b.length ? '<div class="list">' + b.map(function (x, i) {
          return '<button type="button" class="banom" data-go="/banom/' + encodeURIComponent(slugify(x.nama_lengkap || x.nama)) + '">' +
            (x.logo ? '<img class="logo" src="' + U.attr(U.img(x.logo)) + '" alt="" loading="lazy" onerror="this.remove()">' : '<span class="logo ph">' + U.ic('network') + '</span>') +
            '<span class="grow"><b>' + U.esc(x.nama_lengkap || x.nama || '') + '</b>' +
            '<small>' + U.esc([x.bidang, x.ketua ? 'Ketua: ' + x.ketua : ''].filter(Boolean).join(' · ')) + '</small></span>' +
            U.ic('chevron', 'chev') + '</button>';
        }).join('') + '</div>' : U.empty('network', 'Belum ada data badan otonom')) +
        '<div style="height:16px"></div></div>';
    }
    R.route('/banom', { title: 'Badan Otonom', tabs: false, render: render });
  }

  function banomDetail(params) {
    var b = ST.items('banom').filter(function (x) { return slugify(x.nama_lengkap || x.nama) === params.slug; })[0];
    if (!b) {
      return R.bar({ back: true, title: 'Badan Otonom' }) + '<div class="scroll">' +
        U.empty('network', 'Profil tidak ditemukan', '', '<button class="btn" data-go="/banom">Lihat semua banom</button>') + '</div>';
    }
    var html = '<div class="scroll" id="scroll"><div class="org-hero">' +
      (b.logo ? '<img src="' + U.attr(U.img(b.logo)) + '" alt="" onerror="this.remove()">' : U.ic('network')) +
      '<div><span class="kicker">' + U.esc(b.bidang || 'Badan Otonom') + '</span><h1>' + U.esc(b.nama_lengkap || b.nama || '') + '</h1>' +
      (b.ketua ? '<p>Ketua: ' + U.esc(b.ketua) + '</p>' : '') + '</div></div>' +
      (b.deskripsi ? '<div class="prose pad-x">' + U.rich(b.deskripsi) + '</div>' : '') +
      (b.kegiatan ? '<div class="sec-head"><h2>Kegiatan</h2></div><div class="prose pad-x">' + U.rich(b.kegiatan) + '</div>' : '') +
      '<div class="pad" style="margin-top:16px;display:flex;gap:8px;flex-wrap:wrap">' +
        (b.kontak ? '<button type="button" class="btn" data-act="wa">' + U.ic('chat') + 'Hubungi</button>' : '') +
        (b.tautan ? '<button type="button" class="btn out" data-act="link">' + U.ic('share') + 'Media sosial</button>' : '') +
      '</div><div style="height:20px"></div></div>';
    return R.bar({ back: true, title: b.nama || 'Badan Otonom' }) + html;
  }

  function banomMount(el, params) {
    var b = ST.items('banom').filter(function (x) { return slugify(x.nama_lengkap || x.nama) === params.slug; })[0];
    if (!b) return;
    el.addEventListener('click', function (e) {
      if (e.target.closest('[data-act="wa"]') && b.kontak) {
        U.openExternal(U.wa(b.kontak, 'Assalamualaikum, saya ingin bertanya tentang ' + (b.nama || '') + '.'));
      }
      if (e.target.closest('[data-act="link"]') && b.tautan) U.openExternal(b.tautan);
    });
  }

  function rantingScreen() {
    var q = '';
    function list() {
      var rows = ST.items('ranting').filter(function (r) {
        if (!q) return true;
        return (r.kelurahan || '').toLowerCase().indexOf(q.toLowerCase()) > -1;
      });
      if (!rows.length) return U.empty('pin', 'Kelurahan tidak ditemukan', 'Periksa ejaan atau hapus kata kunci.');
      return '<div class="list">' + rows.map(function (r) {
        return '<div class="row static"><span class="box tone-org">' + U.ic('pin') + '</span>' +
          '<span class="grow"><b>PRNU ' + U.esc(r.kelurahan || '') + '</b><small>Ketua: ' + U.esc(r.ketua || '—') + '</small></span>' +
          '<button type="button" class="btn sm out" data-act="wa" data-kel="' + U.attr(r.kelurahan || '') + '">Hubungi</button></div>';
      }).join('') + '</div>';
    }
    function render() {
      return R.bar({ back: true, title: 'Direktori Ranting', eyebrow: ST.items('ranting').length + ' PRNU se-Pondok Aren' }) +
        '<div class="scroll" id="scroll">' +
        '<label class="search">' + U.ic('search') + '<input id="rt-q" type="search" placeholder="Cari kelurahan" aria-label="Cari kelurahan"></label>' +
        '<div id="rt-list">' + list() + '</div><div style="height:16px"></div></div>';
    }
    function mount(el) {
      var scroll = el.querySelector('#scroll');
      scroll.addEventListener('input', U.debounce(function (e) {
        if (e.target.id !== 'rt-q') return;
        q = e.target.value;
        el.querySelector('#rt-list').innerHTML = list();
      }, 160));
      scroll.addEventListener('click', function (e) {
        var b = e.target.closest('[data-act="wa"]');
        if (!b) return;
        U.openExternal(U.waSekretariat('Assalamualaikum, saya ingin menghubungi PRNU ' + b.getAttribute('data-kel') + '.'));
      });
    }
    R.route('/ranting', { title: 'Direktori Ranting', tabs: false, render: render, mount: mount });
  }

  function programScreen() {
    function render() {
      var p = ST.items('program');
      return R.bar({ back: true, title: 'Program Khidmat', eyebrow: 'Bidang dan fokus kegiatan' }) +
        '<div class="scroll" id="scroll">' +
        (p.length ? '<div class="list">' + p.map(function (x, i) {
          return '<div class="program"><span class="num">' + ('0' + (i + 1)).slice(-2) + '</span>' +
            '<h3>' + U.esc(x.judul || '') + '</h3>' +
            '<div class="prose">' + U.rich(x.deskripsi || '') + '</div>' +
            (x.kegiatan ? '<ul class="pk">' + String(x.kegiatan).split('\n').filter(Boolean).map(function (k) {
              return '<li>' + U.esc(k.replace(/^[-*•]\s*/, '')) + '</li>';
            }).join('') + '</ul>' : '') +
            (x.tautan ? '<button type="button" class="btn out" data-act="prog" data-url="' + U.attr(x.tautan) + '">' + U.esc(x.tombol || 'Lihat detail') + '</button>' : '') +
            '</div>';
        }).join('') + '</div>' : U.empty('sprout', 'Program belum tersedia')) +
        '<div style="height:16px"></div></div>';
    }
    function mount(el) {
      el.addEventListener('click', function (e) {
        var b = e.target.closest('[data-act="prog"]');
        if (!b) return;
        var u = b.getAttribute('data-url');
        if (!u) return;
        if (u.charAt(0) === '#') { R.go(programRoute(u)); return; }
        U.openExternal(u);
      });
    }
    R.route('/program', { title: 'Program Khidmat', tabs: false, render: render, mount: mount });
  }

  function sambutanScreen() {
    var s = ST.setting('sambutan') || {};
    var html = '<div class="scroll" id="scroll"><div class="sam-hero">' +
      (s.foto ? '<img src="' + U.attr(U.img(s.foto)) + '" alt="" onerror="this.remove()">' : '') +
      '<div><span class="kicker">Sambutan Ketua Tanfidziyah</span><h1>' + U.esc(s.nama || 'Ketua Tanfidziyah') + '</h1>' +
      '<p>' + U.esc(s.jabatan || 'MWCNU Pondok Aren') + '</p></div></div>' +
      (s.salam1 ? '<p class="salam">' + U.esc(s.salam1) + '</p>' : '') +
      (s.salam2 ? '<p class="salam">' + U.esc(s.salam2) + '</p>' : '') +
      '<div class="prose pad-x">' + U.rich(s.isi || '') + '</div>' +
      (s.penutup ? '<p class="salam">' + U.esc(s.penutup) + '</p>' : '') +
      '<div style="height:20px"></div></div>';
    return R.bar({ back: true, title: 'Sambutan Ketua', eyebrow: 'MWCNU Pondok Aren' }) + html;
  }

  function halamanScreen(params) {
    var slug = params.slug;
    var page = ST.items('halaman').filter(function (h) { return h.slug === slug; })[0];
    if (!page) {
      return R.bar({ back: true, title: 'Halaman' }) + '<div class="scroll">' +
        U.empty('book', 'Halaman tidak ditemukan', '', '<button class="btn" data-go="/informasi">Kembali ke informasi</button>') + '</div>';
    }
    return R.bar({ back: true, title: page.judul || 'Halaman', eyebrow: 'Profil organisasi' }) +
      '<div class="scroll" id="scroll"><div class="prose pad-x page-prose">' + U.rich(page.isi || '') + '</div><div style="height:20px"></div></div>';
  }

  newsList();
  savedScreen();
  R.route('/berita/:slug', { title: 'Berita', tabs: false, render: article, mount: articleMount });
  agendaList();
  galleryScreen();
  videoScreen();
  pengurusScreen();
  banomList();
  R.route('/banom/:slug', { title: 'Badan Otonom', tabs: false, render: banomDetail, mount: banomMount });
  rantingScreen();
  programScreen();
  R.route('/sambutan', { title: 'Sambutan Ketua', tabs: false, render: sambutanScreen });
  R.route('/halaman/:slug', { title: 'Profil', tabs: false, render: halamanScreen });
  R.route('/informasi', { tab: 'informasi', title: 'Informasi', render: render, mount: mount });
})();
