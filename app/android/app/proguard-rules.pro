# Aturan ProGuard/R8 untuk aplikasi Capacitor MWCNU Pondok Aren.
# Plugin Capacitor dimuat lewat nama kelas di capacitor.plugins.json, jadi
# kelas plugin dan jembatan JavaScript harus dipertahankan.

-keep class com.getcapacitor.** { *; }
-keep @com.getcapacitor.annotation.CapacitorPlugin class * { *; }
-keep class * extends com.getcapacitor.Plugin { *; }
-keep class com.capacitorjs.plugins.** { *; }
-keep class id.or.mwcnupondokaren.app.** { *; }

# Metode yang dipanggil dari WebView lewat anotasi JavascriptInterface.
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}
-keepattributes JavascriptInterface

# Pertahankan nama kelas dan anggota yang dirujuk lewat refleksi.
-keepattributes *Annotation*, Signature, InnerClasses, EnclosingMethod
-dontwarn org.apache.commons.**
-dontwarn com.getcapacitor.**
