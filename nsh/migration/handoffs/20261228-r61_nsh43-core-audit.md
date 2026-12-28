# 【V28-R61-NSH43-CORE-DECOUPLE-AUDIT】`core/` 全量零 NSH / 零 FRB 扫描与 `nshm` 复用函数边界清单

- **Task**: `NSH-43`（Rust Core 与绑定层解耦：剥离 FRB 依赖，拆分 Core 与 FRB/NSH 独立绑定 crate）
- **Ordinal / Dependencies**: `backlog/tasks/nsh-43 - Rust-Core-与绑定层解耦-剥离-FRB-依赖-拆分-Core-与-FRB-NSH-独立绑定-crate.md`（`priority: high`，`status: To Do`，`dependencies: []`）
- **Related Handoffs**:
  - `nsh/migration/handoffs/20261228-r48_nsh43-core-frb-decouple-plan.md`
  - `nsh/migration/handoffs/20261228-r52_nsh43-frb-split-prep.md`
  - `nsh/migration/handoffs/20261228-r56_nsh43-bubbles-frb.md`
- **From**: `worker (r61)`
- **To**: `coordinator`
- **Date**: `2026-12-28`
- **Status**: `PARTIAL`（本轮为只读全量盘点与 `nshm` 复用边界清单落盘；未改动任何源码、`vendor/`、`flutter/`、`App.tsx`，未执行 `git commit`。受限 shell 无法访问 `/Volumes/BOX/rossi-target` 且 `PATH` 未暴露 `cargo`，故未能补跑 `cargo tree`/`cargo test`，不得标为 `VERIFIED`）

## 1. 核心结论

对 `core/` 下 **全部 15 个真实 crate**（另含 2 个指向 `vendor/` 的软链 `ptilo_rust -> ../vendor/ptilo/rust`、`rossi_rust -> ../vendor/rossi/rust`，遵守约束未改动 `vendor/`）进行了 `Cargo.toml` 与全部 `*.rs` 源码静态扫描：

1. **NSH / `nshm` / `longbridge` 依赖**：**15 / 15 均为零依赖（0 命中）**。
2. **FRB (`flutter_rust_bridge`) 依赖**：
   - **13 / 15 完全零 FRB**（且零 Flutter/Dart/JNI/UniFFI/Specta/Tauri/GPUI/UI 依赖）。
   - **1 / 15 已完成 feature 门控（`venire_novel_core`）**：相比 `r52` 基线，当前 `core/venire_novel_core/Cargo.toml` 已改为 `default = ["frb"]`、`frb = ["dep:flutter_rust_bridge"]`、`flutter_rust_bridge = { version = "=2.13.0", optional = true }`，且 `src/lib.rs` 中 `frb_api` 与 `frb_generated` 均已加上 `#[cfg(feature = "frb")]`。`nsh/workbench/ext/venire-novel-nshm` **已直接复用** `venire_novel_core = { path = "../../../../core/venire_novel_core", default-features = false }`。
   - **1 / 15 仍为无条件强耦合（`venire_bubbles_core`）**：当前**唯一**仍把 `flutter_rust_bridge = "=2.13.0"` 作为必选依赖的 `core/` crate；需按 `r56` 方案剥离至 `bindings/venire_bubbles_frb` 或改为 optional feature，并将 `src/ffi.rs` 中 5 个 `pub(crate)` JSON 助手提升为 `pub`。
3. **跨层路径备注**：`core/venire_source_core/Cargo.toml` 依赖 `../../vendor/ptilo/rust/crates/{ptilo-contracts,ptilo-network}`（纯 Rust 契约与网络层，零 FRB/NSH）。
4. **`nshm` 现状与收敛**：仓库根下尚无 `bindings/` 目录；`nsh/workbench/ext/` 已有 6 个扩展 crate（`venire-novel-nshm`、`venire-state-nshm`、`venire-ptilo-native`、`venire-skwir-native`、`venire-wulfperl-ffi`、`venire-wulfperl-native`）。其中 `venire-state-nshm` 当前仅依赖 `nsh-core`/`serde`/`serde_json`（镜像 `venire_state_core` 契约），尚未直接链接 `core/venire_state_core`。

## 2. `core/` 全量 15 个 Crate 零 NSH / 零 FRB 审计表

