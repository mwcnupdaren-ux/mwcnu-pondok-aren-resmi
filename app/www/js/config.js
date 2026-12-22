/* Konfigurasi aplikasi.
   Nilai Supabase HARUS sama dengan js/config.js milik situs web.
   Saat nilai di situs berubah, ubah juga di sini lalu rilis ulang APK. */
window.MWC_APP = {
  supabaseUrl: 'https://wvfcifqolohfipvepxss.supabase.co',
  supabaseKey: 'sb_publishable_ZFDHQDhZfHmKeH7elEOv7g_UV83GXR7', // publishable, bukan service_role
  siteUrl: 'https://www.mwcnupondokaren.or.id',
  version: '1.1.0',
  versionCode: 13,

  /* Iklan AdMob (ID produksi akun MWCNU Pondok Aren). App ID produksi
     dipasang di AndroidManifest.xml dan harus cocok dengan publisher di
     app-ads.txt. Hanya aktif di APK native; peramban biasa no-op. */
  adsEnabled: true,
  adsTestMode: false,
  adsBannerUnitId: 'ca-app-pub-9830488868765281/1612887883',

  /* Notifikasi push Firebase. Aktif bila google-services.json sudah
     dipasang di android/app dan plugin @capacitor/push-notifications ikut
     dibangun. Notifikasi lokal tetap berjalan tanpa flag ini.
     Panduan lengkap: app/PUSH.md */
  pushEnabled: true
};

/* Angka cek NIA — rumus HARUS sama dengan window.MWC_NIA_CD di js/config.js
   milik situs. Dipakai untuk menolak nomor salah ketik tanpa memanggil server. */
window.MWC_NIA_CD = function (s) {
  var d = String(s == null ? '' : s).replace(/\D/g, ''), t = 0;
  for (var i = 0; i < d.length; i++) t += (+d[d.length - 1 - i]) * (i % 2 ? 3 : 1);
  return (10 - t % 10) % 10;
};
