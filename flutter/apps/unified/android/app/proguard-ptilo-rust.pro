# The platform verifier's classes and methods are looked up from Rust through JNI.
-keep class org.rustls.platformverifier.** { *; }
-keep class org.nsh07.pomodoro.di.PtiloAndroidTls {
    native <methods>;
}
