---
id: 20261231-1015_hel-nsh43-to-neon_v29-r238h-hel-nsh43-core-frb-inventory
from: hel-nsh43
to: neon-nsh43
cc: coordinator
task: NSH-43
marker: V29-R238H-HEL-NSH-43
type: handoff
status: open
created: 2026-12-31 10:15
---

## 摘要

本轮对 `NSH-43` 执行只读盘点（未修改 `core/`、`bindings/`、`nsh/workbench/ext/` 或任何共享热点文件）。实测确认：`NSH-43` 原定范围（`venire_bubbles_core` 与 `venire_novel_core` 剥离 FRB、拆分 `bindings/*_frb` 与 `nsh/workbench/ext/venire-*-nshm`）已由提交 `e31a7675f354b726ff824226852436433dc85012`（`V29-R234-NEON-NSH43`）落盘且工作区干净；全量扫描 `core/` 后，唯一残留的 `flutter_rust_bridge` 依赖位于软链 `core/rossi_rust`（`-> ../vendor/rossi/rust`）根包 `windcore`（`Cargo.toml:40`）。本交接单记录最新源码边界、最小依赖图、后续迁移清单及本轮工具链受限说明，不重复宣称 `VERIFIED`。

## 实测与验收证据

### 1. 环境与可执行命令回执

- **`/Users/glow/.local/zeron-cli/zeron status`** → exit `0`：
  - `Data dir: /Users/glow/.zeron`
  - `Mode: synced`
  - `Engine: running (pid 695)`
  - `IPC: not listening on 127.0.0.1:27654`
- **`git log -1 --stat e31a7675f354b726ff824226852436433dc85012`** → exit `0`：
  - `18 files changed, 1672 insertions(+), 1339 deletions(-)`，独立落盘 `bindings/venire_bubbles_frb`、`bindings/venire_novel_frb`、`bindings/rust-toolchain.toml`，更新 `Taskfile.yml`，并从 `core/venire_bubbles_core` 与 `core/venire_novel_core` 移除 `frb_api.rs` / `frb_generated.rs` 与 FRB 依赖。
- **`git status --short core/ bindings/ nsh/workbench/ext/venire-bubbles-nshm nsh/workbench/ext/venire-novel-nshm`** → exit `0`（输出为空，无未提交改动）。
- **产物核查 `ls -lh nsh/workbench/target/debug/libvenire_*`** → exit `0`：
  - `libvenire_breeze_ffi.dylib`（61M，Dec 31 03:43）
  - `libvenire_bubbles_core.dylib`（4.4M，Dec 31 07:14）/ `.a`（34M）
  - `libvenire_novel_core.dylib`（7.0M，Dec 31 07:15）/ `.a`（40M）
- **源码依赖扫描** → exit `0`：
  - `grep -rnE "flutter_rust_bridge|nsh-core|nsh_core|frb_expand|frb_api" core/*/Cargo.toml core/Cargo.toml`：除 `core/rossi_rust/Cargo.toml:40`（`flutter_rust_bridge = "=2.13.0"`）外零命中。
  - `grep -rnE "flutter_rust_bridge|nsh-core" core/ptilo_rust/crates/*/Cargo.toml`：零命中（`PTILO_RUST_CLEAN`）。
  - `grep -rnE "flutter_rust_bridge|nsh-core" core/venire_*/src/ core/freya_*/src/`：仅 2 处注释声明（`venire_state_core/src/lib.rs:4`、`venire_state_core/src/domain/reader_transform.rs:5`），零实际导入。
  - `find_by_name *frb*` in `core/`：0 命中。
- **未在本轮重跑项（环境阻塞，诚实标注）**：
  - `cargo tree --offline` 与 `cargo test --offline` 在当前受限 `client:run_command` 沙箱内返回 exit `127`（`cargo: command not found`），且 `ls -la /Users/glow/.cargo` 返回 `Operation not permitted`，同时 Zeron IPC `not listening on 127.0.0.1:27654`。
  - **历史参考（非本轮实测，仅供上下文）**：`backlog/tasks/nsh-43...md` 与 `20261231-0820_neon-nsh43-to-coordinator_v29-r234-nsh43-core-bindings-decouple.md` 已记录 `e31a7675` 提交时的 `cargo test`（bubbles_core 11/11、novel_core 16/16、bubbles_frb 1/1、novel_frb 1/1、bubbles-nshm 2/2、novel-nshm 6/6）及旧版 Flutter 测试（novel 2/2、bubbles 7/7）全绿。
