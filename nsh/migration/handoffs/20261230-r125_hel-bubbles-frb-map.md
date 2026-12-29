# V29-R125-HEL-BUBBLES-FRB-MAP: `venire_bubbles_core` 剥离 `default = ["frb"]` 改动清单与兼容边界

- **Task**: `V29-R125-HEL-BUBBLES-FRB-MAP`（极简只读映射，供 `05:57` `Neon` `NSH-43` 执行）
- **Date**: `2026-12-30` (local `2026-12-29T13:11-08:00`)
- **Mode**: 只读源码分析（未修改源码、未运行 `nsh test` / `cargo build`、未写 `done_queue.jsonl`、未 `git commit`）
- **宿主已验证基线**: `CHECK_RC=0, ok=True, errors=0, warnings=0`；`SiteSwitchCoordinator.test.ts` 7/7 全绿（合计 35/35 套件 210/210 PASS）
- **读取范围（严格限定）**:
  - `core/venire_bubbles_core/Cargo.toml`（全文，22 行）
  - `core/venire_bubbles_core/src/lib.rs`（全文，359 行）
  - `core/venire_bubbles_core/src/frb_api.rs`（第 1–80 行）
- **未读取范围**: 未扫描下游 `Cargo.toml` 引用方、未读取 `src/frb_generated.rs`、`src/ffi.rs` 全文及 `frb_api.rs` 第 81 行之后。

## 1. 精确改动清单（供 `NSH-43` 直接落地）

| 文件 | 当前内容 | `NSH-43` 目标改动 | 说明 |
| --- | --- | --- | --- |
| `core/venire_bubbles_core/Cargo.toml` L13 | `default = ["frb"]` | `default = []` | 核心改动点：默认构建不再拉入 `flutter_rust_bridge` |
| `core/venire_bubbles_core/Cargo.toml` L14 | `frb = ["dep:flutter_rust_bridge"]` | **保留不变** | Flutter/FRB 消费方显式开启 `features = ["frb"]` |
| `core/venire_bubbles_core/Cargo.toml` L17 | `flutter_rust_bridge = { version = "=2.13.0", optional = true }` | **保留不变** | 已是可选依赖，无需调整 |
| `core/venire_bubbles_core/Cargo.toml` L18–19 | `serde` / `serde_json` | **保留不变** | 非可选基础依赖，`ffi` JSON 契约依赖 |
| `core/venire_bubbles_core/Cargo.toml` L22 | `unexpected_cfgs = { level = "warn", check-cfg = ['cfg(frb_expand)'] }` | **保留不变** | 避免开启 `frb` 或 FRB expand 时产生 cfg 警告 |
| `core/venire_bubbles_core/src/lib.rs` | `frb_api` 与 `frb_generated` 均已标注 `#[cfg(feature = "frb")]`；`ffi` 未加 feature gate | **无需改动** | 已具备纯 Core 与 FRB 双模式隔离 |
| `core/venire_bubbles_core/src/frb_api.rs` (L1–80) | 仅作为 `crate::ffi::*` 的句柄表 + FRB 注解薄封装 | **无需改动** | 整个模块已被 `lib.rs` 的 `#[cfg(feature = "frb")]` 门控 |

## 2. 模块与引用点映射

### 2.1 `src/lib.rs` 模块可见性与门控

- **无条件编译（strip 后仍保留）**:
  - `pub mod engine;`
  - `mod engine_persistence;`
  - `pub mod ffi;`
  - `pub mod model;`
  - `pub mod placement;`
  - `pub mod retention;`
- **受 `#[cfg(feature = "frb")]` 门控（strip 后默认排除）**:
  - `#[cfg(feature = "frb")] pub mod frb_api;`
  - `#[cfg(feature = "frb")] mod frb_generated;`
- **公共 `pub use` 再导出**:
  - 仅再导出 `engine`、`model`、`placement`、`retention` 的符号（`BubbleEngine`、`MAX_VISIBLE_COLLAPSED`、`MAX_VISIBLE_EXPANDED`、快照/持久化/枚举模型、`MobileBubblePlacement*` / `resolve_mobile_bubble_placement`、`retention` 常量与估算函数）。
  - **不包含任何 `frb_api` 或 `frb_generated` 再导出**。

