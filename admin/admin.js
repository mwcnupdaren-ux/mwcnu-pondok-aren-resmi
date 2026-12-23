/* Admin CMS MWCNU Pondok Aren. Keamanan sebenarnya ada di aturan akses database (supabase/schema.sql),
   tampilan ini hanya antarmuka. */
(function () {
'use strict';
var C = window.MWC_CFG || {};
var sb = window.__SB__ || ((window.supabase && C.supabaseUrl && C.supabaseKey) ? window.supabase.createClient(C.supabaseUrl, C.supabaseKey) : null);
var $ = function (s, r) { return (r || document).querySelector(s); };
var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
var esc = window.mwcEsc;
var BL = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
function fd(iso) { var p = String(iso || '').split('-'); return p.length == 3 && +p[0] ? (+p[2]) + ' ' + BL[+p[1] - 1] + ' ' + p[0] : (iso || ''); }
var RT = window.MWC_RT;
var TOPIK = ['Ibadah','Akidah','Akhlak & tasawuf','Muamalah','Keluarga','Waris & wasiat','Amaliyah NU','Lainnya'];
var HARI = ['Senin','Selasa','Rabu','Kamis','Jumat','Sabtu','Ahad','Beberapa hari dalam sepekan'];
var BIDANG = ['Kepemudaan','Perempuan','Pelajar','Seni Bela Diri','Sosial & Dakwah','Lainnya'];
/* Kategori bawaan. Sejak fitur kategori kustom, daftar yang dipakai formulir
   artikel dibaca dari Pengaturan > Kategori & Subkategori (site_settings key
   "taksonomi"). KATEGORI hanya menjadi cadangan bila pengaturan belum pernah
   disimpan. Jurnalis tetap dibatasi ke Literasi/Opini sesuai aturan RLS. */
var KATEGORI = ['Berita','Laporan','Literasi','Opini'];
var KATEGORI_JURNALIS = ['Literasi','Opini'];
var SUBCAT_DEFAULT = {
  Berita: ['Kegiatan','Ranting','Banom','Lembaga','Pengumuman'],
  Laporan: ['Laporan Kegiatan','Laporan Program','Laporan Keuangan'],
  Literasi: ['Kajian','Sejarah','Tokoh','Amaliah','Resensi'],
  Opini: ['Gagasan','Analisis','Refleksi']
};
var LINKS = ['#layanan','#ambulans','#zis','#majelis','#konsultasi','#daftar','#berita','#agenda','#galeri','#ranting','#banom','#struktur','#video','#program'];
var IKON = ['ambulans','zakat','majelis','konsultasi','beasiswa','kesehatan','info','kalender','buku','hati','telepon','lokasi'];
var HALAMAN = ['sejarah','visi','banom-gpansor','banom-fatayat','banom-ipnu','banom-ippnu'];
var AD_ROUTES = [
  {v:'beranda',l:'Beranda'}, {v:'berita',l:'Berita'}, {v:'baca',l:'Baca berita'}, {v:'sejarah',l:'Sejarah'}, {v:'visi',l:'Visi & misi'},
  {v:'struktur',l:'Struktur'}, {v:'ranting',l:'Ranting'}, {v:'banom',l:'Badan otonom'}, {v:'program',l:'Program'},
  {v:'galeri',l:'Galeri'}, {v:'layanan',l:'Layanan'}, {v:'majelis',l:'Majelis'}, {v:'konsultasi',l:'Konsultasi'},
  {v:'zis',l:'ZIS'}, {v:'kontak',l:'Kontak'}
];
var AD_POS = [
  {v:'top',l:'Atas (setelah judul halaman)'}, {v:'inline',l:'Tengah artikel (isi artikel)'},
  {v:'side',l:'Samping (sidebar)'}, {v:'bottom',l:'Bawah konten'},
  {v:'sambutan',l:'Bawah Sambutan Ketua (khusus Beranda)'}
];
var AD_SIZES = [
  {v:'auto',l:'Otomatis (responsif)'}, {v:'leaderboard',l:'Leaderboard 728 × 90'},
  {v:'billboard',l:'Billboard 970 × 250'}, {v:'rectangle',l:'Kotak 300 × 250'},
  {v:'halfpage',l:'Setengah halaman 300 × 600'}, {v:'mobile',l:'Banner mobile 320 × 100'}
];
var T = function (k, l, o) { o = o || {}; o.k = k; o.l = l; o.t = o.t || 'text'; return o; };

var COLS = {
 berita: { l: 'Berita & Jurnal', g: 'Konten', e: 'jurnalis', ord: 'date', ti: function (d) { return d.judul; }, su: function (d) { return fd(d.tanggal) + ' · ' + [d.kategori, d.subkategori].filter(Boolean).join(' › '); }, F: [
  T('judul','Judul artikel',{req:1}), T('slug','Slug URL',{h:'Dibuat otomatis dari judul. Boleh diubah manual: huruf kecil, angka, dan tanda hubung. Slug yang sudah tersimpan tidak berubah saat judul diedit.'}), T('kategori','Kategori',{t:'select',o:KATEGORI,req:1,h:'Pilih satu kategori. Daftar kategori diatur di Pengaturan > Kategori & Subkategori.'}),
  T('subkategori','Subkategori',{t:'select',o:[],h:'Pilihan mengikuti kategori. Daftarnya diatur di Pengaturan > Kategori & Subkategori.'}),
  T('tanggal','Tanggal terbit',{t:'date',req:1}), T('penulis','Penulis',{t:'select',o:['Redaksi MWCNU Pondok Aren'],h:'Nama ini digunakan sebagai kredit singkat di dekat judul artikel.'}),
  T('foto','Thumbnail / foto utama',{t:'image',f:'berita'}), T('ringkasan','Ringkasan artikel',{t:'area',h:'Dipakai sebagai cuplikan dan deskripsi SEO bila deskripsi SEO dikosongkan.'}),
  T('isi','Isi artikel',{t:'editor',req:1}),
  T('lampiran','Lampiran PDF',{t:'files',max:5,h:'Unggah dokumen PDF (maks. 10 MB per berkas, maksimal 5 lampiran). Lampiran tampil di bawah artikel dan dapat dibaca langsung tanpa mengunduh. Cocok untuk laporan keuangan bendahara.'}),
  T('tag','Tag / kata kunci',{h:'Pisahkan dengan koma. Contoh: Halal Bi Halal, Pondok Aren'}), T('featured','Tampilkan sebagai sorotan',{t:'bool'}),
  T('lead','Paragraf pembuka khusus',{t:'area'}), T('caption','Keterangan foto'),
  T('meta_judul','Judul SEO',{h:'Idealnya 50–60 karakter. Kosongkan untuk memakai judul artikel.'}), T('meta_desc','Deskripsi SEO',{t:'area',h:'Disarankan 120–160 karakter. Kosongkan untuk memakai ringkasan artikel.'}),
  T('font_artikel','Tipografi artikel',{t:'select',o:['Ikuti pengaturan','Sans','Serif']}), T('dropcap_art','Huruf awal besar',{t:'bool'}),
  T('info','Info kegiatan',{t:'area',h:'Opsional. Satu baris satu info, contoh: Tempat: Aula MWC'}),
  T('foto_tambahan','Foto dokumentasi kegiatan',{t:'images',f:'berita'}), T('video','Sumber video YouTube',{t:'area',h:'Tempel tautan atau ID YouTube video yang sudah ada di daftar Video TVNU, satu per baris.'})] },
 agenda: { l: 'Agenda', g: 'Konten', e: 'pengurus', ord: 'date', ti: function (d) { return d.judul; }, su: function (d) { return fd(d.tanggal) + ' · ' + (d.lokasi || ''); }, F: [
  T('tanggal','Tanggal',{t:'date',req:1}), T('judul','Nama kegiatan',{req:1}), T('kategori','Kategori',{h:'Contoh: Lailatul Ijtima\', Rapat, Turba'}), T('lokasi','Lokasi')] },
 video: { l: 'Video TVNU', g: 'Konten', e: 'pengurus', ord: 'date', ti: function (d) { return d.judul; }, su: function (d) { return fd(d.tanggal) + ' · ' + (d.youtube || ''); }, F: [
  T('youtube','Tautan atau ID YouTube',{req:1,h:'Contoh: https://youtu.be/ZDuEPPinBTA atau cukup ZDuEPPinBTA'}), T('judul','Judul video',{req:1}), T('tanggal','Tanggal tayang',{t:'date'})] },
 galeri: { l: 'Galeri Foto', g: 'Konten', e: 'pengurus', ti: function (d) { return d.judul; }, su: function (d) { return d.kegiatan || ''; }, F: [
  T('foto','Foto',{t:'image',f:'galeri',req:1}), T('judul','Keterangan foto',{req:1}), T('kegiatan','Kegiatan',{h:'Dipakai sebagai kategori saat foto difilter. Contoh: Halal Bi Halal'})] },
 kegiatan: { l: 'Kegiatan Pilihan', g: 'Konten', e: 'pengurus', ti: function (d) { return d.judul; }, su: function (d) { return (d.lokasi || '') + ' · ' + (d.tanggal || ''); }, F: [
  T('foto','Foto',{t:'image',f:'kegiatan',req:1}), T('judul','Judul',{req:1}), T('lokasi','Keterangan / lokasi'), T('tanggal','Tanggal (teks)',{h:'Contoh: 26 Apr 2026'})] },
 majelis: { l: 'Majelis Taklim', g: 'Konten', e: 'pengurus', ti: function (d) { return d.nama; }, su: function (d) { return [d.hari, d.jam, d.ranting].filter(Boolean).join(' · '); }, F: [
  T('nama','Nama majelis',{req:1}), T('asuh','Pengasuh / ustadz'), T('hari','Hari',{t:'select',o:HARI}), T('jam','Jam',{h:'Contoh: 19.30'}), T('tempat','Tempat'), T('ranting','Ranting / kelurahan',{t:'select',o:RT}), T('hp','Nomor HP kontak',{h:'Contoh: 0812xxxxxxx'})] },
 tanya_jawab: { l: 'Tanya Jawab Agama', g: 'Konten', e: 'ustadz', ti: function (d) { return d.q; }, su: function (d) { return d.k || ''; }, F: [
  T('k','Topik',{t:'select',o:TOPIK,req:1}), T('q','Pertanyaan',{t:'area',req:1}), T('a','Jawaban',{t:'rich',req:1,h:'Jawaban sebaiknya sudah ditinjau pengurus yang berwenang.'})] },
 layanan: { l: 'Program & Layanan', g: 'Beranda', e: 'admin', filter: null, ti: function (d) { return d.judul; }, su: function (d) { return (d.tampil === false ? 'Disembunyikan · ' : '') + [d.keterangan, d.tautan].filter(Boolean).join(' · '); }, F: [
  T('judul','Judul',{req:1}), T('deskripsi','Deskripsi singkat',{t:'area'}), T('keterangan','Keterangan',{h:'Contoh: Pengajian rutin setiap pekan atau Kitab Fathul Qarib. Tampil di kartu layanan publik.'}), T('ikon','Ikon',{t:'select',o:IKON,req:1}), T('tautan','Tautan tujuan',{dl:LINKS,h:'Halaman internal (contoh #ambulans) atau alamat lengkap https://…'}), T('tampil','Tampilkan di beranda',{t:'bool'})] },
 program: { l: 'Program Khidmat', g: 'Beranda', e: 'admin', ti: function (d) { return d.judul; }, su: function (d) { return d.tombol || ''; }, F: [
  T('judul','Judul',{req:1}), T('deskripsi','Deskripsi',{t:'area'}), T('kegiatan','Daftar kegiatan',{t:'area',h:'Satu baris satu kegiatan.'}), T('tombol','Teks tombol'), T('tautan','Tautan tombol',{dl:LINKS})] },
 pengurus: { l: 'Struktur Pengurus', g: 'Organisasi', e: 'admin', filter: 'bagian', ti: function (d) { return d.nama; }, su: function (d) { return (d.jabatan || '') + ' · ' + (d.bagian || ''); }, F: [
  T('bagian','Bagian',{t:'select',o:['Mustasyar','Syuriyah','Tanfidziyah','Badan otonom'],req:1}), T('jabatan','Jabatan',{req:1,h:'Contoh: Rois, Wakil Rois, Ketua, Sekretaris'}), T('nama','Nama dan gelar',{req:1})] },
 ranting: { l: 'Ranting (PRNU)', g: 'Organisasi', e: 'admin', ti: function (d) { return d.kelurahan; }, su: function (d) { return d.ketua || ''; }, F: [
  T('kelurahan','Kelurahan',{t:'select',o:RT,req:1}), T('ketua','Ketua PRNU',{req:1})] },
 banom: { l: 'Badan Otonom', g: 'Organisasi', e: 'admin', ti: function (d) { return d.nama; }, su: function (d) { return [d.bidang, d.nama_lengkap].filter(Boolean).join(' · '); }, F: [
  T('nama','Nama singkat',{req:1}), T('nama_lengkap','Nama lengkap'), T('bidang','Bidang gerak',{t:'select',o:BIDANG}),
  T('deskripsi','Deskripsi',{t:'area',h:'Tampil pada kartu dan halaman profil badan otonom.'}),
  T('logo','Logo',{t:'image',f:'banom',max:900,h:'Unggah logo resmi (PNG transparan disarankan). Bila kosong, situs memakai inisial nama.'}),
  T('warna','Warna aksen',{t:'color'}),
  T('ketua','Ketua',{h:'Opsional. Contoh: Nama Ketua PC GP Ansor Pondok Aren.'}),
  T('kontak','Kontak pengurus',{h:'Opsional. Nomor WhatsApp atau email pengurus.'}),
  T('kegiatan','Kegiatan utama',{t:'area',h:'Satu baris satu kegiatan. Tampil di halaman profil.'}),
  T('tautan','Tautan resmi',{dl:LINKS,h:'Opsional. Halaman internal (contoh #kontak) atau alamat lengkap https://…'})] },
 halaman: { l: 'Halaman Statis', g: 'Organisasi', e: 'admin', ti: function (d) { return d.judul || d.slug; }, su: function (d) { return 'Halaman: ' + (d.slug || ''); }, F: [
  T('slug','Halaman',{t:'select',o:HALAMAN,req:1,h:'Memilih halaman yang isinya diganti. Satu halaman satu entri.'}), T('judul','Judul halaman'), T('foto','Foto sampul (opsional)',{t:'image',f:'halaman'}),
  T('isi','Isi halaman',{t:'rich',req:1,h:'Format: "## Judul bagian", "- butir daftar", **tebal**, paragraf dipisah baris kosong.'})] }
};
var SETS = {
 kas: { l: 'Laporan Kas', F: [
  T('tampil','Tampilkan laporan Kas di situs publik',{t:'bool',def:false,h:'Aktifkan setelah isi laporan diperiksa dan siap dipublikasikan.'}),
  T('periode','Periode laporan',{h:'Contoh format: Januari\u2013Maret 2026. Terisi otomatis dari Excel bila dikenali.'}),
  T('pembaruan','Pembaruan terakhir',{h:'Contoh: 31 Maret 2026. Tampil di samping judul laporan.'}),
  T('impor_excel','Impor laporan dari file Excel',{t:'excel',h:'Unggah berkas .xlsx atau .csv (maks. 8 MB). Baris judul yang dikenali: Tanggal | Uraian | Jenis | Jumlah, Tanggal | Uraian | Pemasukan | Pengeluaran, atau Bulan | Pemasukan | Pengeluaran. Lembar ringkasan dapat memuat Saldo Awal dan Saldo Akhir. Berkas dibaca di peramban dan tidak diunggah ke penyimpanan; data hasil impor disimpan di pengaturan situs setelah klik Simpan.'}),
  T('saldo_awal','Saldo awal (Rp)',{t:'num',min:0,h:'Opsional. Terisi otomatis dari Excel bila tersedia.'}),
  T('pemasukan','Total pemasukan (Rp)',{t:'num',min:0,h:'Terisi otomatis dari Excel; tetap dapat diubah manual. Kosongkan bila tidak ingin ditampilkan.'}),
  T('pengeluaran','Total pengeluaran (Rp)',{t:'num',min:0,h:'Terisi otomatis dari Excel; tetap dapat diubah manual. Kosongkan bila tidak ingin ditampilkan.'}),
  T('saldo','Saldo akhir (Rp)',{t:'num',h:'Terisi otomatis dari Excel atau dihitung dari saldo awal + pemasukan \u2212 pengeluaran. Boleh negatif bila defisit.'}),
  T('transaksi','Transaksi terbaru',{t:'kasdata',h:'Rincian transaksi hasil impor Excel. Tampil di situs publik sebagai daftar transaksi.'}),
  T('arus_kas','Arus kas bulanan',{t:'kasdata',h:'Data diagram arus kas per bulan hasil impor Excel.'}),
  T('laporan','Riwayat impor laporan & total keseluruhan',{t:'kasdata',h:'Setiap periode yang diimpor otomatis tercatat di sini. Situs publik menjumlahkan pemasukan dan pengeluaran seluruh periode untuk kartu Total Keseluruhan. Impor ulang periode yang sama memperbarui baris yang ada sehingga tidak dihitung ganda.'}),
  T('keterangan','Keterangan laporan',{t:'area',h:'Sumber, catatan singkat, atau penjelasan tambahan untuk warga.'}),
  T('laporan_pdf','Dokumen laporan PDF',{t:'files',max:6,h:'Opsional. Unggah PDF laporan keuangan resmi (maks. 10 MB per berkas). Tampil sebagai daftar dokumen di situs publik.'}),
  T('dokumen','Tautan dokumen laporan (URL)',{t:'url',h:'Opsional. Tautan lama atau eksternal dokumen laporan keuangan.'})
] },
 kontak: { l: 'Kontak & Alamat', F: [T('alamat','Alamat sekretariat',{t:'area'}), T('wa','Nomor WhatsApp (format 62…)',{h:'Contoh: 6285161033689. Dipakai pada semua tautan WhatsApp situs.'}), T('wa_tampil','Nomor WhatsApp (tampilan)',{h:'Contoh: 0851-6103-3689'}), T('email','Email')] },
 medsos: { l: 'Media Sosial', F: [T('facebook','Facebook',{t:'url'}), T('instagram','Instagram',{t:'url'}), T('tiktok','TikTok',{t:'url'}), T('youtube','YouTube',{t:'url'})] },
 sambutan: { l: 'Sambutan Ketua', F: [T('salam1','Salam pembuka 1'), T('salam2','Salam pembuka 2'), T('kutipan','Kutipan utama',{t:'area'}), T('isi','Isi sambutan',{t:'rich',h:'Kata/kalimat yang diapit **dua bintang** akan ditandai (stabilo).'}), T('penutup','Salam penutup',{t:'area'}), T('nama','Nama pada foto'), T('jabatan','Jabatan pada foto'), T('foto','Foto ketua',{t:'image',f:'sambutan'})] },
 hero: { l: 'Hero Beranda', F: [T('baris1','Judul baris 1'), T('baris2','Judul baris 2'), T('keterangan','Teks pengantar (di bawah judul)',{t:'area'}),
  T('cover_desktop','Cover hero DESKTOP (lanskap)',{t:'image',f:'hero/desktop',max:1920,h:'Gunakan gambar horizontal/landscape. Rekomendasi rasio 16:9, contoh 1920×1080. Ditampilkan pada layar desktop ≥901px.'}),
  T('cover_mobile','Cover hero MOBILE (potret)',{t:'image',f:'hero/mobile',max:1600,h:'Gunakan gambar vertikal/portrait. Rekomendasi rasio 9:16, contoh 1080×1920. Ditampilkan pada layar ≤900px.'})]},
 kartu: { l: 'Kartu Anggota', F: [T('pejabat','Penandatangan kartu',{t:'repeat',fixed:2,sub:[T('j','Jabatan'),T('n','Nama dan gelar'),T('ttd','Tanda tangan',{t:'image',f:'ttd',png:1,max:700})],h:'Dua penandatangan: Rois Syuriyah dan Ketua Tanfidziyah. Unggah tanda tangan PNG berlatar transparan (JPG latar putih juga bisa).'}), T('stempel','Stempel resmi MWCNU',{t:'image',f:'kartu',png:1,max:900,h:'Unggah stempel MWCNU berlatar transparan (PNG) agar tampil di kartu anggota bagian depan. Bila dikosongkan, kartu tetap terbit tanpa stempel.'})] },
 pay: { l: 'Rekening & QRIS', F: [T('banks','Rekening',{t:'repeat',sub:[T('bank','Bank'),T('norek','Nomor rekening'),T('an','Atas nama')]}), T('qris','Gambar QRIS',{t:'image',f:'qris',png:1,max:1000})] },
 identitas: { l: 'Identitas Organisasi', F: [T('sk1','Keterangan SK (baris 1)',{h:'Tampil pada halaman Struktur Pengurus.'}), T('sk2','Keterangan SK (baris 2)'), T('sk3','Keterangan SK (baris 3)'), T('slogan','Slogan (footer)'), T('org_judul','Judul pengantar beranda'), T('org_deskripsi','Deskripsi pengantar beranda',{t:'area'})] },
 zakat: { l: 'Zakat (Harga Emas)', F: [T('harga_emas','Harga emas per gram (Rp)',{t:'num',h:'Dipakai sebagai nilai awal kalkulator zakat. Nisab = 85 gram.'}), T('acuan','Keterangan acuan',{h:'Contoh: Antam (Logam Mulia) per 13 Okt 2026'})] },
 tipografi: { l: 'Tipografi & Bacaan', F: [T('font_judul','Font judul artikel',{t:'select',o:['Plus Jakarta Sans','Inter','Serif']}), T('font_isi','Font isi artikel',{t:'select',o:['Inter','Plus Jakarta Sans','Serif']}), T('ukuran_isi','Ukuran isi (px)',{t:'num',h:'Standar: 16. Rentang 14–20.'}), T('jarak_baris','Jarak baris',{t:'num',h:'Standar: 1.75. Rentang 1.4–2.2.'}), T('dropcap','Huruf awal besar (drop cap)',{t:'bool'})] },
 taksonomi: { l: 'Kategori & Subkategori', F: [T('subkategori','Daftar kategori & subkategori',{t:'repeat',sub:[T('kategori','Nama kategori',{h:'Contoh: Berita, Laporan, atau nama kategori baru. Maksimal 48 karakter. Baris kosong diabaikan saat menyimpan.'}),T('daftar','Subkategori',{t:'area',h:'Satu subkategori per baris. Boleh dikosongkan bila kategori ini tidak perlu subkategori.'})],h:'Satu baris satu kategori. Tambahkan baris untuk kategori baru, hapus baris untuk menghapus kategori. Urutan baris menentukan urutan pilihan pada formulir artikel.'})] },
 iklan: { l: 'Iklan & Slot', F: [
  T('client','Publisher ID AdSense',{h:'Format ca-pub- diikuti 16 digit. Biarkan kosong jika hanya memakai gambar.'}),
  T('slots','Slot iklan',{t:'repeat',sub:[
  T('page','Halaman',{t:'select',o:AD_ROUTES,req:1}),
  T('pos','Posisi',{t:'select',o:AD_POS,req:1,h:'Tengah artikel ditempatkan otomatis di antara paragraf secara proporsional. Halaman Baca berita menampilkan minimal dua titik iklan isi artikel; tambah baris Tengah artikel untuk bahan berbeda di tiap titik. Samping hanya tampil di halaman Berita dan Baca berita; di layar kecil slot mengikuti di bawah konten. Halaman Beranda memakai posisi Bawah Sambutan Ketua.'}),
  T('size','Ukuran',{t:'select',o:AD_SIZES,req:1,h:'Pilih ukuran sesuai bahan iklan. Gambar tidak dipotong dan tetap proporsional.'}),
  T('active','Tampilkan slot ini',{t:'bool'}),
  T('mode','Jenis iklan',{t:'select',o:['Gambar','Google AdSense'],req:1}),
  T('image','Gambar iklan',{t:'image',f:'ads',max:1600}),
  T('alt','Teks alternatif gambar'), T('href','Tautan tujuan gambar',{t:'url',h:'Gunakan alamat HTTPS.'}), T('ad_slot','ID unit iklan AdSense',{h:'Diambil dari kode unit iklan AdSense; angka saja.'})
],h:'Satu halaman boleh memiliki beberapa slot. Posisi selain Tengah artikel hanya boleh satu per halaman; Tengah artikel boleh diulang hingga empat bahan per halaman. Tambahkan baris baru untuk menambah slot; hapus baris untuk menghapusnya.'})] }
};
var GROUPS = [['Konten', ['berita','agenda','video','galeri','kegiatan','majelis','tanya_jawab']], ['Beranda & layanan', ['layanan','program']], ['Organisasi', ['pengurus','ranting','banom','halaman']]];
var S = { dirty: false, set: {}, items: {}, staff: [], me: null, memPage: 0 };
var root = $('#app');

function toast(m, bad) { var t = $('#toast'), e = document.createElement('div'); e.className = 't' + (bad ? ' bad' : ''); e.textContent = m; t.appendChild(e); setTimeout(function () { e.remove(); }, bad ? 6000 : 3200); }
function isAdmin() { return S.me && (S.me.role === 'super_admin' || S.me.role === 'admin'); }
/* Pengurus (termasuk pengurus ranting) boleh membuka Anggota & Verifikasi.
   Batas wilayahnya ditegakkan RLS lewat public.verifies() di supabase-profiles.sql. */
function canMembers() { return S.me && ['super_admin','admin','pengurus','editor'].indexOf(S.me.role) >= 0; }
/* FASE 10H: semua staf (termasuk jurnalis & ustadz) boleh mengisi profil penulisnya sendiri. */
function canAuthorProfile() { return !!S.me; }
function canReviewAuthor() { return isAdmin() || (S.me && (S.me.role === 'pengurus' || S.me.role === 'editor')); }
/* Siapa yang benar-benar dapat membuka daftar anggota (selaras viewMembers):
   Jurnalis dan Ustadz tidak dapat, meski mereka punya menu Sistem. */
function canMembersView() { return !!S.me && (isAdmin() || S.me.role === 'pengurus' || S.me.role === 'editor'); }
function can(c, data) {
  if (!S.me || !c) return false;
  var role = S.me.role;
  if (role === 'super_admin' || role === 'admin') return true;
  /* Pengurus boleh mengelola berita pada kategori apa pun (termasuk kategori
     kustom). Jurnalis tetap terbatas pada Literasi/Opini, selaras dengan RLS. */
  if (role === 'pengurus' || role === 'editor') return c.e === 'pengurus' || c.e === 'jurnalis';
  if (role === 'jurnalis') return c.e === 'jurnalis' && (!data || ['Literasi','Opini'].indexOf(data.kategori) >= 0);
  if (role === 'ustadz') return c.e === 'ustadz';
  return false;
}
function roleName(role) { return ({super_admin:'Super Admin',admin:'Super Admin (legacy)',pengurus:'Pengurus / Editor',editor:'Pengurus / Editor (legacy)',jurnalis:'Jurnalis (Literasi & Opini)',ustadz:'Ustadz (Tanya Jawab)'})[role] || role; }
/* Job kedua (opsional) di luar peran CMS: akses Konsultasi Agama.
   Disimpan di kolom staff.konsultasi_role dan disinkronkan ke tabel
   consultation_staff_roles oleh trigger. Peran CMS tidak diubah — seorang
   Jurnalis dapat merangkap konsultan/reviewer/admin konsultasi. */
var KONSUL_ROLES = [['', 'Tanpa akses Konsultasi'], ['konsultan', 'Konsultan (penjawab)'], ['reviewer', 'Reviewer jawaban'], ['admin_konsultasi', 'Admin Konsultasi']];
function konsulName(r) { return ({konsultan:'Konsultan',reviewer:'Reviewer',admin_konsultasi:'Admin Konsultasi'})[r] || ''; }
function errMsg(e) {
  if (!e) return 'Kesalahan tidak diketahui.';
  var parts = [];
  var message = e.message || e.error_description || '';
  if (message) parts.push(message);
  if (e.code) parts.push('kode ' + e.code);
  if (e.details) parts.push(String(e.details));
  if (e.hint) parts.push('Petunjuk: ' + e.hint);
  return parts.join(' · ') || String(e);
}

/* ---------- layar awal ---------- */
function screen(h) { root.innerHTML = '<div class="center"><div class="card">' + h + '</div></div>'; }
function setup() { screen('<h1>Hubungkan Supabase</h1><p>Admin belum terhubung ke database. Isi <code>supabaseUrl</code> dan <code>supabaseKey</code> pada berkas <code>js/config.js</code>, lalu muat ulang halaman ini. Langkah lengkap ada di README bagian "CMS /admin".</p>'); }
function login() { screen('<h1>Admin MWCNU Pondok Aren</h1><p>Masuk dengan akun Google yang sudah didaftarkan sebagai pengelola.</p><p><button class="btn g" id="gbtn">Masuk dengan Google</button></p>');
  $('#gbtn').onclick = function () { sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + '/admin' } }); }; }