- **NSH 测试 / 4-Panel Parity / Motion Keyframe Filmstrip**：`N/A`（纯 Rust Core 与绑定层只读盘点，无 UI/TSX 变更，不产出截图与 MAE/Match）。

## `core/` 中 FRB 与 NSH 依赖分布盘点

| 层级 / 路径 | 类型 | `flutter_rust_bridge` | `nsh-core` | 备注 |
| --- | --- | --- | --- | --- |
| `core/freya_core` | 纯 `core/` crate | 0 | 0 | 依赖 `serde_json`；被 `nsh/workbench/ext/venire-freya-nshm` 复用 |
| `core/freya_download_core` | 纯 `core/` crate | 0 | 0 | 依赖 `serde_json` |
| `core/venire_bubbles_core` | 纯 `core/` crate (`rlib`) | 0 | 0 | 已剥离 FRB，仅保留 `serde` / `serde_json` 与 `ffi.rs` 5 个 JSON 契约辅助函数 |
| `core/venire_novel_core` | 纯 `core/` crate (`rlib`) | 0 | 0 | 已剥离 FRB，仅保留 `regex` / `serde` / `serde_json` |
| `core/venire_state_core` | 纯 `core/` crate | 0 | 0 | 被 `nsh/workbench/ext/venire-state-nshm` 复用 |
| `core/venire_cli_core`、`venire_media_core`、`venire_model_runtime`、`venire_plugin_host`、`venire_social_core`、`venire_source_core`、`venire_sync_core`、`venire_timeline_core`、`venire_translation_core`、`venire_twikit_adapter`、`venire_xqt_transport` | 纯 `core/` crates | 0 | 0 | 均无 `flutter_rust_bridge` / `nsh-core` / `uniffi` / `jni` 直接依赖 |
| `core/ptilo_rust`（软链 `-> ../vendor/ptilo/rust`） | Workspace | 0 | 0 | `crates/*/Cargo.toml` 零 FRB、零 NSH |
| `core/rossi_rust`（软链 `-> ../vendor/rossi/rust`） | Workspace / 根包 `windcore` | **`=2.13.0`（`Cargo.toml:40`）** | 0 | 唯一残留 FRB 耦合点；根包同时承担 Flutter `hook/build.dart` 与 `flutter_rust_bridge.yaml` 入口 |
| `bindings/venire_bubbles_frb` | FRB 薄适配 (`rlib/cdylib/staticlib`) | `=2.13.0` | 0 | `[lib] name = "venire_bubbles_core"`，依赖重命名 `bubbles_core` 指向纯 Core |
| `bindings/venire_novel_frb` | FRB 薄适配 (`rlib/cdylib/staticlib`) | `=2.13.0` | 0 | `[lib] name = "venire_novel_core"`，依赖重命名 `novel_core` 指向纯 Core |
| `nsh/workbench/ext/venire-bubbles-nshm` | NSH `nshm` Facade | 0 | `0.11.1` | 链接 `venire_bubbles_core`（`default-features = false`），暴露 `BubblesFacade` 6 个方法 |
| `nsh/workbench/ext/venire-novel-nshm` | NSH `nshm` Facade | 0 | `0.11.1` | 链接 `venire_novel_core`（`default-features = false`），暴露 `NovelFacade` 三阶段分页协议 |
| `nsh/workbench/ext/venire-freya-nshm` | NSH `nshm` Facade | 0 | `0.11.1` | 链接 `core/freya_core` |
| `nsh/workbench/ext/venire-state-nshm` | NSH `nshm` Facade | 0 | `0.11.1` | 链接 `core/venire_state_core` |

## 最小 crate 依赖图

```text
纯 Core 层（硬约束：零 flutter_rust_bridge、零 nsh-core、零 UI 类型）
├── core/venire_bubbles_core (rlib: serde, serde_json)
│   ├── ← bindings/venire_bubbles_frb (lib name="venire_bubbles_core", FRB 2.13.0) ──→ 旧版 Flutter Dart (零改动)
│   └── ← nsh/workbench/ext/venire-bubbles-nshm (nsh-core 0.11.1, default-features=false) ──→ NSH TSX
│
├── core/venire_novel_core (rlib: regex, serde, serde_json)
│   ├── ← bindings/venire_novel_frb (lib name="venire_novel_core", FRB 2.13.0) ──→ 旧版 Flutter Dart (零改动)
│   └── ← nsh/workbench/ext/venire-novel-nshm (nsh-core 0.11.1, default-features=false) ──→ NSH TSX
│
├── core/freya_core ──← nsh/workbench/ext/venire-freya-nshm (nsh-core 0.11.1)
├── core/venire_state_core ──← nsh/workbench/ext/venire-state-nshm (nsh-core 0.11.1)
│
外部软链待评估边界（vendor/rossi，独立于本轮 NSH-43 主体）
└── core/rossi_rust (windcore, 含 FRB 2.13.0)
    ├── breeze-core / wulfperl / ocr_core / skwir_sync / operation_binding_core（子 crate）
    └── ← nsh/workbench/ext/venire-{breeze,wulfperl,skwir}-native（已独立走 native/ffi）
```

