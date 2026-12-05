/* Ikon 3D MWCNU Pondok Aren — 64×64, gradasi hijau-emas, bayangan lembut.
   Dipakai khusus ubin menu besar; ikon garis 24×24 tetap dipakai untuk baris
   dan tombol agar tetap tajam di ukuran kecil. */
(function (global) {
  'use strict';

  var DEFS =
    '<svg id="i3d-defs" width="0" height="0" style="position:absolute;overflow:hidden" aria-hidden="true" focusable="false">' +
      '<defs>' +
        '<linearGradient id="i3d-green" x1=".18" y1="0" x2=".82" y2="1">' +
          '<stop offset="0" stop-color="#71C79A"/>' +
          '<stop offset=".46" stop-color="#22825A"/>' +
          '<stop offset="1" stop-color="#083826"/>' +
        '</linearGradient>' +
        '<linearGradient id="i3d-green2" x1=".2" y1="0" x2=".8" y2="1">' +
          '<stop offset="0" stop-color="#2F9567"/>' +
          '<stop offset=".5" stop-color="#0D5138"/>' +
          '<stop offset="1" stop-color="#052018"/>' +
        '</linearGradient>' +
        '<linearGradient id="i3d-gold" x1=".18" y1="0" x2=".82" y2="1">' +
          '<stop offset="0" stop-color="#FDE9AE"/>' +
          '<stop offset=".45" stop-color="#E3B84C"/>' +
          '<stop offset="1" stop-color="#9C6F0D"/>' +
        '</linearGradient>' +
        '<linearGradient id="i3d-teal" x1=".18" y1="0" x2=".82" y2="1">' +
          '<stop offset="0" stop-color="#86E0CF"/>' +
          '<stop offset=".46" stop-color="#169380"/>' +
          '<stop offset="1" stop-color="#065548"/>' +
        '</linearGradient>' +
        '<linearGradient id="i3d-paper" x1=".22" y1="0" x2=".78" y2="1">' +
          '<stop offset="0" stop-color="#FFFFFF"/>' +
          '<stop offset=".55" stop-color="#F2F9F4"/>' +
          '<stop offset="1" stop-color="#D9EADF"/>' +
        '</linearGradient>' +
        '<linearGradient id="i3d-shine" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0" stop-color="#FFFFFF" stop-opacity=".55"/>' +
          '<stop offset=".52" stop-color="#FFFFFF" stop-opacity="0"/>' +
        '</linearGradient>' +
        '<filter id="i3d-drop" x="-25%" y="-25%" width="150%" height="160%">' +
          '<feDropShadow dx="0" dy="1.6" stdDeviation="1" flood-color="#062A1D" flood-opacity=".22"/>' +
        '</filter>' +
      '</defs>' +
    '</svg>';

  function ensureDefs() {
    if (global.document.getElementById('i3d-defs')) return;
    var holder = global.document.createElement('div');
    holder.innerHTML = DEFS;
    var node = holder.firstChild;
    global.document.body.appendChild(node);
  }

  var I = {
    /* ------------------------------------------------------ keanggotaan */
    idcard:
      '<g filter="url(#i3d-drop)" transform="rotate(-7 32 34)">' +
        '<rect x="5.5" y="18" width="53" height="32" rx="7" fill="url(#i3d-green)"/>' +
        '<rect x="5.5" y="40" width="53" height="10" rx="7" fill="url(#i3d-green2)" opacity=".5"/>' +
        '<rect x="11.5" y="25" width="9.5" height="7.5" rx="2" fill="url(#i3d-gold)"/>' +
        '<path d="M14.7 25v7.5M18 25v7.5M11.5 28.7h9.5" stroke="#8A6400" stroke-opacity=".5" stroke-width=".8"/>' +
        '<rect x="42" y="23.5" width="11.5" height="11.5" rx="2.2" fill="#FFFFFF"/>' +
        '<g fill="#0B3D2A">' +
          '<rect x="43.8" y="25.3" width="3.1" height="3.1" rx=".6"/>' +
          '<rect x="48.6" y="25.3" width="3.1" height="3.1" rx=".6"/>' +
          '<rect x="43.8" y="30.2" width="3.1" height="3.1" rx=".6"/>' +
          '<rect x="48.6" y="30.2" width="1.6" height="1.6" rx=".3"/>' +
        '</g>' +
        '<rect x="11.5" y="37" width="19" height="2.6" rx="1.3" fill="#EAF6EF" opacity=".92"/>' +
        '<rect x="11.5" y="41.3" width="12" height="2.1" rx="1.05" fill="#CFE6D9" opacity=".72"/>' +
        '<path d="M5.5 25a7 7 0 0 1 7-7h39a7 7 0 0 1 7 7v3h-53z" fill="url(#i3d-shine)"/>' +
        '<rect x="6.1" y="18.6" width="51.8" height="30.8" rx="6.4" fill="none" stroke="#fff" stroke-opacity=".26" stroke-width="1.1"/>' +
      '</g>',

    userplus:
      '<g filter="url(#i3d-drop)">' +
        '<circle cx="26" cy="22" r="10" fill="url(#i3d-green)"/>' +
        '<path d="M9 51c0-9 7.6-16 17-16s17 7 17 16z" fill="url(#i3d-green)"/>' +
        '<circle cx="47" cy="22" r="11" fill="url(#i3d-gold)"/>' +
        '<path d="M47 16.5v11M41.5 22h11" stroke="#5E4300" stroke-width="2.6" stroke-linecap="round"/>' +
        '<path d="M20 21c.7-5.5 4.6-9.4 9.6-10.2" stroke="#fff" stroke-opacity=".4" stroke-width="2.2" stroke-linecap="round" fill="none"/>' +
        '<circle cx="47" cy="22" r="11" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width="1.1"/>' +
      '</g>',

    shieldlock:
      '<g filter="url(#i3d-drop)">' +
        '<path d="M32 7 53 14v13c0 13.4-8.9 24.6-21 29-12.1-4.4-21-15.6-21-29V14z" fill="url(#i3d-green)"/>' +
        '<path d="M32 7 53 14v13c0 13.4-8.9 24.6-21 29z" fill="url(#i3d-green2)" opacity=".45"/>' +
        '<rect x="24" y="29" width="16" height="13" rx="3" fill="url(#i3d-gold)"/>' +
        '<path d="M27.5 29v-3.5a4.5 4.5 0 0 1 9 0V29" stroke="#F7E2A4" stroke-width="2.4" fill="none"/>' +
        '<circle cx="32" cy="35" r="2" fill="#6B4C00"/>' +
        '<path d="M32 36.5v2.5" stroke="#6B4C00" stroke-width="1.6" stroke-linecap="round"/>' +
        '<path d="M17 20.5 32 15v8" stroke="#fff" stroke-opacity=".3" stroke-width="2" stroke-linecap="round" fill="none"/>' +
      '</g>',

    bell:
      '<g filter="url(#i3d-drop)">' +
        '<circle cx="32" cy="9" r="3.4" fill="url(#i3d-gold)"/>' +
        '<path d="M32 12c-8.4 0-15 6.6-15 15v12.5l-4.5 5.5h39L47 39.5V27c0-8.4-6.6-15-15-15z" fill="url(#i3d-green)"/>' +
        '<path d="M25.5 46a6.5 6.5 0 0 0 13 0z" fill="url(#i3d-gold)"/>' +
        '<path d="M18.5 40.5h27" stroke="#fff" stroke-opacity=".22" stroke-width="1.4" stroke-linecap="round"/>' +
        '<path d="M32 12c-4.2 0-8 1.7-10.7 4.5" stroke="#fff" stroke-opacity=".35" stroke-width="2" stroke-linecap="round" fill="none"/>' +
      '</g>',

    qr:
      '<g filter="url(#i3d-drop)">' +
        '<rect x="8" y="8" width="48" height="48" rx="10" fill="url(#i3d-paper)"/>' +
        '<rect x="8" y="8" width="48" height="48" rx="10" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.2"/>' +
        '<g fill="url(#i3d-green)">' +
          '<rect x="14" y="14" width="14" height="14" rx="3"/>' +
          '<rect x="36" y="14" width="14" height="14" rx="3"/>' +
          '<rect x="14" y="36" width="14" height="14" rx="3"/>' +
        '</g>' +
        '<g fill="#FFFFFF">' +
          '<rect x="18" y="18" width="6" height="6" rx="1.4"/>' +
          '<rect x="40" y="18" width="6" height="6" rx="1.4"/>' +
          '<rect x="18" y="40" width="6" height="6" rx="1.4"/>' +
        '</g>' +
        '<g fill="url(#i3d-green2)">' +
          '<rect x="36" y="36" width="5" height="5" rx="1.2"/>' +
          '<rect x="45" y="45" width="5" height="5" rx="1.2"/>' +
          '<rect x="36" y="45" width="5" height="5" rx="1.2"/>' +
          '<rect x="45" y="36" width="5" height="5" rx="1.2"/>' +
        '</g>' +
      '</g>',

    /* --------------------------------------------------------- layanan */
    ambulance:
      '<g filter="url(#i3d-drop)">' +
        '<rect x="7" y="24" width="42" height="19" rx="6" fill="url(#i3d-green)"/>' +
        '<path d="M49 31h3.6a4 4 0 0 1 3.2 1.6L59 37v1a4 4 0 0 1-4 4h-6z" fill="url(#i3d-green2)"/>' +
        '<rect x="11" y="27.5" width="34" height="6.5" rx="3.2" fill="#EAF6EF" opacity=".92"/>' +
        '<rect x="13" y="29" width="8" height="5.5" rx="2" fill="#0B4A36"/>' +
        '<rect x="24" y="29" width="7" height="5.5" rx="2" fill="#0B4A36"/>' +
        '<rect x="38" y="28.5" width="4" height="11" rx="1.2" fill="#FFFFFF"/>' +
        '<rect x="34.5" y="32" width="11" height="4" rx="1.2" fill="#FFFFFF"/>' +
        '<rect x="22" y="20.5" width="8" height="4.2" rx="1.9" fill="url(#i3d-gold)"/>' +
        '<circle cx="18" cy="44" r="5.4" fill="#123A2C"/>' +
        '<circle cx="18" cy="44" r="2.1" fill="#A9C4B7"/>' +
        '<circle cx="45" cy="44" r="5.4" fill="#123A2C"/>' +
        '<circle cx="45" cy="44" r="2.1" fill="#A9C4B7"/>' +
        '<rect x="55" y="36.5" width="2.6" height="3.4" rx="1.2" fill="#F7D77A"/>' +
        '<path d="M7 29.5a5.5 5.5 0 0 1 5.5-5.5h31a5.5 5.5 0 0 1 5.5 5.5V31H7z" fill="url(#i3d-shine)"/>' +
      '</g>',

    chat:
      '<g filter="url(#i3d-drop)">' +
        '<path d="M14 12h36a8 8 0 0 1 8 8v15a8 8 0 0 1-8 8H33l-9 7v-7H14a8 8 0 0 1-8-8V20a8 8 0 0 1 8-8z" fill="url(#i3d-green)"/>' +
        '<path d="M14 12h36a8 8 0 0 1 8 8v3H6v-3a8 8 0 0 1 8-8z" fill="url(#i3d-shine)"/>' +
        '<circle cx="23" cy="28.5" r="3.1" fill="#FFFFFF"/>' +
        '<circle cx="32" cy="28.5" r="3.1" fill="#FFFFFF"/>' +
        '<circle cx="41" cy="28.5" r="3.1" fill="#FFFFFF"/>' +
        '<path d="M14 12h36a8 8 0 0 1 8 8v15a8 8 0 0 1-8 8H33l-9 7v-7H14a8 8 0 0 1-8-8V20a8 8 0 0 1 8-8z" fill="none" stroke="#fff" stroke-opacity=".24" stroke-width="1.2"/>' +
      '</g>',

    wallet:
      '<g filter="url(#i3d-drop)">' +
        '<circle cx="19" cy="20" r="6.6" fill="url(#i3d-gold)"/>' +
        '<circle cx="19" cy="20" r="4.2" fill="none" stroke="#8A6400" stroke-opacity=".45" stroke-width="1.2"/>' +
        '<circle cx="29" cy="17.5" r="5" fill="url(#i3d-gold)"/>' +
        '<circle cx="29" cy="17.5" r="3" fill="none" stroke="#8A6400" stroke-opacity=".4" stroke-width="1"/>' +
        '<rect x="9" y="21" width="46" height="30" rx="8" fill="url(#i3d-green)"/>' +
        '<path d="M9 29a8 8 0 0 1 8-8h38a8 8 0 0 1 8 8v2H9z" fill="url(#i3d-green2)" opacity=".62"/>' +
        '<rect x="43" y="30.5" width="12" height="10" rx="3" fill="url(#i3d-gold)"/>' +
        '<circle cx="49" cy="35.5" r="1.9" fill="#7C5A08" opacity=".7"/>' +
        '<path d="M9 29a8 8 0 0 1 8-8h38a8 8 0 0 1 8 8v2H9z" fill="url(#i3d-shine)" opacity=".6"/>' +
        '<rect x="9.6" y="21.6" width="44.8" height="28.8" rx="7.4" fill="none" stroke="#fff" stroke-opacity=".24" stroke-width="1.2"/>' +
      '</g>',

    /* ------------------------------------------------------ informasi */
    calendar:
      '<g filter="url(#i3d-drop)">' +
        '<rect x="9" y="15" width="46" height="38" rx="8" fill="url(#i3d-paper)"/>' +
        '<path d="M9 23a8 8 0 0 1 8-8h30a8 8 0 0 1 8 8v3H9z" fill="url(#i3d-green)"/>' +
        '<rect x="19" y="10" width="4.6" height="11" rx="2.3" fill="url(#i3d-gold)"/>' +
        '<rect x="40.4" y="10" width="4.6" height="11" rx="2.3" fill="url(#i3d-gold)"/>' +
        '<g fill="#0B3D2A" opacity=".72">' +
          '<rect x="17" y="31" width="6" height="5" rx="1.6"/>' +
          '<rect x="27" y="31" width="6" height="5" rx="1.6"/>' +
          '<rect x="37" y="31" width="6" height="5" rx="1.6"/>' +
          '<rect x="17" y="40" width="6" height="5" rx="1.6"/>' +
          '<rect x="27" y="40" width="6" height="5" rx="1.6"/>' +
        '</g>' +
        '<rect x="37" y="40" width="6" height="5" rx="1.6" fill="url(#i3d-gold)"/>' +
        '<path d="M9 23a8 8 0 0 1 8-8h30a8 8 0 0 1 8 8v2H9z" fill="url(#i3d-shine)" opacity=".55"/>' +
        '<rect x="9.6" y="15.6" width="44.8" height="36.8" rx="7.4" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="1.2"/>' +
      '</g>',

    news:
      '<g filter="url(#i3d-drop)">' +
        '<rect x="13" y="17" width="38" height="34" rx="4" fill="#C9DFD2" transform="rotate(4 32 34)"/>' +
        '<rect x="9" y="16" width="40" height="36" rx="4.5" fill="url(#i3d-paper)"/>' +
        '<rect x="9" y="16" width="40" height="36" rx="4.5" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1"/>' +
        '<rect x="13" y="20" width="32" height="5.5" rx="2" fill="url(#i3d-green)"/>' +
        '<rect x="13" y="29" width="16" height="11" rx="2.4" fill="url(#i3d-teal)"/>' +
        '<path d="M15.5 36.5l3.6-3 3.2 2.2 2.4-1.6 3.3 2.4" stroke="#fff" stroke-opacity=".55" stroke-width="1.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<g fill="#8FAEA0">' +
          '<rect x="32" y="29" width="13" height="2.4" rx="1.2"/>' +
          '<rect x="32" y="33" width="13" height="2.4" rx="1.2"/>' +
          '<rect x="32" y="37" width="9" height="2.4" rx="1.2"/>' +
        '</g>' +
        '<g fill="#B9CFC3">' +
          '<rect x="13" y="44" width="32" height="2.2" rx="1.1"/>' +
          '<rect x="13" y="47.5" width="24" height="2.2" rx="1.1"/>' +
        '</g>' +
      '</g>',

    gallery:
      '<g filter="url(#i3d-drop)">' +
        '<rect x="18" y="9" width="38" height="28" rx="4" fill="url(#i3d-teal)" transform="rotate(7 37 23)"/>' +
        '<rect x="8" y="22" width="42" height="30" rx="5" fill="url(#i3d-paper)"/>' +
        '<rect x="8" y="22" width="42" height="30" rx="5" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1"/>' +
        '<path d="M12 48l11-13 8 8 6-6 9 11z" fill="url(#i3d-green)"/>' +
        '<circle cx="40" cy="31" r="4" fill="url(#i3d-gold)"/>' +
        '<path d="M12 26a4 4 0 0 1 4-4h34" stroke="#fff" stroke-opacity=".4" stroke-width="1.4" fill="none"/>' +
      '</g>',

    play:
      '<g filter="url(#i3d-drop)">' +
        '<rect x="6" y="12" width="52" height="40" rx="9" fill="url(#i3d-green)"/>' +
        '<path d="M6 21a9 9 0 0 1 9-9h34a9 9 0 0 1 9 9v3H6z" fill="url(#i3d-shine)"/>' +
        '<circle cx="32" cy="33" r="12.5" fill="url(#i3d-gold)"/>' +
        '<path d="M28.5 26.5l11 6.5-11 6.5z" fill="#FFFFFF"/>' +
        '<rect x="6.7" y="12.7" width="50.6" height="38.6" rx="8.3" fill="none" stroke="#fff" stroke-opacity=".24" stroke-width="1.2"/>' +
      '</g>',

    speech:
      '<g filter="url(#i3d-drop)">' +
        '<path d="M13 24l9-9h20l9 9v6H13z" fill="url(#i3d-green)"/>' +
        '<rect x="17" y="29" width="30" height="21" rx="3" fill="url(#i3d-green2)"/>' +
        '<rect x="22" y="34" width="20" height="3" rx="1.5" fill="#fff" opacity=".38"/>' +
        '<rect x="22" y="40" width="13" height="3" rx="1.5" fill="#fff" opacity=".24"/>' +
        '<rect x="13" y="50" width="38" height="5" rx="2.5" fill="url(#i3d-gold)"/>' +
        '<circle cx="48" cy="22" r="4.2" fill="url(#i3d-gold)"/>' +
        '<rect x="46" y="25" width="4" height="11" rx="2" fill="url(#i3d-gold)"/>' +
        '<path d="M13 30h38" stroke="#fff" stroke-opacity=".22" stroke-width="1.2"/>' +
      '</g>',

    book:
      '<g filter="url(#i3d-drop)">' +
        '<rect x="11" y="12" width="42" height="40" rx="4.5" fill="url(#i3d-green)"/>' +
        '<rect x="16" y="16" width="33" height="32" rx="2" fill="url(#i3d-paper)"/>' +
        '<path d="M11 12h7v40h-7z" fill="url(#i3d-green2)"/>' +
        '<path d="M18 22h14M18 27h14M18 32h11M18 37h14M18 42h9" stroke="#9FBBAD" stroke-width="1.6" stroke-linecap="round"/>' +
        '<path d="M39 12h4v18h-4z" fill="url(#i3d-gold)"/>' +
        '<path d="M41 30l-2-3-2 3" fill="url(#i3d-gold)"/>' +
        '<path d="M11 16a4 4 0 0 1 4-4h3" stroke="#fff" stroke-opacity=".32" stroke-width="1.6" fill="none" stroke-linecap="round"/>' +
      '</g>',

    compass:
      '<g filter="url(#i3d-drop)">' +
        '<circle cx="32" cy="32" r="22" fill="url(#i3d-gold)"/>' +
        '<circle cx="32" cy="32" r="17" fill="#F7FBF8"/>' +
        '<circle cx="32" cy="32" r="14" fill="url(#i3d-paper)"/>' +
        '<path d="M32 18l4 14 14 4-14 4-4 14-4-14-14-4 14-4z" fill="url(#i3d-green)" opacity=".92"/>' +
        '<circle cx="32" cy="32" r="3" fill="url(#i3d-gold)"/>' +
        '<path d="M18 26a17 17 0 0 1 11-10" stroke="#fff" stroke-opacity=".55" stroke-width="2.4" stroke-linecap="round" fill="none"/>' +
      '</g>',

    users:
      '<g filter="url(#i3d-drop)">' +
        '<circle cx="18" cy="27" r="6.2" fill="url(#i3d-teal)"/>' +
        '<path d="M7 49c0-6.1 4.9-11 11-11s11 4.9 11 11z" fill="url(#i3d-teal)"/>' +
        '<circle cx="46" cy="27" r="6.2" fill="url(#i3d-gold)"/>' +
        '<path d="M35 49c0-6.1 4.9-11 11-11s11 4.9 11 11z" fill="url(#i3d-gold)"/>' +
        '<circle cx="32" cy="22" r="9" fill="url(#i3d-green)"/>' +
        '<path d="M15 50c0-9.4 7.6-17 17-17s17 7.6 17 17z" fill="url(#i3d-green)"/>' +
        '<path d="M26 18.5c1-4.6 4.6-7.7 9-8" stroke="#fff" stroke-opacity=".38" stroke-width="2" stroke-linecap="round" fill="none"/>' +
      '</g>',

    mosque:
      '<g filter="url(#i3d-drop)">' +
        '<rect x="8" y="26" width="6" height="26" rx="3" fill="url(#i3d-green2)"/>' +
        '<rect x="50" y="26" width="6" height="26" rx="3" fill="url(#i3d-green2)"/>' +
        '<circle cx="11" cy="24" r="3.4" fill="url(#i3d-gold)"/>' +
        '<circle cx="53" cy="24" r="3.4" fill="url(#i3d-gold)"/>' +
        '<path d="M16 41c0-8.8 7.2-16 16-16s16 7.2 16 16z" fill="url(#i3d-green)"/>' +
        '<rect x="14" y="39" width="36" height="14" rx="3" fill="url(#i3d-green)"/>' +
        '<rect x="12" y="50" width="40" height="4.5" rx="2.2" fill="url(#i3d-green2)"/>' +
        '<path d="M27.5 53v-6.5a4.5 4.5 0 0 1 9 0V53z" fill="#F7E7B8"/>' +
        '<rect x="19" y="43" width="4" height="5" rx="1.4" fill="#BFE3CE" opacity=".82"/>' +
        '<rect x="41" y="43" width="4" height="5" rx="1.4" fill="#BFE3CE" opacity=".82"/>' +
        '<path d="M32 9a7.4 7.4 0 1 0 5.6 12.2A6.2 6.2 0 1 1 32 9z" fill="url(#i3d-gold)"/>' +
        '<path d="M19 39c1.4-6.6 6.4-11.8 13-13.4" stroke="#fff" stroke-opacity=".34" stroke-width="2" stroke-linecap="round" fill="none"/>' +
      '</g>',

    pin:
      '<g filter="url(#i3d-drop)">' +
        '<path d="M32 8c-9.4 0-17 7.6-17 17 0 12.6 17 31 17 31s17-18.4 17-31c0-9.4-7.6-17-17-17z" fill="url(#i3d-green)"/>' +
        '<circle cx="32" cy="25" r="8.6" fill="#F4FBF6"/>' +
        '<circle cx="32" cy="25" r="4.1" fill="url(#i3d-gold)"/>' +
        '<path d="M20 24c.6-5.4 4.6-9.8 10-11" stroke="#fff" stroke-opacity=".4" stroke-width="2.2" stroke-linecap="round" fill="none"/>' +
      '</g>',

    sitemap:
      '<g filter="url(#i3d-drop)">' +
        '<path d="M32 20v10M16 42V30h32v12" stroke="url(#i3d-green2)" stroke-width="3" stroke-linecap="round" fill="none"/>' +
        '<rect x="24" y="8" width="16" height="12" rx="3.5" fill="url(#i3d-gold)"/>' +
        '<rect x="8" y="42" width="16" height="12" rx="3.5" fill="url(#i3d-green)"/>' +
        '<rect x="40" y="42" width="16" height="12" rx="3.5" fill="url(#i3d-green)"/>' +
        '<rect x="26.5" y="10.5" width="11" height="2.2" rx="1.1" fill="#8A6400" opacity=".45"/>' +
        '<rect x="11" y="45.5" width="10" height="2" rx="1" fill="#fff" opacity=".3"/>' +
        '<rect x="43" y="45.5" width="10" height="2" rx="1" fill="#fff" opacity=".3"/>' +
      '</g>',

    sprout:
      '<g filter="url(#i3d-drop)">' +
        '<path d="M24 41h16l-2.4 13H26.4z" fill="url(#i3d-gold)"/>' +
        '<rect x="21" y="38" width="22" height="5" rx="2.5" fill="url(#i3d-green2)"/>' +
        '<path d="M32 39V23" stroke="url(#i3d-green2)" stroke-width="3" stroke-linecap="round"/>' +
        '<path d="M32 31c-8.6 0-14-5.4-14-13 8.6 0 14 5.4 14 13z" fill="url(#i3d-green)"/>' +
        '<path d="M32 27c8.6 0 14-5.4 14-13-8.6 0-14 5.4-14 13z" fill="url(#i3d-teal)"/>' +
        '<path d="M24 24c2.4 1.2 4.4 3.2 5.6 5.6" stroke="#fff" stroke-opacity=".35" stroke-width="1.6" stroke-linecap="round" fill="none"/>' +
      '</g>',

    network:
      '<g filter="url(#i3d-drop)">' +
        '<path d="M27 19l-9 21M37 19l9 21M19 46h26" stroke="url(#i3d-green2)" stroke-width="3" stroke-linecap="round"/>' +
        '<circle cx="32" cy="14" r="7" fill="url(#i3d-gold)"/>' +
        '<circle cx="14" cy="46" r="7" fill="url(#i3d-green)"/>' +
        '<circle cx="50" cy="46" r="7" fill="url(#i3d-teal)"/>' +
        '<circle cx="32" cy="14" r="3" fill="#8A6400" opacity=".45"/>' +
      '</g>',

    /* --------------------------------------------------------- layanan */
    mic:
      '<g filter="url(#i3d-drop)">' +
        '<rect x="24" y="9" width="16" height="26" rx="8" fill="url(#i3d-green)"/>' +
        '<rect x="24" y="20" width="16" height="4" rx="2" fill="url(#i3d-gold)"/>' +
        '<path d="M18 27v3a14 14 0 0 0 28 0v-3" stroke="url(#i3d-green2)" stroke-width="3.4" stroke-linecap="round" fill="none"/>' +
        '<rect x="30.5" y="43" width="3" height="9" rx="1.5" fill="url(#i3d-green2)"/>' +
        '<rect x="24" y="50" width="16" height="4.2" rx="2.1" fill="url(#i3d-green2)"/>' +
        '<path d="M27.5 14a4.5 4.5 0 0 1 9 0v2h-9z" fill="#fff" opacity=".28"/>' +
      '</g>',

    clipboard:
      '<g filter="url(#i3d-drop)">' +
        '<rect x="11" y="12" width="42" height="44" rx="6" fill="url(#i3d-green)"/>' +
        '<rect x="16" y="18" width="32" height="34" rx="3" fill="url(#i3d-paper)"/>' +
        '<rect x="24" y="8" width="16" height="9" rx="4" fill="url(#i3d-gold)"/>' +
        '<rect x="26.5" y="10.5" width="11" height="3.2" rx="1.6" fill="#8A6400" opacity=".5"/>' +
        '<g stroke="#9FBBAD" stroke-width="2" stroke-linecap="round">' +
          '<path d="M21 28h9"/><path d="M21 35h18"/><path d="M21 42h18"/><path d="M21 48h12"/>' +
        '</g>' +
        '<path d="M34 26l2.5 2.5 4.5-5" stroke="url(#i3d-green)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" fill="none"/>' +
        '<path d="M11 18a6 6 0 0 1 6-6h4" stroke="#fff" stroke-opacity=".3" stroke-width="1.4" fill="none" stroke-linecap="round"/>' +
      '</g>',

    chart:
      '<g filter="url(#i3d-drop)">' +
        '<rect x="9" y="12" width="46" height="40" rx="7" fill="url(#i3d-paper)"/>' +
        '<rect x="9" y="12" width="46" height="40" rx="7" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="1.2"/>' +
        '<rect x="16" y="34" width="7" height="11" rx="2" fill="url(#i3d-green)"/>' +
        '<rect x="28.5" y="27" width="7" height="18" rx="2" fill="url(#i3d-teal)"/>' +
        '<rect x="41" y="20" width="7" height="25" rx="2" fill="url(#i3d-gold)"/>' +
        '<path d="M16 30l10-6 8 4 9-9" stroke="url(#i3d-green2)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" fill="none"/>' +
        '<circle cx="43" cy="19" r="2.4" fill="#0B4A33"/>' +
      '</g>',

    qa:
      '<g filter="url(#i3d-drop)">' +
        '<path d="M12 16h24a7 7 0 0 1 7 7v9a7 7 0 0 1-7 7H25l-8 6v-6h-5a7 7 0 0 1-7-7v-9a7 7 0 0 1 7-7z" fill="url(#i3d-green)"/>' +
        '<path d="M22 26a4.6 4.6 0 1 1 6.6 5.6c-1.6 1-2.2 1.8-2.2 3.2" stroke="#FFFFFF" stroke-width="2.6" stroke-linecap="round" fill="none"/>' +
        '<circle cx="26.4" cy="38.6" r="1.7" fill="#FFFFFF"/>' +
        '<path d="M41 27h13a6 6 0 0 1 6 6v4a6 6 0 0 1-6 6h-3v5l-6-5h-4a6 6 0 0 1-6-6v-4a6 6 0 0 1 6-6z" fill="url(#i3d-gold)"/>' +
        '<path d="M44 33h9M44 37h6" stroke="#7C5A08" stroke-opacity=".55" stroke-width="2" stroke-linecap="round"/>' +
        '<path d="M12 16h24a7 7 0 0 1 7 7v2H5v-2a7 7 0 0 1 7-7z" fill="url(#i3d-shine)" opacity=".55"/>' +
      '</g>',

    phone:
      '<g filter="url(#i3d-drop)">' +
        '<path d="M20.5 11.5c-6.4 0-11.5 5.1-11.5 11.5 0 17.4 14.1 31.5 31.5 31.5 6.4 0 11.5-5.1 11.5-11.5v-3.2a4.3 4.3 0 0 0-4.3-4.3h-7a4.3 4.3 0 0 0-4.3 4.3v3.2c-7.6-2.2-13.7-8.3-15.9-15.9h3.2a4.3 4.3 0 0 0 4.3-4.3v-7a4.3 4.3 0 0 0-4.3-4.3z" fill="url(#i3d-green)"/>' +
        '<path d="M20.5 11.5c-4.3 0-8 2.4-10.2 6l6 4a9.6 9.6 0 0 1 8.1-4.4h3.2V13a4 4 0 0 0-4-1.5z" fill="url(#i3d-shine)" opacity=".55"/>' +
        '<path d="M20.5 11.5c-6.4 0-11.5 5.1-11.5 11.5 0 17.4 14.1 31.5 31.5 31.5 6.4 0 11.5-5.1 11.5-11.5v-3.2a4.3 4.3 0 0 0-4.3-4.3h-7a4.3 4.3 0 0 0-4.3 4.3v3.2c-7.6-2.2-13.7-8.3-15.9-15.9h3.2a4.3 4.3 0 0 0 4.3-4.3v-7a4.3 4.3 0 0 0-4.3-4.3z" fill="none" stroke="#fff" stroke-opacity=".24" stroke-width="1.2"/>' +
      '</g>'
  };

  function icon(name, cls) {
    var body = I[name];
    if (!body) return '';
    ensureDefs();
    return (
      '<svg class="ic3d' + (cls ? ' ' + cls : '') + '" viewBox="0 0 64 64" ' +
      'aria-hidden="true" focusable="false">' + body + '</svg>'
    );
  }

  global.MWCICON3D = icon;
  global.MWCICON3D_NAMES = Object.keys(I);
})(window);