### 2.2 `src/frb_api.rs` (L1–80) 对 `ffi` 与 `engine` 的依赖

- 全局句柄表:
  - `static NEXT_HANDLE: AtomicU64 = AtomicU64::new(1);`
  - `static ENGINES: LazyLock<Mutex<HashMap<u64, BubbleEngine>>> = ...;`
- 依赖 `crate::ffi` 的函数（全部带 `#[flutter_rust_bridge::frb(sync)]`）:
  - `bubbles_engine_create(init_json: String) -> u64` -> `ffi::create_engine_from_json(&init_json)`
  - `bubbles_engine_dispatch(handle: u64, command_json: String) -> String` -> `ffi::dispatch_engine_json(engine, &command_json)`
  - `bubbles_engine_snapshot(handle: u64) -> String` -> `ffi::snapshot_engine_json(engine)`
  - `bubbles_resolve_placement(input_json: String) -> String` -> `ffi::resolve_placement_json(&input_json)`
  - `bubbles_estimate_bytes(input_json: String) -> i64` -> `ffi::estimate_bytes_json(&input_json)`
- 仅操作句柄表/FRB 初始化的函数:
  - `init_venire_bubbles_frb()` (`#[flutter_rust_bridge::frb(init)]`) -> `flutter_rust_bridge::setup_default_user_utils()`
  - `bubbles_engine_dispose(handle: u64)` -> 从 `ENGINES` 移除句柄
- 依赖方向确认: **`frb_api` -> `ffi` + `engine`**（单向）。`lib.rs` 中无 `frb_api` / `frb_generated` 反向依赖。

### 2.3 `src/lib.rs` 现有测试对无 FRB 路径的覆盖

- `public_ffi_json_contract_helpers_work_without_frb` 直接覆盖:
  - `ffi::create_engine_from_json("{}")`
  - `ffi::dispatch_engine_json(...)`
  - `ffi::snapshot_engine_json(...)`
  - `ffi::resolve_placement_json(...)`
  - `ffi::estimate_bytes_json(...)`
- 其余 9 个 `lib.rs` 单元测试均仅使用纯 Rust API（无 `frb` 依赖）。
- `frb_api.rs` L70–80 内含 `#[cfg(test)] mod tests { fn frb_api_handle_lifecycle_and_dispatch_work() ... }`，该测试随 `frb_api` 模块一起仅在开启 `frb` feature 时编译。

## 3. 兼容边界与 `NSH-43` 执行前核查项

1. **下游依赖方显式声明 `features = ["frb"]`**: 本次未扫描仓库其他 `Cargo.toml`。`default = []` 后，任何依赖 `venire_bubbles_core::frb_api` 或 `frb_generated` 的 Flutter/Rust 调用方必须显式添加 `features = ["frb"]`；NSH/纯 Rust 调用方直接享受零 FRB 依赖构建。
2. **`frb_generated.rs` 与 `ffi.rs` 二次确认**: 本次按要求未读取这两个文件。`lib.rs` 已将 `mod frb_generated` 置于 `#[cfg(feature = "frb")]` 下且 `pub mod ffi` 无条件暴露；`NSH-43` 执行时建议用实际构建验证 `ffi.rs` 内无隐藏的 `flutter_rust_bridge` 导入。
3. **`crate-type` 保持兼容**: `["rlib", "cdylib", "staticlib"]` 在剥离 `default = ["frb"]` 后仍可保留，无需在 `NSH-43` 中一并修改。
4. **双 Feature 矩阵验证（待 `05:57` 额度恢复后由 `Neon` 执行）**:
   - 默认构建（等价无 `frb`）：验证 `lib.rs` 全部测试（含 `public_ffi_json_contract_helpers_work_without_frb`）通过，且依赖树不含 `flutter_rust_bridge`。
   - `--features frb` 构建：验证 `frb_api` + `frb_generated` 及 `frb_api_handle_lifecycle_and_dispatch_work` 正常编译通过。
