# Notifikasi Push MWCNU Pondok Aren

Panduan ini menghubungkan aplikasi Android dengan Firebase Cloud Messaging (FCM)
untuk pemberitahuan **postingan baru**, **komentar**, **suka**, dan kabar resmi.

> **Status proyek ini (10 Des 2026):** fungsi `push-notify` sudah di-deploy ke
> proyek `wvfcifqolohfipvepxss` dengan `--no-verify-jwt`, empat rahasia FCM
> sudah diset, dan pengiriman uji berhasil diterima perangkat
> (`{"sent":1,"failed":0}`). Yang masih tersisa: membuat empat Database Webhook
> di langkah 5.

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

## 5. Pasang Database Webhook

Supabase Dashboard → **Database** → **Webhooks** → **Create a new hook**.
Buat empat webhook dengan header yang sama:

| Nama | Tabel | Kejadian | Tipe |
|---|---|---|---|
| `push-posts` | `public.posts` | Insert | HTTP Request |
| `push-comments` | `public.post_comments` | Insert | HTTP Request |
| `push-likes` | `public.post_likes` | Insert | HTTP Request |
| `push-kabar` | `public.content_items` | Insert | HTTP Request |

Untuk keempatnya:

- **URL:** `https://wvfcifqolohfipvepxss.supabase.co/functions/v1/push-notify`
- **Method:** `POST`
- **Headers:**
  - `Content-Type`: `application/json`
  - `x-webhook-secret`: sama dengan `WEBHOOK_SECRET`
- **Body:** payload bawaan Supabase (whole record).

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
| Notifikasi tidak berbunyi | Kanal Android dimatikan pengguna; cek pengaturan kanal `linimasa`/`aktivitas` |
| Ketuk notifikasi tidak membuka halaman | Data `url` harus berupa path internal, mis. `/beranda` |

---

## 9. Rollback

1. Nonaktifkan webhook di Dashboard.
2. Set `pushEnabled: false` di `app/www/js/config.js` lalu build ulang.
3. (Opsional) Hapus tabel `post_likes`, `post_comments`, `posts`,
   `push_tokens` dan bucket `komunitas` **hanya bila** data linimasa memang
   ingin dihapus. Jangan hapus `profiles` atau data lain.