| Crate | NSH 依赖 | FRB 依赖 | 其他 UI / 桥接 / 跨层标记 | `src/*.rs` 文件数 | `pub fn` 估算 | `nshm` 状态 |
| --- | --- | --- | --- | ---: | ---: | --- |
| `freya_core` | 0 | 0 | 无 | 9 | 70 | 待接入 |
| `freya_download_core` | 0 | 0 | 无 | 9 | 44 | 待接入 |
| `venire_bubbles_core` | 0 | **强耦合（必选 `=2.13.0`）** | `src/lib.rs` L4-5 无条件暴露 `frb_api`/`frb_generated`；`check-cfg = ['cfg(frb_expand)']` | 9 | 66 | **阻塞中（待剥离后建 `venire-bubbles-nshm`）** |
| `venire_cli_core` | 0 | 0 | 无 | 8 | 30 | CLI 宿主（可选） |
| `venire_model_runtime` | 0 | 0 | 无（`llama-cpp-2`、`image` 均为 optional） | 4 | 19 | 待接入（AI 宿主） |
| `venire_novel_core` | 0 | **已门控（optional `frb`）** | `default = ["frb"]`；`#[cfg(feature = "frb")]` 包裹 `frb_api`/`frb_generated` | 13 | 38 | **已接入 `venire-novel-nshm` (`default-features = false`)** |
| `venire_plugin_host` | 0 | 0 | 无（`rutis = "=0.25.2"`，含 `ffi.rs`） | 6 | 22 | 待接入 |
| `venire_social_core` | 0 | 0 | 无 | 8 | 36 | 待接入 |
| `venire_source_core` | 0 | 0 | 依赖 `vendor/ptilo/rust/crates/{ptilo-contracts,ptilo-network}` | 9 | 61 | 待接入 |
| `venire_state_core` | 0 | 0 | 无（`crux_core = "0.20"`） | 11 | 45 | 契约已镜像于 `venire-state-nshm`，待直连 |
| `venire_sync_core` | 0 | 0 | 无 | 3 | 14 | 待接入 |
| `venire_timeline_core` | 0 | 0 | 无 | 4 | 25 | 待接入 |
| `venire_translation_core` | 0 | 0 | 无（`venire-model-runtime` optional） | 6 | 2 | 待接入 |
| `venire_twikit_adapter` | 0 | 0 | 无 | 3 | 7 | 待接入 |
| `venire_xqt_transport` | 0 | 0 | 无 | 16 | 98 | 待接入 |

> 排除项：`core/ptilo_rust -> ../vendor/ptilo/rust`、`core/rossi_rust -> ../vendor/rossi/rust` 为子模块软链，不属 `core/` 自有 crate，本轮遵守不动 `vendor/` 约束仅作记录。
> 文本命中注记：`venire_state_core/Cargo.toml`、`venire_state_core/src/lib.rs`、`venire_sync_core/Cargo.toml`、`venire_timeline_core/Cargo.toml` 中匹配到 `FRB` 均为文档注释中的 "Zero Flutter/FRB/..." 声明，非实际依赖。

## 3. 可直接复用至 `nshm` 的函数边界与迁移清单

### P0：立即推进（解耦闭环 & 核心交互）

1. **`venire_bubbles_core` → `nsh/workbench/ext/venire-bubbles-nshm`**（**先解耦 FRB**）
   - 解耦改动：参照 `venire_novel_core`（或 `r56` 拆出 `bindings/venire_bubbles_frb` 保持 `[lib] name = "venire_bubbles_core"` 零改 Dart），移除 `core/venire_bubbles_core` 中无条件 FRB 依赖。
   - 提升可见性：将 `src/ffi.rs` 中 5 个 `pub(crate)` JSON 助手改为 `pub`：
     `create_engine_from_json`、`dispatch_engine_json`、`snapshot_engine_json`、`resolve_placement_json`、`estimate_bytes_json`。
   - 可直接暴露至 `nshm` 的 Facade 边界：`BubbleEngine::{new, snapshot, open_artist, open_novel, open_special_panel, open_or_focus, open_local_detail, navigate_back_in_workspace, pin_workspace_as_bubble, dismiss_workspace, select_workspace, swipe_cycle_workspace, collapse_to_feed, trim_under_memory_pressure, set_single_bubble_window_mode, save_to_file, load_from_file, clear_persisted_file}`、`resolve_mobile_bubble_placement`、`compute_dormant_workspace_ids`、`estimate_{artist,novel}_workspace_bytes`、`estimate_special_panel_bytes`。

2. **`venire_state_core` → 替换 `nsh/workbench/ext/venire-state-nshm` 镜像实现**
   - 现状：`venire-state-nshm` 已定义 4 个稳定门面（`dispatch` / `subscribe` / `get_view_model` / `execute`），但当前为独立内存镜像实现。
   - 迁移方式：`venire-state-nshm/Cargo.toml` 引入 `venire_state_core = { path = "../../../../core/venire_state_core" }`，直连 `VenireApp` / `VenireEvent` / `VenireModel` / `VenireViewModel` / `Revisioned` / `domain::{account_sync, artist_workspace, download, library_guard, novel_progress}`（保持 Crux 唯一真源，零破坏现有 JSON schema）。

3. **`venire_novel_core` → `nsh/workbench/ext/venire-novel-nshm`（已落地，建议收尾）**
   - 当前已复用 `parse_str`、`layout::{document_hash, fnv1a, paginate, page_index_of, HostResults, LayoutCache, Viewport}`、`Anchor::{at, resolve}`、`Document::{outline, image_markers, cloud_page, block_at, speech, jump}`、`Preferences::from_json`、`search::find`。
   - 后续仅需确认旧版 Flutter FRB 回归及是否把 `frb_api.rs`/`frb_generated.rs` 物理迁出至 `bindings/venire_novel_frb/`。