function denied(email) { screen('<h1>Akun belum terdaftar</h1><p><b>' + esc(email) + '</b> belum terdaftar sebagai pengelola. Minta admin menambahkan email ini di menu Pengelola.</p><p><button class="btn o" id="out">Keluar</button></p>'); $('#out').onclick = signOut; }
function fatal(m) { screen('<h1>Terjadi kesalahan</h1><p>' + esc(m) + '</p><p><button class="btn o" onclick="location.reload()">Muat ulang</button></p>'); }
function signOut() { sb.auth.signOut().then(function () { location.href = '/admin'; }).catch(function () { toast('Gagal keluar sesi. Periksa koneksi lalu coba lagi.', 1); }); }

/* ---------- kerangka ---------- */
function shell(title, active, body, actions) {
  function navSection(label, links, open) { return '<details class="nav-group"' + (open || label === 'Konten' || label === 'Profil penulis' ? ' open' : '') + '><summary>' + esc(label) + '</summary><div class="nav-links">' + links + '</div></details>'; }
  var nav = '<a href="#/" data-nav class="nav-home' + (active === '' ? ' on' : '') + '"' + (active === '' ? ' aria-current="page"' : '') + '>Ringkasan</a>';
  GROUPS.forEach(function (g) {
    var ks = g[1].filter(function (k) { return can(COLS[k]); }); if (!ks.length) return;
    var links = ks.map(function (k) { return '<a data-nav href="#/' + k + '" class="' + (active === k ? 'on' : '') + '"' + (active === k ? ' aria-current="page"' : '') + '>' + esc(COLS[k].l) + '</a>'; }).join('');
    nav += navSection(g[0], links, ks.indexOf(active) >= 0);
  });
  if (isAdmin()) {
    nav += navSection('Pengaturan situs', Object.keys(SETS).map(function (k) { var a = active === 'set/' + k; return '<a data-nav href="#/set/' + k + '" class="' + (a ? 'on' : '') + '"' + (a ? ' aria-current="page"' : '') + '>' + esc(SETS[k].l) + '</a>'; }).join(''), active.indexOf('set/') === 0);
  }
  if (window.MWCDIRADM && window.MWCDIRADM.visible()) {
    nav += navSection('Direktori', window.MWCDIRADM.nav(active), active.indexOf('dir') === 0);
  }
  if (canMembers()) {
    nav += navSection('Sistem', (canMembersView() ? '<a data-nav href="#/members" class="' + (active === 'members' ? 'on' : '') + '"' + (active === 'members' ? ' aria-current="page"' : '') + '>Anggota &amp; Verifikasi</a>' : '') + (window.MWCATT && window.MWCATT.visible() ? window.MWCATT.nav(active) : '') + (window.MWCLAYANAN && window.MWCLAYANAN.visible() ? window.MWCLAYANAN.nav(active) : '') + (isAdmin() ? '<a data-nav href="#/staff" class="' + (active === 'staff' ? 'on' : '') + '"' + (active === 'staff' ? ' aria-current="page"' : '') + '>Pengelola</a><a data-nav href="#/log" class="' + (active === 'log' ? 'on' : '') + '"' + (active === 'log' ? ' aria-current="page"' : '') + '>Riwayat perubahan</a>' : ''), ['members','attendance','pendaftaran','staff','log'].indexOf(active) >= 0);
  }
  /* FASE 10H: profil penulis — "Profil Saya" untuk semua staf, daftar untuk pengurus. */
  if (canAuthorProfile()) {
    nav += navSection('Profil penulis', '<a data-nav href="#/myauthor" class="' + (active === 'myauthor' ? 'on' : '') + '"' + (active === 'myauthor' ? ' aria-current="page"' : '') + '>Profil Saya</a>' + (canReviewAuthor() ? '<a data-nav href="#/authors" class="' + (active === 'authors' ? 'on' : '') + '"' + (active === 'authors' ? ' aria-current="page"' : '') + '>Daftar Penulis</a>' : ''), active === 'myauthor' || active === 'authors');
  }
  nav += '<a class="nav-site" href="/" target="_blank" rel="noopener">Lihat situs &nearr;</a>';
  root.innerHTML = '<div class="shell"><aside class="side" id="side"><div class="brand"><img src="/assets/img/favicon.png" alt=""><div><b>Admin MWCNU</b><small>Pondok Aren</small></div></div><label class="nav-search"><span class="sr-only">Cari menu</span><input id="navq" type="search" placeholder="Cari menu…" autocomplete="off"></label><nav class="nav-list" id="navList" aria-label="Menu admin">' + nav + '<p class="nav-empty" id="navEmpty" hidden>Tidak ada menu yang cocok.</p></nav></aside><main class="main"><div class="top"><div style="display:flex;gap:12px;align-items:center"><button class="btn o s burger" id="burger" aria-expanded="false" aria-controls="side">Menu</button><h2>' + esc(title) + '</h2></div><div class="who"><span>' + esc(S.me.nama || S.user.email) + ' · ' + esc(roleName(S.me.role)) + '</span>' + (actions || '') + '<button class="btn o s" id="out">Keluar</button></div></div>' + body + '</main></div>';
  $('#out').onclick = signOut;
  $('#burger').setAttribute('aria-expanded', 'false');
  $('#burger').onclick = function () { var open = $('#side').classList.toggle('open'); this.setAttribute('aria-expanded', String(open)); };
  var navq = $('#navq');
  navq.addEventListener('input', function () {
    var q = navq.value.trim().toLowerCase(), matches = 0;
    $$('.nav-group', $('#navList')).forEach(function (group) {
      var found = 0;
      $$('a', group).forEach(function (a) { var show = !q || a.textContent.toLowerCase().indexOf(q) >= 0; a.hidden = !show; if (show) found++; });
      group.hidden = !!q && !found;
      if (q && found) group.open = true;
      matches += found;
    });
    $$('.nav-home,.nav-site', $('#navList')).forEach(function (a) { var show = !q || a.textContent.toLowerCase().indexOf(q) >= 0; a.hidden = !show; if (show) matches++; });
    $('#navEmpty').hidden = !q || !!matches;
  });
  S.dirty = false;
}
function noAccess() { shell('Tidak ada akses', '', '<div class="panel empty">Peran Anda tidak memiliki akses ke bagian ini.</div>'); }
/* FASE 10G: status alur editorial artikel.
   Draf (belum terbit) → Menunggu tinjauan (diajukan penulis) → Terbit
   → Ditolak (dikembalikan editor dengan catatan). */
/* Tanggal hari ini menurut WIB (UTC+7), sama dengan jadwal terbit publik. */
function todayWIB() { return new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10); }
function isFutureDate(s) { s = String(s || '').trim(); return /^\d{4}-\d{2}-\d{2}$/.test(s) && s > todayWIB(); }
function itemStatus(x) {
  /* Baris ringkas dari dashboard hanya membawa kolom tinjauan/tanggal,
     bukan seluruh JSON data, jadi keduanya didukung tanpa menduplikasi aturan. */
  var d = x.data || { tinjauan: x.tinjauan };
  if (x.published) {
    /* Jadwal terbit hanya berlaku untuk artikel (berita); agenda/video/galeri
       bertanggal masa depan tetap berstatus Terbit. */
    if (x.type === 'berita') {
      var tgl = d.tanggal != null ? d.tanggal : x.tanggal;
      if (isFutureDate(tgl)) return 'scheduled';
    }
    return 'published';
  }
  if (d.tinjauan === 'ditolak') return 'rejected';
  if (d.tinjauan === 'diajukan') return 'review';
  return 'draft';
}
var STATUS_INFO = {
  published: { l: 'Terbit', cls: '' },
  scheduled: { l: 'Terjadwal', cls: 'w' },
  review: { l: 'Menunggu tinjauan', cls: 'w' },
  rejected: { l: 'Ditolak', cls: 'd' },
  draft: { l: 'Draf', cls: 'x' }
};
function statusChip(x) { var s = STATUS_INFO[itemStatus(x)] || STATUS_INFO.draft; return '<span class="chip ' + s.cls + '">' + s.l + '</span>'; }

/* ---------- laporan kas: format & ringkasan data impor ---------- */
function rpKas(v) {
  if (v === '' || v === null || v === undefined) return '\u2014';
  var n = Number(v);
  if (!isFinite(n)) return '\u2014';
  return (n < 0 ? '-Rp ' : 'Rp ') + new Intl.NumberFormat('id-ID').format(Math.abs(Math.round(n)));
}
function kasDateLabel(iso) {
  var s = String(iso || '').trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(s) ? fd(s) : s;
}
/* ---------- laporan kas: riwayat periode untuk total keseluruhan ---------- */
function kasNumOrNull(v) {
  if (v === '' || v === null || v === undefined) return null;
  var n = Number(v);
  return isFinite(n) ? n : null;
}
function kasNormKey(v) { return String(v || '').replace(/\s+/g, ' ').trim().toLowerCase(); }
function kasLaporanKey(rec) {
  if (!rec || typeof rec !== 'object') return '';
  var p = kasNormKey(rec.periode);
  if (p) return 'p:' + p;
  var n = kasNormKey(rec.nama);
  return n ? 'n:' + n : '';
}
function kasLaporanFind(arr, key) {
  if (!key) return -1;
  for (var i = 0; i < arr.length; i++) if (kasLaporanKey(arr[i]) === key) return i;
  return -1;
}
function kasLaporanUpsert(arr, rec, moveFront) {
  arr = Array.isArray(arr) ? arr.slice() : [];
  var key = kasLaporanKey(rec), idx = kasLaporanFind(arr, key);
  if (idx >= 0) {
    arr[idx] = rec;
    if (moveFront) { arr.splice(idx, 1); arr.unshift(rec); }
  } else arr.unshift(rec);
  return arr.slice(0, 240);
}
function kasLaporanSummary(arr) {
  var seen = {}, count = 0, pemasukan = 0, pengeluaran = 0;
  (Array.isArray(arr) ? arr : []).forEach(function (r) {
    if (!r || typeof r !== 'object') return;
    var a = kasNumOrNull(r.pemasukan), b = kasNumOrNull(r.pengeluaran);
    if (a === null && b === null) return;
    var k = kasLaporanKey(r);
    if (k) { if (seen[k]) return; seen[k] = 1; }
    count++; pemasukan += a || 0; pengeluaran += b || 0;
  });
  return { count: count, pemasukan: pemasukan, pengeluaran: pengeluaran };
}
function kasSummaryFromForm(form) {
  var val = function (k) { var w = fieldWrap(form, k), el = w && $('.in', w); return el ? el.value : ''; };
  var txCount = 0, txW = fieldWrap(form, 'transaksi');
  if (txW) { try { var a = JSON.parse($('.in', txW).value || '[]'); if (Array.isArray(a)) txCount = a.length; } catch (e) {} }
  return {
    periode: String(val('periode') || '').trim(),
    saldo_awal: val('saldo_awal'), pemasukan: val('pemasukan'),
    pengeluaran: val('pengeluaran'), saldo: val('saldo'), transCount: txCount
  };
}
function kasMakeReport(sum, existing) {
  if (!sum || typeof sum !== 'object') return null;
  var inN = kasNumOrNull(sum.pemasukan), outN = kasNumOrNull(sum.pengeluaran);
  var saN = kasNumOrNull(sum.saldo_awal), salN = kasNumOrNull(sum.saldo);
  if (inN === null && outN === null && saN === null && salN === null) return null;
  var periode = String(sum.periode || '').replace(/\s+/g, ' ').trim().slice(0, 80);
  var ex = existing && typeof existing === 'object' ? existing : null;
  var today = new Date().toISOString().slice(0, 10);
  return {
    nama: (ex && ex.nama) || (periode ? 'Laporan ' + periode : 'Laporan keuangan'),
    diunggah: (ex && ex.diunggah) || today,
    periode: periode,
    baris: (ex && Number(ex.baris)) || Number(sum.transCount) || 0,
    sumber: (ex && ex.sumber) || 'Ringkasan tersimpan',
    pemasukan: inN === null ? null : Math.round(inN),
    pengeluaran: outN === null ? null : Math.round(outN),
    saldo_awal: saN === null ? null : Math.round(saN),
    saldo: salN === null ? null : Math.round(salN)
  };
}
/* Simpan periode lama yang datanya akan diganti periode baru. Ringkasan
   agregat yang jumlahnya sudah sama dengan riwayat tidak digandakan. */
function kasArchiveCurrent(arr, sum, incomingPeriode) {
  arr = Array.isArray(arr) ? arr.slice() : [];
  if (!sum) return arr;
  var curKey = kasNormKey(sum.periode), inKey = kasNormKey(incomingPeriode);
  if (curKey && inKey && curKey === inKey) return arr;
  var idx = curKey ? kasLaporanFind(arr, 'p:' + curKey) : -1;
  if (idx < 0) {
    var s = kasLaporanSummary(arr), curIn = kasNumOrNull(sum.pemasukan), curOut = kasNumOrNull(sum.pengeluaran);
    if (s.count > 0 && curIn !== null && curOut !== null &&
      Math.abs(s.pemasukan - curIn) <= 1 && Math.abs(s.pengeluaran - curOut) <= 1) return arr;
  }
  var rec = kasMakeReport(sum, idx >= 0 ? arr[idx] : null);
  return rec ? kasLaporanUpsert(arr, rec, false) : arr;
}
/* Pastikan ringkasan periode berjalan tercatat di riwayat; impor ulang
   periode yang sama memperbarui baris yang ada agar total tidak dobel. */
function kasSyncCurrent(arr, sum) {
  arr = Array.isArray(arr) ? arr.slice() : [];
  if (!sum) return arr;
  var inN = kasNumOrNull(sum.pemasukan), outN = kasNumOrNull(sum.pengeluaran);
  var saN = kasNumOrNull(sum.saldo_awal), salN = kasNumOrNull(sum.saldo);
  if (inN === null && outN === null && saN === null && salN === null) return arr;
  var key = kasNormKey(sum.periode);
  var idx = key ? kasLaporanFind(arr, 'p:' + key) : -1;
  if (idx >= 0) {
    var rec = kasMakeReport(sum, arr[idx]);
    return rec ? kasLaporanUpsert(arr, rec, false) : arr;
  }
  if (!key) {
    if (arr.length && arr[0] && !kasNormKey(arr[0].periode)) {
      var rec0 = kasMakeReport(sum, arr[0]);
      if (rec0) { var copy = arr.slice(); copy[0] = rec0; return copy; }
    }
    if (!arr.length) {
      var recU = kasMakeReport(sum, null);
      return recU ? kasLaporanUpsert(arr, recU, true) : arr;
    }
    return arr;
  }
  var s = kasLaporanSummary(arr);
  if (s.count > 0 && Math.abs(s.pemasukan - (inN || 0)) <= 1 && Math.abs(s.pengeluaran - (outN || 0)) <= 1) return arr;
  var recN = kasMakeReport(sum, null);
  return recN ? kasLaporanUpsert(arr, recN, true) : arr;
}
function excelPreviewHTML(res) {
  var stats = [
    ['Total pemasukan', rpKas(res.pemasukan)],
    ['Total pengeluaran', rpKas(res.pengeluaran)],
    ['Saldo awal', rpKas(res.saldo_awal)],
    ['Saldo akhir', rpKas(res.saldo)]
  ].map(function (x) { return '<div><dt>' + esc(x[0]) + '</dt><dd>' + esc(x[1]) + '</dd></div>'; }).join('');
  var meta = [];
  if (res.sheet) meta.push('Lembar: ' + res.sheet);
  if (res.sumber) meta.push('Sumber: ' + res.sumber);
  meta.push((Number(res.baris) || 0) + ' baris data');
  if (res.periode) meta.push('Periode: ' + res.periode);
  var notes = (Array.isArray(res.catatan) && res.catatan.length) ? '<ul class="xls-notes">' + res.catatan.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') + '</ul>' : '';
  var sample = Array.isArray(res.transaksi) && res.transaksi.length ? '<ul class="xls-tx">' + res.transaksi.slice(0, 4).map(function (t) {
    var out = t.jenis === 'keluar';
    return '<li><span><b>' + esc(String(t.uraian || '').slice(0, 70)) + '</b>' + (t.tanggal ? ' <small>' + esc(kasDateLabel(t.tanggal)) + '</small>' : '') + '</span><em class="' + (out ? 'out' : 'in') + '">' + (out ? '-' : '+') + ' ' + esc(rpKas(t.jumlah)) + '</em></li>';
  }).join('') + '</ul>' + (res.transaksiTotal > 4 ? '<p class="kasdata-more">+' + (res.transaksiTotal - 4) + ' transaksi lainnya (menampilkan 4 terbaru).</p>' : '') : '';
  return '<div class="xls-head"><b>' + esc(res.fileName || 'Berkas Excel') + '</b><small>' + esc(meta.join(' \u00b7 ')) + '</small></div>' +
    '<dl class="xls-stats">' + stats + '</dl>' + notes + sample +
    '<div class="xls-actions"><button type="button" class="btn s g" data-act="xls-apply">Terapkan ke formulir</button><button type="button" class="btn s o" data-act="xls-cancel">Batalkan</button></div>';
}
function kasDataBodyHTML(kind, arr) {
  arr = Array.isArray(arr) ? arr : [];
  if (!arr.length) return '<p class="kasdata-empty">Belum ada data tersimpan.</p>';
  var LIMIT = 6, rows = [], sum = '';
  if (kind === 'transaksi') {
    var sin = 0, sout = 0;
    arr.forEach(function (t) { var n = Number(t && t.jumlah) || 0; if (t && (t.jenis === 'keluar' || t.jenis === 'pengeluaran')) sout += n; else sin += n; });
    sum = '<div class="kasdata-sum"><span>Masuk: <b>' + esc(rpKas(sin)) + '</b></span><span>Keluar: <b>' + esc(rpKas(sout)) + '</b></span><span>' + arr.length + ' transaksi</span></div>';
    rows = arr.slice(0, LIMIT).map(function (t, i) {
      var out = t && (t.jenis === 'keluar' || t.jenis === 'pengeluaran');
      var tgl = t && t.tanggal ? kasDateLabel(t.tanggal) : '';
      return '<li class="kasdata-row"><span class="kd-main"><b>' + esc(String((t && t.uraian) || 'Tanpa uraian').slice(0, 90)) + '</b><small>' + esc([tgl, t && t.kategori ? String(t.kategori).slice(0, 40) : ''].filter(Boolean).join(' \u00b7 ') || 'Tanpa tanggal') + '</small></span><span class="kd-amt ' + (out ? 'out' : 'in') + '">' + (out ? '-' : '+') + ' ' + esc(rpKas(t && t.jumlah)) + '</span><button type="button" class="act d" data-act="kasrowdel" data-i="' + i + '" aria-label="Hapus baris">&times;</button></li>';
    });
  } else if (kind === 'arus_kas') {
    sum = '<div class="kasdata-sum"><span>' + arr.length + ' bulan arus kas</span></div>';
    rows = arr.slice(0, LIMIT).map(function (m, i) {
      return '<li class="kasdata-row"><span class="kd-main"><b>' + esc(String((m && m.bulan) || '').slice(0, 40) || 'Bulan') + '</b><small>Masuk ' + esc(rpKas(m && m.masuk)) + ' \u00b7 Keluar ' + esc(rpKas(m && m.keluar)) + '</small></span><button type="button" class="act d" data-act="kasrowdel" data-i="' + i + '" aria-label="Hapus baris">&times;</button></li>';
    });
  } else {
    var lsum = kasLaporanSummary(arr);
    sum = '<div class="kasdata-sum"><span>' + lsum.count + ' periode/laporan tercatat</span><span>Total masuk: <b>' + esc(rpKas(lsum.pemasukan)) + '</b></span><span>Total keluar: <b>' + esc(rpKas(lsum.pengeluaran)) + '</b></span></div>';
    rows = arr.slice(0, 12).map(function (r, i) {
      var meta = [r && r.diunggah ? kasDateLabel(r.diunggah) : '', r && r.periode ? String(r.periode).slice(0, 60) : '', r && r.baris ? (Number(r.baris) || 0) + ' baris' : ''].filter(Boolean).join(' \u00b7 ') || 'Rekaman impor';
      var amounts = [];
      if (r && r.pemasukan !== null && r.pemasukan !== undefined && r.pemasukan !== '') amounts.push('Masuk ' + rpKas(r.pemasukan));
      if (r && r.pengeluaran !== null && r.pengeluaran !== undefined && r.pengeluaran !== '') amounts.push('Keluar ' + rpKas(r.pengeluaran));
      return '<li class="kasdata-row"><span class="kd-main"><b>' + esc(String((r && r.nama) || 'Laporan keuangan').slice(0, 110)) + '</b><small>' + esc(meta) + (amounts.length ? ' \u00b7 ' + esc(amounts.join(' \u00b7 ')) : '') + '</small></span><button type="button" class="act d" data-act="kasrowdel" data-i="' + i + '" aria-label="Hapus baris">&times;</button></li>';
    });
  }
  var more = arr.length > rows.length ? '<p class="kasdata-more">+' + (arr.length - rows.length) + ' baris lain tersimpan. Hapus satu per satu atau kosongkan data.</p>' : '';
  return sum + '<ul class="kasdata-list">' + rows.join('') + '</ul>' + more;
}
function setKasData(form, key, arr) {
  var w = fieldWrap(form, key); if (!w) return;
  arr = Array.isArray(arr) ? arr : [];
  var hid = $('.in', w); if (hid) hid.value = JSON.stringify(arr);
  var body = $('.kasdata-body', w); if (body) body.innerHTML = kasDataBodyHTML(key, arr);
  var btn = $('[data-act="kasclear"]', w); if (btn) btn.hidden = !arr.length;
}
function readExcelInto(box, file) {
  var resEl = $('.xls-result', box);
  if (!resEl || !file) return;
  if (!window.MWCExcel) { toast('Pembaca Excel belum termuat. Muat ulang halaman admin.', 1); return; }
  box.__parsed = null;
  resEl.hidden = false;
  resEl.innerHTML = '<p class="xls-status">Membaca ' + esc(file.name) + '\u2026</p>';
  window.MWCExcel.parseFile(file).then(function (res) {
    box.__parsed = res;
    resEl.innerHTML = excelPreviewHTML(res);
    if (resEl.scrollIntoView) resEl.scrollIntoView({ block: 'nearest' });
  }).catch(function (er) {
    box.__parsed = null;
    resEl.innerHTML = '<div class="xls-error"><b>Berkas belum dapat dibaca.</b><p>' + esc(er && er.message ? er.message : String(er)) + '</p></div>';
  });
}
function applyExcelToForm(box) {
  var res = box && box.__parsed; if (!res) return;
  var form = box.closest('form'); if (!form) return;
  var arsipW = fieldWrap(form, 'laporan'), arsip = [];
  if (arsipW) { try { arsip = JSON.parse($('.in', arsipW).value || '[]'); } catch (e) { arsip = []; } }
  if (!Array.isArray(arsip)) arsip = [];
  /* Periode lama pada formulir disimpan lebih dulu agar total keseluruhan
     di situs publik tidak kehilangan data saat data periode baru diterapkan. */
  arsip = kasArchiveCurrent(arsip, kasSummaryFromForm(form), res.periode || '');
  var setVal = function (k, v) {
    var w = fieldWrap(form, k), el = w && $('.in', w);
    if (el) el.value = (v === null || v === undefined) ? '' : String(v);
  };
  setVal('periode', res.periode || '');
  setVal('saldo_awal', res.saldo_awal);
  setVal('pemasukan', res.pemasukan);
  setVal('pengeluaran', res.pengeluaran);
  setVal('saldo', res.saldo);
  setKasData(form, 'transaksi', res.transaksi || []);
  setKasData(form, 'arus_kas', res.arus_kas || []);
  var rec = {
    nama: String(res.fileName || 'Laporan Excel').slice(0, 120),
    diunggah: new Date().toISOString().slice(0, 10),
    periode: String(res.periode || '').slice(0, 80),
    baris: Number(res.baris) || 0,
    sumber: String(res.sumber || '').slice(0, 60),
    pemasukan: res.pemasukan === null || res.pemasukan === undefined ? null : Math.round(res.pemasukan),
    pengeluaran: res.pengeluaran === null || res.pengeluaran === undefined ? null : Math.round(res.pengeluaran),
    saldo_awal: res.saldo_awal === null || res.saldo_awal === undefined ? null : Math.round(res.saldo_awal),
    saldo: res.saldo === null || res.saldo === undefined ? null : Math.round(res.saldo)
  };
  arsip = kasLaporanUpsert(arsip, rec, true);
  setKasData(form, 'laporan', arsip);
  S.dirty = true;
  var input = $('.xls-file', box); if (input) input.value = '';
  var out = $('.xls-result', box); if (out) { out.hidden = true; out.innerHTML = ''; }
  box.__parsed = null;
  toast('Data Excel diterapkan ke formulir. Periksa lalu klik Simpan.');
}

