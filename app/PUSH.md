# Notifikasi Push MWCNU Pondok Aren

Panduan ini menghubungkan aplikasi Android dengan Firebase Cloud Messaging (FCM)
untuk pemberitahuan **postingan baru**, **komentar**, **suka**, dan kabar resmi.

> **Status proyek ini (10 Des 2026):** fungsi `push-notify` sudah di-deploy ke
> proyek `wvfcifqolohfipvepxss` dengan `--no-verify-jwt`, empat rahasia FCM
> sudah diset, empat trigger webhook database sudah dibuat, dan pengiriman uji
> berhasil diterima perangkat (`{"sent":1,"failed":0}`). Jalur webhook juga
> sudah diuji: `pg_net` menerima respons `200` dari Edge Function.

> **Penting:** tanpa langkah di bawah, aplikasi tetap berjalan normal dengan
> notifikasi lokal (pengumuman, kabar terbaru, balasan konsultasi, pengingat
> agenda/kas). Fitur push hanya tambahan, bukan syarat aplikasi berjalan.

---

## 1. Siapkan proyek Firebase

1. Buka <https://console.firebase.google.com> lalu buat proyek (mis. `mwcnu-pondok-aren`).
2. Tambahkan aplikasi Android dengan package name:
   `id.or.mwcnupondokaren.app`
3. Unduh `google-services.json`.
4. Letakkan di:
   ```
   app/android/app/google-services.json
   ```
   Berkas ini sudah masuk `.gitignore` dan **tidak boleh** di-commit.
5. Di Firebase Console → Project settings → **Service accounts** →
   **Generate new private key**. Simpan JSON-nya baik-baik; isinya dipakai
   pada langkah 4 (jangan pernah dimasukkan ke aplikasi atau repo).

---

## 2. Pasang plugin di aplikasi

Dari folder `app/`:

```powershell
npm install @capacitor/push-notifications@9
npx cap sync android
```

Lalu ubah `app/www/js/config.js`:

```js
pushEnabled: true
```

Build ulang APK. Tanpa `google-services.json`, plugin tetap terpasang tetapi
pendaftaran token akan gagal; aplikasi menampilkan status "Push belum aktif"
dan kembali ke notifikasi lokal.

---

## 3. Jalankan migrasi database

Jalankan `supabase/social_001_feed.sql` di **Supabase → SQL Editor**.
Migrasi ini membuat tabel `posts`, `post_likes`, `post_comments`,
`push_tokens`, kolom `profiles.foto_url`, bucket `komunitas`, dan fungsi
linimasa.

Periksa cepat:

```sql
select public.feed_list(5, null);
select token, user_id, prefs from public.push_tokens limit 5;
```

---

## 4. Deploy Edge Function `push-notify`

Pasang Supabase CLI, lalu dari akar repo:

```powershell
supabase login
supabase link --project-ref wvfcifqolohfipvepxss
supabase functions deploy push-notify --no-verify-jwt
```

Catatan CLI v3.5+: `supabase/config.toml` memakai `[local_smtp]`, bukan
`[inbucket]`; nilai lama membuat perintah `secrets set` gagal. Perintah
`secrets set` dan `functions deploy` juga meminta konfirmasi tambahan saat
dijalankan oleh agen, jadi tambahkan `--yes`.

Atur rahasia (ganti nilainya dengan milik Anda):

```powershell
supabase secrets set WEBHOOK_SECRET="<kata-rahasia-panjang-acak>"
supabase secrets set FCM_PROJECT_ID="<project-id-firebase>"
supabase secrets set FCM_CLIENT_EMAIL="<client_email service account>"
supabase secrets set FCM_PRIVATE_KEY="<private_key service account>"
```

`FCM_PRIVATE_KEY` boleh berisi `\n` literal; fungsi akan mengubahnya menjadi
baris baru. `SUPABASE_URL` dan `SUPABASE_SERVICE_ROLE_KEY` sudah tersedia
otomatis di Edge Function.

Di Windows/PowerShell, ambil nilainya langsung dari file service account agar
tidak salah salin:

```powershell
$sa  = Get-Content "C:\path\service-account.json" -Raw | ConvertFrom-Json
$key = $sa.private_key -replace "`r?`n", '\n'
npx supabase secrets set "WEBHOOK_SECRET=$secret" `
  "FCM_PROJECT_ID=$($sa.project_id)" `
  "FCM_CLIENT_EMAIL=$($sa.client_email)" `
  "FCM_PRIVATE_KEY=$key"
```

---

## 5. Pasang webhook database

Webhook **tidak** memakai menu Dashboard. Di proyek ini dipakai trigger
database + `pg_net`, karena skema `supabase_functions` belum tersedia. Jalankan
`supabase/social_002_push_webhooks.sql` di **Supabase → SQL Editor** (atau lewat
Management API). Skrip itu membuat:

| Trigger | Tabel | Kejadian |
|---|---|---|
| `push_posts` | `public.posts` | Insert |
| `push_comments` | `public.post_comments` | Insert |
| `push_likes` | `public.post_likes` | Insert |
| `push_kabar` | `public.content_items` | Insert |

Sebelum trigger aktif, simpan rahasia sekali saja di **Supabase Vault**:

```sql
select vault.create_secret(
  '<WEBHOOK_SECRET>',
  'push_webhook_secret',
  'Header x-webhook-secret untuk Edge Function push-notify'
);
```

Trigger `public.push_notify_hook()` membaca rahasia itu saat runtime, menyusun
payload `type`/`table`/`schema`/`record`/`old_record`, lalu memanggil
`net.http_post` ke:

`https://wvfcifqolohfipvepxss.supabase.co/functions/v1/push-notify`

