# Absensi KTA

Fitur admin untuk mencatat kehadiran peserta menggunakan QR verifikasi pada KTA.

## Pemasangan database

Jalankan `patch-2026-12-04-kta-attendance.sql` di SQL Editor proyek Supabase setelah `schema.sql` dan `supabase-profiles.sql` sudah diterapkan. Patch membuat tabel kegiatan dan catatan hadir dengan RLS aktif. SQL ini tidak mengubah tabel profil/KTA.

Pengurus hanya dapat memindai dan melihat anggota dalam wilayah PRNU yang sudah menjadi kewenangannya pada `staff.prnu`. Super Admin dapat mengelola seluruh kegiatan dan anggota. Tabel absensi tidak memberi akses kepada `anon`.

## Penggunaan admin

1. Buka `/admin` dan masuk sebagai Super Admin atau Pengurus.
2. Buka menu **Sistem → Absensi KTA**.
3. Buat kegiatan dengan nama dan tanggal; lokasi boleh dikosongkan.
4. Buka kegiatan lalu tekan **Aktifkan kamera** dan berikan izin kamera.
5. Arahkan kamera ke QR verifikasi yang tercetak pada KTA. QR diperiksa ke profil server dan hanya KTA berstatus `verified` yang dicatat.
6. Daftar hadir diperbarui setelah setiap scan. Satu anggota hanya dapat tercatat sekali untuk satu kegiatan.
7. Tekan **Unduh CSV (Excel)** untuk mengunduh daftar kegiatan tersebut. File menggunakan UTF-8 BOM dan dapat dibuka di Excel atau aplikasi spreadsheet lain.
8. Tekan **Tutup absensi** setelah kegiatan selesai. Kegiatan tertutup tetap dapat dilihat dan diunduh, tetapi scan baru ditolak.

## Kamera dan privasi

Pemindaian berjalan di browser melalui library QR lokal `jsQR` (Apache-2.0). Kamera memerlukan HTTPS, dukungan kamera browser, dan izin pengguna. Gambar/video kamera tidak dikirim ke server; hanya NIA hasil pembacaan QR yang dikirim untuk dicocokkan dengan profil.

Jika kamera tidak tersedia, petugas dapat memasukkan NIA secara manual. Hak akses server tetap membatasi Pengurus pada anggota di wilayahnya.
