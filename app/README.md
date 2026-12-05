# Aplikasi Android MWCNU Pondok Aren

Aplikasi mobile resmi MWCNU Pondok Aren (Capacitor 9). Antarmuka mobile terpisah dari situs web; seluruh konten dan akun memakai Supabase yang sama. CMS tetap di situs web.

## Prasyarat

- Node.js 24+
- JDK 21
- Android SDK dengan `platforms;android-37.0`, `build-tools;37.0.0`, `platform-tools`
- Variabel lingkungan `ANDROID_HOME` (atau `ANDROID_SDK_ROOT`) diarahkan ke folder SDK

## Menjalankan versi web (untuk pengembangan)

```powershell
cd app
python -m http.server 8310
# buka http://127.0.0.1:8310/www/index.html
```

## Membangun APK debug

```powershell
cd app
npm install
npx cap sync android
cd android
.\gradlew.bat assembleDebug
```

Hasil: `app/android/app/build/outputs/apk/debug/app-debug.apk`.

## Struktur

| Path | Isi |
| --- | --- |
| `www/` | Aplikasi web (HTML, CSS, JS) yang dibundel ke APK |
| `www/js/screens/` | Layar: beranda, informasi, layanan, KTA, kelola, auth, profil, dll. |
| `www/js/card.js` | Kartu anggota kanvas, QR, ekspor PNG/PDF, bagikan |
| `android/` | Proyek native Capacitor (Gradle) |
| `mockup/` | Mockup 5 layar yang disetujui (acuan visual) |

## Catatan rilis

- **Debug**: ditandatangani kunci debug, hanya untuk uji internal.
- **Rilis/Play Store**: perlu keystore rilis dan `versionCode`/`versionName` di `android/app/build.gradle`.
- **Verifikasi NIA**: Edge Function `verify-nia` harus di-deploy dengan origin WebView `https://localhost` dan `capacitor://localhost` pada allowlist CORS.
- **Ikon & splash**: dibuat dari `www/assets/logo.png` (logo putih di latar hijau MWCNU). Untuk kualitas lebih tajam, sediakan emblem resolusi tinggi lalu ganti `android/app/src/main/res/mipmap-*` dan `drawable-*/splash.png`.
- **Pembaruan web**: setelah mengubah `www/`, jalankan `npx cap sync android` sebelum membangun ulang APK.
- Jangan commit `android/app/build/`, `android/app/src/main/assets/public/`, atau `local.properties` (sudah di-.gitignore).
