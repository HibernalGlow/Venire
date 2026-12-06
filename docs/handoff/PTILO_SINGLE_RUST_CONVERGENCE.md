# Ptilo 单 Rust 统一引擎收口与 Kotlin 退役方案

## 1. 统一架构（Venire Flutter + Ptilo CMP 共用同一套 Rust 契约）

- **Venire 单 Rust 引擎**：`core/ptilo_vendor_pixiv/`（产物 `libptilo_vendor_pixiv.{dylib,so,dll}`）
  - 链接自研 `core/ptilo_rust/crates/{ptilo-contracts,ptilo-core,ptilo-domain,ptilo-gesture,ptilo-network,ptilo-storage}`
  - 直接依赖 `vendor/pixiv-api/pixiv-api`（零拷贝复用 Pixiv App API v6.x + 并发下载 + DoH）
  - 复用 `vendor/freepiv` 纯 Rust Ugoira ZIP/GIF 管线与 Dart 图片头探测/URL 质量回退工具
  - 覆盖全部 **22 个业务域 / 55+ 方法**（含 `auth.*` PKCE/多账号、`feed.*`、`novel.following`、`ranking.*`、`search.*`、`illustration.*`、`bookmark.*`、`user.*`、`media.fetch_image`、`download.illust`、`keep.*`、`watch_later.*`、`mute.*`、`pool.*`、`gesture.*`、`booru.*`、`storage.*`、`settings.*`、`history.*`、`sync.*` WebDAV/GitHub/ZIP、`tasks.*`）
- **Ptilo CMP UniFFI / JNA 入口**：`vendor/ptilo/rust/bindings/ptilo-uniffi/`
  - 已暴露 `ptilo_uniffi_dispatch_json` 与 C-ABI `ptilo_uniffi_c_dispatch_json` / `ptilo_uniffi_c_free_string`，与 Venire Flutter 的 `PtiloSingleRustTransport` 共用同一 JSON-RPC 方法契约。
  - Ptilo CMP 侧 Kotlin 仅保留 `@Composable` UI、导航状态流与 OS 胶水（Android `Activity`/`WebView`/`MediaStore`/`ContentProvider`、Desktop 窗口/托盘）。

## 2. Venire 侧 `core_jvm/ptilo_bridge` 彻底退役检查表

当前全仓对 `core_jvm/ptilo_bridge` 的活跃引用已收敛至仅 2 处，可按以下步骤彻底清理：

1. **Android 打包接入 `cargo-ndk`**：
   ```bash
   cargo ndk -t arm64-v8a -o flutter/apps/unified/android/app/src/main/jniLibs \
     build --release --manifest-path core/ptilo_vendor_pixiv/Cargo.toml
   ```
2. **移除 Android Gradle 中的 Kotlin 桥接源码挂载**：
   - 删去 `flutter/apps/unified/android/app/build.gradle.kts` 第 132 行 `kotlin.srcDir("../../../../../core_jvm/ptilo_bridge/src/shared/kotlin")` 及 `PtiloAndroidBridgeHost` 注册。
3. **macOS / Desktop 打包拷贝单库**：
   - 构建 `cargo build --release --manifest-path core/ptilo_vendor_pixiv/Cargo.toml`，将 `libptilo_vendor_pixiv.dylib` 拷入 `Venire.app/Contents/Frameworks/`；`PtiloDaemonLocator` 已内置自动探测。
4. **移除遗留 Kotlin 守护进程目录**：
   - 验证 Android + macOS 均稳定走 `single-rust-ffi` 后，直接删除 `core_jvm/ptilo_bridge/` 并将 `PtiloDaemonLocator.createDefaultTransport()` 简化为纯 `PtiloSingleRustTransport`。
