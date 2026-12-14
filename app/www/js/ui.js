/* Komponen tampilan yang dipakai lebih dari satu layar. */
(function (global) {
  'use strict';

  function tile(icon, label, tone, path, extra) {
    return '<button type="button" class="tile tone-' + (tone || 'org') + '" data-go="' + U.attr(path) + '">' +
      '<span class="box">' + U.ic3d(icon) + '</span><span>' + U.esc(label) + '</span>' +
      (extra || '') + '</button>';
  }

  function row(o) {
    o = o || {};
    return '<button type="button" class="row" data-go="' + U.attr(o.path || '') + '">' +
      '<span class="box tone-' + (o.tone || 'org') + '">' + U.ic(o.icon || 'news') + '</span>' +
      '<span class="grow"><b>' + U.esc(o.title || '') + '</b>' +
        (o.sub ? '<small>' + U.esc(o.sub) + '</small>' : '') + '</span>' +
      (o.right || U.ic('chevron', 'chev')) + '</button>';
  }

  function sec(title, linkText, linkPath) {
    return '<div class="sec-head"><h2>' + U.esc(title) + '</h2>' +
      (linkText ? '<button type="button" class="link" data-go="' + U.attr(linkPath || '') + '">' + U.esc(linkText) + '</button>' : '') +
      '</div>';
  }

  function chip(text, on, data) {
    return '<button type="button" class="fchip" ' + data + ' aria-pressed="' + !!on + '">' + U.esc(text) + '</button>';
  }

  function thumb(src, cls) {
    var s = U.img(src);
    return '<span class="thumb ' + (cls || '') + '">' +
      (s ? '<img src="' + U.attr(s) + '" alt="" loading="lazy" decoding="async" onerror="this.remove()">' : '') +
      '</span>';
  }

  /* "Admin" bukan nama penulis; tampilkan kredit redaksi di kartu berita. */
  function credit(n) {
    var p = String((n && n.penulis) || '').trim();
    return (!p || /^admin$/i.test(p)) ? 'Redaksi MWCNU Pondok Aren' : p;
  }

  function news(n, opts) {
    opts = opts || {};
    var kicker = n.kategori || (n.tag ? String(n.tag).split(',')[0] : 'Berita');
    return '<button type="button" class="news" data-go="/berita/' + encodeURIComponent(n.slug || '') + '">' +
      thumb(n.foto) +
      '<span class="grow"><span class="kicker">' + U.esc(kicker) + '</span>' +
      '<b>' + U.esc(n.judul || '') + '</b>' +
      '<small>' + U.esc(opts.meta || (U.fmtShort(n.tanggal) + ' · ' + credit(n))) + '</small></span></button>';
  }

  function featured(n) {
    return '<button type="button" class="featured" data-go="/berita/' + encodeURIComponent(n.slug || '') + '">' +
      '<span class="cover">' + (n.foto ? '<img src="' + U.attr(U.img(n.foto)) + '" alt="" loading="lazy" onerror="this.remove()">' : '') + '</span>' +
      '<span class="body"><span class="kicker">' + U.esc(n.kategori || 'Berita pilihan') + '</span>' +
      '<b>' + U.esc(n.judul || '') + '</b>' +
      '<small>' + U.esc(U.fmtDate(n.tanggal) + ' · ' + credit(n)) + '</small></span></button>';
  }

  function agenda(a, opts) {
    var d = U.dayMonth(a.tanggal);
    var inner = '<span class="date"><b>' + d.d + '</b><small>' + d.m + '</small></span>' +
      '<span class="grow"><b>' + U.esc(a.judul || '') + '</b>' +
      '<small>' + U.esc([U.dayName(a.tanggal), a.lokasi].filter(Boolean).join(' · ')) + '</small></span>' +
      U.ic('chevron', 'chev');
    if (opts && opts.path) {
      return '<button type="button" class="agenda" data-go="' + U.attr(opts.path) + '">' + inner + '</button>';
    }
    var payload = {
      judul: a.judul || '', tanggal: a.tanggal || '', waktu: a.waktu || '',
      lokasi: a.lokasi || '', kategori: a.kategori || '',
      ringkasan: a.ringkasan || a.deskripsi || ''
    };
    return '<button type="button" class="agenda" data-agenda="' + U.attr(JSON.stringify(payload)) + '">' + inner + '</button>';
  }

  function avatar(name, cls, photo) {
    var src = U.img(photo);
    return '<span class="avatar ' + (cls || '') + '">' + U.esc(U.initials(name)) +
      (src ? '<img src="' + U.attr(src) + '" alt="" loading="lazy" decoding="async" onerror="this.remove()">' : '') +
      '</span>';
  }

  function note(html) { return '<div class="note">' + html + '</div>'; }

  function stats(list) {
    return '<div class="statrow">' + list.map(function (s) {
      return '<div class="stat' + (s.tone ? ' ' + s.tone : '') + '"><b>' + U.esc(s.value) + '</b><small>' + U.esc(s.label) + '</small></div>';
    }).join('') + '</div>';
  }

  global.UI = { tile: tile, row: row, sec: sec, chip: chip, thumb: thumb, news: news, featured: featured, agenda: agenda, avatar: avatar, note: note, stats: stats };
})(window);
