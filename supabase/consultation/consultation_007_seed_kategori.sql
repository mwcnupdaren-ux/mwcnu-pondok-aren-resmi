-- ============================================================================
-- Konsultasi Agama MWCNU Pondok Aren — Seed kategori pertanyaan
-- 007_seed_kategori: 8 topik awal untuk formulir pengajuan konsultasi.
--
-- PRASYARAT: consultation_001_foundation.sql sampai
--            consultation_006_security_hardening.sql (khususnya 002_tables
--            yang membuat tabel consultation_categories).
--
-- Sifat:
--   * Idempotent — `on conflict (kode) do update`, aman dijalankan berulang.
--   * Data saja: tidak mengubah struktur, kebijakan, atau fungsi apa pun.
--   * Kategori TIDAK diseed di migrasi 001–006 dengan sengaja ("seed data =
--     keputusan manusia"). File ini menjalankan keputusan tersebut.
--
-- PENTING: nilai `kode` harus sama dengan daftar cadangan di frontend
--   web  : js/konsultasi.js               -> variabel KAT_ST
--   APK  : app/www/js/screens/konsultasi.js -> variabel KAT_ST
-- Bila kode diubah di sini tanpa mengubah frontend, formulir tetap tampil
-- tetapi pengajuan tiket akan ditolak backend dengan pesan
-- "Kategori tidak ditemukan atau tidak aktif".
--
-- Kategori tambahan cukup ditambahkan sebagai baris baru; nonaktifkan dengan
-- `aktif = false` (bukan dihapus) agar tiket lama tetap utuh (FK restrict).
-- ============================================================================

begin;

insert into public.consultation_categories (kode, nama, deskripsi, sort, aktif) values
  ('ibadah',         'Ibadah',           'Salat, puasa, zakat fitrah, bersuci, dan ibadah harian.', 1, true),
  ('akidah',         'Akidah',           'Iman, tauhid, dan persoalan keyakinan.',                   2, true),
  ('akhlak_tasawuf', 'Akhlak & tasawuf', 'Akhlak, adab, hati, dan amaliyah tasawuf.',                3, true),
  ('muamalah',       'Muamalah',         'Jual beli, utang, riba, kerja, dan transaksi.',            4, true),
  ('keluarga',       'Keluarga',         'Pernikahan, talak, hak asuh, dan hubungan keluarga.',      5, true),
  ('waris_wasiat',   'Waris & wasiat',   'Pembagian warisan, wasiat, dan hibah.',                    6, true),
  ('amaliyah_nu',    'Amaliyah NU',      'Tahlil, istighasah, maulid, dan amaliyah warga NU.',       7, true),
  ('lainnya',        'Lainnya',          'Persoalan lain yang belum tercakup topik di atas.',        8, true)
on conflict (kode) do update
  set nama      = excluded.nama,
      deskripsi = excluded.deskripsi,
      sort      = excluded.sort,
      aktif     = true;

commit;

-- Verifikasi (jalankan manual bila perlu):
--   select kode, nama, sort, aktif
--     from public.consultation_categories order by sort;
-- Harapan: 8 baris, semuanya aktif = true.
