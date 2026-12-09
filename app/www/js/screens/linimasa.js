/* Layar linimasa jamaah (media sosial MWCNU Pondok Aren).
   Beranda hanya menampilkan satu postingan terbaru; menulis, membaca semua
   postingan, dan berinteraksi dilakukan di layar ini. */
(function () {
  'use strict';

  function render() {
    return R.bar({
      back: true,
      title: 'Linimasa Jama’ah',
      eyebrow: 'Media sosial jamaah'
    }) + FEED.page();
  }

  function mount(el) {
    FEED.mount(el);
  }

  function unmount() {
    FEED.unmount();
  }

  R.route('/linimasa', {
    title: 'Linimasa Jama’ah',
    tabs: false,
    render: render,
    mount: mount,
    unmount: unmount
  });
})();
