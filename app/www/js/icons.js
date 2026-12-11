/* Ikon duotone MWCNU Pondok Aren — 24×24, stroke 1.7, satu file untuk semua layar.
   Lapisan isi memakai `fill="currentColor"` opacity rendah; lapisan garis memakai
   stroke `currentColor`, sehingga tema gelap cukup mengganti warna teks. */
(function (global) {
  'use strict';

  var I = {
    home:
      '<path d="M12 3.3 21 10.8V20a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-9.2z" fill="currentColor" stroke="none" opacity=".14"/>' +
      '<path d="M3 10.5 12 3l9 7.5M5.5 9.5V21h13V9.5M9.5 21v-6h5v6"/>',

    speech:
      '<path d="M4 4h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H9l-5 4V5a1 1 0 0 1 1-1z" fill="currentColor" stroke="none" opacity=".14"/>' +
      '<path d="M3 4h18v11H8.6L3 20V4zM7.5 8h9M7.5 11.5h5.5"/>',

    book:
      '<path d="M4 5h6a2 2 0 0 1 2 2v13H6a2 2 0 0 1-2-2z" fill="currentColor" stroke="none" opacity=".14"/>' +
      '<path d="M4 4h6a2 2 0 0 1 2 2v14H6a2 2 0 0 1-2-2zM20 4h-6a2 2 0 0 0-2 2v14h6a2 2 0 0 0 2-2z"/>',

    bookmark:
      '<path d="M6 3.2h12v17.6l-6-4.1-6 4.1z" fill="currentColor" stroke="none" opacity=".16"/>' +
      '<path d="M6 3.2h12v17.6l-6-4.1-6 4.1V3.2z"/>',

    compass:
      '<circle cx="12" cy="12" r="9" fill="currentColor" stroke="none" opacity=".12"/>' +
      '<circle cx="12" cy="12" r="9"/><path d="m15.4 8.6-2.1 5.2-5.2 2.1 2.1-5.2z"/>',

    users:
      '<circle cx="9" cy="8" r="3.4" fill="currentColor" stroke="none" opacity=".14"/>' +
      '<circle cx="9" cy="8" r="3.4"/><path d="M2.8 20.5v-1.2A5 5 0 0 1 7.8 14.3h2.4a5 5 0 0 1 5 5v1.2"/>' +
      '<path d="M16.8 5.1a3.4 3.4 0 0 1 0 6.4M18 14.6a5 5 0 0 1 3.2 4.7v1.2"/>',

    sitemap:
      '<rect x="9" y="3" width="6" height="4.5" rx="1" fill="currentColor" stroke="none" opacity=".14"/>' +
      '<rect x="9" y="3" width="6" height="4.5" rx="1"/><rect x="3" y="16.5" width="7" height="4.5" rx="1"/>' +
      '<rect x="14" y="16.5" width="7" height="4.5" rx="1"/><path d="M12 7.5v4M6.5 16.5v-5h11v5M12 11.5v5"/>',

    sprout:
      '<path d="M12 14C7.6 14 5 11.6 5 7.5c4.4 0 7 2.4 7 6.5z" fill="currentColor" stroke="none" opacity=".14"/>' +
      '<path d="M12 21v-7M12 14C7.6 14 5 11.6 5 7.5c4.4 0 7 2.4 7 6.5z"/>' +
      '<path d="M12 14c4.4 0 7-2.4 7-6.5-4.4 0-7 2.4-7 6.5zM8 21h8"/>',

    network:
      '<circle cx="12" cy="4.8" r="2.4"/><circle cx="5" cy="18.5" r="2.4"/><circle cx="19" cy="18.5" r="2.4"/>' +
      '<path d="M10.7 6.9 6.2 16.2M13.3 6.9l4.5 9.3M7.4 18.5h9.2"/>',

    pin:
      '<path d="M12 21.5s-7-5.7-7-11a7 7 0 0 1 14 0c0 5.3-7 11-7 11z" fill="currentColor" stroke="none" opacity=".14"/>' +
      '<path d="M12 21.5s-7-5.7-7-11a7 7 0 0 1 14 0c0 5.3-7 11-7 11z"/><circle cx="12" cy="10" r="2.6"/>',

    news:
      '<path d="M4.5 5.5h12v14h-11a1 1 0 0 1-1-1z" fill="currentColor" stroke="none" opacity=".12"/>' +
      '<path d="M4.5 5.5h12v14h-11a1 1 0 0 1-1-1zM16.5 8.5h3v10a1 1 0 0 1-1 1h-2"/>' +
      '<path d="M7.5 9h6M7.5 12h6M7.5 15h3.5"/>',

    article:
      '<path d="M7 3h6.5L18 7.5V21H7z" fill="currentColor" stroke="none" opacity=".12"/>' +
      '<path d="M7 3h6.5L18 7.5V21H7zM13.5 3v4.5H18M10 12h5M10 15.5h5M10 8.5h2"/>',

    calendar:
      '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5" fill="currentColor" stroke="none" opacity=".1"/>' +
      '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M8 3v4M16 3v4M3.5 10h17"/>' +
      '<path d="M8 13.5h.01M12 13.5h.01M16 13.5h.01M8 17h.01M12 17h.01"/>',

    gallery:
      '<rect x="3" y="4.5" width="18" height="15" rx="2.5" fill="currentColor" stroke="none" opacity=".1"/>' +
      '<rect x="3" y="4.5" width="18" height="15" rx="2.5"/><circle cx="8.6" cy="9.4" r="1.5"/>' +
      '<path d="m4.2 17.5 4.6-4.6 3.6 3.6 2.6-2.6 4.4 4.4"/>',

    play:
      '<rect x="3" y="5" width="18" height="14" rx="3" fill="currentColor" stroke="none" opacity=".1"/>' +
      '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m10 9.2 5.2 2.8-5.2 2.8z"/>',

    video:
      '<rect x="2.8" y="6" width="13" height="12" rx="2.8" fill="currentColor" stroke="none" opacity=".12"/>' +
      '<rect x="2.8" y="6" width="13" height="12" rx="2.8"/><path d="m15.8 10.6 5.4-3.2v9.2l-5.4-3.2z"/>',

    instagram:
      '<rect x="3.2" y="3.2" width="17.6" height="17.6" rx="5" fill="currentColor" stroke="none" opacity=".1"/>' +
      '<rect x="3.2" y="3.2" width="17.6" height="17.6" rx="5"/><circle cx="12" cy="12" r="4.1"/>' +
      '<path d="M17.2 6.9h.01"/>',

    star:
      '<path d="m12 3.3 2.7 5.5 6 .9-4.4 4.2 1.1 6-5.4-2.9-5.4 2.9 1.1-6L3.3 9.7l6-.9z" fill="currentColor" stroke="none" opacity=".14"/>' +
      '<path d="m12 3.3 2.7 5.5 6 .9-4.4 4.2 1.1 6-5.4-2.9-5.4 2.9 1.1-6L3.3 9.7l6-.9z"/>',

    bell:
      '<path d="M18 9.5a6 6 0 1 0-12 0c0 4.6-2 6-2 6h16s-2-1.4-2-6" fill="currentColor" stroke="none" opacity=".12"/>' +
      '<path d="M18 9.5a6 6 0 1 0-12 0c0 4.6-2 6-2 6h16s-2-1.4-2-6M10 19a2 2 0 0 0 4 0"/>',

    ambulance:
      '<path d="M3 16.5V8.5a1 1 0 0 1 1-1h8.5v9" fill="currentColor" stroke="none" opacity=".1"/>' +
      '<path d="M3 16.5V8.5a1 1 0 0 1 1-1h8.5v9M12.5 10.5h3.6l4.4 4.1v1.9h-8"/>' +
      '<path d="M6 11.5h4M8 9.5v4"/><circle cx="7" cy="18.3" r="1.9"/><circle cx="17" cy="18.3" r="1.9"/>',

    mosque:
      '<path d="M6 20.5v-6a6 6 0 0 1 12 0v6" fill="currentColor" stroke="none" opacity=".12"/>' +
      '<path d="M4 20.5h16M6 20.5v-6a6 6 0 0 1 12 0v6M12 4v2M9 20.5v-4h6v4"/>',

    mic:
      '<rect x="9" y="2.5" width="6" height="10.5" rx="3" fill="currentColor" stroke="none" opacity=".14"/>' +
      '<rect x="9" y="2.5" width="6" height="10.5" rx="3"/><path d="M6 11a6 6 0 0 0 12 0M12 17v4M9 21h6"/>',

    clipboard:
      '<path d="M9 5.5h6v3H9zM8 5.5H6v15h12v-15h-2" fill="currentColor" stroke="none" opacity=".1"/>' +
      '<path d="M9 3.5h6v3H9zM8 5H6v15.5h12V5h-2M12 11.5v5M9.5 14h5"/>',

    chat:
      '<path d="M4 4.5h16a1 1 0 0 1 1 1v9.5a1 1 0 0 1-1 1H9l-5 4V5.5a1 1 0 0 1 1-1z" fill="currentColor" stroke="none" opacity=".12"/>' +
      '<path d="M3 4h18v11.5H8.5L3 20V4z"/><path d="M7.5 10h.01M12 10h.01M16.5 10h.01"/>',

    ticket:
      '<path d="M4 7.5a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v2.7a2 2 0 0 0 0 3.6v2.7a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-2.7a2 2 0 0 0 0-3.6z" fill="currentColor" stroke="none" opacity=".1"/>' +
      '<path d="M4 7.5a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v2.7a2 2 0 0 0 0 3.6v2.7a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-2.7a2 2 0 0 0 0-3.6z"/>' +
      '<path d="M12 7.5v2M12 11.5v2M12 15.5v1"/>',

    qa:
      '<path d="M4 4h16a1 1 0 0 1 1 1v9.5a1 1 0 0 1-1 1H9l-5 4V5a1 1 0 0 1 1-1z" fill="currentColor" stroke="none" opacity=".1"/>' +
      '<path d="M3 4h18v10.5H8.5L3 19V4z"/>' +
      '<path d="M9.8 9.1a2.4 2.4 0 1 1 3.4 2.2c-.7.4-1.1.9-1.1 1.7M12 15h.01"/>',

    calculator:
      '<rect x="5" y="2.8" width="14" height="18.4" rx="2.5" fill="currentColor" stroke="none" opacity=".1"/>' +
      '<rect x="5" y="2.8" width="14" height="18.4" rx="2.5"/><rect x="8" y="5.8" width="8" height="3.2" rx="1"/>' +
      '<path d="M9 13h.01M12 13h.01M15 13h.01M9 16.8h.01M12 16.8h.01M15 16.8h.01"/>',

    wallet:
      '<path d="M4 6.5a1 1 0 0 1 1-1h13v3" fill="currentColor" stroke="none" opacity=".1"/>' +
      '<path d="M4 6.5a1 1 0 0 1 1-1h13v3M4 6.5V18a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1V9H5"/>' +
      '<circle cx="16.5" cy="13.5" r="1.2"/>',

    chart:
      '<path d="M4 20h16M7 17v-5M11.5 17V7M16 17v-7M20.5 17V5"/>',

    phone:
      '<path d="M6.2 3.5h3l1.9 4.7-2.4 1.5a11.5 11.5 0 0 0 5.6 5.6l1.5-2.4 4.7 1.9v3a2 2 0 0 1-2 2A16.3 16.3 0 0 1 4.2 5.5a2 2 0 0 1 2-2z" fill="currentColor" stroke="none" opacity=".12"/>' +
      '<path d="M6.2 3.5h3l1.9 4.7-2.4 1.5a11.5 11.5 0 0 0 5.6 5.6l1.5-2.4 4.7 1.9v3a2 2 0 0 1-2 2A16.3 16.3 0 0 1 4.2 5.5a2 2 0 0 1 2-2z"/>',

    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4.2-4.2"/>',

    userplus:
      '<circle cx="10" cy="8" r="3.6" fill="currentColor" stroke="none" opacity=".14"/>' +
      '<circle cx="10" cy="8" r="3.6"/><path d="M3 20.5v-1a5.5 5.5 0 0 1 5.5-5.5h3A5.5 5.5 0 0 1 17 19.5"/>' +
      '<path d="M19 8v6M16 11h6"/>',

    lock:
      '<rect x="4.5" y="10" width="15" height="11" rx="2.5" fill="currentColor" stroke="none" opacity=".12"/>' +
      '<rect x="4.5" y="10" width="15" height="11" rx="2.5"/><path d="M8 10V7.5a4 4 0 0 1 8 0V10M12 14.5v2"/>',

    mail:
      '<rect x="3" y="5" width="18" height="14" rx="2.5" fill="currentColor" stroke="none" opacity=".1"/>' +
      '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m4.2 7 7.8 6 7.8-6"/>',

    key:
      '<circle cx="7.5" cy="7.5" r="3.8"/><path d="m10.2 10.2 9.3 9.3M16.6 16.6l1.9-1.9M19.1 19.1l1.6-1.6"/>',

    login:
      '<path d="M14.5 3.5h4A1.5 1.5 0 0 1 20 5v14a1.5 1.5 0 0 1-1.5 1.5h-4"/>' +
      '<path d="M10 8.5 13.5 12 10 15.5M13 12H3.5"/>',

    idcard:
      '<rect x="2.5" y="5" width="19" height="14" rx="2.5" fill="currentColor" stroke="none" opacity=".1"/>' +
      '<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><circle cx="8.5" cy="11" r="2.2"/>' +
      '<path d="M5.5 16.2c.6-1.5 1.8-2.2 3-2.2s2.4.7 3 2.2M14 10.5h4.5M14 13.5h4.5"/>',

    camera:
      '<path d="M4 8.5h3l1.4-2h7.2l1.4 2h3a1 1 0 0 1 1 1V19a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9.5a1 1 0 0 1 1-1z" fill="currentColor" stroke="none" opacity=".1"/>' +
      '<path d="M4 8.5h3l1.4-2h7.2l1.4 2h3a1 1 0 0 1 1 1V19a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9.5a1 1 0 0 1 1-1z"/>' +
      '<circle cx="12" cy="13.8" r="3.2"/>',

    shieldcheck:
      '<path d="M12 2.8 20 6v6.1c0 5-3.4 7.8-8 9.1-4.6-1.3-8-4.1-8-9.1V6z" fill="currentColor" stroke="none" opacity=".12"/>' +
      '<path d="M12 2.8 20 6v6.1c0 5-3.4 7.8-8 9.1-4.6-1.3-8-4.1-8-9.1V6z"/>' +
      '<path d="m8.7 12 2.3 2.3 4.3-4.6"/>',

    cards:
      '<rect x="4" y="8" width="13" height="10" rx="2" fill="currentColor" stroke="none" opacity=".1"/>' +
      '<rect x="4" y="8" width="13" height="10" rx="2"/><path d="M7 8V6a1 1 0 0 1 1-1h11a1 1 0 0 1 1 1v11"/>',

    filedown:
      '<path d="M6.5 3h7L18 7.5V21H6.5z" fill="currentColor" stroke="none" opacity=".1"/>' +
      '<path d="M6.5 3h7L18 7.5V21H6.5zM13.5 3v4.5H18"/>' +
      '<path d="M12.2 11v6m0 0-2.4-2.4M12.2 17l2.4-2.4"/>',

    qr:
      '<rect x="3.5" y="3.5" width="6" height="6" rx="1"/><rect x="14.5" y="3.5" width="6" height="6" rx="1"/>' +
      '<rect x="3.5" y="14.5" width="6" height="6" rx="1"/>' +
      '<path d="M6.5 6.5h.01M17.5 6.5h.01M6.5 17.5h.01"/>' +
      '<path d="M14 14h2.5v2.5H14zM18 14h2v2h-2zM14 18h2v2h-2zM18 18h2v2h-2z"/>',

    badge:
      '<path d="M12 2.6l2.3 2 3-.4 1 2.9 2.7 1.4-.9 2.9.9 2.9-2.7 1.4-1 2.9-3-.4-2.3 2-2.3-2-3 .4-1-2.9-2.7-1.4.9-2.9-.9-2.9 2.7-1.4 1-2.9 3 .4z" fill="currentColor" stroke="none" opacity=".12"/>' +
      '<path d="M12 2.6l2.3 2 3-.4 1 2.9 2.7 1.4-.9 2.9.9 2.9-2.7 1.4-1 2.9-3-.4-2.3 2-2.3-2-3 .4-1-2.9-2.7-1.4.9-2.9-.9-2.9 2.7-1.4 1-2.9 3 .4z"/>' +
      '<path d="m8.8 12.1 2.2 2.2 4.3-4.5"/>',

    shieldlock:
      '<path d="M12 2.8 20 6v6.1c0 5-3.4 7.8-8 9.1-4.6-1.3-8-4.1-8-9.1V6z" fill="currentColor" stroke="none" opacity=".1"/>' +
      '<path d="M12 2.8 20 6v6.1c0 5-3.4 7.8-8 9.1-4.6-1.3-8-4.1-8-9.1V6z"/>' +
      '<rect x="9.2" y="11" width="5.6" height="4.6" rx="1"/><path d="M10.6 11V9.8a1.4 1.4 0 0 1 2.8 0V11"/>',

    bento:
      '<rect x="3.5" y="3.5" width="7" height="7" rx="1.6" fill="currentColor" stroke="none" opacity=".14"/>' +
      '<rect x="3.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="3.5" width="7" height="4.5" rx="1.6"/>' +
      '<rect x="3.5" y="13.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="10.5" width="7" height="10" rx="1.6"/>',

    sun:
      '<circle cx="12" cy="12" r="4.2" fill="currentColor" stroke="none" opacity=".14"/>' +
      '<circle cx="12" cy="12" r="4.2"/>' +
      '<path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.1 5.1l1.5 1.5M17.4 17.4l1.5 1.5M18.9 5.1l-1.5 1.5M6.6 17.4l-1.5 1.5"/>',

    gear:
      '<circle cx="12" cy="12" r="3.2"/>' +
      '<path d="M12 2.6v2.6M12 18.8v2.6M2.6 12h2.6M18.8 12h2.6M5.4 5.4l1.8 1.8M16.8 16.8l1.8 1.8M18.6 5.4l-1.8 1.8M7.2 16.8l-1.8 1.8"/>',

    /* Ikon antarmuka */
    chevron: '<path d="m9.5 5.5 6.5 6.5-6.5 6.5"/>',
    arrowleft: '<path d="M19 12H5m0 0 6-6m-6 6 6 6"/>',
    share:
      '<path d="M12 15.5V3.5m0 0L8.5 7M12 3.5 15.5 7"/>' +
      '<path d="M5 12.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-7.5"/>',
    download:
      '<path d="M12 3.5v11m0 0-4-4M12 14.5l4-4"/><path d="M5 19.5h14"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    x: '<path d="m6 6 12 12M18 6 6 18"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    filter: '<path d="M3.5 6h17M6.5 12h11M10 18h4"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',

    /* Ikon linimasa jamaah */
    heart:
      '<path d="M12 20.5S3.6 15.2 3.6 9.1A4.5 4.5 0 0 1 12 6.5a4.5 4.5 0 0 1 8.4 2.6c0 6.1-8.4 11.4-8.4 11.4z" fill="currentColor" stroke="none" opacity=".12"/>' +
      '<path d="M12 20.5S3.6 15.2 3.6 9.1A4.5 4.5 0 0 1 12 6.5a4.5 4.5 0 0 1 8.4 2.6c0 6.1-8.4 11.4-8.4 11.4z"/>',
    send: '<path d="M21 3.5 10.2 14.3M21 3.5l-7 17-3.8-6.2L4 10.5z"/>',
    dots: '<circle cx="5" cy="12" r="1.5" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.5" fill="currentColor" stroke="none"/>',
    edit: '<path d="M4.5 19.5h4l10-10a2.83 2.83 0 0 0-4-4l-10 10z"/><path d="M13.5 6.5l4 4"/>',
    trash: '<path d="M4 7h16M9 7V5h6v2M6.5 7l.8 13h9.4l.8-13M10 11v5M14 11v5"/>'
  };

  function icon(name, cls) {
    var body = I[name];
    if (!body) return '';
    return (
      '<svg class="ic' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
      'stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
      body +
      '</svg>'
    );
  }

  global.MWCICON = icon;
  global.MWCICON_NAMES = Object.keys(I);
})(window);