Rahasia **tidak** ditulis di kode aplikasi maupun di repo. File
`supabase/social_002_push_webhooks.sql` hanya berisi placeholder.

Periksa trigger dan respons pengiriman:

```sql
select tgname, tgrelid::regclass as tabel, tgenabled
from pg_trigger
where tgname in ('push_posts','push_comments','push_likes','push_kabar');

select id, status_code, left(content, 300), error_msg, created
from net._http_response
order by id desc limit 5;
```

Webhook `post_likes` dan `post_comments` hanya memberi tahu pemilik postingan.
Webhook `posts` memberi tahu semua pengguna lain yang mengaktifkan
"Postingan baru". Webhook `content_items` hanya meneruskan berita yang
`published = true` dan bertipe `berita`.

---

## 6. Uji

1. Pasang APK, masuk, buka **Profil → Notifikasi → Aktifkan notifikasi push**.
2. Izinkan izin notifikasi Android.
3. Pastikan baris token muncul di tabel `push_tokens`
   (`select * from push_tokens order by updated_at desc limit 3;`).
4. Kirim pesan uji lewat Edge Function:

```powershell
curl -X POST "https://wvfcifqolohfipvepxss.supabase.co/functions/v1/push-notify" `
  -H "Content-Type: application/json" `
  -H "x-webhook-secret: <rahasia>" `
  -d '{"type":"tes","title":"Uji notifikasi","body":"Jika pesan ini muncul, push berhasil."}'
```

5. Buat postingan dari akun lain; akun pertama harus menerima notifikasi.
6. Ketuk notifikasi → aplikasi terbuka di **Linimasa** untuk postingan,
   komentar, dan suka; **Beranda** untuk pesan uji; dan halaman berita untuk
   kabar baru.
7. Ikon status bar memakai `ic_stat_mwc` (siluet masjid). Jika diganti, ubah
   juga `android.notification.icon` di `supabase/functions/push-notify/index.ts`
   lalu deploy ulang.

---

## 7. Preferensi dan keamanan

- Preferensi disimpan di `push_tokens.prefs` (per perangkat) dan di
  `localStorage` aplikasi:
  `post`, `berita`, `komentar`, `suka`.
- Saat pengguna keluar, token perangkat dihapus dari database.
- Service account Firebase **hanya** berada di Edge Function (secret).
- Rahasia webhook disimpan di Supabase Vault (`push_webhook_secret`) dan
  dibaca oleh trigger `public.push_notify_hook()`.
- Edge Function menolak permintaan tanpa `x-webhook-secret`.
- Token yang ditolak FCM (`UNREGISTERED`/`NOT_FOUND`) dibersihkan otomatis.
- Bucket `komunitas` hanya mengizinkan unggah ke folder `<uid>/` pemilik.
- Jika izin notifikasi ditolak, arahkan pengguna ke:
  **Pengaturan Android → Aplikasi → MWCNU Pondok Aren → Notifikasi**.

---

## 8. Bila push bermasalah

| Gejala | Periksa |
|---|---|
| Status "Push belum aktif" | `config.js` masih `pushEnabled: false`, atau `google-services.json` belum ada, atau plugin belum di-sync |
| Token tidak tersimpan | Pengguna belum masuk, izin ditolak, atau migrasi `push_tokens` belum dijalankan |
| `401` dari fungsi | Header `x-webhook-secret` berbeda dengan secret |
| `500 Kredensial FCM belum diatur` | `FCM_PROJECT_ID`, `FCM_CLIENT_EMAIL`, `FCM_PRIVATE_KEY` belum diset |
| Trigger ada tetapi tidak ada push | Periksa `select * from net._http_response order by id desc limit 5;`; rahasia Vault harus sama dengan `WEBHOOK_SECRET` |
| `schema "supabase_functions" does not exist` | Proyek ini memakai trigger `pg_net` (lihat langkah 5), bukan Webhook Dashboard |
| Notifikasi tidak berbunyi | Kanal Android dimatikan pengguna; cek pengaturan kanal `linimasa`/`aktivitas` |
| Ketuk notifikasi tidak membuka halaman | Data `url` harus berupa path internal, mis. `/beranda` |

---

## 9. Rollback

1. Hapus trigger dan fungsi webhook:
   ```sql
   drop trigger if exists push_posts on public.posts;
   drop trigger if exists push_comments on public.post_comments;
   drop trigger if exists push_likes on public.post_likes;
   drop trigger if exists push_kabar on public.content_items;
   drop function if exists public.push_notify_hook();
   delete from vault.secrets where name = 'push_webhook_secret';
   ```
2. Set `pushEnabled: false` di `app/www/js/config.js` lalu build ulang.
3. (Opsional) Hapus tabel `post_likes`, `post_comments`, `posts`,
   `push_tokens` dan bucket `komunitas` **hanya bila** data linimasa memang
   ingin dihapus. Jangan hapus `profiles` atau data lain.
