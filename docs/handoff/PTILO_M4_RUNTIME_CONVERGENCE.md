# Ptilo M4 运行时收口与退役检查表（ADR-0018）

## 1. 已完成的 Rust 核心与双绑定拓扑（M0 → M4）

- **统一 Rust Workspace**：`vendor/ptilo/rust/`（软链 `Venire/core/ptilo_rust`），共 8 个成员 crate：
  - 核心层：`ptilo-contracts`、`ptilo-gesture`、`ptilo-domain`、`ptilo-network`、`ptilo-storage`、`ptilo-core`
  - 双绑定薄壳：`bindings/ptilo-frb`（Venire Flutter / FRB 2.12.0）、`bindings/ptilo-uniffi`（原版 CMP / Gobley）
- **Flutter 侧 Strangler Fig 路由**：`bridges/ptilo_jvm/lib/src/ptilo_backend_router.dart`（`PtiloBackendRouter`）已就位，可按能力域前缀（`gesture`、`keep`、`pool`、`download` 等）逐域切换并保留自动回退。

## 2. M4 运行时收口四项最终合流动作

1. **`venire-cli-ptilo` 切换进程内直连（ADR-0017 → ADR-0018）**
   - 在 `cli/venire-cli-ptilo/Cargo.toml` 增设 `in-process-ptilo-core` feature 依赖 `../../core/ptilo_rust/crates/ptilo-core`，使 `venire ptilo ...` 在不拉起 JVM Daemon 的前提下进程内直调 Rust Core；仅在显式指定 `--legacy-jvm-daemon` 时回退原 NDJSON 子进程。
2. **`MediaAI` 并入 Rossi `ort = "2.0.0-rc.12"` 统一推理基座**
   - 沿用 `core/rossi_rust/Cargo.toml` 实测通过的三段互斥 `cfg`（macOS/iOS CoreML、Windows DirectML、Linux/Android CPU），将 `MediaAI` 的 ONNX 翻译与图像推理模型迁移至独立共享推理 crate，彻底消除 Android/Desktop 双份 ONNX Runtime。
3. **插件系统 Zipline → `rquickjs`（`quickjs-ng 0.15.1`）合流**
   - 复用 `core/rossi_rust` 现有 `breeze-rquickjs-sys` 安全补丁基线，将 `plugins:ptilo-api` 契约暴露为 QuickJS Host 模块，供 Rossi 与 Ptilo 共用插件沙箱。
4. **旧运行时退役前置门禁（缺一不可）**
   - `cargo test --manifest-path vendor/ptilo/rust/Cargo.toml` 全绿；
   - `dart test`（`bridges/ptilo_jvm`）与 `task test:parity` / `task verify:migration` 全绿；
   - Room v14 真实用户库完成「备份 → 关闭 Room → `execute_in_place_takeover` → `PRAGMA integrity_check == ok`」实机验收后，方可移除 `PtiloDaemonMain`（Desktop JVM Daemon）与 Android `PtiloAndroidBridgeHost` 中的 Kotlin 业务依赖。
