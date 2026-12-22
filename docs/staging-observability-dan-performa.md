# Staging, Backup, Observability, dan Performa

Dokumen operasional untuk pekerjaan lanjutan yang belum bisa dieksekusi otomatis
dari repo. Tidak ada kredensial yang disimpan di dokumen ini.

## 1. Backup database lokal

Skrip: `scripts/backup-db.cjs` (alias `npm run backup:db`).

```powershell
$env:DATABASE_URL = "postgresql://USER:PASSWORD@HOST:5432/postgres?sslmode=require"
node scripts/backup-db.cjs --dry-run   # validasi konfigurasi, tanpa menulis berkas
node scripts/backup-db.cjs             # tulis backups/mwcnu-db-<UTC>.dump + .sha256
Remove-Item Env:DATABASE_URL
```

Ketentuan:
- Membutuhkan `pg_dump` (PostgreSQL client tools) di `PATH`.
- URL kredensial hanya dibaca dari env (`DATABASE_URL`, `DIRECT_URL`, atau
  `SUPABASE_DB_URL`), dipecah ke variabel libpq untuk proses anak, dan tidak
  dicetak ke log. Jangan menaruh URL di argumen perintah atau file repo.
- Folder `backups/` sudah di-ignore git. Jangan commit berkas dump.
- Restore (hanya ke database staging/kosong, bukan produksi tanpa izin):
  `pg_restore --clean --if-exists --no-owner --no-privileges --dbname "$env:DATABASE_URL" backups/<file>.dump`.
- Simpan backup sebelum setiap migrasi staging/produksi dan verifikasi checksum
  (`Get-FileHash backups/<file>.dump -Algorithm SHA256`).

## 2. Staging Supabase

Status saat ini: **belum terhubung** (belum ada project ref staging maupun
token akses di repo/lingkungan). Ikuti langkah berikut dari mesin pemilik akun:

1. Buat project Supabase khusus staging (region dekat produksi, mis. Singapore).
2. Login dan tautkan CLI (token tidak masuk repo):
   ```powershell
   npx supabase login
   npx supabase link --project-ref <STAGING_PROJECT_REF>
   ```
3. Backup staging sebelum migrasi (lihat bagian 1).
4. Terapkan skema baseline ke database staging kosong, berurutan, lewat SQL
   Editor atau `npx supabase db execute --file <file>`:
   - `supabase/schema.sql`
   - `supabase/seed.sql` (hanya database baru)
   - patch `supabase/patch-*.sql` yang relevan (lihat nama tanggalnya)
   - `supabase/social_001_feed.sql`, `supabase/social_002_push_webhooks.sql`
   - modul konsultasi berurutan: `supabase/consultation/consultation_001_foundation.sql`
     sampai `consultation_011_member_admin.sql` (lewati file `*_rollback.sql`;
     detail verifikasi ada di `supabase/consultation/MIGRATION_GUIDE.md`)
   - `supabase/direktori-organisasi.sql` bila direktori organisasi dipakai.
   Semua file konsultasi bersifat idempotent, tetapi tetap jalankan satu per
   satu dan periksa error sebelum lanjut.
5. Isi secrets Edge Function via dashboard/CLI tanpa menulis nilainya ke repo:
   `RESEND_API_KEY` (bila email jawaban diaktifkan), `WEBHOOK_SECRET`,
   `FCM_PROJECT_ID`, `FCM_CLIENT_EMAIL`, `FCM_PRIVATE_KEY` (bila push
   notification diaktifkan), serta kunci `service_role` yang dibutuhkan
   function.
6. Atur Authentication > URL Configuration staging: site URL dan redirect URL
   staging (mis. domain preview Vercel + `http://localhost:8643`).
7. Deploy function ke staging **hanya setelah izin eksplisit**:
   `npx supabase functions deploy <nama> --project-ref <STAGING_PROJECT_REF>`
   (perhatikan `verify_jwt` di `supabase/config.toml`).
8. Jalankan smoke test di domain preview: beranda, `/berita/<slug>`,
   `/konsultasi`, `/profil`, `/admin`, `/unduh`, `/v/<nomor>`, login Google,
   dan alur tiket konsultasi. Jangan arahkan domain produksi ke staging.

## 3. Observability

Status saat ini: **belum dikonfigurasi** (belum ada akun/DSN Sentry, belum ada
monitor uptime). Yang perlu disiapkan pemilik layanan:

- **Sentry (frontend)**: buat project browser, lalu tambahkan loader Sentry
  ringan/deferred (setelah `load` + idle, sama seperti GTM/AdSense) dengan DSN
  dari env build atau `js/config.js` publik. Jangan kirim data pribadi
  konsultasi/kartu anggota; aktifkan `beforeSend` untuk membuang query/body
  sensitif dan batasi sampling.
- **Uptime monitor** (mis. Better Stack/UptimeRobot): pantau minimal
  `https://mwcnupondokaren.or.id/` dan `/app-version.json` tiap 1–5 menit dari
  dua region; tambahkan `/api/sitemap` dan halaman detail berita bila perlu.
  Atur notifikasi ke email/WhatsApp pengurus.
- **Supabase**: aktifkan log retention/penggunaan, cek dashboard database dan
  Edge Function berkala; siapkan prosedur rotasi kunci `service_role` dan
  token deploy.
- **Vercel**: cek deploy log, Core Web Vitals (Speed Insights) bila paket
  mendukung, dan error runtime function (`/api/*`).

## 4. Core Web Vitals (perubahan yang diterapkan)

- Cuplikan resmi AdSense (`adsbygoogle.js?client=ca-pub-9830488868765281`,
  `async`, `crossorigin="anonymous"`) dipasang langsung di `<head>` sesuai
  panduan AdSense. Tag memakai id `mwc-adsense-loader` yang sama dengan loader
  di `js/app.js`, sehingga slot iklan CMS tidak memicu unduhan ganda;
  `window.__MWC_ADSENSE_READY` diisi lewat atribut `onload` saat skrip selesai.
- Skrip eksternal GTM (`gtm.js`) tetap dimuat setelah event `load` dan saat
  browser idle (`requestIdleCallback` dengan fallback `setTimeout`) melalui
  blok kecil di akhir `index.html`.
- `window.dataLayer` dan fungsi `gtag` tetap tersedia sejak awal sehingga
  antrean event tidak hilang.
- Aset lokal tetap berversi hash (`?v=`) dan di-cache `immutable` oleh Vercel;
  minifikasi otomatis dilakukan lapisan kompresi Vercel (gzip/brotli).
- Pemecahan CSS kritis/non-kritis dan minifikasi CSS/JS manual **belum**
  diterapkan: repo tidak punya proses build/minifier dan perubahan tersebut
  berisiko menimbulkan regresi tampilan. Bila akan dilakukan, tambahkan dulu
  tool yang disetujui (mis. esbuild/lightningcss) sebagai langkah terpisah,
  lalu ukur ulang dengan Lighthouse sebelum/ sesudah.

## 5. Fase 2E (backfill slug)

`PHASE-2E-BACKFILL-PREPARATION/` sudah diselaraskan dengan skema aktual
`public.content_items` (`data` JSONB menyimpan `slug`; `api/sitemap.js`
membaca `data->>'slug'`). Seluruh berkas tetap **persiapan saja**: eksekusi SQL
ke produksi menunggu izin eksplisit, dan `05-PRODUCTION-EXECUTE.sql` hanya
dijalankan setelah `01-PRECHECK.sql` lolos di database target.
