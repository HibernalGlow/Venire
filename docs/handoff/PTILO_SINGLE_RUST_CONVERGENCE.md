# Ptilo 单 Rust 统一引擎收口与 Kotlin 退役方案

> 历史交接记录。Flutter 已改用 `PtiloRustFrbTransport`，不再沿用本文的手写 Dart FFI 路径；现行运行时规则见 [ADR-0018](../adr/0018-ptilo-rustification-and-dual-bindings.md)。

## 1. 真正统一的单 Rust 架构（Venire Flutter 与 Ptilo CMP 共用唯一动态库）

- **唯一 Rust 工作区**：`vendor/ptilo/rust/`（Venire 通过 `core/ptilo_rust -> ../vendor/ptilo/rust` 对称软链挂载，符合 ADR-0003 独立反补）
  - 统一引擎 Crate：`vendor/ptilo/rust/crates/ptilo-engine/`（整合 `ptilo-core`、`ptilo-storage`、`ptilo-gesture`、`ptilo-domain`、`ptilo-network`、`vendor/ptilo/upstream/pixiv-api` 与 `freepiv` 纯 Rust Ugoira 管线）
  - 唯一原生动态库产物：**`libptilo_uniffi.{dylib,so,dll}`**（`vendor/ptilo/rust/bindings/ptilo-uniffi/`，`crate-type = ["rlib", "cdylib", "staticlib"]`）
  - **Venire Flutter** 经 `PtiloSingleRustTransport`（`dart:ffi` 调用 `ptilo_uniffi_c_dispatch_json` / `ptilo_uniffi_c_free_string`）直连该唯一动态库
  - **Ptilo CMP（Android JNI / Desktop JNA / Gobley UniFFI）** 直接加载完全同一个 `libptilo_uniffi.{dylib,so,dll}`，两边 100% 同源、零重复维护
  - 原临时目录 `Venire/core/ptilo_vendor_pixiv/` 已合并下沉并删除。

## 2. 构建与验证命令

- **编译唯一动态库（macOS / Desktop）**：`task rust:ptilo`（`cargo build -p ptilo-uniffi --release`，复用 `/Volumes/BOX/rossi-target`）
- **运行全量 Rust 单测（9 个 Crate 共 24 项）**：`task test:ptilo-rust`
- **Android `arm64-v8a` 交叉编译**：
  ```bash
  cargo ndk -t arm64-v8a -o flutter/apps/unified/android/app/src/main/jniLibs \
    build -p ptilo-uniffi --release --manifest-path core/ptilo_rust/Cargo.toml
  ```

## 3. `core_jvm/ptilo_bridge` 彻底退役步骤

1. 按上方命令将 `libptilo_uniffi.so`（Android）与 `libptilo_uniffi.dylib`（macOS `Venire.app/Contents/Frameworks/`）随包打入。
2. 移除 `flutter/apps/unified/android/app/build.gradle.kts` 第 132 行 `kotlin.srcDir("../../../../../core_jvm/ptilo_bridge/src/shared/kotlin")` 及 `PtiloAndroidBridgeHost`。
3. 删除 `core_jvm/ptilo_bridge/` 并将 `PtiloDaemonLocator.createDefaultTransport()` 简化为纯 `PtiloSingleRustTransport`。