/* ---------- pembuat formulir ---------- */
function fieldHTML(f, v) {
  var id = 'f' + Math.random().toString(36).slice(2, 8), h = '<div class="fld" data-k="' + f.k + '" data-t="' + f.t + '">', lab = '<label for="' + id + '">' + esc(f.l) + (f.req ? ' *' : '') + '</label>', hint = f.h ? '<small class="h">' + esc(f.h) + '</small>' : '';
  if (f.t === 'bool') return h + '<label class="chk"><input class="in" type="checkbox" ' + (v === false || (v === undefined && f.def === false) ? '' : 'checked') + '> ' + esc(f.l) + '</label>' + hint + '</div>';
  if (f.t === 'category') return h + lab + '<input class="in" id="' + id + '" type="text" list="' + id + '_options" value="' + esc(v) + '" maxlength="48" autocomplete="off"><datalist id="' + id + '_options">' + (f.o || []).map(function (o) { return '<option value="' + esc(o) + '">'; }).join('') + '</datalist>' + hint + '<span class="em"></span></div>';
  if (f.t === 'editor') return h + lab + '<div class="article-editor-wrap"><div class="article-toolbar" role="toolbar" aria-label="Pemformatan isi artikel">' +
    '<button type="button" data-editor-block="p" title="Paragraf">Paragraf</button><button type="button" data-editor-block="h2" title="Subjudul">Subjudul</button><button type="button" data-editor-block="h3" title="Sub-subjudul">Sub-sub</button><button type="button" data-editor-block="blockquote" title="Kutipan">Kutipan</button><span></span>' +
    '<button type="button" data-editor-cmd="bold" aria-label="Tebal" title="Tebal (Ctrl+B)"><b>B</b></button><button type="button" data-editor-cmd="italic" aria-label="Miring" title="Miring (Ctrl+I)"><i>I</i></button><button type="button" data-editor-cmd="underline" aria-label="Bergaris bawah" title="Bergaris bawah (Ctrl+U)"><u>U</u></button><button type="button" data-editor-cmd="strikeThrough" aria-label="Coret" title="Coret">S</button><button type="button" data-editor-cmd="insertUnorderedList" aria-label="Daftar berpoin" title="Daftar berpoin">• Daftar</button><button type="button" data-editor-cmd="insertOrderedList" aria-label="Daftar bernomor" title="Daftar bernomor">1. Daftar</button><button type="button" data-editor-table aria-label="Sisipkan tabel" title="Sisipkan tabel laporan">Tabel</button><button type="button" data-editor-cmd="createLink" aria-label="Sisipkan tautan" title="Sisipkan tautan">Tautan</button><button type="button" data-editor-cmd="removeFormat" aria-label="Hapus format" title="Hapus format teks">Hapus format</button><span></span>' +
    '<label class="article-tool-size" title="Ukuran teks terpilih">Ukuran <select class="in" data-editor-size aria-label="Ukuran teks"><option value="">Pilih ukuran…</option><option value="14">Kecil (14 px)</option><option value="16">Normal (16 px)</option><option value="18">Sedang (18 px)</option><option value="24">Besar (24 px)</option><option value="32">Judul (32 px)</option><option value="42">Kutipan besar (42 px)</option></select></label><span></span>' +
    '<button type="button" data-editor-cmd="justifyLeft" title="Rata kiri">Kiri</button><button type="button" data-editor-cmd="justifyCenter" title="Rata tengah">Tengah</button><button type="button" data-editor-cmd="justifyRight" title="Rata kanan">Kanan</button></div>' +
    '<div class="article-editor" id="' + id + '" contenteditable="true" role="textbox" aria-multiline="true" aria-label="Isi artikel" data-placeholder="Mulai menulis artikel di sini…"></div><textarea class="in article-source" hidden>' + esc(v) + '</textarea></div>' +
    '<small class="h">Gunakan subjudul, paragraf pendek, dan daftar untuk merapikan artikel. Pilih teks sebelum mengubah ukuran; ukuran baru akan menggantikan ukuran sebelumnya. Teks Arab otomatis memakai Noto Naskh Arabic.</small><span class="em"></span></div>';
  if (f.t === 'select') {
    /* Opsi boleh berupa teks atau {v,l} (nilai berbeda dari label), dipakai
       modul direktori untuk relasi ber-UUID. */
    var opt = function (o) { return (o && typeof o === 'object') ? { v: String(o.v), l: String(o.l) } : { v: String(o), l: String(o) }; };
    var opts = f.o.map(opt);
    var selOpts = opts.map(function (o) { return '<option value="' + esc(o.v) + '"' + (String(v) === o.v ? ' selected' : '') + '>' + esc(o.l) + '</option>'; }).join('');
    /* Nilai tersimpan yang tidak ada di daftar: tampilkan sebagai opsi tambahan
       agar tidak hilang/ditimpa kosong saat formulir disimpan. */
    if (v && !opts.some(function (o) { return o.v === String(v); })) selOpts += '<option value="' + esc(v) + '" selected>' + esc(v) + '</option>';
    return h + lab + '<select class="in" id="' + id + '"><option value="">' + esc(f.empty || 'Pilih…') + '</option>' + selOpts + '</select>' + hint + '<span class="em"></span></div>'; }
  if (f.t === 'area' || f.t === 'rich') return h + lab + '<textarea class="in ' + (f.t === 'rich' ? 'rich' : '') + '" id="' + id + '">' + esc(v) + '</textarea>' + (f.k === 'meta_desc' ? '<small class="seo-count" data-count-for="' + id + '"></small>' : '') + hint + '<span class="em"></span></div>';
  if (f.t === 'image') v = safeMediaURL(v);
  if (f.t === 'image') return h + '<span class="lab">' + esc(f.l) + (f.req ? ' *' : '') + '</span><div class="img" data-f="' + (f.f || 'umum') + '" data-png="' + (f.png ? 1 : '') + '" data-max="' + (f.max || 1600) + '"><div class="thumb" style="' + (v ? 'background-image:url(\'' + esc(v) + '\')' : '') + '">' + (v ? '' : 'Belum ada') + '</div><div><label class="btn s g">Pilih gambar<input type="file" accept="image/*" hidden></label> <button type="button" class="btn s o" data-act="imgdel">Hapus</button><input class="in" type="hidden" value="' + esc(v) + '"></div></div>' + hint + '<span class="em"></span></div>';
  if (f.t === 'images') { v = Array.isArray(v) ? v : []; return h + '<span class="lab">' + esc(f.l) + '</span><div class="imgs" data-f="' + (f.f || 'umum') + '" data-max="' + (f.max || 0) + '" data-size="1600">' + v.map(imgItem).join('') + '<label class="btn s g">Tambah gambar<input type="file" accept="image/*" multiple hidden></label></div>' + hint + '<span class="em"></span></div>'; }
  if (f.t === 'files') { v = Array.isArray(v) ? v : []; return h + '<span class="lab">' + esc(f.l) + '</span><div class="files" data-max="' + (f.max || 5) + '">' + v.map(fileItem).join('') + '<label class="btn s g">Tambah PDF<input type="file" accept="application/pdf,.pdf" multiple hidden></label></div>' + hint + '<span class="em"></span></div>'; }
  if (f.t === 'excel') return h + '<span class="lab">' + esc(f.l) + '</span><div class="xls"><label class="btn s g xls-pick">Pilih file Excel (.xlsx/.csv)<input class="xls-file" type="file" accept=".xlsx,.xlsm,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv" hidden></label><div class="xls-result" hidden></div></div>' + hint + '<span class="em"></span></div>';
  if (f.t === 'kasdata') { v = Array.isArray(v) ? v : []; return h + '<span class="lab">' + esc(f.l) + '</span><div class="kasdata" data-kind="' + esc(f.k) + '"><input class="in" type="hidden" value="' + esc(JSON.stringify(v)) + '"><div class="kasdata-body">' + kasDataBodyHTML(f.k, v) + '</div><button type="button" class="btn s o" data-act="kasclear"' + (v.length ? '' : ' hidden') + '>Kosongkan data</button></div>' + hint + '<span class="em"></span></div>'; }
  if (f.t === 'repeat') { v = Array.isArray(v) ? v : []; while (f.fixed && v.length < f.fixed) v.push({}); return h + '<span class="lab">' + esc(f.l) + '</span>' + hint + '<div class="rep" data-fixed="' + (f.fixed || '') + '">' + v.map(function (r, i) { return rowHTML(f, r, i); }).join('') + '</div>' + (f.fixed ? '' : '<button type="button" class="btn s o" data-act="radd" data-k="' + f.k + '">+ Tambah</button>') + '</div>'; }
  if (f.t === 'color') return h + lab + '<input class="in" id="' + id + '" type="color" value="' + esc(v || '#17352A') + '">' + hint + '</div>';
  var type = f.t === 'date' ? 'date' : f.t === 'num' ? 'number' : f.t === 'url' ? 'url' : 'text';
  return h + lab + '<input class="in" id="' + id + '" type="' + type + '" value="' + esc(v) + '"' + (f.dl ? ' list="dl_' + f.k + '"' : '') + '>' + (f.dl ? '<datalist id="dl_' + f.k + '">' + f.dl.map(function (o) { return '<option value="' + esc(o) + '">'; }).join('') + '</datalist>' : '') + (f.k === 'meta_judul' ? '<small class="seo-count" data-count-for="' + id + '"></small>' : '') + hint + '<span class="em"></span></div>';
}
function safeMediaURL(s) { s = String(s || '').trim(); if (/^\/(?!\/)[^\\"'<>]*$/.test(s)) return s; try { var u = new URL(s, location.href); if (u.protocol === 'https:' && u.origin !== location.origin) return u.href; } catch (e) {} return ''; }
function safeDocURL(s) { s = String(s || '').trim(); try { var u = new URL(s, location.href); if (u.protocol === 'https:' || u.protocol === 'http:') return u.href; } catch (e) {} return ''; }
function fileSizeLabel(n) { n = Number(n); if (!n || n < 0) return 'Dokumen PDF'; var kb = n / 1024; return kb < 1024 ? 'PDF · ' + Math.max(1, Math.round(kb)) + ' KB' : 'PDF · ' + (kb / 1024).toFixed(1).replace('.', ',') + ' MB'; }
function fileItem(o) {
  if (!o || typeof o !== 'object') return '';
  var url = safeDocURL(o.url); if (!url) return '';
  var nama = String(o.nama || 'Dokumen.pdf');
  return '<div class="fileit" data-u="' + esc(url) + '" data-n="' + esc(nama) + '" data-s="' + esc(String(o.ukuran || '')) + '">' +
    '<span class="fico" aria-hidden="true">PDF</span>' +
    '<span class="fmeta"><b>' + esc(nama) + '</b><small>' + esc(fileSizeLabel(o.ukuran)) + '</small></span>' +
    '<a class="fopen" href="' + esc(url) + '" target="_blank" rel="noopener">Lihat</a>' +
    '<button type="button" class="act d" data-act="filedel">Hapus</button></div>';
}
function imgItem(u) { u = safeMediaURL(u); return '<div class="it" data-u="' + esc(u) + '" style="' + (u ? 'background-image:url(\'' + esc(u) + '\')' : '') + '"><button type="button" data-act="imgrm" title="Hapus">&times;</button></div>'; }
function rowHTML(f, r, i) { return '<div class="rrow" data-f="' + f.k + '"><div class="rh"><span>' + esc(f.l) + ' ' + (i + 1) + '</span>' + (f.fixed ? '' : '<button type="button" class="act d" data-act="rdel">Hapus</button>') + '</div>' + f.sub.map(function (s) { return fieldHTML(s, r[s.k]); }).join('') + '</div>'; }
function formHTML(F, data) { return F.map(function (f) { return fieldHTML(f, data[f.k]); }).join(''); }
function articleFormHTML(F, data) {
  var main = ['judul','kategori','subkategori','tanggal','penulis','foto','ringkasan','isi','lampiran','lead','caption','info'];
  var media = ['foto_tambahan','video'];
  return '<div class="article-core">' + formHTML(F.filter(function (f) { return main.indexOf(f.k) >= 0; }), data) + '</div>' +
    '<section class="article-media" aria-labelledby="article-media-title"><div class="article-media-head"><h3 id="article-media-title">Dokumentasi kegiatan organisasi</h3><p>Tambahkan foto kegiatan dan tautkan video sumber dari YouTube bila tersedia.</p></div><div class="article-media-grid">' +
    formHTML(F.filter(function (f) { return media.indexOf(f.k) >= 0; }), data) + '</div></section>' +
    '<section class="article-tags" aria-labelledby="article-tags-title"><div class="article-media-head"><h3 id="article-tags-title">Tag artikel</h3><p>Gunakan beberapa kata kunci yang benar-benar berkaitan dengan isi artikel.</p></div>' +
    formHTML(F.filter(function (f) { return f.k === 'tag'; }), data) + '</section>' +
    '<p class="article-auto-note">Slug dibuat otomatis dari judul. Judul dan ringkasan dipakai sebagai metadata pencarian; pengaturan tambahan pada artikel lama tetap tersimpan.</p>';
}
/* Baris taksonomi dari Pengaturan > Kategori & Subkategori.
   null berarti pengaturan belum pernah disimpan (pakai daftar bawaan);
   array kosong berarti admin sengaja mengosongkan daftar. */
function taxonomyRows() {
  var t = S.set.taksonomi;
  return t && Array.isArray(t.subkategori) ? t.subkategori : null;
}
/* Daftar kategori aktif sesuai urutan baris pengaturan. */
function taxonomyCategories() {
  var rows = taxonomyRows();
  if (rows === null) return KATEGORI.slice();
  var out = [];
  rows.forEach(function (r) {
    var k = String((r && r.kategori) || '').replace(/\s+/g, ' ').trim();
    if (k && out.indexOf(k) < 0) out.push(k);
  });
  return out;
}
/* Peta subkategori per kategori untuk formulir artikel.
   Sumbernya Pengaturan > Kategori & Subkategori (site_settings key "taksonomi").
   Bila pengaturan belum pernah disimpan, pakai daftar bawaan. Bila sudah
   disimpan, isinya dipakai apa adanya — termasuk kategori kustom dan kategori
   yang sengaja dikosongkan subkategorinya. */
function subkategoriMap() {
  var map = {}, rows = taxonomyRows();
  if (rows === null) { KATEGORI.forEach(function (k) { map[k] = SUBCAT_DEFAULT[k].slice(); }); return map; }
  taxonomyCategories().forEach(function (k) { map[k] = []; });
  rows.forEach(function (r) {
    var k = String((r && r.kategori) || '').replace(/\s+/g, ' ').trim(); if (!k) return;
    if (!map[k]) map[k] = [];
    String((r && r.daftar) || '').split(/[\n,;]+/).forEach(function (s) {
      s = String(s || '').replace(/\s+/g, ' ').trim();
      if (s && map[k].indexOf(s) < 0) map[k].push(s);
    });
  });
  return map;
}
/* Isi ulang pilihan subkategori sesuai kategori terpilih. Nilai tersimpan
   yang sudah tidak ada di daftar tetap dipertahankan saat pertama dibuka
   agar artikel lama tidak kehilangan subkategorinya tanpa sengaja. */
function syncSubkategori(form) {
  var kWrap = fieldWrap(form, 'kategori'), sWrap = fieldWrap(form, 'subkategori');
  if (!kWrap || !sWrap) return false;
  var kSel = $('.in', kWrap), sSel = $('.in', sWrap); if (!kSel || !sSel) return false;
  var apply = function (keepUnknown) {
    var list = (subkategoriMap()[kSel.value] || []).slice(), cur = sSel.value, known = list.indexOf(cur) >= 0;
    var html = '<option value="">Tanpa subkategori</option>' + list.map(function (o) { return '<option value="' + esc(o) + '">' + esc(o) + '</option>'; }).join('');
    if (cur && !known && keepUnknown) html += '<option value="' + esc(cur) + '" selected>' + esc(cur) + '</option>';
    sSel.innerHTML = html;
    sSel.value = (known || (keepUnknown && cur)) ? cur : '';
  };
  kSel.addEventListener('change', function () { apply(false); });
  apply(true);
  return true;
}
function fieldWrap(rootEl, key) {
  var direct = [].filter.call(rootEl.children, function (c) { return c.getAttribute && c.getAttribute('data-k') === key; })[0];
  return direct || $('[data-k="' + key + '"]', rootEl);
}
function articleInlineHTML(s) {
  var raw = String(s == null ? '' : s);
  /* Penanda gaya terbatas dikenali SEBELUM escaping, karena esc() mengubah
     '<' menjadi &lt; dan penanda tidak akan pernah cocok. Hanya angka 12–72
     dan arah yang dikenal yang diterima; sisanya diperlakukan sebagai teks. */
  var marks = [];
  var token = /<(size=(\d{2})|align=(left|center|right))>|<\/(size|align)>/g, pairs = [], badCloses = [], stack = [], match;
  while ((match = token.exec(raw))) {
    var opening = match[1] != null, type = opening ? (match[1].indexOf('size=') === 0 ? 'size' : 'align') : match[4];
    var valid = opening && (type === 'size' ? (+match[2] >= 12 && +match[2] <= 72) : true);
    if (opening && valid) stack.push({ type: type, start: match.index, end: token.lastIndex, value: type === 'size' ? +match[2] : match[3] });
    else if (!opening) {
      if (stack.length && stack[stack.length - 1].type === type) pairs.push({ open: stack.pop(), start: match.index, end: token.lastIndex });
      else badCloses.push({ start: match.index, end: token.lastIndex });
    }
  }
  var repl = [];
  pairs.forEach(function (pair) {
    var op = pair.open, value = op.value;
    marks.push(op.type === 'size' ? '<span data-fs="' + value + '">' : '<span data-al="' + value + '">');
    repl.push({ start: op.start, end: op.end, text: '\u0001' + (marks.length - 1) + '\u0001' });
    repl.push({ start: pair.start, end: pair.end, text: '\u0002' });
  });
  stack.forEach(function (op) {
    marks.push(op.type === 'size' ? '<span data-fs="' + op.value + '">' : '<span data-al="' + op.value + '">');
    repl.push({ start: op.start, end: op.end, text: '\u0001' + (marks.length - 1) + '\u0001' });
  });
  badCloses.forEach(function (close) { repl.push({ start: close.start, end: close.end, text: '' }); });
  if (stack.length) repl.push({ start: raw.length, end: raw.length, text: new Array(stack.length + 1).join('\u0002') });
  repl.sort(function (a, b) { return b.start - a.start; }).forEach(function (r) { raw = raw.slice(0, r.start) + r.text + raw.slice(r.end); });
  return esc(raw)
    .replace(/[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]+/g, '<span class="arabic-text" lang="ar" dir="rtl">$&</span>')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, function (_, label, url) { return '<a href="' + url + '" target="_blank" rel="noopener">' + label + '</a>'; })
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/~~(.+?)~~/g, '<s>$1</s>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>')
    .replace(/\n/g, '<br>')
    .replace(/\u0001(\d+)\u0001/g, function (_, i) { return marks[+i] || ''; })
    .replace(/\u0002/g, '</span>');
}
/* ---------- tabel markdown ---------- */
/* Format: | judul | judul | lalu | --- | --- | dan baris data.
   Sel boleh memakai **tebal**, *miring*, [tautan](https://…), dan \| untuk
   karakter pipa. Perataan kolom memakai ---:, :---:, atau :---. */
function splitTableRow(line) {
  var s = String(line == null ? '' : line).trim();
  if (s.charAt(0) === '|') s = s.slice(1);
  if (s.charAt(s.length - 1) === '|') s = s.slice(0, -1);
  var out = [], cur = '', escaped = false;
  for (var i = 0; i < s.length; i++) {
    var ch = s.charAt(i);
    if (escaped) { cur += ch; escaped = false; }
    else if (ch === '\\') { escaped = true; }
    else if (ch === '|') { out.push(cur.trim()); cur = ''; }
    else cur += ch;
  }
  out.push(cur.trim());
  return out;
}
function tableAlignOf(cell) {
  var c = String(cell || '').trim();
  var left = c.charAt(0) === ':', right = c.charAt(c.length - 1) === ':';
  if (left && right) return 'center';
  if (right) return 'right';
  if (left) return 'left';
  return '';
}
/* Teks sel tanpa penanda markdown, untuk deteksi angka dan baris total. */
function tablePlain(s) {
  return String(s == null ? '' : s).replace(/\*\*/g, '').replace(/~~/g, '')
    .replace(/<\/?[a-z][^>]*>/gi, '').replace(/&nbsp;/gi, ' ').replace(/\s+/g, ' ').trim();
}
/* Angka gaya Indonesia: 1.500.000, 1,5, Rp 250.000, (75.000) = negatif. */
function tableNumber(s) {
  var t = tablePlain(s), neg = false;
  if (!t) return null;
  if (/^\(.*\)$/.test(t)) { neg = true; t = t.slice(1, -1); }
  t = t.replace(/^(?:rp|idr)\.?\s*/i, '').replace(/\s*(?:rb|ribu|jt|juta)$/i, '').replace(/%$/, '').trim();
  if (!t || !/^[-+]?[0-9.,]+$/.test(t) || !/[0-9]/.test(t)) return null;
  if (t.charAt(0) === '-') { neg = true; t = t.slice(1); }
  else t = t.replace(/^\+/, '');
  var dec = '', i = t.lastIndexOf(',');
  if (i >= 0) { dec = t.slice(i + 1); t = t.slice(0, i); }
  t = t.replace(/\./g, '');
  if (!/^[0-9]+$/.test(t) || (dec && !/^[0-9]{1,3}$/.test(dec))) return null;
  var v = parseFloat(t + (dec ? '.' + dec : ''));
  if (!isFinite(v)) return null;
  return neg ? -v : v;
}
function isTotalLabel(s) { return /^(total|jumlah|subtotal|grand total)$/i.test(tablePlain(s)); }
function markdownTableHTML(lines, inlineFn, forEditor) {
  if (!lines || lines.length < 2) return '';
  var rows = lines.map(splitTableRow), width = rows[0].length;
  if (width < 2 || !rows.every(function (r) { return r.length === width; })) return '';
  if (!rows[1].every(function (c) { return /^:?-{3,}:?$/.test(c); })) return '';
  var aligns = rows[1].map(tableAlignOf), head = rows[0], body = rows.slice(2);
  /* Baris terakhir berlabel Total/Jumlah/Subtotal dirender sebagai <tfoot>
     agar tampil sebagai baris rekap dan ikut tersimpan di markdown. */
  var total = body.length > 1 && isTotalLabel(body[body.length - 1][0]) ? body.pop() : null;
  /* Kolom angka otomatis rata kanan bila perataan tidak ditentukan penulis. */
  var auto = aligns.map(function (al, i) {
    if (al || i === 0) return false;
    var filled = 0, num = 0;
    body.forEach(function (r) {
      var t = tablePlain(r[i]); if (!t) return;
      filled++; if (tableNumber(t) != null) num++;
    });
    return filled > 0 && num / filled >= 0.6;
  });
  function attr(i) {
    var al = aligns[i] || (auto[i] ? 'right' : '');
    if (al === 'right') return forEditor ? ' style="text-align:right"' : ' class="ta-r"';
    if (al === 'center') return forEditor ? ' style="text-align:center"' : ' class="ta-c"';
    return '';
  }
  function cell(tag, value, i, ro) {
    var html = inlineFn(value);
    if (forEditor && !html && !ro) html = '<br>';
    return '<' + tag + (tag === 'th' ? ' scope="col"' : '') + (ro ? ' contenteditable="false"' : '') + attr(i) + '>' + html + '</' + tag + '>';
  }
  function row(r, tag, ro) {
    return '<tr>' + r.map(function (c, i) { return cell(tag, c, i, ro); }).join('') + '</tr>';
  }
  return '<div class="art-table-wrap"><table class="art-table"><thead>' +
    row(head, 'th') + '</thead><tbody>' +
    body.map(function (r) { return row(r, 'td'); }).join('') +
    '</tbody>' + (total ? '<tfoot class="art-total">' + row(total, 'td', true) + '</tfoot>' : '') +
    '</table></div>';
}
function tableCellAlign(cell) {
  var al = (cell && cell.style && cell.style.textAlign) || (cell && cell.getAttribute && cell.getAttribute('align')) || '';
  if (/right/i.test(al) || (cell && cell.classList && cell.classList.contains('ta-r'))) return 'right';
  if (/center/i.test(al) || (cell && cell.classList && cell.classList.contains('ta-c'))) return 'center';
  return 'left';
}
function tableToMarkdown(table, inlineFn) {
  var rows = [].slice.call(table.rows || []);
  if (!rows.length) return '';
  var headRow = table.tHead && table.tHead.rows[0] ? table.tHead.rows[0] : rows[0];
  var headCells = [].slice.call(headRow.children);
  if (!headCells.length) return '';
  var width = headCells.length;
  function cellText(cell) {
    if (!cell) return '';
    return String(inlineFn(cell) || '').replace(/\\/g, '\\\\').replace(/\|/g, '\\|').replace(/\r?\n/g, ' ').replace(/\s+/g, ' ').trim();
  }
  var lines = [
    '| ' + headCells.map(cellText).join(' | ') + ' |',
    '| ' + headCells.map(function (cell) { var al = tableCellAlign(cell); return al === 'right' ? '---:' : al === 'center' ? ':---:' : '---'; }).join(' | ') + ' |'
  ];
  rows.forEach(function (tr) {
    if (tr === headRow) return;
    var cells = [].slice.call(tr.children), out = [];
    for (var i = 0; i < width; i++) out.push(cellText(cells[i]));
    lines.push('| ' + out.join(' | ') + ' |');
  });
  return lines.join('\n');
}
/* Total otomatis: jumlahkan kolom angka pada baris <tfoot>. Dipanggil setiap
   kali isi tabel berubah agar baris rekap selalu sesuai data di atasnya. */
function tableFormatNumber(n) {
  var neg = n < 0; n = Math.abs(n);
  var parts = String(Math.round(n * 100) / 100).split('.');
  var out = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  if (parts[1]) out += ',' + parts[1];
  return (neg ? '-' : '') + out;
}
function refreshTableTotals(table) {
  if (!table) return;
  var row = table.querySelector('tfoot tr');
  if (!row) return;
  var head = table.tHead && table.tHead.rows[0];
  var width = head ? head.children.length : row.children.length;
  var bodyRows = table.tBodies && table.tBodies[0] ? [].slice.call(table.tBodies[0].rows) : [];
  for (var i = 0; i < width; i++) {
    var cell = row.children[i]; if (!cell) continue;
    cell.setAttribute('contenteditable', 'false');
    if (i === 0) { if (!tablePlain(cell.textContent)) cell.textContent = 'Total'; continue; }
    var sum = 0, found = false;
    bodyRows.forEach(function (tr) {
      var td = tr.children[i]; if (!td) return;
      var v = tableNumber(td.textContent);
      if (v != null) { sum += v; found = true; }
    });
    cell.textContent = found ? tableFormatNumber(sum) : '';
    if (found) cell.style.textAlign = 'right';
  }
}
function articleMarkdownHTML(s) {
  var blocks = String(s || '').replace(/\r/g, '').split(/\n\s*\n/).filter(function (b) { return b.trim(); });
  var html = blocks.map(function (block) {
    var lines = block.split('\n'), first = lines[0].trim(), m;
    if ((m = first.match(/^#{2,3}\s+(.+)$/))) return '<h2>' + articleInlineHTML(m[1]) + '</h2>';
    var tbl = markdownTableHTML(lines, articleInlineHTML, true);
    if (tbl) return tbl;
    if (lines.every(function (line) { return /^\s*[-*]\s+/.test(line); })) return '<ul>' + lines.map(function (line) { return '<li>' + articleInlineHTML(line.replace(/^\s*[-*]\s+/, '')) + '</li>'; }).join('') + '</ul>';
    if (lines.every(function (line) { return /^\s*\d+[.)]\s+/.test(line); })) return '<ol>' + lines.map(function (line) { return '<li>' + articleInlineHTML(line.replace(/^\s*\d+[.)]\s+/, '')) + '</li>'; }).join('') + '</ol>';
    if (lines.every(function (line) { return /^\s*&gt;\s?/.test(esc(line)); })) return '<blockquote><p>' + articleInlineHTML(lines.map(function (line) { return line.replace(/^\s*>\s?/, ''); }).join('\n')) + '</p></blockquote>';
    return '<p>' + articleInlineHTML(lines.join('\n')) + '</p>';
  }).join('');
  /* Tabel di akhir artikel: sediakan paragraf kosong agar kursor bisa
     diletakkan setelah tabel saat artikel dibuka kembali. Paragraf kosong
     ini tidak ikut tersimpan karena artikelEditorMarkdown membuangnya. */
  if (/<\/table><\/div>$/.test(html)) html += '<p><br></p>';
  return html;
}
function articleEditorMarkdown(root) {
  function inline(node) {
    if (node.nodeType === 3) return node.nodeValue;
    if (node.nodeType !== 1) return '';
    var tag = node.tagName.toLowerCase(), body = [].map.call(node.childNodes, inline).join('');
    if (tag === 'br') return '\n';
    if (tag === 'strong' || tag === 'b') return '**' + body + '**';
    if (tag === 'em' || tag === 'i') return '*' + body + '*';
    if (tag === 'u') return '<u>' + body + '</u>';
    if (tag === 's' || tag === 'strike' || tag === 'del') return '~~' + body + '~~';
    /* Ukuran & perataan disimpan sebagai span pembawa gaya terbatas; nilai
       dibatasi ke daftar aman agar tidak ada gaya sembarang masuk ke artikel. */
    if (tag === 'span') {
      var fs = node.getAttribute('data-fs'), al = node.getAttribute('data-al');
      var open = '', close = '';
      if (fs && /^\d{1,2}$/.test(fs)) { open += '<size=' + fs + '>'; close = '</size>' + close; }
      if (al && /^(left|center|right)$/.test(al)) { open += '<align=' + al + '>'; close = '</align>' + close; }
      return open + body + close;
    }
    if (tag === 'a') { var href = node.getAttribute('href') || ''; return /^https?:\/\//i.test(href) ? '[' + body + '](' + href + ')' : body; }
    return body;
  }
  function block(node) {
    if (node.nodeType === 3) return node.nodeValue.trim();
    if (node.nodeType !== 1) return '';
    var tag = node.tagName.toLowerCase();
    if (tag === 'table') return tableToMarkdown(node, inline);
    if (tag === 'div' && node.classList && node.classList.contains('art-table-wrap')) {
      /* Hanya pembungkus tabel (art-table-wrap) yang dikonversi; div lain
         yang juga memuat teks jangan sampai kehilangan isinya. */
      var tbl = node.querySelector('table');
      if (tbl) return tableToMarkdown(tbl, inline);
    }
    if (tag === 'ul' || tag === 'ol') return [].map.call(node.children, function (li, i) { return (tag === 'ul' ? '- ' : (i + 1) + '. ') + inline(li).trim(); }).join('\n');
    if (tag === 'blockquote') return inline(node).split('\n').map(function (line) { return '> ' + line; }).join('\n');
    var value = inline(node).trim();
    /* Perataan blok (tombol Kiri/Tengah/Kanan) disimpan sebagai penanda agar
       ikut tersimpan di sumber markdown dan dapat dirender ulang. */
    var al = node.style && node.style.textAlign;
    if (al && /^(left|center|right)$/.test(al) && value) value = '<align=' + al + '>' + value + '</align>';
    if (/^h[1-6]$/.test(tag)) return '## ' + value;
    return value;
  }
  return [].map.call(root.childNodes, block).filter(Boolean).join('\n\n').trim();
}
/* Dialog tabel: pengguna menentukan kolom, jumlah baris, dan kolom angka
   yang rata kanan. Tabel disisipkan ke editor sebagai HTML, lalu diubah lagi
   menjadi markdown saat disimpan agar tetap satu format dengan isi artikel. */
function openTableDialog(editor, sync) {
  var old = document.querySelector('.tbl-backdrop'); if (old) old.remove();
  var wrap = document.createElement('div');
  wrap.className = 'tbl-backdrop';
  wrap.innerHTML = '<div class="tbl-dialog" role="dialog" aria-modal="true" aria-labelledby="tblTitle">' +
    '<div class="tbl-head"><h3 id="tblTitle">Sisipkan tabel</h3><button type="button" class="tbl-x" data-tbl-cancel aria-label="Tutup">&times;</button></div>' +
    '<p class="tbl-hint">Cocok untuk laporan keuangan. Tulis nama kolom, tentukan jumlah baris data, lalu isi sel langsung di editor.</p>' +
    '<label class="tbl-fld">Nama kolom <input class="in" id="tblCols" value="No | Uraian | Jumlah (Rp)" maxlength="240"></label>' +
    '<div class="tbl-row"><label class="tbl-fld">Jumlah baris data <input class="in" id="tblRows" type="number" min="1" max="40" value="5"></label><label class="tbl-fld">Kolom rata kanan <input class="in" id="tblRight" value="3" placeholder="Contoh: 3,4"></label></div>' +
    '<label class="tbl-check"><input type="checkbox" id="tblTotal" checked><span>Baris <b>Total</b> otomatis di bawah tabel</span></label>' +
    '<small class="tbl-note">Nama kolom dipisahkan tanda <b>|</b>. Kolom rata kanan diisi nomor kolom (1 = kolom pertama), cocok untuk nominal rupiah. Baris Total menjumlahkan kolom angka dan diperbarui otomatis saat Anda mengetik.</small>' +
    '<div class="tbl-actions"><button type="button" class="btn o" data-tbl-cancel>Batal</button><button type="button" class="btn g" data-tbl-insert>Sisipkan tabel</button></div>' +
    '</div>';
  document.body.appendChild(wrap);
  var colsIn = $('#tblCols', wrap), rowsIn = $('#tblRows', wrap), rightIn = $('#tblRight', wrap);
  /* Simpan posisi kursor sebelum fokus pindah ke dialog. */
  var savedRange = null;
  try { var s0 = window.getSelection(); if (s0 && s0.rangeCount) { var r0 = s0.getRangeAt(0); if (editor.contains(r0.commonAncestorContainer)) savedRange = r0.cloneRange(); } } catch (e) {}
  colsIn.focus(); colsIn.select();
  function close() { wrap.remove(); document.removeEventListener('keydown', onKey); editor.focus(); }
  function onKey(e) { if (e.key === 'Escape') { e.preventDefault(); close(); } }
  document.addEventListener('keydown', onKey);
  wrap.addEventListener('click', function (e) { if (e.target === wrap) close(); });
  $$('[data-tbl-cancel]', wrap).forEach(function (b) { b.addEventListener('click', close); });
  $('[data-tbl-insert]', wrap).addEventListener('click', function () {
    var cols = String(colsIn.value || '').split('|').map(function (s) { return s.replace(/\s+/g, ' ').trim(); }).filter(Boolean);
    if (cols.length < 2 || cols.length > 10) return toast('Isi 2–10 nama kolom, dipisahkan tanda |.', 1);
    var n = parseInt(rowsIn.value, 10); if (!(n >= 1 && n <= 40)) return toast('Jumlah baris data harus 1–40.', 1);
    var right = {};
    String(rightIn.value || '').split(/[,;\s]+/).forEach(function (v) { var i = parseInt(v, 10); if (i >= 1 && i <= cols.length) right[i - 1] = true; });
    var table = document.createElement('table');
    table.className = 'art-table';
    var thead = document.createElement('thead'), trh = document.createElement('tr');
    cols.forEach(function (c, i) { var th = document.createElement('th'); th.scope = 'col'; th.textContent = c; if (right[i]) th.style.textAlign = 'right'; trh.appendChild(th); });
    thead.appendChild(trh); table.appendChild(thead);
    var tbody = document.createElement('tbody');
    for (var r = 0; r < n; r++) {
      var tr = document.createElement('tr');
      for (var c = 0; c < cols.length; c++) { var td = document.createElement('td'); td.innerHTML = '<br>'; if (right[c]) td.style.textAlign = 'right'; tr.appendChild(td); }
      tbody.appendChild(tr);
    }
    table.appendChild(tbody);
    if ($('#tblTotal', wrap).checked) {
      /* Baris rekap: sel dikunci (contenteditable=false) dan diisi ulang oleh
         refreshTableTotals setiap kali data berubah. */
      var tfoot = document.createElement('tfoot'), trt = document.createElement('tr');
      tfoot.className = 'art-total';
      for (var t = 0; t < cols.length; t++) {
        var tdt = document.createElement('td');
        tdt.textContent = t === 0 ? 'Total' : '';
        tdt.setAttribute('contenteditable', 'false');
        if (right[t]) tdt.style.textAlign = 'right';
        trt.appendChild(tdt);
      }
      tfoot.appendChild(trt); table.appendChild(tfoot);
      refreshTableTotals(table);
    }
    var sel = window.getSelection(), inserted = false;
    if (savedRange) {
      try {
        /* Sisipkan sebagai blok sendiri, bukan di dalam <p>, agar struktur
           HTML tetap valid dan tabel tampil penuh. */
        var top = savedRange.startContainer;
        while (top && top !== editor && top.parentNode !== editor) top = top.parentNode;
        if (top && top.nodeType !== 1) top = top.parentNode;
        if (top && top !== editor) {
          if (top.tagName === 'LI' && top.parentNode) top = top.parentNode;
          editor.insertBefore(table, top.nextSibling);
        } else {
          savedRange.deleteContents(); savedRange.insertNode(table);
        }
        inserted = true;
      } catch (e) {}
    }
    if (!inserted) editor.appendChild(table);
    var p = document.createElement('p'); p.innerHTML = '<br>';
    if (inserted && table.parentNode) table.parentNode.insertBefore(p, table.nextSibling); else editor.appendChild(p);
    close(); sync();
    try {
      var first = table.querySelector('tbody td') || table.querySelector('th');
      if (first && sel) { var r2 = document.createRange(); r2.selectNodeContents(first); sel.removeAllRanges(); sel.addRange(r2); }
    } catch (e) {}
  });
}
function initArticleEditor(form) {
  $$('.article-editor', form).forEach(function (editor) {
    var wrap = editor.closest('.fld'), source = $('.article-source', wrap), toolbar = $('.article-toolbar', wrap);
    var savedSizeRange = null;
    editor.innerHTML = articleMarkdownHTML(source.value);
    function sync() { source.value = articleEditorMarkdown(editor); source.dispatchEvent(new Event('input', { bubbles: true })); }
    function rememberSizeSelection() {
      var sel = window.getSelection();
      if (!sel || !sel.rangeCount || sel.isCollapsed) return;
      var range = sel.getRangeAt(0);
      if (editor.contains(range.startContainer) && editor.contains(range.endContainer)) savedSizeRange = range.cloneRange();
    }
    /* Perbarui baris Total lebih dulu, lalu simpan markdown agar angka rekap
       tidak tertinggal satu ketikan. Bila event tidak berasal dari sel tabel
       (mis. urungkan/redo), semua tabel di editor tetap dihitung ulang. */
    editor.addEventListener('input', function (e) {
      var tbl = e.target && e.target.closest ? e.target.closest('table') : null;
      if (tbl) refreshTableTotals(tbl);
      else [].forEach.call(editor.querySelectorAll('table'), refreshTableTotals);
      sync();
    });
    /* Tampilkan gaya terbatas dari penanda <size=n>/<align=…> agar penulis
       melihat hasilnya langsung di editor. */
    function paintMarks() {
      [].forEach.call(editor.querySelectorAll('span[data-fs]'), function (el) { var n = +el.getAttribute('data-fs'); if (n >= 12 && n <= 72) el.style.fontSize = n + 'px'; });
      [].forEach.call(editor.querySelectorAll('span[data-al]'), function (el) { var a = el.getAttribute('data-al'); if (/^(left|center|right)$/.test(a)) el.style.textAlign = a; });
    }
    paintMarks();
    editor.addEventListener('mouseup', rememberSizeSelection);
    editor.addEventListener('keyup', rememberSizeSelection);
    function applySize(px) {
      var sel = window.getSelection();
      if (!sel || !sel.rangeCount || sel.isCollapsed) { toast('Pilih teks yang akan diubah ukurannya.', 1); return; }
      var range = sel.getRangeAt(0), fullSizeSpan = null, start = range.startContainer;
      while (start && start !== editor) {
        if (start.nodeType === 1 && start.matches('span[data-fs]') && start.contains(range.endContainer) && range.toString() === start.textContent) fullSizeSpan = start;
        start = start.parentNode;
      }
      function unwrapSizeMarks(root) {
        if (!root.querySelectorAll) return;
        [].forEach.call(root.querySelectorAll('span[data-fs]'), function (mark) {
          if (!mark.parentNode) return;
          var parent = mark.parentNode;
          while (mark.firstChild) parent.insertBefore(mark.firstChild, mark);
          parent.removeChild(mark);
        });
      }
      if (fullSizeSpan) {
        unwrapSizeMarks(fullSizeSpan);
        fullSizeSpan.setAttribute('data-fs', String(px));
        fullSizeSpan.style.fontSize = px + 'px';
        sel.removeAllRanges();
        var existingRange = document.createRange(); existingRange.selectNodeContents(fullSizeSpan); sel.addRange(existingRange);
        sync();
        return;
      }
      var span = document.createElement('span');
      span.setAttribute('data-fs', String(px));
      span.style.fontSize = px + 'px';
      try {
        var fragment = range.extractContents();
        unwrapSizeMarks(fragment);
        span.appendChild(fragment); range.insertNode(span);
      } catch (e) { toast('Tidak dapat mengubah ukuran teks itu.', 1); return; }
      sel.removeAllRanges();
      var r2 = document.createRange(); r2.selectNodeContents(span); sel.addRange(r2);
      sync();
    }
    editor.addEventListener('paste', function (e) { e.preventDefault(); var text = (e.clipboardData || window.clipboardData).getData('text/plain'); document.execCommand('insertText', false, text); });
    toolbar.addEventListener('mousedown', function (e) { if (e.target.closest('button')) e.preventDefault(); });
    var sizeSelect = $('[data-editor-size]', toolbar);
    if (sizeSelect) {
      sizeSelect.addEventListener('pointerdown', rememberSizeSelection);
      sizeSelect.addEventListener('mousedown', rememberSizeSelection);
      sizeSelect.addEventListener('change', function () {
        var px = +sizeSelect.value, range = savedSizeRange;
        sizeSelect.value = '';
        if (!px) return;
        if (!range || !editor.contains(range.startContainer) || !editor.contains(range.endContainer)) {
          var sel = window.getSelection();
          range = sel && sel.rangeCount && !sel.isCollapsed ? sel.getRangeAt(0).cloneRange() : null;
        }
        editor.focus();
        var sel = window.getSelection();
        if (range && sel) { sel.removeAllRanges(); sel.addRange(range); }
        savedSizeRange = null;
        applySize(px);
      });
    }
    toolbar.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return; editor.focus();
      if (b.hasAttribute('data-editor-table')) { openTableDialog(editor, sync); return; }
      if (b.hasAttribute('data-editor-block')) document.execCommand('formatBlock', false, b.getAttribute('data-editor-block'));
      else {
        var cmd = b.getAttribute('data-editor-cmd');
        if (cmd === 'createLink') { var selected = window.getSelection().toString(); if (!selected) return toast('Pilih teks yang akan dijadikan tautan.', 1); var url = prompt('Masukkan alamat tautan (https://…)'); if (!url) return; try { var parsed = new URL(url, location.href); if (!/^https?:$/.test(parsed.protocol)) throw new Error(); url = parsed.href; } catch (_) { return toast('Alamat tautan harus menggunakan http:// atau https://.', 1); } document.execCommand(cmd, false, url); }
        else document.execCommand(cmd, false, null);
      }
      sync();
    });
  });
}
function ytId(s) { s = String(s || '').trim(); var m = s.match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([\w-]{11})/); return m ? m[1] : s; }
/* FASE 11D-C: slug berita. Normalisasi judul menjadi slug aman. */
function slugify(s) {
  var v = String(s == null ? '' : s);
  try { v = v.normalize('NFKD').replace(/[\u0300-\u036f]/g, ''); } catch (_) {}
  v = v.toLowerCase().replace(/['\u2018\u2019\u201c\u201d`]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  v = v.slice(0, 100).replace(/-+$/g, '');
  if (/^\d+$/.test(v)) v = 'artikel-' + v;
  return v || 'artikel';
}
/* Daftar slug yang sudah dipakai berita lain (kecuali excludeId). */
async function beritaSlugMap(excludeId) {
  var r = await sb.from('content_items').select('id,data').eq('type', 'berita');
  if (r.error) throw r.error;
  var used = {};
  (r.data || []).forEach(function (row) {
    if (excludeId && row.id === excludeId) return;
    var s = row.data && row.data.slug;
    if (s) used[s] = true;
  });
  return used;
}
async function uniqueBeritaSlug(base, excludeId) {
  var used = await beritaSlugMap(excludeId), s = base, n = 2;
  while (used[s]) { s = base + '-' + n; n++; }
  return s;
}
function readField(w, f) {
  if (f.t === 'excel') return undefined;
  var el = f.t === 'editor' ? $('.article-source', w) : $('.in', w);
  if (f.t === 'bool') return el.checked;
  if (f.t === 'images') return $$('.it', w).map(function (e) { return e.getAttribute('data-u'); });
  if (f.t === 'files') return $$('.fileit', w).map(function (e) { return { url: e.getAttribute('data-u'), nama: e.getAttribute('data-n'), ukuran: Number(e.getAttribute('data-s')) || 0 }; });
  if (f.t === 'kasdata') { try { var arr = JSON.parse(el.value || '[]'); return Array.isArray(arr) ? arr : []; } catch (e) { return []; } }
  if (f.t === 'repeat') return $$('.rrow', w).map(function (row) { return readForm(row, f.sub); });
  if (f.t === 'num') return el.value === '' ? '' : Number(el.value);
  var v = el.value.trim(); if (f.k === 'youtube') v = ytId(v); return v;
}
function readForm(rootEl, F) { var o = {}; F.forEach(function (f) { var w = fieldWrap(rootEl, f.k); if (!w) return; var v = readField(w, f); if (v !== undefined) o[f.k] = v; }); return o; }
function validate(rootEl, F, data) {
  var ok = true;
  F.forEach(function (f) {
    var w = fieldWrap(rootEl, f.k); if (!w) return;
    var v = data[f.k], m = '';
    var empty = v == null || v === '' || (Array.isArray(v) && !v.length);
    if (f.req && empty) m = 'Wajib diisi.';
    else if (f.k === 'youtube' && v && !/^[\w-]{11}$/.test(v)) m = 'Tautan/ID YouTube tidak dikenali.';
    else if (f.t === 'url' && v && !/^https?:\/\//.test(v)) m = 'Harus diawali http:// atau https://';
    else if (f.k === 'wa' && v && !/^62\d{8,13}$/.test(v)) m = 'Format 62 diikuti angka, tanpa spasi atau tanda hubung.';

    else if (f.t === 'repeat') { $$('.rrow', w).forEach(function (row, i) { if (!validate(row, f.sub, v[i])) m = m || 'Lengkapi isian yang ditandai.'; }); }
    w.classList.toggle('err', !!m); var em = $('.em', w); if (em) em.textContent = m; if (m) ok = false;
  });
  return ok;
}

/* ---------- gambar ---------- */
function shrink(file, max, png) {
  return new Promise(function (res, rej) {
    var fr = new FileReader(); fr.onerror = function () { rej(new Error('Berkas tidak terbaca')); };
    fr.onload = function () { var im = new Image(); im.onerror = function () { rej(new Error('Berkas bukan gambar yang valid')); }; im.onload = function () {
      var k = Math.min(1, max / Math.max(im.width, im.height)), cv = document.createElement('canvas'); cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k); cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
      var keepPng = png || /png/.test(file.type); var tp = keepPng ? 'image/png' : 'image/webp';
      cv.toBlob(function (b) { if (b && b.type === tp) return res(b); cv.toBlob(function (b2) { b2 ? res(b2) : rej(new Error('Gagal memproses gambar')); }, keepPng ? 'image/png' : 'image/jpeg', .86); }, tp, .86); };
      im.src = fr.result; };
    fr.readAsDataURL(file);
  });
}
function upload(file, folder, max, png) {
  if (file.size > 5 * 1024 * 1024) return Promise.reject(new Error('Ukuran berkas maksimal 5 MB (sesuai batas bucket media).'));
  return shrink(file, max, png).then(function (b) {
    var ext = b.type === 'image/png' ? 'png' : b.type === 'image/webp' ? 'webp' : 'jpg', path = folder + '/' + new Date().getFullYear() + '/' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6) + '.' + ext;
    return sb.storage.from('media').upload(path, b, { contentType: b.type, cacheControl: '31536000' }).then(function (r) { if (r.error) throw r.error; return sb.storage.from('media').getPublicUrl(path).data.publicUrl; });
  });
}
/* Lampiran PDF: tidak dikompres, diunggah apa adanya ke bucket "dokumen".
   Batas 10 MB mengikuti konfigurasi bucket pada patch SQL. */
function uploadDoc(file) {
  return new Promise(function (res, rej) {
    var nama = String(file.name || 'Dokumen.pdf');
    if (file.type !== 'application/pdf' && !/\.pdf$/i.test(nama)) return rej(new Error('Hanya berkas PDF yang dapat dilampirkan.'));
    if (file.size > 10 * 1024 * 1024) return rej(new Error('Ukuran PDF maksimal 10 MB.'));
    var path = 'berita/' + new Date().getFullYear() + '/' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6) + '.pdf';
    sb.storage.from('dokumen').upload(path, file, { contentType: 'application/pdf', cacheControl: '31536000' }).then(function (r) {
      if (r.error) throw r.error;
      res({ url: sb.storage.from('dokumen').getPublicUrl(path).data.publicUrl, nama: nama, ukuran: file.size });
    }).catch(rej);
  });
}
function bindForm(el) {
  el.addEventListener('input', function () { S.dirty = true; });
  el.addEventListener('change', function (e) {
    var t = e.target;
    if (t.type === 'file' && t.closest && t.closest('.xls')) { if (t.files && t.files.length) readExcelInto(t.closest('.xls'), t.files[0]); return; }
    S.dirty = true;
    if (t.type !== 'file' || !t.files.length) return;
    var fbox = t.closest('.files');
    if (fbox) {
      var docs = [].slice.call(t.files), flim = +fbox.getAttribute('data-max') || 5, fhave = $$('.fileit', fbox).length;
      if (fhave + docs.length > flim) { toast('Maksimal ' + flim + ' lampiran PDF.', 1); t.value = ''; return; }
      toast('Mengunggah lampiran…');
      Promise.all(docs.map(uploadDoc)).then(function (items) {
        var add = $('label', fbox);
        items.forEach(function (d) { add.insertAdjacentHTML('beforebegin', fileItem(d)); });
        toast('Lampiran terunggah.'); t.value = '';
      }).catch(function (e) { toast('Gagal mengunggah: ' + errMsg(e), 1); t.value = ''; });
      return;
    }
    var box = t.closest('.img') || t.closest('.imgs'); if (!box) return;
    var files = [].slice.call(t.files), folder = box.getAttribute('data-f'), png = box.getAttribute('data-png') === '1';
    var max = +(box.getAttribute('data-size') || box.getAttribute('data-max') || 1600);
    if (box.classList.contains('imgs')) { var lim = +box.getAttribute('data-max'); var have = $$('.it', box).length; if (lim && have + files.length > lim) { toast('Maksimal ' + lim + ' gambar.', 1); t.value = ''; return; } }
    toast('Mengunggah…');
    Promise.all(files.map(function (f) { return upload(f, folder, max, png); })).then(function (urls) {
      if (box.classList.contains('img')) { $('.in', box).value = urls[0]; var th = $('.thumb', box); th.style.backgroundImage = 'url(\'' + safeMediaURL(urls[0]) + '\')'; th.textContent = ''; }
      else urls.forEach(function (u) { var lab = $('label', box); lab.insertAdjacentHTML('beforebegin', imgItem(u)); });
      toast('Gambar terunggah.'); t.value = '';
    }).catch(function (e) { toast('Gagal mengunggah: ' + errMsg(e), 1); t.value = ''; });
  });
  el.addEventListener('click', function (e) {
    var b = e.target.closest('[data-act]'); if (!b) return; var a = b.getAttribute('data-act');
    if (a === 'imgdel') { var bx = b.closest('.img'); $('.in', bx).value = ''; var th = $('.thumb', bx); th.style.backgroundImage = ''; th.textContent = 'Belum ada'; S.dirty = true; }
    if (a === 'imgrm') { b.closest('.it').remove(); S.dirty = true; }
    if (a === 'filedel') { b.closest('.fileit').remove(); S.dirty = true; }
    if (a === 'xls-apply') { applyExcelToForm(b.closest('.xls')); }
    if (a === 'xls-cancel') {
      var xb = b.closest('.xls'); if (!xb) return;
      xb.__parsed = null;
      var xi = $('.xls-file', xb); if (xi) xi.value = '';
      var xr = $('.xls-result', xb); if (xr) { xr.hidden = true; xr.innerHTML = ''; }
    }
    if (a === 'kasclear') {
      var kd = b.closest('.kasdata'); if (!kd) return;
      setKasData(el, kd.getAttribute('data-kind'), []);
      S.dirty = true;
      toast('Data dikosongkan dari formulir. Klik Simpan untuk menyimpan.');
    }
    if (a === 'kasrowdel') {
      var kd2 = b.closest('.kasdata'); if (!kd2) return;
      var hid = $('.in', kd2), list = [];
      try { list = JSON.parse(hid.value || '[]'); } catch (er) { list = []; }
      var idx = Number(b.getAttribute('data-i'));
      if (Array.isArray(list) && idx >= 0 && idx < list.length) {
        list.splice(idx, 1);
        setKasData(el, kd2.getAttribute('data-kind'), list);
        S.dirty = true;
        toast('Satu baris data dihapus dari formulir. Klik Simpan untuk menyimpan.');
      }
    }
    if (a === 'rdel') { b.closest('.rrow').remove(); S.dirty = true; }
    if (a === 'radd') { var f = el.__F.filter(function (x) { return x.k === b.getAttribute('data-k'); })[0], rep = $('.rep', b.parentNode); rep.insertAdjacentHTML('beforeend', rowHTML(f, {}, $$('.rrow', rep).length)); S.dirty = true; }
  });
}

