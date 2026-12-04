@file:JvmName("PlatformPrimitives_jvmKt")

// 包名必须与 :mcp 字节码里硬编码的引用一致：
// org.ptilo.core.domain.PlatformPrimitives_jvmKt
package org.ptilo.core.domain

/**
 * Android 侧的 KMP / 纯 JVM 混编兼容垫片（ADR-0011）。
 *
 * `:mcp` 是纯 JVM 模块（`kotlin.jvm`），编译时把 `core:domain` 的顶层函数
 * 硬编码成 JVM variant 的类名 `org.ptilo.core.domain.PlatformPrimitives_jvmKt`。
 * Android app 里 `core:domain` 走 android variant，dex 里只有
 * `PlatformPrimitives_androidKt`，于是 release 构建在 R8 阶段报：
 *
 *   ERROR: R8: Missing class org.ptilo.core.domain.PlatformPrimitives_jvmKt
 *     (referenced from PtiloMcpToolRegistry.searchIllustrations)
 *
 * javap 核对过：mcp 的全部 class 里只引用了这个类的 currentTimeMillis()，
 * 所以垫片只补这一个入口。实现与 android actual 完全一致
 * （都是 System.currentTimeMillis()），不引入任何业务逻辑分叉；
 * 也**不转发**到 KMP 函数 —— 同包同名会自递归。
 *
 * 只放在 Android 专属源码目录（app/src/main/kotlin），不进 shared，
 * 否则桌面端 NDJSON daemon 会因重复定义而编译失败。
 */
fun currentTimeMillis(): Long = System.currentTimeMillis()
