# Panduan Rilis APK / AAB — MWCNU Pondok Aren

Dokumen ini menjelaskan langkah membangun, menandatangani, dan mengunggah
aplikasi Android ke Google Play. Semua perintah dijalankan dari folder `app/`
kecuali disebutkan lain.

## 1. Prasyarat

- Node.js 20+ dan `npm install` sudah dijalankan di `app/`.
- Android SDK + JDK 21 (sudah dipakai untuk build debug).
- `app/android/local.properties` berisi `sdk.dir=...` (tidak masuk git).
- Akun Google Play Console dan kebijakan privasi yang dapat diakses publik.

## 2. Menyiapkan aset web

Setiap kali kode di `app/www` berubah:

```bash
npx cap sync android
```

Perintah ini menyalin aset web dan memperbarui daftar plugin Capacitor.

## 3. Build debug (uji internal)

```bash
cd android
gradlew.bat assembleDebug
```

Hasil: `android/app/build/outputs/apk/debug/app-debug.apk`.

## 4. Membuat keystore rilis (sekali saja)

```bash
keytool -genkeypair -v -keystore mwcnu-release.jks ^
  -alias mwcnu -keyalg RSA -keysize 2048 -validity 10000 ^
  -dname "CN=MWCNU Pondok Aren, OU=Sekretariat, O=MWCNU, L=Pondok Aren, ST=Banten, C=ID"
```

Simpan berkas `.jks` di tempat aman (mis. `app/android/keystore/`) dan
cadangkan. **Kehilangan keystore berarti tidak bisa memperbarui aplikasi di
Play Store.** Jangan pernah meng-commit `.jks`, `.keystore`, atau sandinya.

Buat `app/android/keystore.properties` (contoh tersedia di
`keystore.properties.example`):

```properties
storeFile=keystore/mwcnu-release.jks
storePassword=...
keyAlias=mwcnu
keyPassword=...
```

`build.gradle` membaca berkas ini otomatis. Tanpa berkas tersebut, build rilis
tetap berjalan tetapi menghasilkan APK/AAB tanpa tanda tangan.

## 5. Build rilis

APK untuk distribusi langsung:

```bash
cd android
gradlew.bat assembleRelease
```

Hasil: `android/app/build/outputs/apk/release/app-release.apk`.

AAB untuk Google Play:

```bash
cd android
gradlew.bat bundleRelease
```

Hasil: `android/app/build/outputs/bundle/release/app-release.aab`.

Periksa tanda tangan:

```bash
"%ANDROID_HOME%\build-tools\35.0.0\apksigner.bat" verify --print-certs ^
  android\app\build\outputs\apk\release\app-release.apk
```

## 6. Menaikkan versi dan pemeriksaan pembaruan

Nomor versi Android berasal dari satu berkas, `app/android/version.properties`:

```properties
versionCode=9
versionName=1.0.8
```

`versionCode` wajib bertambah untuk setiap build APK yang keluar dari komputer
ini (termasuk uji internal), bukan hanya saat unggah ke Play Store.

Setelah mengubah `version.properties`, samakan juga:

- `app/www/js/config.js`: `version` dan `versionCode` (dipakai APK untuk
  membandingkan versi dengan manifest).
- `app-version.json` di akar repositori: perbarui `versionName`,
  `versionCode`, `releasedAt`, `sizeBytes`, `sha256`, dan `notes` sesuai APK
  rilis yang benar-benar diunggah ke URL `downloadUrl`.
- Halaman `/unduh` dan pemeriksaan pembaruan di aplikasi membaca manifest
  tersebut; jangan menaikkan manifest sebelum berkas APK di URL unduhan
  tersedia.

Contoh rilis APK 1.0.8:

1. Buat GitHub Release dengan tag `v1.0.8` di repositori resmi.
2. Unggah `android/app/build/outputs/apk/release/app-release.apk` sebagai aset
   bernama `mwcnu-pondok-aren-v1.0.8.apk`.
3. Pastikan `downloadUrl` di `app-version.json` menunjuk ke aset tersebut,
   lalu samakan `sizeBytes` dan `sha256` dengan berkas yang diunggah.
4. Baru commit/push perubahan situs agar `/unduh` dan cek pembaruan APK aktif.

## 7. Checklist sebelum unggah

- [ ] `npx cap sync android` dijalankan setelah perubahan web terakhir.
- [ ] Uji di perangkat: login, KTA, ekspor kartu, pemindai QR, agenda,
      pengingat, notifikasi tiket, bacaan luring, mode gelap.
- [ ] Izin kamera dan notifikasi diminta dengan alasan yang jelas.
- [ ] Tangkapan layar ponsel untuk Play Store (minimal 2).
- [ ] Ikon aplikasi 512×512 dan feature graphic 1024×500.
- [ ] Kebijakan privasi (URL) siap; aplikasi mengirim data ke Supabase.
- [ ] Isi Data safety: data akun, kontak, dan pesan konsultasi.
- [ ] Klasifikasi konten dan target audiens.
- [ ] Uji internal/tertutup di Play Console sebelum produksi.

## 8. Catatan teknis

- **Notifikasi**: pengingat agenda, notifikasi tiket konsultasi, dan
  pengumuman baru memakai `@capacitor/local-notifications`. Ketiganya berjalan
  tanpa server push dan hanya aktif di APK Android, bukan di peramban.
- **Push dari server (FCM)**: bila nanti dibutuhkan, tambahkan
  `google-services.json` ke `app/android/app/` dan plugin
  `@capacitor/push-notifications`; blok `google-services` di `build.gradle`
  sudah menyiapkannya. Tanpa berkas itu build tetap aman.
- **Mode gelap** mengikuti sistem dan dapat diubah di Profil → Tampilan.
- **Bacaan luring** menyimpan teks artikel di perangkat; foto tetap butuh
  koneksi.
- **Keamanan**: aplikasi memakai HTTPS, `allowMixedContent: false`, dan
  `webContentsDebuggingEnabled: false` pada konfigurasi Capacitor.
