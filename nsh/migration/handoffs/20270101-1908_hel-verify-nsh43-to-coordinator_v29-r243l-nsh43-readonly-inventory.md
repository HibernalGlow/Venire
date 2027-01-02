---
id: 20270101-1908_hel-verify-nsh43-to-coordinator_v29-r243l-nsh43-readonly-inventory
from: hel-verify-nsh43
to: coordinator
cc: neon-nsh43
task: NSH-43
marker: V29-R243L-HEL-VERIFY-NSH43
type: handoff
status: open
created: 2027-01-01 19:08
---

## 摘要

本轮对 `NSH-43`（Rust Core 与绑定层解耦：剥离 FRB 依赖、拆分 Core 与 FRB/NSH 独立绑定 crate）执行**只读静态盘点**，未修改任何源码、`backlog/tasks/` 或共享热点文件（`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`）。实测磁盘可用 **`4.8Gi`**（`< 5Gi`），严格遵守约束未执行 Cargo/nsh 构建或截图采样。

核心结论：`NSH-43` 主体（`core/venire_bubbles_core` 与 `core/venire_novel_core` 剥离 FRB、独立 `bindings/*_frb` 薄适配及 `Taskfile.yml` 指向）保持由提交 `e31a7675f354b726ff824226852436433dc85012` 落盘后的干净状态；**相对 `r238h` 盘点新增 3 项状态演进**（`nsh-core` 升至 `0.12.0`、`venire-bubbles-nshm` 新增 `venire_state_core`/`venire-ptilo-native`/`tokio` 依赖与 3 个 Facade 方法、`target/debug/` 下原 `libvenire_{bubbles,novel}_core.dylib` 产物已不在盘上）。本轮不标注 `VERIFIED`（只读盘点且因磁盘 `< 5Gi` 未重跑构建与测试）。

## 实测环境与命令回执

- **`df -h /`**（exit `0`）：`/dev/disk3s1s1` 总计 `460Gi`，已用 `13Gi`，可用 **`4.8Gi`**（`73%`）。因 `< 5Gi`，严禁 Cargo/nsh 构建与截图采样。
- **`/Users/glow/.local/zeron-cli/zeron status`**（exit `0`）：`Engine: running (pid 69143)`，`Mode: synced`，`IPC: not listening on 127.0.0.1:27654`。
- **`git log -n 5 --oneline`**（exit `0`）：HEAD 为 `1c1932c4 docs(handoffs): archive R243F NSH-7 and NSH-8 readonly inventory handoffs`。
- **`git status --short core/ bindings/ nsh/workbench/ext/venire-bubbles-nshm nsh/workbench/ext/venire-novel-nshm`**（exit `0`）：空输出，目标目录无未提交改动。
- **`ls -lh nsh/workbench/target/debug/libvenire_*`**（exit `0`）：
  - 仅存在 `libvenire_breeze_ffi.dylib`（`67M`，`Jan 2 09:14`）及 `.d` 文件（`20K`）。
  - `r238h` 曾记录的 `libvenire_bubbles_core.dylib`（`4.4M`）与 `libvenire_novel_core.dylib`（`7.0M`）当前**已不存在**。
- **未执行项（磁盘红线与只读边界）**：未执行 `cargo check` / `cargo test` / `cargo tree` / `nsh test` / 截图采样 / `compare_parity.py`（本任务为纯后端解耦只读盘点，无 UI/TSX 变更，且本机可用磁盘 `4.8Gi < 5Gi`）。历史测试通过记录见 `e31a7675` 与 `20261231-0820_neon-nsh43-to-coordinator_v29-r234-nsh43-core-bindings-decouple.md`（非本轮实测）。

## 任务卡与 OpenSpec 核对

- **任务卡**：`backlog/tasks/nsh-43 - Rust-Core-与绑定层解耦-剥离-FRB-依赖-拆分-Core-与-FRB-NSH-独立绑定-crate.md`
  - `status: Done`，`assignee: @neon-nsh43`，`priority: high`，`dependencies: []`，AC #1–#4 均已勾选 `[x]`。
  - 独立提交：`e31a7675f354b726ff824226852436433dc85012`（`18 files changed, 1672 insertions(+), 1339 deletions(-)`）。