### P1：高频桌面/移动端共享能力

4. **`freya_core`**：`manifest::{load_manifest, load_or_default_manifest, save_manifest_atomic, validate_manifest}`、`migration::{prepare_rossi_project, inspect_rossi_project, prepare_ptilo_project, ensure_venire_project}`、`paths::current`、`probe::*`、`sha256::{sha256_bytes, sha256_file}`（可统一承载 `~/.freya/` 真实用户配置与迁移探针）。
5. **`freya_download_core`**：`fs_ops::{active_freya_layout, is_published_file, atomic_write_bytes, atomic_copy_file, asset_map_key}`、`index::{read_work_index, register_asset, save_work_metadata, read_work_metadata}`、`migration::*`、`nomedia::*`、`roots::*`。
6. **`venire_timeline_core`**：`bucketer::{timestamp_for, build, append_page}`、`calendar::{CivilDate, parse_iso8601_to_epoch_ms, from_epoch_ms, local_midnight_epoch_ms, iso_weekday, iso_week, quarter}`、`config::*`（零依赖纯函数，极易直接挂入 `nshm`）。
7. **`venire_sync_core`**：`path::{normalize_remote_path, strip_to_managed_root, path_depth, directory_request_path, strip_xml_ns}`、`webdav::WebDavClient::{new, test_connection, ensure_directory, head_etag, ...}`。

### P2：领域扩展与外部传输层

8. **`venire_source_core`**：`download_transport::*`、`export_projector::*`、`ptilo_adapter::*`、`rossi_host::*`、`source_driver::*`、`storage_sink::*`、`virtual_book::*`（需注意其对 `vendor/ptilo/rust/crates/{ptilo-contracts,ptilo-network}` 的传递依赖）。
9. **`venire_social_core` / `venire_twikit_adapter` / `venire_xqt_transport`**：`rpc::{new, dispatch, error_payload}`、`session::{import_cookie_editor_json, revoke, contains}`、`TwikitTransport`、`XqtService` / `XqtTransport`（`api/{detail_and_search, dm, lists, mutations, notifications, timelines, users}`）。
10. **`venire_translation_core` / `venire_model_runtime`**：`translate` / `translate_plan`、`colorization::{prepare, decode, fuse_lab_color}`、`llama::*`。
11. **`venire_plugin_host`**：`PluginHost`、`RustNativeDriver`、`contract::*`、`ffi::*`（供插件宿主场景按需暴露）。
12. **`venire_cli_core`**：`CliHost`、`RuntimeContext`、`CommandDescriptor`（供 CLI 与桌面复用同一套命令描述符，非 `nshm` 必选）。

## 4. 本轮实测命令、退出码与阻塞说明

| 检查项 | 命令 | 退出码 | 结果 |
| --- | --- | ---: | --- |
| Zeron CLI 状态 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 47117)`；`IPC: not listening on 127.0.0.1:27654` |
| 全量 `Cargo.toml` / `*.rs` 扫描 | `python3` 扫描 `core/` 15 个 crate 及 `nsh/workbench/ext/` | `0` | 15/15 零 NSH；13/15 零 FRB；1 已 gate（`venire_novel_core`）；1 必选 FRB（`venire_bubbles_core`） |
| 依赖树验证尝试 | `ls -ld /Volumes/BOX/rossi-target && CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo tree --offline ...` | `0`（命令内失败） | `ls: /Volumes/BOX/rossi-target: Operation not permitted`；另 `/bin/sh: cargo: command not found` |
| UI 截图 / 四联图 | 不适用 | — | 本轮为纯 Rust `core/` 依赖与边界盘点，无 UI 改动 |

## 5. 待办与建议下一步（供 `coordinator` 执行）

1. 在可访问 `/Volumes/BOX/rossi-target` 且带 `cargo` 的宿主终端执行：
   ```bash
   export CARGO_TARGET_DIR=/Volumes/BOX/rossi-target
   cargo tree --offline --manifest-path core/venire_novel_core/Cargo.toml --no-default-features | grep -i flutter_rust_bridge && exit 1 || echo "OK: novel core --no-default-features FRB-free"
   cargo test --offline --manifest-path core/venire_novel_core/Cargo.toml --no-default-features
   cargo test --offline --manifest-path core/venire_bubbles_core/Cargo.toml
   ```
2. 按 `20261228-r56_nsh43-bubbles-frb.md` 对 `core/venire_bubbles_core` 执行 FRB 剥离与 `src/ffi.rs` 5 个助手函数 `pub` 提升，并在 `nsh/workbench/ext/venire-bubbles-nshm` 接入纯 Core。
3. 推进 `nsh/workbench/ext/venire-state-nshm` 从独立镜像实现切换为直接依赖 `core/venire_state_core`（Crux 单一真源）。
4. 全部门禁与老版 Flutter `*_frb` 回归通过后，再将 `NSH-43` 更新为 `VERIFIED`。
