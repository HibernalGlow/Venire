---
id: 20261228-r56_nsh48-download-audit
from: worker-r56
to: coordinator
task: NSH-48
type: audit-handoff
status: open
created: 2026-12-28 03:34
---

# V28-R56-NSH48-DOWNLOAD-UI-AUDIT

## 摘要

已完成对 `nsh/packages/venire-ui/src/components/downloads/` 全量 **22 个文件（共 11,126 行）** 的只读审计，排查 TSX 侧路径拼接、假下载/缩略图状态、重复分叉实现与 `nshm` 接入缺口，并基于 `core/freya_download_core/src/lib.rs` 导出面给出可直接落地的 Rust `nshm` 接入清单与修复路径。

- **未修改任何生产源码**（未改动 `App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`flutter/`、`vendor/`，未执行 `git commit`）。
- **缺运行证据，不得标为 `VERIFIED`**：本轮未产出 4-panel parity 截图与 motion filmstrip，且当前 shell 未找到 `cargo` 可执行文件，未跑通 `freya_download_core` 单元测试。

## 核对卡面与协同基线

- **任务卡**：`backlog/tasks/nsh-48 - 下载-同步与-Freya-存储统一后端接入-NSH.md`
  - 标题：`下载、同步与 Freya 存储统一后端接入 NSH（freya_core / download / sync / source / translation / model）`
  - 状态：`To Do`；优先级：`medium`；前置依赖：`NSH-44`
  - 标签：`rust-first`, `freya`, `downloads`, `sync`, `flutter-compat`, `p1`
  - AC #1：NSH 下载/同步/翻译/模型页面均通过 Rust RPC 驱动，无 TSX 侧路径拼接或文件系统直写逻辑。
- **相关交接**：
  - `20261228-r49_nsh48-freya-download-sync-plan.md`（六大 crate 审计与 RPC 缺口基线）
  - `20261228-r53_neon-nsh44-state-nshm-impl.md`（`venire-state-nshm` Facade 范式：`dispatch` / `subscribe` / `get_view_model` / `execute`）
- **现有 `nsh/workbench/ext/`（共 6 个 crate，见 `nsh/workbench/nsh.json`）**：
  - `venire-ptilo-native`、`venire-wulfperl-native`、`venire-wulfperl-ffi`、`venire-skwir-native`、`venire-novel-nshm`、`venire-state-nshm`
  - **缺口**：尚无独立的 `venire-download-nshm`，也未在 `venire-ptilo-native` / `venire-state-nshm` 暴露 `freya_download_core` Facade。

## 一、扫描结果：硬违规、路径拼接、假状态与分叉

### 1. 未发现的硬违规
对 22 个文件执行关键字扫描，**未发现**：
- 文件系统直写 / 读取：`fs.*`、`readFile`、`writeFile`、`mkdir`、`unlink`
- 浏览器持久化或直连网络：`localStorage`、`sessionStorage`、`fetch(`
- 伪进度定时器 / 随机造数：`setTimeout`、`setInterval`、`Math.random`
- 硬编码宿主绝对路径：`/Users/`、`~/`、`/Volumes/`
- 单文件行数红线：22 个文件均 `< 1,000` 行（最大为 `ptilo_downloads_view.tsx`，848 行）

### 2. 实际排查出的风险与缺口清单

| 级别 | 文件与行号 | 问题类型 | 实测证据 | 建议修复 |
| --- | --- | --- | --- | --- |
| **P0** | `PtiloDownloadPathPlannerAdapter.tsx:148-174` | TSX 侧路径拼接 + 硬编码示例 | `buildPtiloPathPreview()` 在 TSX 内硬编码 `"pixiv"` / `"白面鸮画师"` / `"29371886"` / `"123456"` / `"夏夜星轨"` / `["2026","11","28"]` / `["2026","12","11"]` / `"123456_夏夜星轨"`，手动 `split("/")` 并 `[...autoPrefixes, ...templateFolders, fileName].join("/")` | 删除 TSX 侧拼接逻辑，改由 Rust `freya_download_core` / `download.plan_path` 返回分段数组 `segments` 与 `fileName` |
| **P0** | `ptilo_download_path_planner_card.tsx:20,56-68` | TSX 侧重复拼接 + 默认模板分叉 | `K_PTILO_DEFAULT_PATH_TEMPLATE` 为 `"{source}/{artist}/{id}_{page}.{ext}"`（与 Adapter 的 `"{source}/{artist}/{id}_{title}_p{page}.{ext}"` 不一致），示例值为 `"artist_name"` / `"sample_work"` / `"12345678"` / `"0"` / `"2026-12-28"`，同样手动 `split("/")` | 合并为单一组件并统一从 Rust 读取默认模板与预览结果 |
| **P0** | 全目录 22 个文件 | 零 `nshm` / Rust RPC 接线 | 未见任何 `venire-state-nshm`、`venire-ptilo-native`、`freya_download_core` 或 `download.*` RPC 调用；所有存储/迁移/`.nomedia` 面板均为纯回调受控组件；仅 `ptilo_download_models.ts:394` 定义设置键前缀 `"download.saveWhileReading."` | 接入 `venire-download-nshm`（或经 `venire-ptilo-native` 薄适配），禁止 UI 侧维护下载队列/根目录/迁移状态真源 |
| **P1** | `PtiloDownloadThumbnailAdapter.tsx:50-51,98-104,212-237` | 假缩略图 / 测试模拟开关混入生产接口 | (1) 暴露 `simulateLocalError` / `simulateNetworkError` props；(2) 无 `resolveLocalImage` 时对 `file://` 同步伪造 `mock-local` 及尺寸 `cacheWidth ?? 240`；(3) `previewSwatchColor` 用 `<Canvas>` 画假山/太阳占位图 | 将模拟失败开关移至测试 harness；本地路径解析改走 `freya_download_core::resolve_asset_disk_path` / `find_asset` |
| **P1** | `ptilo_download_storage_panel.tsx:15-17` vs `PtiloDownloadStorageAdapter.tsx:14` | 与 Rust `serde` 枚举命名不一致 | `ptilo_download_storage_panel.tsx` 使用 camelCase `"directVisible"` / `"privateWithOneWayPublish"`；`PtiloDownloadStorageAdapter.tsx` 与 `core/freya_download_core/src/lib.rs` / `roots.rs` 使用 snake_case `"direct_visible"` / `"private_with_one_way_publish"` | 统一采用 `freya_download_core` 生成的 snake_case 类型，消除手工映射 |
| **P2** | `ptilo_download_storage_panel.tsx:128,287-288`、`PtiloDownloadStorageAdapter.tsx:197` | 硬编码说明文案 | 直接写入 `.freya/`、`Download/Freya/ptilo` 文案（与实际宿主根目录解耦不足） | 改为由 `freya.status` / `download.roots.get` 返回实际展示标签，并接入 `nsh-i18n` |
| **P2** | 全目录 `*Adapter.tsx` vs `ptilo_download_*.tsx` | 双份并行实现 | 同一批组件同时存在 `Adapter` 版（直用 `getDownloadScheme`）与 R44 重写版（用 `useVenireExpressiveTheme` + `nsh-m3` + `Tree__*` 导出），维护成本翻倍 | 随 `nshm` 接线波次收敛为单份复用 `nsh-m3 0.3.3` 的实现 |

## 二、`freya_download_core` Rust `nshm` 接入清单

`core/freya_download_core` 仅依赖 `freya_core`、`serde`、`serde_json`、`thiserror`，零 FRB 硬依赖，可直接封装为 `nsh/workbench/ext/venire-download-nshm/`（遵循 `venire-state-nshm` 的 `#[native_module(...)]` 范式，由 NSH 自动生成 `.d.ts`）。

| UI 领域 / 组件 | 对应 `core/freya_download_core/src/lib.rs` 导出 | 契约 / 注意事项 |
| --- | --- | --- |
| 根目录注册与切换 (`storage_panel` / `storage_tiles`) | `load_download_roots`, `save_download_roots`, `register_download_root`, `set_active_download_root`, `set_delivery_mode`, `set_android_unified_downloads`, `update_root_health`, `match_root_for_path`, `normalize_relative_path` | `DownloadDeliveryMode` (`direct_visible` / `private_with_one_way_publish`) 与 `DownloadRootKind` (`fs_path` / `android_media_store` / `android_saf_tree`) 保持 snake_case 原样序列化 |
| 跨目录资产定位与缩略图 (`thumbnail` / `downloads_view` / `history`) | `resolve_asset_disk_path`, `read_work_index`, `list_all_work_indices`, `list_work_assets`, `find_asset`, `register_asset`, `read_work_metadata`, `save_work_metadata` | 缩略图禁止 TSX 拼路径或 `mock-local` 伪造尺寸；统一返回解析结果与 `SharedAssetEntry` (`rootId`, `relativePath`, `contentUri`, `sizeBytes`) |
| 副产物与元数据导出 | `export_caption_sidecar`, `format_caption_txt`, `inject_jpeg_xmp_keywords` | 纯 Rust 原子写入，不暴露文件句柄给 TSX |
| 一键迁移向导 (`migration_wizard_dialog`) | `plan_migration`, `execute_migration`, `load_migration_checkpoint` | 支持 Dry-Run 与断点续传；TSX 仅展示 `MigrationPlan` / `MigrationExecutionReport` |
| 相册可见性与 `.nomedia` 巡检 (`storage_panel` / `storage_tiles`) | `load_nomedia_policy`, `inspect_nomedia_entries`, `ensure_protected_nomedia`, `set_directory_nomedia` | `app_data` / `models` / `cache` 锁定隐藏状态由 Rust 强校验，不可被 TSX 绕过 |
| 原子落盘与布局查询 | `active_freya_layout`, `atomic_write_bytes`, `atomic_copy_file`, `is_published_file`, `shared_fallback_asset_path` | 宿主启动注入 `files_dir` / `shared_root` / `has_storage_permission`，保持与老版 Flutter 完全兼容 |

### 推荐分阶段修复步骤
1. **新建 `venire-download-nshm`（或经 `coordinator` 决定并入 `venire-ptilo-native`）**：暴露上述 5 组只读与变更命令，自动生成 `nsh/workbench/.nsh/types/venire-download-nshm.d.ts`。
2. **清理 P0 路径拼接**：移除两个 `buildPtiloPathPreview()` 的硬编码与 `split("/")` / `join("/")`，改为调用 Rust `plan_path` 接口返回结构化路径分段；统一 `K_PTILO_DEFAULT_PATH_TEMPLATE` 真源。
3. **清理 P1 假状态与枚举分叉**：从 `PtiloDownloadThumbnailAdapter.tsx` 移除生产态 `simulate*` props 与 `mock-local` 分支；统一 `FreyaDownloadDeliveryMode` 为 snake_case。
4. **收敛重复文件与补齐 `nsh-i18n`**：合并 `*Adapter.tsx` 与 `ptilo_download_*.tsx`，将硬编码 `.freya/` / `Download/Freya/ptilo` 文案替换为 Rust 返回值 + `nsh-i18n` 词条。

## 三、实测命令、退出码与阻塞说明

| 命令 | 退出码 | 结果 / 阻塞说明 |
| --- | ---: | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Data dir: /Users/glow/.zeron`、`Mode: synced`、`Engine: running (pid 47117)`、`IPC: not listening on 127.0.0.1:27654` |
| `git status --short -- flutter vendor nsh/packages/venire-ui/src/components/downloads` | `0` | 仅 `? vendor/ptilo`（既有未跟踪子模块条目），本轮零改动 `flutter/` 与 `vendor/` |
| `wc -l nsh/packages/venire-ui/src/components/downloads/*` | `0` | 22 个文件共 `11,126` 行，单文件均 `< 1,000` 行 |
| `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test --manifest-path core/freya_download_core/Cargo.toml --offline` | `127` | 阻塞：`/bin/sh: cargo: command not found` |
| `RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/.cargo/bin/cargo test --manifest-path core/freya_download_core/Cargo.toml --offline` | `127` | 阻塞：`/Users/glow/.cargo/bin/cargo: No such file or directory`（`command -v cargo`、`mise` shim 与 `/opt/homebrew/bin/cargo` 均未命中） |
| `compare_parity.py` 四联图截图对比 | 未执行 | 本轮为只读审计与接入清单任务，无 UI 改动与截图产物；**不得标为 `VERIFIED`** |

## 剩余步骤（交由具备完整工具链的 runner / `coordinator`）
- [ ] 在安装并配置好 `cargo` 的终端环境补跑 `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test --manifest-path core/freya_download_core/Cargo.toml --offline`。
- [ ] 决定 `freya_download_core` 绑定落点（独立 `venire-download-nshm` vs 扩展 `venire-ptilo-native`），并在 `NSH-44` 完成后按上述 4 步实施修复。
- [ ] UI 接线完成后再按 real Flutter vs NSH 同尺寸/同主题/同状态执行 `compare_parity.py` 四联图校验。