/* ---------- tampilan ---------- */
async function viewHome() {
  var results = await Promise.all([
    sb.from('content_items').select('type,published,tanggal:data->>tanggal,tinjauan:data->>tinjauan'),
    sb.from('content_items').select('id,type,data,published,updated_at').order('updated_at', { ascending: false }).limit(12)
  ]);
  var r = results[0], recent = results[1];
  if (r.error) return toast(errMsg(r.error), 1);
  if (recent.error) return toast(errMsg(recent.error), 1);
  /* Hitung draf lewat itemStatus(): artikel "menunggu tinjauan" dan "ditolak"
     juga belum terbit, tetapi bukan draf, jadi tidak boleh ikut dihitung. */
  var n = {}, d = {}; (r.data || []).forEach(function (x) { n[x.type] = (n[x.type] || 0) + 1; if (itemStatus(x) === 'draft') d[x.type] = (d[x.type] || 0) + 1; });
  var un = Object.keys(COLS).filter(function (k) { return !(S.set.managed && S.set.managed[k]); });
  var cards = Object.keys(COLS).filter(function (k) { return can(COLS[k]); }).map(function (k) { return '<a class="stat" data-nav href="#/' + k + '"><b>' + (n[k] || 0) + '</b><span>' + COLS[k].l + (d[k] ? ' · ' + d[k] + ' draf' : '') + '</span></a>'; }).join('');
  var draftCount = d.berita || 0;
  var attention = '<div class="task-grid"><a class="task-card" data-nav href="#/berita?status=draft"><span class="task-label">Draf berita</span><b>' + draftCount + '</b><small>' + (draftCount ? 'Buka daftar draf untuk ditinjau atau dilanjutkan.' : 'Tidak ada draf berita yang menunggu.') + '</small></a>';
  if (canMembersView()) attention += '<a class="task-card" data-nav href="#/members?status=pending"><span class="task-label">Verifikasi KTA</span><b id="memCount">…</b><small id="memHint">Memeriksa pendaftaran anggota.</small></a>';
  if (window.MWCLAYANAN && window.MWCLAYANAN.visible()) attention += '<a class="task-card" data-nav href="#/pendaftaran"><span class="task-label">Pendaftaran layanan baru</span><b id="layCount">…</b><small id="layHint">Memeriksa inbox layanan.</small></a>';
  attention += '</div>';
  var latest = (recent.data || []).filter(function (x) { return COLS[x.type] && can(COLS[x.type], x.data); }).slice(0, 5);
  var latestHTML = '<section class="recent-panel"><div class="section-head"><div><h3>Terakhir diperbarui</h3><p>Konten yang paling baru disentuh di CMS.</p></div></div>' + (latest.length ? '<ul class="recent-list">' + latest.map(function (x) { var c = COLS[x.type], title = c.ti(x.data) || '(tanpa judul)', date = x.updated_at ? new Date(x.updated_at).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : ''; return '<li><a data-nav href="#/' + x.type + '/' + encodeURIComponent(x.id) + '"><span><b>' + esc(title) + '</b><small>' + esc(c.l) + (date ? ' · ' + esc(date) : '') + '</small></span>' + statusChip(x) + '</a></li>'; }).join('') + '</ul>' : '<div class="empty">Belum ada konten terbaru yang dapat Anda kelola.</div>') + '</section>';
  shell('Ringkasan', '', (isAdmin() && un.length ? '<div class="note">Jenis konten berikut belum dikelola CMS, jadi situs masih memakai data bawaan: <b>' + un.map(function (k) { return COLS[k].l; }).join(', ') + '</b>. Jalankan <code>supabase/seed.sql</code> atau aktifkan dari halaman masing-masing.</div>' : '') + attention + '<div class="section-head"><div><h3>Kelola konten</h3><p>Ringkasan data yang dapat Anda akses.</p></div></div><div class="grid">' + cards + '</div>' + latestHTML);
  function loadMembers() {
    if (!canMembersView()) return;
    sb.from('profiles').select('status').then(function (mr) {
      var count = $('#memCount'), hint = $('#memHint');
      if (!count || !hint) return;
      if (mr.error || !mr.data) { count.textContent = '—'; hint.textContent = 'Status verifikasi tidak tersedia.'; return; }
      var pending = mr.data.filter(function (x) { return x.status === 'pending'; }).length;
      count.textContent = String(pending);
      hint.textContent = pending ? 'Perlu diperiksa oleh pengelola.' : 'Tidak ada pendaftaran yang menunggu.';
    }).catch(function () {
      var count = $('#memCount'), hint = $('#memHint');
      if (count) count.textContent = '—';
      if (hint) hint.textContent = 'Status verifikasi tidak tersedia.';
    });
  }
  function loadLayanan() {
    if (!window.MWCLAYANAN || !window.MWCLAYANAN.visible()) return;
    window.MWCLAYANAN.summary().then(function (s) {
      var count = $('#layCount'), hint = $('#layHint');
      if (!count || !hint) return;
      count.textContent = String(s.baru);
      hint.textContent = s.baru
        ? 'Perlu ditindaklanjuti (total ' + s.total + ' aktif).'
        : (s.total ? 'Tidak ada yang berstatus baru (' + s.total + ' aktif).' : 'Belum ada pendaftaran aktif.');
    }).catch(function () {
      var count = $('#layCount'), hint = $('#layHint');
      if (count) count.textContent = '—';
      if (hint) hint.textContent = 'Inbox layanan belum dapat dimuat.';
    });
  }
  loadMembers();
  loadLayanan();
}
async function loadItems(key) { var r = await sb.from('content_items').select('*').eq('type', key).order('sort', { ascending: true }).order('created_at', { ascending: true }); if (r.error) throw r.error; S.items[key] = r.data || []; return S.items[key]; }
async function viewList(key, q, flt, pub) {
  var c = COLS[key]; if (!c) return viewHome(); if (!can(c)) return noAccess();
  pub = pub || '';
  try { await loadItems(key); } catch (e) { return toast(errMsg(e), 1); }
  var list = S.items[key].slice(); if (c.ord === 'date') list.sort(function (a, b) { return String(b.data.tanggal || '').localeCompare(String(a.data.tanggal || '')); });
  var ff = c.filter && c.F.filter(function (f) { return f.k === c.filter; })[0];
  var shown = list.filter(function (x) { var st = itemStatus(x); return (can(c, x.data) || isAdmin() || S.me.role === 'pengurus' && key === 'berita') && (isAdmin() || S.me.role === 'pengurus' && key === 'berita' || S.me.role === 'pengurus' || S.me.role === 'editor' || x.created_by === (S.user.email || '').toLowerCase()) && (!q || JSON.stringify(x.data).toLowerCase().indexOf(q.toLowerCase()) > -1) && (!flt || x.data[c.filter] === flt) && (!pub || st === pub); });
  var movable = !c.ord && !q && !pub;
  var rows = shown.map(function (x, i) {
    /* Selaras policy items_update di supabase/schema.sql:
       (can_edit DAN created_by = diri sendiri) ATAU can_review(type).
       can_review = super_admin, atau pengurus pada jenis 'berita'. */
    var me = (S.user.email || '').toLowerCase(), r = S.me.role;
    var writable = isAdmin()
      || (r === 'pengurus' && key === 'berita')
      || ((r === 'pengurus' || r === 'editor') && ['agenda','video','galeri','kegiatan','majelis'].indexOf(key) >= 0 && x.created_by === me)
      || (r === 'jurnalis' && key === 'berita' && ['Literasi','Opini'].indexOf((x.data && x.data.kategori) || '') >= 0 && x.created_by === me)
      || (r === 'ustadz' && key === 'tanya_jawab' && x.created_by === me);
    /* Editor/pengurus yang berhak menerbitkan dapat meninjau tulisan orang lain.
       Tombol tetap tampil untuk artikel yang sedang menunggu tinjauan, karena
       keputusan terbit/kembalikan berbeda dari sekadar menyunting. */
    var reviewable = key === 'berita' && (isAdmin() || r === 'pengurus' || r === 'editor') && !x.published && x.created_by !== me;
    /* Jurnalis tidak boleh menerbitkan sendiri (ditegakkan guard_publish di schema.sql). */
    var canPub = writable && !(r === 'jurnalis' && !x.published);
    var media = safeMediaURL(x.data.foto || x.data.logo), title = c.ti(x.data) || '(tanpa judul)';
    var thumb = media ? '<img class="row-thumb" src="' + esc(media) + '" alt="" loading="lazy">' : '';
    var more = '<details class="row-menu"><summary class="act" aria-label="Aksi lainnya" title="Aksi lainnya">•••</summary><div class="row-menu-items">' + (movable ? '<button class="act" data-mv="-1" data-id="' + x.id + '" title="Naikkan urutan">Naikkan</button><button class="act" data-mv="1" data-id="' + x.id + '" title="Turunkan urutan">Turunkan</button>' : '') + '<button class="act" data-dup="' + x.id + '">Salin sebagai draf</button><button class="act d" data-del="' + x.id + '">Hapus</button></div></details>';
    return '<tr><td class="t"><span class="row-title">' + thumb + '<span><b>' + esc(title) + '</b><small>' + esc(c.su(x.data)) + '</small></span></span></td><td class="hm">' + statusChip(x) + '</td><td class="a">' + (reviewable ? '<button class="act g" data-review="' + x.id + '">Tinjau</button>' : '') + (writable ? '<a class="act" data-nav href="#/' + key + '/' + x.id + '">Ubah</a>' + (canPub ? '<button class="act" data-pub="' + x.id + '">' + (x.published ? 'Sembunyikan' : 'Terbitkan') + '</button>' : '') + more : (reviewable ? '' : '<span class="chip">Hanya baca</span>')) + '</td></tr>';
  }).join('');
  var managed = S.set.managed && S.set.managed[key];
  shell(c.l, key, (!managed ? '<div class="note">Jenis ini belum dikelola CMS, jadi situs masih memakai data bawaan. ' + (isAdmin() ? '<button class="btn s" id="mng">Aktifkan pengelolaan</button> (situs akan memakai data di sini, termasuk bila kosong)' : 'Minta admin mengaktifkannya.') + '</div>' : '') +
    '<div class="panel"><div class="bar"><input type="search" id="q" placeholder="Cari…" value="' + esc(q || '') + '">' + (ff ? '<select id="flt" aria-label="Filter ' + esc(ff.l.toLowerCase()) + '"><option value="">Semua ' + esc(ff.l.toLowerCase()) + '</option>' + ff.o.map(function (o) { return '<option' + (o === flt ? ' selected' : '') + '>' + esc(o) + '</option>'; }).join('') + '</select>' : '') + '<select id="pubFilter" aria-label="Status publikasi"><option value="">Semua status</option><option value="published"' + (pub === 'published' ? ' selected' : '') + '>Terbit</option><option value="scheduled"' + (pub === 'scheduled' ? ' selected' : '') + '>Terjadwal</option><option value="review"' + (pub === 'review' ? ' selected' : '') + '>Menunggu tinjauan</option><option value="rejected"' + (pub === 'rejected' ? ' selected' : '') + '>Ditolak</option><option value="draft"' + (pub === 'draft' ? ' selected' : '') + '>Draf</option></select></div>' +
    (shown.length ? '<table><thead><tr><th>Judul</th><th class="hm">Status</th><th></th></tr></thead><tbody>' + rows + '</tbody></table>' : '<div class="empty">' + (list.length ? 'Tidak ada yang cocok.' : 'Belum ada data.') + '</div>') + '</div>',
    '<a class="btn" data-nav href="#/' + key + '/new">+ Tambah</a>');
  var qi = $('#q'); qi.addEventListener('input', function () { clearTimeout(qi.__t); qi.__t = setTimeout(function () { viewList(key, qi.value, $('#flt') && $('#flt').value, $('#pubFilter').value); var n = $('#q'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }, 250); });
  if ($('#flt')) $('#flt').onchange = function () { viewList(key, $('#q').value, this.value, $('#pubFilter').value); };
  $('#pubFilter').onchange = function () { viewList(key, $('#q').value, $('#flt') && $('#flt').value, this.value); };
  if ($('#mng')) $('#mng').onclick = function () { var m = Object.assign({}, S.set.managed || {}); m[key] = true; saveSet('managed', m).then(function () { toast('Pengelolaan diaktifkan.'); viewList(key); }).catch(function (e) { toast('Gagal mengaktifkan: ' + errMsg(e), 1); }); };
  $('.main').addEventListener('click', async function (e) {
    var b = e.target.closest('[data-del],[data-dup],[data-pub],[data-mv],[data-review]'); if (!b) return;
    try {
      if (b.hasAttribute('data-review')) {
        /* Tinjau tulisan penulis: setujui (terbit) atau kembalikan dengan catatan editor. */
        if (!isAdmin() && S.me.role !== 'pengurus' && S.me.role !== 'editor') throw new Error('Hanya editor atau pengurus yang dapat meninjau artikel.');
        var rv = S.items[key].filter(function (x) { return x.id === b.getAttribute('data-review'); })[0];
        if (!rv) return;
        /* Alur eksplisit: putuskan dulu, baru minta catatan bila mengembalikan. */
        var approve = confirm('OK = Setujui & terbitkan.\nBatal = Kembalikan ke penulis.\n\n' + (c.ti(rv.data) || '(tanpa judul)'));
        var note = '';
        var rvFuture = approve && isFutureDate(rv.data && rv.data.tanggal);
        if (!approve) {
          note = prompt('Catatan untuk penulis (alasan dikembalikan):', '');
          if (note === null) return;
        } else if (!confirm(rvFuture ? 'Konfirmasi terakhir: jadwalkan artikel ini terbit pada ' + fd(rv.data && rv.data.tanggal) + '?' : 'Konfirmasi terakhir: terbitkan artikel ini sekarang?')) { return; }
        var nextData = Object.assign({}, rv.data || {});
        nextData.tinjauan = approve ? 'disetujui' : 'ditolak';
        nextData.catatan_editor = approve ? '' : note.slice(0, 500);
        nextData.ditinjau_oleh = (S.user && S.user.email) || '';
        nextData.ditinjau_pada = new Date().toISOString().slice(0, 10);
        var rv2 = await sb.from('content_items').update({ data: nextData, published: !!approve }).eq('id', rv.id).select('id').single();
        if (rv2.error) throw rv2.error;
        toast(approve ? (rvFuture ? 'Artikel disetujui dan dijadwalkan terbit pada ' + fd(nextData.tanggal) + '.' : 'Artikel disetujui dan diterbitkan.') : 'Artikel dikembalikan ke penulis.');
        viewList(key, $('#q') && $('#q').value, $('#flt') && $('#flt').value, $('#pubFilter') && $('#pubFilter').value);
        return;
      }
      if (b.hasAttribute('data-del')) { if (!isAdmin()) throw new Error('Hanya Super Admin yang dapat menghapus konten.'); if (!confirm('Hapus data ini? Tindakan ini tidak dapat dibatalkan.')) return; var r = await sb.from('content_items').delete().eq('id', b.getAttribute('data-del')); if (r.error) throw r.error; toast('Dihapus.'); }
      else if (b.hasAttribute('data-dup')) { var s = S.items[key].filter(function (x) { return x.id === b.getAttribute('data-dup'); })[0]; var d = JSON.parse(JSON.stringify(s.data)); if (d.judul) d.judul += ' (salinan)'; if (key === 'berita') d.slug = await uniqueBeritaSlug(slugify(d.judul)); var mx = S.items[key].reduce(function (m, x) { return Math.max(m, x.sort); }, 0); var r2 = await sb.from('content_items').insert({ type: key, data: d, sort: mx + 10, published: false }).select('id').single(); if (r2.error) throw r2.error; toast('Disalin sebagai draf.'); }
      else if (b.hasAttribute('data-pub')) { var s2 = S.items[key].filter(function (x) { return x.id === b.getAttribute('data-pub'); })[0]; if (!isAdmin() && S.me.role !== 'pengurus' && S.me.role !== 'editor' && s2.created_by !== (S.user.email || '').toLowerCase()) throw new Error('Anda hanya dapat menerbitkan konten yang Anda buat.'); var r3 = await sb.from('content_items').update({ published: !s2.published }).eq('id', s2.id).select('id').single(); if (r3.error) throw r3.error; toast(s2.published ? 'Disembunyikan.' : (key === 'berita' && isFutureDate(s2.data && s2.data.tanggal) ? 'Artikel dijadwalkan terbit pada ' + fd(s2.data.tanggal) + '.' : 'Diterbitkan.')); }
      else { if (!isAdmin()) throw new Error('Hanya Super Admin yang dapat mengubah urutan konten.'); var id = b.getAttribute('data-id'), dir = +b.getAttribute('data-mv'), vis = shown, i = vis.findIndex(function (x) { return x.id === id; }), j = i + dir; if (j < 0 || j >= vis.length) return; var A = vis[i], B = vis[j], sa = A.sort, sbv = B.sort; if (sa === sbv) { sbv = sa + dir; } var u1 = await sb.from('content_items').update({ sort: sbv }).eq('id', A.id).select('id').single(), u2 = await sb.from('content_items').update({ sort: sa }).eq('id', B.id).select('id').single(); if (u1.error || u2.error) throw (u1.error || u2.error); }
      viewList(key, $('#q') && $('#q').value, $('#flt') && $('#flt').value, $('#pubFilter') && $('#pubFilter').value);
    } catch (er) { toast(errMsg(er), 1); }
  });
}
async function viewEdit(key, id) {
  var c = COLS[key]; if (!c) return viewHome(); if (!can(c)) return noAccess();
  /* Content-form CRUD intentionally uses .select('id')/.select('key')/.select('email').single()
     (README/chatlogs: 226.0.5) — the write is still verified by RLS, but the returned
     payload is only the primary key so large JSON / forbidden columns cannot cause a
     save failure that looks like a permission or missing-row error. */
  var item = null; if (id !== 'new') {
    var r = await sb.from('content_items').select('*').eq('id', id).single();
    var owned = r.data && String(r.data.created_by || '').toLowerCase() === String(S.user && S.user.email || '').toLowerCase();
    if (r.error || !r.data || !(can(c, r.data) || isAdmin() || owned || (S.me.role === 'pengurus' && key === 'berita'))) {
      toast('Data tidak ditemukan atau Anda tidak berhak mengubahnya.', 1); return location.hash = '#/' + key;
    }
    item = r.data;
  }
  /* FASE 10H: muat profil penulis agar pemilih penulis pada form artikel terisi. */
  if (key === 'berita') { try { var _ar = await sb.from('author_profiles').select('id,nama,email,published').order('nama', { ascending: true }); S.authors = (_ar.error ? [] : _ar.data) || []; } catch (e) { S.authors = []; } }

  var _kategoriAwal = S.me.role === 'jurnalis' ? 'Literasi' : (taxonomyCategories()[0] || 'Berita');
  var data = item ? item.data : (key === 'layanan' ? { tampil: true } : (key === 'berita' ? { kategori: _kategoriAwal, penulis: '' } : {}));
  var _missingAuthor = null;
  if (key === 'berita') {
    /* Pemilih penulis memakai id profil sebagai nilai, sedangkan data.penulis
       menyimpan salinan nama. Map id <-> nama agar tautan penulis_id tidak hilang
       saat artikel lama diedit dan artikel baru otomatis menautkan profil penulisnya. */
    data = Object.assign({}, data);
    var _authors = S.authors || [];
    var _meEmail = String((S.user && S.user.email) || '').toLowerCase();
    var _mine = _authors.filter(function (a) { return String(a.email || '').toLowerCase() === _meEmail; })[0];
    var _linkedId = item && item.data && item.data.penulis_id ? String(item.data.penulis_id) : '';
    var _byId = _linkedId ? _authors.filter(function (a) { return a.id === _linkedId; })[0] : null;
    var _byName = !_linkedId && data.penulis
      ? _authors.filter(function (a) { return String(a.nama || '').trim().toLowerCase() === String(data.penulis || '').trim().toLowerCase(); })[0]
      : null;
    if (_linkedId && !_byId) _missingAuthor = { id: _linkedId, nama: (item.data && item.data.penulis) || 'Profil penulis' };
    data.penulis = item ? (_linkedId || (_byName ? _byName.id : '')) : (_mine ? _mine.id : '');
  }
  if (item && !can(c, item.data)) return noAccess();
  /* Artikel baru selalu dimulai sebagai draf agar tidak terbit tanpa sengaja;
     jenis konten lain mempertahankan perilaku lama. */
  var pubDefault = item ? !!item.published : (key === 'berita' ? false : S.me.role !== 'jurnalis');
  /* Jurnalis tidak dapat menerbitkan sendiri — ditegakkan guard_publish di schema.sql.
     Kontrol terbit dikunci agar percobaan tidak berujung galat dari server. */
  var pubLocked = S.me.role === 'jurnalis' && !pubDefault;
  var hint = (!item && S.me.role === 'jurnalis') ? '<div class="note">Penyerahan ke tinjauan: tulisan Jurnalis disimpan sebagai <b>draf</b> dan perlu ditinjau Pengurus sebelum terbit.</div>' : '';
  /* FASE 10G: status tinjauan terlihat oleh penulis & editor. */
  if (key === 'berita' && item) {
    var _st = itemStatus(item), _note = String((item.data && item.data.catatan_editor) || '');
    if (_st === 'review') hint += '<div class="note">Status: <b>menunggu tinjauan</b>. Artikel belum tampil di situs sampai disetujui editor.</div>';
    else if (_st === 'rejected') hint += '<div class="note">Dikembalikan editor' + (_note ? ': <b>' + esc(_note) + '</b>' : '.') + ' Perbaiki lalu ajukan tinjauan kembali.</div>';
    else if (_st === 'draft') hint += '<div class="note">Status: <b>draf</b>. Bila sudah siap, ajukan tinjauan agar editor dapat memeriksa sebelum terbit.</div>';
    else if (_st === 'scheduled') hint += '<div class="note">Status: <b>terjadwal</b>. Artikel tayang otomatis pada tanggal terbit yang dipilih.</div>';
  }
  var fields = c.F.map(function (f) {
    if (key === 'berita' && f.k === 'kategori') { var ff = Object.assign({}, f); ff.o = S.me.role === 'jurnalis' ? KATEGORI_JURNALIS : taxonomyCategories(); ff.h = 'Pilih satu kategori.' + (S.me.role === 'jurnalis' ? ' Peran Jurnalis hanya dapat memilih Literasi dan Opini.' : ' Kategori dan subkategori diatur di Pengaturan > Kategori & Subkategori.'); return ff; }
    /* Subkategori mengikuti kategori yang sedang dipilih. */
    if (key === 'berita' && f.k === 'subkategori') { var fs = Object.assign({}, f); fs.o = (subkategoriMap()[data.kategori] || []).slice(); fs.empty = 'Tanpa subkategori'; return fs; }
    /* Opsi penulis diambil dari tabel author_profiles (satu akun satu profil). */
    if (key === 'berita' && f.k === 'penulis') {
      var fp = Object.assign({}, f), list = (S.authors || []).slice();
      if (_missingAuthor) list.push({ id: _missingAuthor.id, nama: _missingAuthor.nama, published: false, _missing: true });
      fp.t = 'select';
      fp.empty = 'Tanpa profil penulis';
      fp.o = list.map(function (a) {
        var label = a.nama || a.email || a.id;
        if (!a._missing && !a.published) label += ' (menunggu persetujuan)';
        return { v: a.id, l: label };
      });
      fp.h = list.length ? 'Pilih nama penulis untuk kredit singkat di dekat judul artikel.' : 'Belum ada profil penulis. Artikel akan memakai kredit redaksi.';
      return fp;
    }
    return f;
  });
  var fieldsHTML = key === 'berita' ? articleFormHTML(fields, data) : formHTML(fields, data);
  /* Tombol ajukan tinjauan: hanya untuk yang tidak dapat menerbitkan sendiri (penulis). */
  var canSubmitReview = key === 'berita' && pubLocked;
  /* Kontrol status publikasi: segmented Draf/Terbit untuk berita, checkbox untuk
     jenis lain. #pub tetap menjadi satu-satunya sumber nilai saat simpan. */
  var pubHTML;
  if (key === 'berita') {
    var st0 = item ? itemStatus(item) : 'draft', info0 = STATUS_INFO[st0] || STATUS_INFO.draft;
    pubHTML = '<div class="pubbar"><span class="pubbar-t">Status</span><span class="chip ' + info0.cls + '" id="pubState">' + info0.l + '</span>' +
      '<div class="pubseg" role="group" aria-label="Status publikasi"><button type="button" class="pub-opt' + (pubDefault ? '' : ' on') + '" data-pubset="0" aria-pressed="' + (pubDefault ? 'false' : 'true') + '">Draf</button><button type="button" class="pub-opt' + (pubDefault ? ' on' : '') + '" data-pubset="1" aria-pressed="' + (pubDefault ? 'true' : 'false') + '"' + (pubLocked ? ' disabled title="Hanya Pengurus yang dapat menerbitkan tulisan Jurnalis."' : '') + '>Terbit</button></div>' +
      '<small class="pubbar-h">' + (pubLocked ? 'Tulisan Jurnalis disimpan sebagai draf dan ditinjau Pengurus sebelum terbit.' : 'Pilih Draf untuk menyimpan tanpa menayangkan artikel. Bila Tanggal terbit di masa depan, artikel dijadwalkan dan tayang otomatis pada tanggal tersebut.') + '</small>' +
      '<input type="checkbox" id="pub"' + (pubDefault ? ' checked' : '') + ' hidden></div>';
  } else {
    pubHTML = '<label class="chk"><input type="checkbox" id="pub" ' + (pubDefault ? 'checked' : '') + '> Terbitkan (tampil di situs)</label>';
  }
  shell((item ? 'Ubah ' : 'Tambah ') + c.l, key, hint + '<form class="form panel ' + (key === 'berita' ? 'article-form' : '') + '" id="form" novalidate>' + pubHTML + fieldsHTML + '<div class="foot"><button class="btn g" id="save" type="submit">' + (key === 'berita' ? (pubDefault ? 'Simpan &amp; terbitkan' : 'Simpan draf') : 'Simpan') + '</button>' + (canSubmitReview ? '<button class="btn o" id="submitReview" type="button">Simpan &amp; ajukan tinjauan</button>' : '') + '<a class="btn o" data-nav href="#/' + key + '">Batal</a></div></form>');
  var form = $('#form'); form.__F = fields; bindForm(form);
  if (key === 'berita') {
    initArticleEditor(form);
    /* Subkategori: pilihan mengikuti kategori, daftar dari Pengaturan. */
    syncSubkategori(form);
    /* Slug: isi otomatis dari judul selama admin belum menyentuh kolom slug. */
    var slugWrap = fieldWrap(form, 'slug'), judulWrap = fieldWrap(form, 'judul');
    if (slugWrap && judulWrap) {
      var slugIn = $('.in', slugWrap), judulIn = $('.in', judulWrap), slugTouched = !!(data.slug);
      slugIn.addEventListener('input', function () { slugTouched = true; });
      judulIn.addEventListener('input', function () { if (!slugTouched) slugIn.value = slugify(judulIn.value); });
    }
    $$('.seo-count', form).forEach(function (counter) {
      var field = $('#' + counter.getAttribute('data-count-for'), form), limit = counter.closest('.fld').getAttribute('data-k') === 'meta_judul' ? 60 : 160;
      if (!field) return;
      function updateCount() { var n = field.value.length; counter.textContent = n + ' karakter' + (n ? (n < limit - 20 ? ' · masih pendek' : n > limit + 10 ? ' · terlalu panjang' : ' · sesuai panjang umum') : ' · diisi otomatis bila kosong'); }
      field.addEventListener('input', updateCount); updateCount();
    });
    /* Segmented Draf/Terbit hanya mengubah #pub; alur simpan tetap satu jalur.
       Label tombol dan chip status ikut menyesuaikan agar niat terlihat jelas. */
    var pubBox = $('#pub'), pubState = $('#pubState'), pubOpts = $$('.pub-opt', form);
    var tanggalWrap = fieldWrap(form, 'tanggal'), tanggalIn = tanggalWrap && $('.in', tanggalWrap);
    function paintPub() {
      var on = !!(pubBox && pubBox.checked);
      var sched = on && !!(tanggalIn && isFutureDate(tanggalIn.value));
      pubOpts.forEach(function (o) {
        var active = (o.getAttribute('data-pubset') === '1') === on;
        o.classList.toggle('on', active);
        o.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
      if (pubState) {
        var st = 'draft';
        if (on) st = sched ? 'scheduled' : 'published';
        else if (item) { var cur = itemStatus(item); if (cur === 'review' || cur === 'rejected') st = cur; }
        var info = STATUS_INFO[st] || STATUS_INFO.draft;
        pubState.className = 'chip ' + info.cls;
        pubState.textContent = info.l;
      }
      var saveBtn = $('#save');
      if (saveBtn) saveBtn.textContent = on ? (sched ? 'Simpan & jadwalkan' : 'Simpan & terbitkan') : 'Simpan draf';
    }
    pubOpts.forEach(function (o) {
      o.addEventListener('click', function () {
        if (o.disabled || !pubBox) return;
        pubBox.checked = o.getAttribute('data-pubset') === '1';
        S.dirty = true; paintPub();
      });
    });
    if (tanggalIn) {
      tanggalIn.addEventListener('input', paintPub);
      tanggalIn.addEventListener('change', paintPub);
    }
    paintPub();
  }
  if (canSubmitReview) {
    var reviewBtn = $('#submitReview');
    if (reviewBtn) reviewBtn.addEventListener('click', function () { form.__submitReview = true; if (form.requestSubmit) form.requestSubmit(); else form.dispatchEvent(new Event('submit', { cancelable: true })); form.__submitReview = false; });
  }
  form.addEventListener('submit', async function (e) {
    e.preventDefault(); var d = readForm(form, fields), categoryField = key === 'berita' && fields.filter(function (f) { return f.k === 'kategori'; })[0];
    var categoryAllowed = key !== 'berita' || (!!d.kategori && (S.me.role !== 'jurnalis' || categoryField.o.indexOf(d.kategori) >= 0));
    if (!can(c, d) || !categoryAllowed) { toast('Peran Anda tidak berhak mengelola kategori ini.', 1); return; } if (!validate(form, fields, d)) { toast('Periksa isian yang ditandai merah.', 1); var f = $('.fld.err', form); if (f) f.scrollIntoView({ block: 'center' }); return; }
    var btn = $('#save'); btn.disabled = true; var pub = $('#pub').checked, r2, slugNote = '';
    /* FASE 10G: kirim ke tinjauan bila tombol ajukan dipakai. */
    var submittingReview = key === 'berita' && !!form.__submitReview;
    if (submittingReview) { d.tinjauan = 'diajukan'; d.catatan_editor = ''; pub = false; }
    try {
      if (key === 'berita') {
        /* Slug: pertahankan slug tersimpan, buat dari judul bila kosong, lalu pastikan unik. */
        var wantedSlug = slugify(d.slug || (item && item.data && item.data.slug) || d.judul);
        d.slug = await uniqueBeritaSlug(wantedSlug, item ? item.id : null);
        if (d.slug !== wantedSlug) slugNote = 'Slug disesuaikan menjadi ' + d.slug + ' karena sudah dipakai berita lain.';
        /* Hubungkan artikel ke profil penulis: simpan id + nama tampilannya. */
        var _sel = (S.authors || []).filter(function (a) { return a.id === d.penulis; })[0];
        if (_sel) {
          d.penulis_id = _sel.id;
          d.penulis = _sel.nama || '';
        } else if (_missingAuthor && d.penulis === _missingAuthor.id) {
          d.penulis_id = _missingAuthor.id;
          d.penulis = (item && item.data && item.data.penulis) || '';
        } else {
          d.penulis_id = '';
          d.penulis = (item && item.data && !item.data.penulis_id && item.data.penulis) ? item.data.penulis : '';
        }
      }
      /* Kembalikan hanya kunci utama: hindari payload JSON besar, tetapi
         .single() tetap mendeteksi bila RLS tidak mengizinkan baris tersimpan
         untuk dibaca atau tidak ada baris yang cocok pada UPDATE. */
      if (item) {
        if (key === 'berita') {
          /* Gabungkan data lama + formulir agar field JSONB yang tidak dikelola
             formulir (mis. metadata tambahan) tidak ikut terhapus. */
          var merged = Object.assign({}, item.data || {});
          Object.keys(d).forEach(function (k) { merged[k] = d[k]; });
          d = merged;
        }
        r2 = await sb.from('content_items').update({ data: d, published: pub }).eq('id', item.id).select('id').single();
      }
      else { var all = await sb.from('content_items').select('sort').eq('type', key); if (all.error) throw all.error; var mx = (all.data || []).reduce(function (m, x) { return Math.max(m, x.sort || 0); }, 0); r2 = await sb.from('content_items').insert({ type: key, data: d, sort: mx + 10, published: pub }).select('id').single(); }
      if (r2.error) throw r2.error;
      /* FASE 10F: data sudah benar-benar tersimpan di server, jadi status "belum
         disimpan" harus dibersihkan SEBELUM pindah halaman. Tanpa ini, hashchange
         memicu guard route() yang masih melihat S.dirty = true dan menampilkan
         konfirmasi "Perubahan belum disimpan" padahal simpan berhasil. */
      S.dirty = false; routeGuardSkip = true;
      var scheduled = key === 'berita' && pub && isFutureDate(d.tanggal);
      var savedMsg = key !== 'berita' ? 'Tersimpan.' : submittingReview ? 'Artikel diajukan untuk tinjauan.' : pub ? (scheduled ? 'Artikel dijadwalkan terbit pada ' + fd(d.tanggal) + '.' : 'Artikel diterbitkan.') : 'Draf tersimpan.';
      toast(savedMsg + (slugNote ? ' ' + slugNote : ''));
      if (location.hash === '#/' + key) route(); else location.hash = '#/' + key;
    } catch (er) { toast('Gagal menyimpan: ' + errMsg(er), 1); btn.disabled = false; }
  });
}
function saveSet(key, value) { return sb.from('site_settings').upsert({ key: key, value: value }, { onConflict: 'key' }).select('key').single().then(function (r) { if (r.error) throw r.error; S.set[key] = value; return r; }); }
function viewSet(key) {
  var c = SETS[key]; if (!c) return viewHome(); if (!isAdmin()) return noAccess();
  var data = S.set[key] || {};
  if (key === 'iklan') {
    var adRows = Array.isArray(data.slots) ? data.slots : AD_ROUTES.map(function (r) { return { page: r.v, active: false, mode: 'Gambar' }; });
    data = Object.assign({}, data, { slots: adRows.map(function (s) { return Object.assign({ pos: 'top', size: 'auto' }, s || {}); }) });
  }
  /* Taksonomi: tampilkan daftar bawaan pada kunjungan pertama agar admin
     melihat contoh nyata yang tinggal diedit. Bila pengaturan sudah ada,
     isinya dipakai apa adanya (termasuk kategori kustom). */
  if (key === 'taksonomi') data = Object.assign({}, data, { subkategori: Array.isArray(data.subkategori) ? data.subkategori : KATEGORI.map(function (k) { return { kategori: k, daftar: SUBCAT_DEFAULT[k].join('\n') }; }) });
  var intro = key === 'iklan' ? '<div class="note">Atur lokasi dan ukuran iklan per halaman, termasuk slot di bawah Sambutan Ketua pada Beranda. Satu halaman boleh memiliki beberapa slot; posisi Tengah artikel ditampilkan di antara paragraf secara proporsional dan halaman Baca berita memakai minimal dua titik iklan isi artikel. Pilih Gambar untuk mengunggah bahan iklan, atau Google AdSense lalu masukkan ID unit. Publisher ID dipakai bersama untuk semua slot AdSense.</div>'
    : key === 'taksonomi' ? '<div class="note">Kategori dan subkategori artikel sepenuhnya dapat Anda atur sendiri. Tambahkan baris untuk kategori baru, isi subkategori satu per baris, dan hapus baris untuk menghapus kategori. Urutan baris menentukan urutan pilihan pada formulir artikel. Minimal satu kategori harus tersedia.</div>'
    : '';
  shell(c.l, 'set/' + key, intro + '<form class="form panel" id="form" novalidate>' + formHTML(c.F, data) + '<div class="foot"><button class="btn g" id="save" type="submit">Simpan</button></div></form>');
  var form = $('#form'); form.__F = c.F; bindForm(form);
  if (key === 'iklan') {
    var slotsWrap = fieldWrap(form, 'slots');
    var adPosOptions = function (page) {
      return AD_POS.filter(function (p) { return page === 'beranda' ? p.v === 'sambutan' : p.v !== 'sambutan'; });
    };
    var syncPosSelect = function (row) {
      var pageSel = $('.in', fieldWrap(row, 'page'));
      var posSel = $('.in', fieldWrap(row, 'pos'));
      if (!pageSel || !posSel) return;
      var allowed = adPosOptions(pageSel.value), cur = posSel.value;
      var keep = allowed.some(function (p) { return p.v === cur; }) ? cur : (allowed[0] ? allowed[0].v : '');
      posSel.innerHTML = '<option value="">Pilih.</option>' + allowed.map(function (p) {
        return '<option value="' + esc(p.v) + '"' + (p.v === keep ? ' selected' : '') + '>' + esc(p.l) + '</option>';
      }).join('');
    };
    var syncAdFields = function () {
      var hasAdSense = false;
      $$('.rrow', slotsWrap).forEach(function (row) {
        syncPosSelect(row);
        var mode = $('.in', fieldWrap(row, 'mode')), imageMode = !mode || mode.value === 'Gambar';
        if (!imageMode) hasAdSense = true;
        ['image','alt','href'].forEach(function (k) { var w = fieldWrap(row, k); if (w) w.hidden = !imageMode; });
        var unit = fieldWrap(row, 'ad_slot'); if (unit) unit.hidden = imageMode;
      });
      var client = fieldWrap(form, 'client'); if (client) client.hidden = !hasAdSense;
    };
    form.addEventListener('change', syncAdFields); syncAdFields();
    form.addEventListener('click', function (e) {
      if (e.target && e.target.closest && e.target.closest('[data-act="radd"]')) setTimeout(syncAdFields, 0);
    });
  }
  form.addEventListener('submit', async function (e) {
    e.preventDefault(); var d = readForm(form, c.F); if (!isAdmin()) { toast('Hanya Super Admin dapat mengubah pengaturan situs.', 1); return; } if (!validate(form, c.F, d)) { toast('Periksa isian yang ditandai merah.', 1); return; }
    if (key === 'iklan') {
      var used = {}, adRows = [];
      for (var i = 0; i < (d.slots || []).length; i++) {
        var slot = d.slots[i];
        if (!slot || (!slot.active && !slot.image && !slot.ad_slot && !slot.href)) continue;
        if (!slot.page) return toast('Pilih halaman untuk setiap slot iklan.', 1);
        var pageLabel = (AD_ROUTES.filter(function (r) { return r.v === slot.page; })[0] || {}).l || slot.page;
        var pos = slot.pos || 'top';
        var posLabel = (AD_POS.filter(function (r) { return r.v === pos; })[0] || {}).l || pos;
        if (slot.page === 'beranda' && pos !== 'sambutan') return toast('Halaman Beranda hanya memakai posisi Bawah Sambutan Ketua.', 1);
        if (pos === 'sambutan' && slot.page !== 'beranda') return toast('Posisi Bawah Sambutan Ketua hanya untuk halaman Beranda.', 1);
        if (pos === 'inline') {
          used[slot.page + '|inline'] = (used[slot.page + '|inline'] || 0) + 1;
          if (used[slot.page + '|inline'] > 4) return toast('Maksimal 4 slot Tengah artikel di halaman ' + pageLabel + '. Hapus baris ganda atau pilih posisi lain.', 1);
        } else {
          var useKey = slot.page + '|' + pos;
          if (used[useKey]) return toast('Posisi ' + posLabel + ' di halaman ' + pageLabel + ' sudah dipakai. Pilih posisi lain atau hapus baris ganda.', 1);
          used[useKey] = true;
        }
        adRows.push(slot);
        if (slot.active && slot.mode === 'Gambar' && !slot.image) return toast('Unggah gambar untuk slot aktif di ' + pageLabel + ' (' + posLabel + ').', 1);
        if (slot.active && slot.mode === 'Google AdSense' && !/^\d{4,20}$/.test(slot.ad_slot || '')) return toast('Isi ID unit AdSense berupa angka untuk setiap slot aktif.', 1);
        if (slot.href && !/^https:\/\//i.test(slot.href)) return toast('Tautan gambar iklan harus menggunakan HTTPS.', 1);
      }
      d.slots = adRows;
      if (d.client && !/^ca-pub-\d{16}$/.test(d.client)) return toast('Publisher ID AdSense harus berformat ca-pub- diikuti 16 digit.', 1);
      if (adRows.some(function (slot) { return slot.active && slot.mode === 'Google AdSense'; }) && !/^ca-pub-\d{16}$/.test(d.client || '')) return toast('Isi Publisher ID AdSense sebelum mengaktifkan slot AdSense.', 1);
    }
    if (key === 'kas') {
      var arsip = Array.isArray(d.laporan) ? d.laporan.slice() : [];
      var oldIn = kasNumOrNull(data.pemasukan), oldOut = kasNumOrNull(data.pengeluaran);
      var oldSa = kasNumOrNull(data.saldo_awal), oldSal = kasNumOrNull(data.saldo);
      if (kasNormKey(data.periode) !== kasNormKey(d.periode) &&
        (oldIn !== null || oldOut !== null || oldSa !== null || oldSal !== null)) {
        var oldIdx = kasNormKey(data.periode) ? kasLaporanFind(arsip, 'p:' + kasNormKey(data.periode)) : -1;
        var oldRec = kasMakeReport({
          periode: data.periode, pemasukan: oldIn, pengeluaran: oldOut,
          saldo_awal: oldSa, saldo: oldSal,
          transCount: Array.isArray(data.transaksi) ? data.transaksi.length : 0
        }, oldIdx >= 0 ? arsip[oldIdx] : null);
        if (oldRec) arsip = kasLaporanUpsert(arsip, oldRec, false);
      }
      arsip = kasSyncCurrent(arsip, {
        periode: d.periode, pemasukan: d.pemasukan, pengeluaran: d.pengeluaran,
        saldo_awal: d.saldo_awal, saldo: d.saldo,
        transCount: Array.isArray(d.transaksi) ? d.transaksi.length : 0
      });
      d.laporan = arsip;
    }
    if (key === 'taksonomi') {
      var rows = (d.subkategori || []).filter(function (row) { return String((row && row.kategori) || '').trim() || String((row && row.daftar) || '').trim(); });
      if (!rows.length) return toast('Tambahkan minimal satu kategori.', 1);
      var seen = {}, normalized = [];
      for (var ri = 0; ri < rows.length; ri++) {
        var row = rows[ri];
        var name = String(row.kategori || '').replace(/\s+/g, ' ').trim();
        if (!name) return toast('Nama kategori wajib diisi.', 1);
        if (name.length > 48) return toast('Nama kategori maksimal 48 karakter.', 1);
        var keyName = name.toLowerCase();
        if (seen[keyName]) return toast('Nama kategori tidak boleh sama. Gabungkan subkategorinya dalam satu baris.', 1);
        seen[keyName] = true;
        row.kategori = name;
        row.daftar = String(row.daftar || '').split(/[\n,;]+/).map(function (s) { return String(s || '').replace(/\s+/g, ' ').trim(); }).filter(function (s, i, a) { return s && a.indexOf(s) === i; }).join('\n');
        normalized.push(row);
      }
      d.subkategori = normalized;
    }
    var btn = $('#save'); btn.disabled = true;
    try { await saveSet(key, Object.assign({}, data, d)); S.dirty = false; toast('Tersimpan. Muat ulang situs untuk melihat hasilnya.'); }
    catch (er) { toast('Gagal menyimpan: ' + errMsg(er), 1); }
    finally { btn.disabled = false; }
  });
}
async function viewStaff() {
  if (!isAdmin()) return noAccess();
  var r = await sb.from('staff').select('email,role,nama,prnu,konsultasi_role').order('created_at', { ascending: true }); if (r.error) return toast(errMsg(r.error), 1); S.staff = r.data || [];
  shell('Pengelola', 'staff', '<div class="note ok">Peran: <b>Super Admin</b> mengelola seluruh situs dan pengelola; <b>Pengurus / Editor</b> mengelola berita umum, agenda, video, galeri, kegiatan pilihan, dan majelis; <b>Jurnalis</b> membuat usulan Jurnal Literasi dan Opini, yang perlu ditinjau Pengurus sebelum terbit; <b>Ustadz</b> mengelola Tanya Jawab Agama. Pengurus ranting hanya dapat memverifikasi anggota di ranting yang ditetapkan lewat kolom <code>staff.prnu</code>. Kolom <b>Akses Konsultasi</b> adalah job kedua yang terpisah dari peran CMS: akun Jurnalis, Pengurus, dan lainnya dapat sekaligus menjadi konsultan/reviewer/admin Konsultasi Agama.</div><div class="panel"><table><thead><tr><th>Email</th><th>Nama</th><th>Peran CMS</th><th>Akses Konsultasi</th><th>Ranting verifikasi</th><th></th></tr></thead><tbody>' +
    S.staff.map(function (s) { var known = ['super_admin','pengurus','jurnalis','ustadz'].indexOf(s.role) >= 0; var kr = s.konsultasi_role || ''; var krKnown = KONSUL_ROLES.some(function (o) { return o[0] === kr; }); return '<tr><td>' + esc(s.email) + '</td><td>' + esc(s.nama || '') + '</td><td><select data-role="' + esc(s.email) + '">' + (known ? '' : '<option value="" selected>' + esc(roleName(s.role)) + ' (peran tidak dikenal)</option>') + ['super_admin','pengurus','jurnalis','ustadz'].map(function (role) { return '<option value="' + role + '"' + (s.role === role ? ' selected' : '') + '>' + esc(roleName(role)) + '</option>'; }).join('') + '</select></td><td><select data-konsul="' + esc(s.email) + '" aria-label="Akses Konsultasi ' + esc(s.email) + '">' + (krKnown ? '' : '<option value="' + esc(kr) + '" selected>' + esc(kr) + ' (tidak dikenal)</option>') + KONSUL_ROLES.map(function (o) { return '<option value="' + o[0] + '"' + (kr === o[0] ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select></td><td>' + (s.role === 'pengurus' ? '<select data-prnu="' + esc(s.email) + '"><option value="">Pilih ranting</option>' + RT.map(function (n, i) { return '<option value="' + String(i + 1).padStart(2, '0') + '"' + (s.prnu === String(i + 1).padStart(2, '0') ? ' selected' : '') + '>' + esc(n) + '</option>'; }).join('') + '</select>' : '—') + '</td><td class="a"><button class="act d" data-rm="' + esc(s.email) + '">Hapus</button></td></tr>'; }).join('') +
    '</tbody></table></div><form class="panel form" id="sf" style="margin-top:16px"><h3>Tambah pengelola</h3><div class="fld"><label for="se">Email Google</label><input type="text" id="se" placeholder="nama@gmail.com"></div><div class="fld"><label for="sn">Nama</label><input type="text" id="sn"></div><div class="fld"><label for="sr">Peran CMS</label><select id="sr"><option value="pengurus">Pengurus / Editor</option><option value="jurnalis">Jurnalis (Literasi &amp; Opini)</option><option value="ustadz">Ustadz (Tanya Jawab)</option><option value="super_admin">Super Admin</option></select></div><div class="fld"><label for="sk">Akses Konsultasi (opsional)</label><select id="sk">' + KONSUL_ROLES.map(function (o) { return '<option value="' + o[0] + '">' + esc(o[1]) + '</option>'; }).join('') + '</select><small>Job kedua selain peran CMS. Kosongkan bila akun tidak menjadi penjawab Konsultasi.</small></div><div class="fld" id="sprnu-w"><label for="sprnu">Ranting untuk verifikasi</label><select id="sprnu"><option value="">Pilih ranting</option>' + RT.map(function (n, i) { return '<option value="' + String(i + 1).padStart(2, '0') + '">' + esc(n) + '</option>'; }).join('') + '</select><small>Wajib untuk peran Pengurus / Editor.</small></div><div class="foot"><button class="btn g" type="submit">Tambah</button></div></form>');
  $('#sr').onchange = function () { $('#sprnu-w').hidden = this.value !== 'pengurus'; };
  $('#sprnu-w').hidden = $('#sr').value !== 'pengurus';
  $$('[data-prnu]').forEach(function (s) { s.onchange = async function () { try { var r2 = await sb.from('staff').update({ prnu: s.value || null }).eq('email', s.getAttribute('data-prnu')).select('email').single(); if (r2.error) throw r2.error; toast('Wilayah verifikasi disimpan.'); } catch (er) { toast(errMsg(er), 1); } }; });
  $$('[data-role]').forEach(function (s) { s.onchange = async function () { try { var email = s.getAttribute('data-role'), person = S.staff.filter(function (x) { return x.email === email; })[0]; if (person && person.role === 'super_admin' && s.value !== 'super_admin') { toast('Promosikan Super Admin lain sebelum menurunkan peran ini.', 1); return viewStaff(); } if (s.value === 'pengurus' && !(person && person.prnu)) { toast('Pilih dan simpan ranting verifikasi sebelum menjadikan akun ini Pengurus.', 1); return viewStaff(); } var r2 = await sb.from('staff').update({ role: s.value }).eq('email', email).select('email').single(); if (r2.error) throw r2.error; toast('Peran diubah.'); viewStaff(); } catch (er) { toast(errMsg(er), 1); } }; });
  /* Job kedua: akses Konsultasi. Peran CMS tidak disentuh, sehingga akun
     Jurnalis/Pengurus dapat dirangkap sebagai penjawab Konsultasi. */
  $$('[data-konsul]').forEach(function (s) { s.onchange = async function () { try { var email = s.getAttribute('data-konsul'), v = s.value || null; var r2 = await sb.from('staff').update({ konsultasi_role: v }).eq('email', email).select('email').single(); if (r2.error) throw r2.error; toast(v ? 'Akses Konsultasi disimpan: ' + konsulName(v) + '.' : 'Akses Konsultasi dilepas.'); viewStaff(); } catch (er) { toast(errMsg(er), 1); } }; });
  $('#sf').onsubmit = async function (e) { e.preventDefault(); var em = $('#se').value.trim().toLowerCase(), role = $('#sr').value, prnu = $('#sprnu').value, konsul = $('#sk').value || null; if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) return toast('Email tidak valid.', 1); if (role === 'pengurus' && !prnu) return toast('Pilih ranting yang menjadi wilayah verifikasi.', 1); try { var r2 = await sb.from('staff').insert({ email: em, nama: $('#sn').value.trim(), role: role, prnu: role === 'pengurus' ? prnu : null, konsultasi_role: konsul }).select('email').single(); if (r2.error) throw r2.error; toast('Pengelola ditambahkan' + (konsul ? ' dengan akses Konsultasi.' : '.')); viewStaff(); } catch (er) { toast(errMsg(er), 1); } };
  $$('[data-rm]').forEach(function (b) { b.onclick = async function () { if (!confirm('Hapus pengelola ' + b.getAttribute('data-rm') + '?')) return; var email = b.getAttribute('data-rm'), person = S.staff.filter(function (x) { return x.email === email; })[0]; if (person && person.role === 'super_admin' && S.staff.filter(function (x) { return x.role === 'super_admin'; }).length < 2) { toast('Super Admin terakhir tidak dapat dihapus.', 1); return; } try { var r2 = await sb.from('staff').delete().eq('email', email); if (r2.error) throw r2.error; toast('Dihapus.'); viewStaff(); } catch (er) { toast(errMsg(er), 1); } }; });
}
/* ---------- Admin anggota: ubah data diri, tambah manual, ubah email ---------- */
var MEMBER_WADAH = ['MWCNU','Jama’ah','GP Ansor','Fatayat NU','IPNU','IPPNU'];
var MEMBER_FN = ((window.MWC_CFG || {}).supabaseUrl || '').replace(/\/$/, '') + '/functions/v1/member-admin';
function memberCheck(p) {
  var miss = [], req = [['nama','nama lengkap'],['hp','nomor HP'],['jk','jenis kelamin'],['wadah','wadah khidmah'],['tempat_lahir','tempat lahir'],['tanggal_lahir','tanggal lahir'],['alamat','alamat'],['tingkat','asal pengurus / anggota']];
  req.forEach(function (x) { if (!String((p && p[x[0]]) || '').trim()) miss.push(x[1]); });
  var tk = String((p && p.tingkat) || '').trim().toUpperCase();
  if (tk && tk !== 'MWCNU' && tk !== 'PRNU') miss.push('asal pengurus / anggota (harus MWCNU atau PRNU)');
  if (tk === 'PRNU') {
    var rt = String((p && p.ranting) || '').trim();
    if (!rt) miss.push('kelurahan / ranting');
    else if ((RT || []).indexOf(rt) < 0) miss.push('kelurahan / ranting (tidak dikenal)');
  }
  return { ok: !miss.length, missing: miss };
}
async function memberAdminApi(body) {
  var cfg = window.MWC_CFG || {};
  var sr = await sb.auth.getSession();
  var session = sr && sr.data && sr.data.session;
  if (!session || !session.access_token) throw new Error('Sesi Anda berakhir. Silakan masuk kembali.');
  var res;
  try {
    res = await fetch(MEMBER_FN, {
      method: 'POST', cache: 'no-store',
      headers: { 'Content-Type': 'application/json', 'apikey': cfg.supabaseKey, 'Authorization': 'Bearer ' + session.access_token },
      body: JSON.stringify(body || {})
    });
  } catch (e) { throw new Error('Koneksi ke layanan anggota gagal. Periksa jaringan lalu coba lagi.'); }
  var json = {};
  try { json = await res.json(); } catch (e) {}
  if (res.status === 401) throw new Error('Sesi Anda berakhir atau tidak valid. Silakan masuk kembali.');
  if (res.status === 403) throw new Error((json && json.message) || 'Akses ditolak. Peran Anda tidak berwenang.');
  if (res.status === 429) {
    var ra = json && json.details && json.details.retry_after;
    throw new Error('Terlalu banyak permintaan. Coba lagi' + (ra ? ' dalam ' + ra + ' detik.' : ' sebentar lagi.'));
  }
  if (!res.ok || !(json && json.ok === true)) throw new Error((json && (json.message || json.error)) || ('Permintaan gagal (' + res.status + ').'));
  return json.data;
}
function memberSelect(id, opts, val) {
  val = val == null ? '' : String(val);
  var list = opts.map(function (o) { return { v: String(o[0]), l: String(o[1]) }; });
  var match = val ? list.filter(function (o) { return o.v.toLowerCase() === val.toLowerCase(); })[0] : null;
  if (match) val = match.v;
  else if (val) list.push({ v: val, l: val });
  return '<select class="in" id="' + id + '">' + list.map(function (o) { return '<option value="' + esc(o.v) + '"' + (o.v === val ? ' selected' : '') + '>' + esc(o.l) + '</option>'; }).join('') + '</select>';
}
function openMemberDialog(p, isAdd, afterSave) {
  p = p || {};
  var old = document.querySelector('.tbl-backdrop'); if (old) old.remove();
  var admin = isAdmin();
  var statusLabel = { verified: 'Terverifikasi', pending: 'Menunggu', rejected: 'Ditolak' }[p.status] || p.status || '—';
  var fotoProfil = safeMediaURL(p.foto_url || '');
  var fotoKta = safeMediaURL(p.foto_kta_url || '');
  var fotoSama = !!(fotoProfil && fotoKta && p.foto_url === p.foto_kta_url);
  var fotoLinks = [];
  if (fotoProfil) fotoLinks.push('<a href="' + esc(fotoProfil) + '" target="_blank" rel="noopener">Foto profil</a>');
  if (fotoKta) fotoLinks.push('<a href="' + esc(fotoKta) + '" target="_blank" rel="noopener">Foto KTA</a>');
  var meta = isAdd
    ? '<p class="tbl-hint">Akun login dibuat otomatis dengan email terkonfirmasi. Anggota dapat masuk atau mengatur kata sandi lewat “Lupa kata sandi” di halaman Kartu Anggota.</p>'
    : '<p class="tbl-hint">Status: <b>' + esc(statusLabel) + '</b> · NIA: <b>' + esc(p.nia || 'belum terbit') + '</b>' +
      (p.verified_by ? ' · Diverifikasi oleh ' + esc(p.verified_by) : '') +
      (p.issued_at ? ' · Terbit ' + esc(new Date(p.issued_at).toLocaleDateString('id-ID')) : '') +
      (fotoLinks.length ? ' · ' + fotoLinks.join(' · ') : '') + '</p>';
  var fotoBox = isAdd ? '' :
    '<div class="tbl-photos">' +
      '<figure class="tbl-photo tbl-photo-profil">' +
        (fotoProfil
          ? '<a href="' + esc(fotoProfil) + '" target="_blank" rel="noopener"><img src="' + esc(fotoProfil) + '" alt="Foto profil anggota" loading="lazy"></a>'
          : '<div class="tbl-noimg">Belum ada</div>') +
        '<figcaption>Foto profil (bebas)</figcaption>' +
      '</figure>' +
      '<figure class="tbl-photo">' +
        (fotoKta
          ? '<a href="' + esc(fotoKta) + '" target="_blank" rel="noopener"><img src="' + esc(fotoKta) + '" alt="Foto KTA anggota" loading="lazy"></a>'
          : '<div class="tbl-noimg">Belum ada</div>') +
        '<figcaption>Foto KTA (wajib formal 3×4, latar putih)</figcaption>' +
      '</figure>' +
    '</div>' +
    (fotoSama ? '<small class="tbl-note" style="color:#b64035">Peringatan: foto KTA masih sama dengan foto profil. Minta anggota mengganti foto KTA formal atau foto profil.</small>' : '') +
    '<small class="tbl-note">Periksa foto KTA sebelum verifikasi: pas foto formal 3×4, latar putih polos, wajah dan bahu jelas, serta berbeda dari foto profil.</small>';
  var jkOpts = [['','Pilih'],['Laki-laki','Laki-laki'],['Perempuan','Perempuan']];
  var wadahOpts = [['','Pilih']].concat(MEMBER_WADAH.map(function (x) { return [x, x]; }));
  var tingkatOpts = [['','Pilih'],['MWCNU','MWCNU (Kecamatan Pondok Aren)'],['PRNU','PRNU / Ranting (Kelurahan)']];
  var rtOpts = [['','Pilih kelurahan']].concat((RT || []).map(function (n) { return [n, n]; }));
  var wrap = document.createElement('div');
  wrap.className = 'tbl-backdrop';
  wrap.innerHTML = '<div class="tbl-dialog" role="dialog" aria-modal="true" aria-labelledby="memTitle">' +
    '<div class="tbl-head"><h3 id="memTitle">' + (isAdd ? 'Tambah anggota' : 'Data diri anggota') + '</h3><button type="button" class="tbl-x" data-mem-cancel aria-label="Tutup">&times;</button></div>' +
    meta + fotoBox +
    '<label class="tbl-fld">Nama lengkap *<input class="in" id="mem-nama" maxlength="120" value="' + esc(p.nama || '') + '"></label>' +
    '<div class="tbl-row"><label class="tbl-fld">Email *<input class="in" id="mem-email" type="email" maxlength="254" value="' + esc(p.email || '') + '"' + (!isAdd && !admin ? ' readonly' : '') + '></label>' +
    '<label class="tbl-fld">Nomor HP / WhatsApp<input class="in" id="mem-hp" type="tel" maxlength="30" value="' + esc(p.hp || '') + '"></label></div>' +
    '<div class="tbl-row"><label class="tbl-fld">Jenis kelamin' + memberSelect('mem-jk', jkOpts, p.jk || '') + '</label>' +
    '<label class="tbl-fld">Wadah khidmah' + memberSelect('mem-wadah', wadahOpts, p.wadah || '') + '</label></div>' +
    '<div class="tbl-row"><label class="tbl-fld">Tempat lahir<input class="in" id="mem-tl" maxlength="100" value="' + esc(p.tempat_lahir || '') + '"></label>' +
    '<label class="tbl-fld">Tanggal lahir<input class="in" id="mem-tgl" type="date" value="' + esc(String(p.tanggal_lahir || '').slice(0, 10)) + '"></label></div>' +
    '<label class="tbl-fld">Alamat<textarea class="in" id="mem-al" rows="2" maxlength="300">' + esc(p.alamat || '') + '</textarea></label>' +
    '<div class="tbl-row"><label class="tbl-fld">Asal pengurus / anggota' + memberSelect('mem-tingkat', tingkatOpts, p.tingkat || '') + '</label>' +
    '<label class="tbl-fld" id="mem-rt-w">Kelurahan / ranting' + memberSelect('mem-rt', rtOpts, p.ranting || '') + '</label></div>' +
    '<label class="tbl-fld">Pekerjaan<input class="in" id="mem-kerja" maxlength="120" value="' + esc(p.pekerjaan || '') + '"></label>' +
    (!isAdd && !admin ? '<small class="tbl-note">Perubahan email login hanya dapat dilakukan admin MWC.</small>' : '') +
    '<small class="tbl-note">Nama dan email wajib diisi. Data lain wajib lengkap sebelum verifikasi. NIA hanya terbit untuk anggota terverifikasi dengan asal wilayah MWCNU atau PRNU beserta ranting yang valid.</small>' +
    '<div class="tbl-actions"><button type="button" class="btn o" data-mem-cancel>Batal</button><button type="button" class="btn g" id="mem-save">' + (isAdd ? 'Tambah anggota' : 'Simpan perubahan') + '</button></div>' +
    '</div>';
  document.body.appendChild(wrap);
  var namaIn = $('#mem-nama', wrap);
  function close() { wrap.remove(); document.removeEventListener('keydown', onKey); }
  function onKey(e) { if (e.key === 'Escape') { e.preventDefault(); close(); } }
  document.addEventListener('keydown', onKey);
  wrap.addEventListener('click', function (e) { if (e.target === wrap) close(); });
  $$('[data-mem-cancel]', wrap).forEach(function (b) { b.addEventListener('click', close); });
  var tk = $('#mem-tingkat', wrap), rtWrap = $('#mem-rt-w', wrap);
  function syncRt() { rtWrap.style.display = tk.value === 'PRNU' ? '' : 'none'; }
  tk.addEventListener('change', syncRt); syncRt();
  namaIn.focus(); namaIn.select();
  $('#mem-save', wrap).addEventListener('click', async function () {
    var btn = this;
    function val(id) { var e = $('#' + id, wrap); return e ? String(e.value || '').trim() : ''; }
    var tingkat = val('mem-tingkat');
    var data = {
      nama: val('mem-nama'), hp: val('mem-hp'), jk: val('mem-jk'), wadah: val('mem-wadah'),
      tempat_lahir: val('mem-tl'), tanggal_lahir: val('mem-tgl') || null, alamat: val('mem-al'),
      tingkat: tingkat, ranting: tingkat === 'PRNU' ? val('mem-rt') : '', pekerjaan: val('mem-kerja')
    };
    var email = val('mem-email').toLowerCase();
    if (!isAdd && p.nia && (data.tingkat !== String(p.tingkat || '') || data.ranting !== String(p.ranting || '')))
      return toast('Asal wilayah tidak dapat diubah karena NIA sudah terbit. Hubungi admin untuk koreksi.', 1);
    if (!data.nama) return toast('Nama lengkap wajib diisi.', 1);
    if (data.nama.length < 2) return toast('Nama lengkap minimal 2 karakter.', 1);
    if (isAdd && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return toast('Email tidak valid.', 1);
    if (!isAdd && email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return toast('Email tidak valid.', 1);
    if (data.hp && !/^\d{9,15}$/.test(data.hp.replace(/\D/g, ''))) return toast('Nomor HP tampak tidak valid.', 1);
    if (data.tanggal_lahir && !/^\d{4}-\d{2}-\d{2}$/.test(data.tanggal_lahir)) return toast('Tanggal lahir tidak valid.', 1);
    if (tingkat === 'PRNU' && !data.ranting) return toast('Pilih kelurahan / ranting.', 1);
    btn.disabled = true;
    try {
      if (isAdd) {
        await memberAdminApi(Object.assign({ action: 'tambah', email: email }, data));
        close();
        toast('Anggota ditambahkan. Akun login dibuat dengan email terkonfirmasi — anggota dapat memakai “Lupa kata sandi” untuk mengatur kata sandi.');
        if (afterSave) afterSave();
        return;
      }
      var up = await sb.from('profiles').update(data).eq('id', p.id).select('id').single();
      if (up.error) throw up.error;
      var oldEmail = String(p.email || '').trim().toLowerCase();
      var mailChanged = admin && email && email !== oldEmail;
      if (mailChanged) {
        try { await memberAdminApi({ action: 'ubah_email', id: p.id, email: email }); }
        catch (ee) { close(); toast('Data anggota tersimpan, tetapi email belum berubah: ' + errMsg(ee), 1); if (afterSave) afterSave(); return; }
      }
      close();
      toast(mailChanged ? 'Data diri dan email anggota tersimpan.' : 'Data diri anggota tersimpan.');
      if (afterSave) afterSave();
    } catch (er) { btn.disabled = false; toast('Gagal menyimpan: ' + errMsg(er), 1); }
  });
}
async function viewMembers(status) {
  if (!canMembers()) return noAccess();
  if (!isAdmin() && S.me.role !== 'pengurus' && S.me.role !== 'editor') return noAccess();
  status = ['pending','verified','rejected'].indexOf(status) >= 0 ? status : '';
  /* Paginasi: 200 baris per halaman. RLS sudah membatasi ke wilayah pengurus. */
  var PAGE = 200, page = Math.max(0, parseInt(S.memPage || 0, 10) || 0);
  var q0 = sb.from('profiles').select('*', { count: 'exact' }).order('created_at', { ascending: false }).range(page * PAGE, page * PAGE + PAGE - 1);
  if (status) q0 = q0.eq('status', status);
  var r = await q0;
  if (r.error) return toast(errMsg(r.error), 1);
  var list = r.data || [], total = r.count == null ? list.length : r.count, pages = Math.max(1, Math.ceil(total / PAGE));
  var chip = function (s) { return '<span class="chip' + (s === 'verified' ? '' : s === 'rejected' ? ' x' : '') + '">' + ({verified:'Terverifikasi',pending:'Menunggu',rejected:'Ditolak'}[s] || s) + '</span>'; };
  shell('Anggota & Verifikasi NIA', 'members', '<div class="note">Alur: <b>Verifikasi</b> → <b>Terbitkan NIA</b>. NIA diterbitkan server dan tidak dapat diubah setelah terbit. Pengurus hanya melihat anggota di wilayahnya (atur kolom <code>prnu</code> di menu Pengelola). Data diri wajib lengkap sebelum verifikasi; NIA hanya terbit untuk wilayah MWCNU atau PRNU dengan ranting valid.</div><div class="panel"><div class="bar"><input type="search" id="mq" placeholder="Cari nama, email, NIA, HP…" value="' + '"><select id="mf"><option value="">Semua status</option><option value="pending"' + (status === 'pending' ? ' selected' : '') + '>Menunggu</option><option value="verified"' + (status === 'verified' ? ' selected' : '') + '>Terverifikasi</option><option value="rejected"' + (status === 'rejected' ? ' selected' : '') + '>Ditolak</option></select><span class="chip">' + total + ' anggota</span>' + (isAdmin() ? '<button class="btn g s" id="madd" type="button">Tambah anggota</button>' : '') + '</div>' +
    (list.length ? '<table><thead><tr><th>Anggota</th><th class="hm">Kontak</th><th>NIA</th><th>Status</th><th></th></tr></thead><tbody>' +
    list.map(function (p) { return '<tr><td class="t"><b>' + esc(p.nama || '(tanpa nama)') + '</b><small>' + esc(p.email || '') + (p.ranting ? ' · PRNU ' + esc(p.ranting) : (p.tingkat ? ' · ' + esc(p.tingkat) : '')) + '</small></td><td class="hm">' + esc(p.hp || '—') + '</td><td>' + esc(p.nia || '—') + '</td><td>' + chip(p.status) + '</td><td class="a">' +
      '<button class="act" data-edit="' + p.id + '">Detail</button>' +
      (p.status !== 'verified' ? '<button class="act" data-vfy="' + p.id + '">Verifikasi</button>' : '') +
      (p.status === 'verified' && !p.nia ? '<button class="act" data-nia="' + p.id + '">Terbitkan NIA</button>' : '') +
      (p.status !== 'rejected' && (isAdmin() || S.me.role === 'pengurus' || S.me.role === 'editor') ? '<button class="act" data-rej="' + p.id + '">Tolak</button>' : '') +
      (p.status !== 'pending' && (isAdmin() || S.me.role === 'pengurus' || S.me.role === 'editor') ? '<button class="act" data-pnd="' + p.id + '">Tunggu</button>' : '') + '</td></tr>'; }).join('') + '</tbody></table>'
    : '<div class="empty">Belum ada profil anggota. Akan terisi otomatis saat pengguna mendaftar KTA.</div>') +
    (pages > 1 ? '<div class="bar" style="justify-content:space-between"><button class="btn o s" data-pg="' + (page - 1) + '"' + (page ? '' : ' disabled') + '>‹ Sebelumnya</button><span class="chip">Halaman ' + (page + 1) + ' / ' + pages + '</span><button class="btn o s" data-pg="' + (page + 1) + '"' + (page + 1 < pages ? '' : ' disabled') + '>Berikutnya ›</button></div>' : '') + '</div>');
  var q = $('#mq'), f = $('#mf');
  function filt() { var t = q.value.toLowerCase(); $$('tbody tr').forEach(function (tr) { tr.style.display = !t || tr.textContent.toLowerCase().indexOf(t) > -1 ? '' : 'none'; }); }
  q.addEventListener('input', filt); f.onchange = function () { S.memPage = 0; location.hash = '#/members' + (f.value ? '?status=' + encodeURIComponent(f.value) : ''); viewMembers(f.value); };
  var addBtn = $('#madd');
  if (addBtn) addBtn.addEventListener('click', function () { openMemberDialog(null, true, function () { viewMembers(status); }); });
  function byId(id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; }
  $('.main').addEventListener('click', async function (e) {
    var pg = e.target.closest('[data-pg]');
    if (pg) { S.memPage = Math.max(0, +pg.getAttribute('data-pg')); return viewMembers(status); }
    var ed = e.target.closest('[data-edit]');
    if (ed) { var pe = byId(ed.getAttribute('data-edit')); if (pe) return openMemberDialog(pe, false, function () { viewMembers(status); }); return; }
    var b = e.target.closest('[data-vfy],[data-rej],[data-pnd],[data-nia]'); if (!b) return;
    var id = b.getAttribute('data-vfy') || b.getAttribute('data-rej') || b.getAttribute('data-pnd') || b.getAttribute('data-nia');
    var row = byId(id);
    try {
      if (b.hasAttribute('data-nia')) {
        var nc = memberCheck(row);
        if (!nc.ok) return toast('Data belum lengkap untuk menerbitkan NIA: ' + nc.missing.join(', ') + '. Klik Detail untuk melengkapi.', 1);
        if (!confirm('Terbitkan nomor induk untuk anggota ini? Nomor tidak dapat diubah setelah terbit.')) return;
        var rn = await sb.rpc('issue_nia_verified', { p_id: id }); if (rn.error) throw rn.error;
        toast('NIA diterbitkan: ' + rn.data + '.'); return viewMembers(status);
      }
      if (b.hasAttribute('data-vfy')) {
        var vc = memberCheck(row);
        if (!vc.ok) return toast('Data belum lengkap untuk verifikasi: ' + vc.missing.join(', ') + '. Klik Detail untuk melengkapi.', 1);
      }
      var st = b.hasAttribute('data-vfy') ? 'verified' : b.hasAttribute('data-rej') ? 'rejected' : 'pending';
      var r2 = await sb.from('profiles').update({ status: st }).eq('id', id).select('id').single(); if (r2.error) throw r2.error;
      toast('Status disimpan: ' + st + '.'); viewMembers(status);
    }
    catch (er) { toast(errMsg(er), 1); }
  });
}
/* ---------- FASE 10H: profil penulis (tabel author_profiles) ---------- */
/* Satu akun = satu profil (email jadi kunci). Semua staf boleh mengisi miliknya.
   Profil tampil di publik hanya setelah disetujui pengurus (published = true). */
var AUTHOR_F = [
  T('nama','Nama penulis',{req:1,h:'Tampil sebagai nama penulis pada artikel, mis. Ust. Ahmad Fauzi, S.Pd.'}),
  T('foto','Foto penulis',{t:'image',f:'penulis'}),
  T('bidang','Bidang',{h:'Contoh: Pendidikan Agama Islam, Dakwah, Jurnalistik.'}),
  T('pendidikan','Pendidikan',{h:'Contoh: S1 Pendidikan Agama Islam, UIN Syarif Hidayatullah Jakarta.'}),
  T('pengalaman','Pengalaman mengajar / bekerja',{t:'area',h:'Satu baris satu pengalaman. Contoh: Guru PAI SMP Negeri 5 Tangsel (2015–sekarang).'}),
  T('bio','Profil singkat',{t:'area',h:'Satu sampai dua kalimat yang tampil di bawah nama penulis pada artikel.'}),
  T('kontak','Kontak publik (opsional)',{h:'Email atau nomor yang boleh dipublikasikan. Kosongkan bila tidak untuk publik.'})
];
function authorStatusChip(p) { return '<span class="chip ' + (p.published ? '' : 'w') + '">' + (p.published ? 'Tampil di publik' : 'Menunggu persetujuan') + '</span>'; }

async function viewMyAuthor() {
  if (!canAuthorProfile()) return noAccess();
  var email = String(S.user.email || '').toLowerCase();
  var r = await sb.from('author_profiles').select('*').eq('email', email).maybeSingle();
  if (r.error && r.error.code !== 'PGRST116') return toast(errMsg(r.error), 1);
  var p = r.data || null;
  var note = p
    ? (p.published
      ? '<div class="note ok">Profil Anda sudah tampil di publik.</div>'
      : '<div class="note">Profil Anda tersimpan dan <b>menunggu persetujuan</b> pengurus sebelum tampil di situs.</div>')
    : '<div class="note">Lengkapi profil Anda agar nama, bidang, pendidikan, dan pengalaman tampil pada artikel yang Anda tulis.</div>';
  shell('Profil Saya', 'myauthor', note + '<form class="form panel" id="af" novalidate>' +
    '<div class="fld"><label for="af-nama">Nama penulis <span class="em"></span></label><input class="in" id="af-nama" type="text" value="' + esc(p ? p.nama : (S.me.nama || '')) + '" placeholder="Nama lengkap dengan gelar"><small class="h">' + esc('Tampil sebagai nama penulis pada artikel.') + '</small><span class="em"></span></div>' +
    fieldHTML(AUTHOR_F[1], p ? p.foto : '') +
    fieldHTML(AUTHOR_F[2], p ? p.bidang : '') +
    fieldHTML(AUTHOR_F[3], p ? p.pendidikan : '') +
    fieldHTML(AUTHOR_F[4], p ? p.pengalaman : '') +
    fieldHTML(AUTHOR_F[5], p ? p.bio : '') +
    fieldHTML(AUTHOR_F[6], p ? p.kontak : '') +
    '<div class="foot"><button class="btn g" id="af-save" type="submit">Simpan profil</button><a class="btn o" data-nav href="#/">Kembali</a></div></form>' +
    '<div class="panel"><h3>Status</h3><p>' + (p ? authorStatusChip(p) : '<span class="chip x">Belum ada profil</span>') + '</p><small>Akun: ' + esc(email) + '</small></div>');
  var form = $('#af'); bindForm(form);
  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    var btn = $('#af-save'); btn.disabled = true;
    var d = { email: email, nama: $('#af-nama').value.trim(), foto: $('[data-k="foto"] .in', form).value.trim(), bidang: $('[data-k="bidang"] .in', form).value.trim(), pendidikan: $('[data-k="pendidikan"] .in', form).value.trim(), pengalaman: $('[data-k="pengalaman"] .in', form).value.trim(), bio: $('[data-k="bio"] .in', form).value.trim(), kontak: $('[data-k="kontak"] .in', form).value.trim() };
    if (!d.nama) { btn.disabled = false; return toast('Nama penulis wajib diisi.', 1); }
    try {
      if (p && p.id) {
        var u = await sb.from('author_profiles').update(d).eq('id', p.id).select('id').single(); if (u.error) throw u.error;
      } else {
        var ins = await sb.from('author_profiles').insert(d).select('id').single(); if (ins.error) throw ins.error;
      }
      S.dirty = false; routeGuardSkip = true;
      var savedPub = !!(p && p.published);
      toast('Profil disimpan' + (savedPub ? '.' : (canReviewAuthor() ? '. Aktifkan di Daftar Penulis agar tampil di publik.' : '. Menunggu persetujuan pengurus.')));
      viewMyAuthor();
    } catch (er) { toast('Gagal menyimpan profil: ' + errMsg(er), 1); }
    finally { btn.disabled = false; }
  });
}

/* Pengurus: daftar profil semua penulis + setujui/tolak tampil di publik. */
async function viewAuthors() {
  if (!canReviewAuthor()) return noAccess();
  var r = await sb.from('author_profiles').select('*').order('nama', { ascending: true });
  if (r.error) return toast(errMsg(r.error), 1);
  var list = r.data || [];
  var rows = list.map(function (p) {
    return '<tr><td class="t"><b>' + esc(p.nama || '(tanpa nama)') + '</b><small>' + esc(p.email) + ' · ' + esc([p.bidang, p.pendidikan].filter(Boolean).join(' · ') || 'Belum diisi') + '</small></td><td class="hm">' + authorStatusChip(p) + '</td><td class="a"><button class="act" data-apub="' + esc(p.id) + '">' + (p.published ? 'Sembunyikan' : 'Setujui &amp; tampilkan') + '</button></td></tr>';
  }).join('');
  shell('Profil Penulis', 'authors', '<div class="note">Profil tampil pada artikel sebagai kartu penulis. Setujui setelah diperiksa agar data pribadi yang tayang sudah benar.</div>' +
    '<div class="panel">' + (list.length ? '<table><thead><tr><th>Penulis</th><th class="hm">Status</th><th></th></tr></thead><tbody>' + rows + '</tbody></table>' : '<div class="empty">Belum ada penulis yang mengisi profil.</div>') + '</div>');
  $('.main').addEventListener('click', async function (e) {
    var b = e.target.closest('[data-apub]'); if (!b) return;
    var id = b.getAttribute('data-apub'), cur = list.filter(function (x) { return x.id === id; })[0]; if (!cur) return;
    try { var u = await sb.from('author_profiles').update({ published: !cur.published }).eq('id', id).select('id').single(); if (u.error) throw u.error; toast(cur.published ? 'Profil disembunyikan dari publik.' : 'Profil disetujui dan tampil di publik.'); viewAuthors(); }
    catch (er) { toast(errMsg(er), 1); }
  });
}

async function viewLog() {
  if (!isAdmin()) return noAccess();
  var r = await sb.from('change_log').select('*').order('at', { ascending: false }).limit(150); if (r.error) return toast(errMsg(r.error), 1);
  shell('Riwayat perubahan', 'log', '<div class="panel">' + ((r.data || []).length ? '<table><thead><tr><th>Waktu</th><th>Oleh</th><th>Aksi</th><th>Objek</th></tr></thead><tbody>' + r.data.map(function (x) { return '<tr><td>' + esc(new Date(x.at).toLocaleString('id-ID')) + '</td><td>' + esc(x.who || '') + '</td><td>' + esc({ INSERT: 'Tambah', UPDATE: 'Ubah', DELETE: 'Hapus' }[x.aksi] || x.aksi) + '</td><td class="t"><b>' + esc(x.ringkas || x.ref || '') + '</b><small>' + esc((x.jenis || x.tabel)) + '</small></td></tr>'; }).join('') + '</tbody></table>' : '<div class="empty">Belum ada riwayat.</div>') + '</div>');
}
function route() {
  if (!S.me) return;
  /* Guard perubahan yang belum disimpan: berlaku juga untuk tombol back/forward
     browser dan edit hash manual, bukan hanya klik tautan data-nav. */
  if (!routeGuardSkip && S.dirty && location.hash !== routeLastHash &&
      !confirm('Perubahan belum disimpan. Tinggalkan halaman ini?')) {
    history.replaceState(null, '', location.pathname + location.search + routeLastHash);
    return; /* tetap di halaman yang sedang diedit — formulir tidak dirender ulang */
  }
  routeGuardSkip = false;
  routeLastHash = location.hash;
  var hash = (location.hash || '#/').replace(/^#\/?/, ''), qi = hash.indexOf('?');
  var params = new URLSearchParams(qi < 0 ? '' : hash.slice(qi + 1));
  var p = (qi < 0 ? hash : hash.slice(0, qi)).split('/');
  if (!p[0]) {
    if (window.MWCATT) window.MWCATT.stop();
    if (window.MWCLAYANAN) window.MWCLAYANAN.stop();
    return viewHome();
  }
  if (p[0] !== 'attendance' && window.MWCATT) window.MWCATT.stop();
  if (p[0] !== 'pendaftaran' && window.MWCLAYANAN) window.MWCLAYANAN.stop();
  if (p[0] === 'dir' && window.MWCDIRADM) {
    if (window.MWCATT) window.MWCATT.stop();
    if (window.MWCLAYANAN) window.MWCLAYANAN.stop();
    return window.MWCDIRADM.route(p[1] || '', p[2] || '');
  }
  if (p[0] === 'set') return viewSet(p[1]);
  if (p[0] === 'myauthor') return viewMyAuthor();
  if (p[0] === 'authors') return viewAuthors();
  if (p[0] === 'staff') return viewStaff();
  if (p[0] === 'members') return viewMembers(params.get('status') || '');
  if (p[0] === 'pendaftaran') {
    if (!window.MWCLAYANAN || !window.MWCLAYANAN.visible()) return noAccess();
    if (window.MWCATT) window.MWCATT.stop();
    return window.MWCLAYANAN.route(p[1] || '', p[2] || '');
  }
  if (p[0] === 'attendance' && window.MWCATT) {
    if (!window.MWCATT.visible()) return noAccess();
    if (window.MWCLAYANAN) window.MWCLAYANAN.stop();
    return window.MWCATT.route(p[1] || '');
  }
  if (window.MWCATT) window.MWCATT.stop();
  if (window.MWCLAYANAN) window.MWCLAYANAN.stop();
  if (p[0] === 'log') return viewLog();
  if (p[1]) return viewEdit(p[0], p[1]);
  return viewList(p[0], '', '', params.get('status') || '');
}
var routeLastHash = location.hash, routeGuardSkip = false;
document.addEventListener('click', function (e) {
  var a = e.target.closest('[data-nav]'); if (a && S.dirty && !confirm('Perubahan belum disimpan. Tinggalkan halaman ini?')) { e.preventDefault(); e.stopImmediatePropagation(); return; }
  if (a && S.dirty) routeGuardSkip = true; /* sudah dikonfirmasi di atas; jangan tanya dua kali */
  if (a && $('#side')) { $('#side').classList.remove('open'); if ($('#burger')) $('#burger').setAttribute('aria-expanded', 'false'); }
}, true);
window.addEventListener('beforeunload', function (e) { if (S.dirty) { e.preventDefault(); e.returnValue = ''; } });
/* Penjaga khusus navigasi hash". Klik ber-[data-nav] ditangani listener capture di atas;
   ini menutup jalur lain: tombol Back/Forward browser, tautan hash biasa, dan
   perubahan hash dari skrip. Tanpa ini, guard hanya berjalan untuk klik. */
window.addEventListener('hashchange', function () {
  var to = location.hash;
  if (S.dirty && !routeGuardSkip && !confirm('Perubahan belum disimpan. Tinggalkan halaman ini?')) {
    routeGuardSkip = false;
    location.hash = routeLastHash;
    return;
  }
  routeGuardSkip = false;
  routeLastHash = to;
  route();
});

/* Jembatan untuk modul admin tambahan (direktori organisasi, FASE 5).
   Hanya meneruskan fungsi yang sudah ada; tidak mengubah perilaku admin.js. */
window.MWCADM = {
  sb: sb, state: S, shell: shell, toast: toast, esc: esc, fd: fd,
  isAdmin: isAdmin, errMsg: errMsg, roleName: roleName,
  formHTML: formHTML, readForm: readForm, validate: validate, bindForm: bindForm
};

async function boot() {
  if (!sb) return setup();
  try {
    var s = await sb.auth.getSession(); S.session = s.data && s.data.session; if (!S.session) return login();
    S.user = S.session.user; var email = (S.user.email || '').toLowerCase();
    var q = await sb.from('staff').select('email,role,nama'); if (q.error) return fatal('Gagal membaca daftar pengelola: ' + errMsg(q.error) + '. Pastikan supabase/schema.sql sudah dijalankan.');
    S.staff = q.data || []; S.me = S.staff.filter(function (x) { return x.email === email; })[0]; if (!S.me) return denied(email);
    var st = await sb.from('site_settings').select('key,value'); (st.data || []).forEach(function (x) { S.set[x.key] = x.value; });
    sb.auth.onAuthStateChange(function (ev) {
      if (ev === 'SIGNED_OUT') location.href = '/admin';
      /* Saat token/sesi diperbarui, segarkan peran dari staff agar perubahan
         role/penghapusan pengelola berlaku tanpa harus memuat ulang halaman. */
      else if (ev === 'USER_UPDATED' || ev === 'TOKEN_REFRESHED') {
        sb.from('staff').select('email,role,nama').then(function (q2) {
          if (q2.error || !S.user) return;
          S.staff = q2.data || [];
          S.me = S.staff.filter(function (x) { return x.email === ((S.user.email || '')).toLowerCase(); })[0] || null;
          if (!S.me) location.href = '/admin';
        }).catch(function () {});
      }
    });
    route();
  } catch (e) { fatal(errMsg(e)); }
}
boot();
})();
