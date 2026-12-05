# Pratinjau aplikasi (mockup)

Pratinjau visual untuk aplikasi Android MWCNU Pondok Aren. **Bukan kode aplikasi** dan tidak memakai data nyata — semua angka, nama anggota, dan NIA adalah contoh.

## Cara membuka

Dari akar repository:

```powershell
python -m http.server 8310
```

Lalu buka `http://localhost:8310/app/mockup/`.

Untuk melihat di HP: jalankan server dengan `--bind 0.0.0.0`, lalu buka `http://<IP-komputer>:8310/app/mockup/` dari HP yang berada di jaringan yang sama.

## Isi

| Berkas | Keterangan |
|---|---|
| `index.html` | Bingkai perangkat, bilah status, panel kontrol pratinjau |
| `css/mockup.css` | Gaya layar ponsel; mengikuti token warna situs |
| `js/icons.js` | 44 ikon SVG duotone (43 fitur + ikon antarmuka) |
| `js/mockup.js` | Lima layar dan interaksi contoh |

## Layar

1. **Beranda** — kartu KTA, pintasan, agenda, kabar, kas; kartu tugas untuk pengurus.
2. **Informasi** — segmen Kabar (berita/agenda/galeri/video) dan Organisasi (profil, banom, ranting).
3. **Layanan** — ambulans 24 jam, sembilan layanan cepat, daftar layanan.
4. **KTA** — tiga keadaan: belum masuk, menunggu verifikasi, terverifikasi (kartu depan/belakang, PDF, QR).
5. **Kelola** — hanya untuk pengurus: antrean verifikasi, setujui/tolak, tautan ke CMS web.

Panel kiri bawah (hanya di layar lebar) mengubah status KTA dan peran pengguna.

## Catatan

- Folder `app/` dikecualikan dari deploy Vercel melalui `.vercelignore`.
- Ikon memakai `currentColor` sehingga tema gelap nanti cukup mengganti warna teks.
- Data contoh: anggota "Ahmad Fauzi" (fiktif), ketua "H. Fathur Rahman" (sesuai situs).