- **OpenSpec（已迁移至 `backlog/docs/specs/`，共 13 份 spec）**：
  - `grep -rlnE "flutter_rust_bridge|nshm|venire_bubbles_core|venire_novel_core|venire_state_core" backlog/docs/specs/` → **0 命中**。说明当前长期 spec 尚未沉淀 Rust Core / FRB / `nshm` 三层解耦契约，属文档缺口（不阻塞 `NSH-43` 代码层）。

## 分层现状与依赖泄漏盘点

| 层级 / Crate | Crate 类型 / 核心依赖 | FRB 依赖 | `nsh-core` | 相对 `r238h` 变化 / 源码依据 |
| --- | --- | --- | --- | --- |
| `core/venire_bubbles_core` | `rlib`（`serde`, `serde_json`, 可选 `schemars = "=1.2.3"`） | `0` | `0` | 洁净；含 `engine.rs`, `engine_persistence.rs`, `engine_projection.rs`, `ffi.rs`, `lib.rs`, `model.rs`, `placement.rs`, `retention.rs` |
| `core/venire_novel_core` | `rlib`（`regex = "1.13"`, `serde`, `serde_json`, dev `insta`） | `0` | `0` | 洁净；含 `anchor.rs`, `document.rs`, `layout.rs`, `marks.rs`, `model.rs`, `parse.rs`, `prefs.rs`, `search.rs` |
| `core/venire_state_core` | 纯 Rust Crux 核心 | `0` | `0` | 洁净；仅 `src/lib.rs:4` 与 `src/domain/reader_transform.rs:5` 为禁止依赖说明注释 |
| 其余 `core/freya_*` / `core/venire_*` | 纯 `core/` crates | `0` | `0` | `Cargo.toml` 扫描零 `flutter_rust_bridge`/`nsh-core`/`uniffi`/`jni`/`gpui`/`tauri` |
| `core/ptilo_rust`（软链 `-> ../vendor/ptilo/rust`） | Workspace | `0` | `0` | 根 `Cargo.toml:14` 列出 workspace member `"bindings/ptilo-uniffi"`；`crates/*` 无 FRB/NSH |
| `core/rossi_rust`（软链 `-> ../vendor/rossi/rust`） | Workspace / 根包 `windcore` | **`=2.13.0`** | `0` | `Cargo.toml:40` 保留 FRB 2.13.0（供 `hook/build.dart` 与 `flutter_rust_bridge.yaml`）；`Cargo.toml:168` 含 Android `jni = "0.22.4"` |
| `bindings/venire_bubbles_frb` | `rlib/cdylib/staticlib`（`[lib] name = "venire_bubbles_core"`） | `=2.13.0` | `0` | 通过 `bubbles_core` 重命名链接纯 Core；`src/{lib,frb_api,frb_generated}.rs`；兼容 Dart `rust_bubble_ffi_native.dart:65-67` |
| `bindings/venire_novel_frb` | `rlib/cdylib/staticlib`（`[lib] name = "venire_novel_core"`） | `=2.13.0` | `0` | 通过 `novel_core` 重命名链接纯 Core；`src/{lib,frb_api,frb_generated}.rs`；兼容 Dart `rust_novel_native.dart:43-45` |
| `nsh/workbench/ext/venire-bubbles-nshm` | NSH `nshm` Facade | `0` | **`0.12.0`** | **有漂移**：`nsh-core` 由 `0.11.1` → `0.12.0`；新增依赖 `venire_state_core`、`venire-ptilo-native`、`tokio(sync)` 与 `src/storage.rs`；`BubblesFacade` 新增 `image_detail`、`drag_feedback`、`island_input`（共 9 方法） |
| `nsh/workbench/ext/venire-novel-nshm` | NSH `nshm` Facade | `0` | **`0.12.0`** | **有漂移**：`nsh-core` 由 `0.11.1` → `0.12.0`；新增 `src/tests_nsh60.rs` |
| `nsh/workbench/ext/venire-state-nshm` | NSH `nshm` Facade | `0` | **`0.12.0`** | **有漂移**：`nsh-core` 由 `0.11.1` → `0.12.0`；支持可选 `schema` feature |

