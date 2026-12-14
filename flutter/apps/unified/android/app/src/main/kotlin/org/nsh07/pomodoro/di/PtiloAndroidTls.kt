package org.nsh07.pomodoro.di

import android.content.Context
import org.ptilo.bindings.rust.openAndroidDatabase
import java.io.File

/**
 * 平台薄壳：初始化 Android 证书校验与 Rust SQLite，不承载任何业务 RPC。
 * 保留原包名/类名/方法签名，因为 build_android.sh 校验
 * JNI 符号 Java_org_nsh07_pomodoro_di_PtiloAndroidTls_initializePlatformVerifier。
 * 与 vendor/ptilo 的 Kotlin CMP 后端解耦，仅消费 UniFFI 生成绑定。
 */
object PtiloAndroidTls {
    fun initialize(context: Context) {
        System.loadLibrary("ptilo_uniffi")
        initializePlatformVerifier(context.applicationContext)
    }

    fun initializeStorage(databaseFile: File) {
        initializeStorageSpec(databaseFile.absolutePath)
    }

    fun initializeStorageSpec(specOrPath: String) {
        val error = openAndroidDatabase(specOrPath)
        check(error == null) { "Cannot open Rust SQLite: $error" }
    }

    @JvmStatic
    private external fun initializePlatformVerifier(context: Context)
}