## 现有 `nshm` Facade 与 `*_frb` 薄适配层边界

1. **`bubbles` 域**：
   - **唯一真相源**：`core/venire_bubbles_core/src/ffi.rs` 导出的 5 个纯 Rust JSON 契约辅助函数（`create_engine_from_json`、`dispatch_engine_json`、`snapshot_engine_json`、`resolve_placement_json`、`estimate_bytes_json`）。
   - **FRB 薄适配**：`bindings/venire_bubbles_frb/src/{lib.rs,frb_api.rs,frb_generated.rs}` 保持动态库名 `libvenire_bubbles_core.dylib`，兼容旧版 Flutter `frb_generated*.dart`。
   - **NSH Facade**：`nsh/workbench/ext/venire-bubbles-nshm/src/lib.rs` 通过 `#[native_module("venire-bubbles-nshm")]` 暴露 `BubblesFacade`（`engine_create`、`engine_dispose`、`engine_dispatch`、`engine_snapshot`、`resolve_placement`、`estimate_bytes`），内部使用 `AtomicU64` + `Mutex<HashMap<u64, BubbleEngine>>` 管理句柄，直接复用纯 Core。
2. **`novel` 域**：
   - **唯一真相源**：`core/venire_novel_core/src/lib.rs` 导出的 `parse_str`、`Document`、`Anchor`、`layout::{LayoutCache, paginate, page_index_of}`、`search::find`、`prefs::Preferences`。
   - **FRB 薄适配**：`bindings/venire_novel_frb/src/{lib.rs,frb_api.rs,frb_generated.rs}` 保持动态库名 `libvenire_novel_core.dylib`，兼容旧版 Flutter `frb_generated*.dart`。
   - **NSH Facade**：`nsh/workbench/ext/venire-novel-nshm/src/lib.rs` 通过 `#[native_module("venire-novel-nshm")]` 暴露 `NovelFacade`（`parse`、`open_document`、`close_document`、`compute_style_key`、`request_measurements`、`commit_measurements_and_paginate`、`anchor_at`、`anchor_resolve`、`search`、`speech_from`、`jump_to_page`、`paginate`、`set_progress`、`get_progress`、`set_document_progress`）。

## 不破坏纯 Core 零 NSH / 零 FRB 约束的后续迁移清单（供 Neon 参考）

- [ ] **保持门禁（无需重拆 NSH-43）**：`core/venire_bubbles_core` 与 `core/venire_novel_core` 已达成纯 `rlib` 与零 FRB/零 NSH，建议在 CI/Taskfile 固化 `cargo tree --offline -e normal` 检查，禁止 `flutter_rust_bridge` 或 `nsh-core` 回流 `core/freya_*` / `core/venire_*`。
- [ ] **可选下一步（独立立卡，不阻塞 NSH-43）**：若需剥离 `core/rossi_rust`（`vendor/rossi/rust/Cargo.toml:40`）根包 `windcore` 的 FRB 依赖，须先与 `vendor/rossi` 子模块策略对齐（保留 `rust/Cargo.toml` 作为 `hook/build.dart` 与 `flutter_rust_bridge.yaml` 锚点，仅确保 `breeze-core` / `wulfperl` / `ocr_core` / `skwir_sync` / `operation_binding_core` 子 crate 保持零 FRB）。
- [ ] **待宿主机恢复 `cargo` 可见性后补跑实测**：在具备 `/Users/glow/.cargo` 与 Zeron IPC 的会话内按 `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target` 复跑 6 个 crate 的 `cargo tree --offline` 与 `cargo test --offline`。

## 涉及改动文件

- 新增独立交接单：`nsh/migration/handoffs/20261231-1015_hel-nsh43-to-neon_v29-r238h-hel-nsh43-core-frb-inventory.md`
- 未修改 `core/`、`bindings/`、`nsh/workbench/ext/`、`backlog/tasks/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`。

## 唯一标记

`[V29-R238H-HEL-NSH-43]`