说明：`nsh/workbench/ext/venire-breeze-ffi/tests/trim_boundary_gate.rs:68,125,146` 的 `"flutter_rust_bridge"` 命中为边界门禁黑名单断言，非依赖引用。

## `Taskfile.yml` 与 Flutter 加载器对齐核查

- `Taskfile.yml:644-668`：
  - `rust:bubbles` (`dir: bindings/venire_bubbles_frb`)、`test:bubbles-rust`（串联 `core/venire_bubbles_core`、`bindings/venire_bubbles_frb`、`nsh/workbench/ext/venire-bubbles-nshm`）。
  - `rust:novel` (`dir: bindings/venire_novel_frb`)、`test:novel-rust`（串联 `core/venire_novel_core`、`bindings/venire_novel_frb`、`nsh/workbench/ext/venire-novel-nshm`）。
- 旧版 Flutter 加载器保持零改动：
  - `flutter/packages/venire_workspace_bubbles/lib/src/rust_bubble_ffi_native.dart:65-67` → `libvenire_bubbles_core.{dylib,so}`。
  - `flutter/packages/venire_novel_reader/lib/src/rust_novel_native.dart:43-45` → `libvenire_novel_core.{dylib,so}`。

## 可派发任务清单与建议顺序（待磁盘恢复 `>= 5Gi` 后执行）

1. **门禁复核与产物重建（P0 / 阻塞于磁盘空间）**
   - 清理 `nsh/workbench/target` 或外部缓存释放磁盘后，按 `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target` 复跑：
     - `cargo tree --offline -e normal --prefix none` 确认 `core/venire_{bubbles,novel}_core` 零 FRB/零 `nsh-core`；
     - `task test:bubbles-rust` 与 `task test:novel-rust`（覆盖 `nsh-core 0.12.0` 升级及 `venire-bubbles-nshm` 新增 `storage.rs` 与 3 个 Facade 方法）；
     - 重建 `libvenire_bubbles_core.dylib` / `libvenire_novel_core.dylib` 并复跑旧版 Flutter `frb_bridge_test.dart` 与 `rust_ffi_and_widgets_test.dart`。
2. **`venire-bubbles-nshm` 边界瘦身评审（P1 / 独立卡片）**
   - 核查 `nsh/workbench/ext/venire-bubbles-nshm/Cargo.toml` 新引入的 `venire_state_core`、`venire-ptilo-native`、`tokio(sync)` 是否应保持在 `bubbles-nshm` Facade 内，或将 `image_detail` / `drag_feedback` / `island_input` 状态逻辑进一步确认下沉至纯 Core，避免 `nshm` 绑定层膨胀。
3. **CI/Taskfile 自动化依赖泄漏门禁（P2）**
   - 在 `Taskfile.yml` 中增加只读检查任务，固化 `core/freya_*`、`core/venire_*` 的 `Cargo.toml` 与 `cargo tree` 不得回流 `flutter_rust_bridge`、`nsh-core`、`uniffi`、`jni`。
4. **独立评估 `vendor/rossi`（`core/rossi_rust`）与 `vendor/ptilo`（`bindings/ptilo-uniffi`）边界（P2 / 独立立卡，不属 NSH-43）**
   - `core/rossi_rust/Cargo.toml:40` 的 FRB 与 `:168` 的 Android `jni` 受 `hook/build.dart` 与 `flutter_rust_bridge.yaml` 锚定；若未来要剥离须在 `vendor/rossi` 单独制定迁移策略，当前仅维持子 crate（`breeze-core`/`wulfperl`/`ocr_core`/`skwir_sync`/`operation_binding_core`）零 FRB。
5. **文档补缺（P3 / `coordinator` 处理）**
   - 在 `backlog/docs/specs/` 补充或关联一条 Rust Core / FRB / `nshm` 三层解耦契约说明（当前 13 份 spec 均未检索到相关关键字）。

## 涉及改动文件

- 新增独立交接文件：`nsh/migration/handoffs/20270101-1908_hel-verify-nsh43-to-coordinator_v29-r243l-nsh43-readonly-inventory.md`
- 未修改任何源码、`Cargo.toml`、`Taskfile.yml`、`backlog/tasks/` 或共享热点文件。

## 唯一标记

`[V29-R243L-HEL-VERIFY-NSH43]`
