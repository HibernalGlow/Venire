# Design: Freya 可见下载域、下载根目录注册表、迁移引擎与 `.nomedia` 管理

## Context

- `core/freya_core`（ADR-0023）已建立 `.freya/` 单一真源布局并在 `ensure_root_skeleton()` 中自动写入 `.freya/.nomedia`。
- `core/freya_download_core` 已提供 `SharedWorkDownloadIndex`（`version = 1`）、`SharedAssetEntry`、原子写入/拷贝和作品索引读写，但当前 `SharedAssetEntry` 仅存储单个绝对路径 `path`，且 `shared_downloads_dir()` 位于 `.freya/shared/downloads/` 内。
- 本设计保持 `core/` 层 100% 框架无关（无 Flutter/Android SDK 直接依赖），通过纯数据契约与原子文件操作把核心规则沉淀在 `freya_core` 和 `freya_download_core`，由上层平台桥接完成 Android MediaStore / SAF / `MediaScannerConnection` 调度。

## Goals / Non-Goals

### Goals
- **零双份占盘**：默认直接写入用户可见目录 `Freya/`，不强制维护镜像副本。
- **零丢图切目录**：通过 `download_roots.json` 与 `(root_id, relative_path)` 索引，切换目录或拔插外接盘后不丢失历史作品追踪，可明确识别离线/权限失效根目录。
- **安全可续传迁移**：支持 dry-run 预览、原子拷贝、字节长度校验、索引重写、可选删除源文件以及 checkpoint 断点续传。
- **清晰边界的 `.nomedia` 管理**：内部数据目录默认受保护锁定防误删；下载目录默认不放 `.nomedia`，用户显式切换隐藏/显示后返回 `needs_media_rescan` 供 Android 侧刷新。
- **完全向后兼容**：现有 `SharedWorkDownloadIndex`（`version = 1`）与旧绝对 `path` 资产无需破坏性升级即可继续读写。

### Non-Goals
- 不实现与系统相册的双向同步，不将系统相册删除操作反向传播至应用私有库。
- 不在本阶段直接修改 `vendor/ptilo` 或 `vendor/rossi` 业务 UI（Android 原生桥接与 Flutter Settings UI 作为独立后续阶段）。

## Decisions

### 1. 双域路径布局（`core/freya_core`）
- **应用数据域**：保持 `<host_root>/.freya/` 不变，继续存放 `projects/`、`shared/models/`、`shared/dictionaries/`、`shared/metadata/` 等，`.freya/.nomedia` 默认锁定保护。
- **用户下载域默认根目录**（`resolve_default_downloads_root`）：
  - `MacOS` / `Linux`：`$HOME/Downloads/Freya`（允许环境变量 `FREYA_DOWNLOADS_ROOT` 或显式 `override_root` 覆盖）。
  - `Windows`：`%USERPROFILE%\Downloads\Freya`。
  - `Android`：文件系统回退路径 `/storage/emulated/0/Download/Freya`，同时提供 `AndroidMediaStoreCollection` 与 `resolve_android_mediastore_relative_path(kind, app_name, unified_downloads)`：
    - 默认按媒体类型分桶：`Pictures/Freya/<app>`（Image / Animation）、`Movies/Freya/<app>`（Video）、`Download/Freya/<app>`（Archive / Document / Audio / 其他）。
    - 开启 `unified_downloads = true` 时全部归入 `Download/Freya/<app>`。
  - `Ios`：`<host_root>/Freya`（App Group 可见子目录）。
- **元数据新增路径**：
  - `FreyaLayout::shared_download_roots_path()` -> `.freya/shared/metadata/download_roots.json`
  - `FreyaLayout::shared_download_migration_state_path()` -> `.freya/shared/metadata/download_migration_state.json`
  - `FreyaLayout::nomedia_policy_path()` -> `.freya/shared/metadata/nomedia_policy.json`

### 2. 下载根目录注册表（`core/freya_download_core/src/roots.rs`）
- `DownloadRootKind`: `FsPath` | `AndroidMediaStore` | `AndroidSafTree`。
- `DownloadDeliveryMode`: `DirectVisible`（默认）| `PrivateWithOneWayPublish`。
- `DownloadRootEntry`: `root_id`, `label`, `kind`, `location`（文件系统路径或 Android MediaStore 虚拟根标识）, `tree_uri`（SAF 持久化 URI，可选）, `is_active`, `file_count`, `permission_ok`, `last_seen_at_ms`。
- `DownloadRootsRegistry`: `version = 1`, `delivery_mode`, `android_unified_downloads: bool`, `roots: Vec<DownloadRootEntry>`。
- 读写通过文件锁 + `atomic_write_bytes` 保证并发安全；切换活动根目录时仅更新 `is_active` 标记，保留所有历史根记录。

### 3. 向后兼容的跨根目录索引解析（`SharedAssetEntry` + `index.rs`）
- `SharedAssetEntry` 新增 `#[serde(default, skip_serializing_if = "Option::is_none")]` 字段：`root_id: Option<String>`、`relative_path: Option<String>`、`content_uri: Option<String>`。
- 注册资产时，若 `path` 落在某个已注册 `FsPath` 根目录下，自动回填 `root_id` 与 POSIX 规范化 `relative_path`（也可由调用方显式指定）。
- 查询资产（`find_asset` / `list_work_assets` / `list_all_work_indices`）时，通过 `resolve_asset_disk_path(entry, registry)`：
  1. 若存在 `root_id` + `relative_path` 且对应 `FsPath` 根在线，则拼出当前磁盘路径；
  2. 否则回退到 `entry.path`；
  3. 对于 Android `content_uri` 资产（非直接 POSIX 文件路径），保留 `content_uri` 元数据供上层原生桥接读取。

### 4. 一键迁移引擎（`core/freya_download_core/src/migration.rs`）
- `MigrationOptions`: `source_root_id`（或 `source_dir`）, `target_root_id`, `delete_source_after_verify: bool`, `resume_from_checkpoint: bool`。
- **Dry-run (`plan_migration`)**：扫描所有 `SharedWorkDownloadIndex` 中位于源目录/源根下的已发布文件（以及源目录下尚未入索引的遗留文件），统计 `file_count`、`total_bytes`、`skipped_missing_count`、`conflict_count` 和明细项。
- **执行 (`execute_migration`)**：
  1. 将 checkpoint 写入 `.freya/shared/metadata/download_migration_state.json`，记录已完成项与失败项；
  2. 逐项原子拷贝（`atomic_copy_file`）到目标根目录对应相对路径，若目标已存在且字节大小一致则视为已迁移跳过；
  3. 校验目标文件存在且 `dst.len() == src.len()`；
  4. 原子更新对应 `SharedWorkDownloadIndex` 中的 `path`、`root_id`、`relative_path`；
  5. 若 `delete_source_after_verify == true`，仅在拷贝校验和索引更新双双成功后删除源文件；
  6. 全部完成后清理或标记 checkpoint 为 `completed`，中途中断后可凭 checkpoint 幂等续传。

### 5. `.nomedia` 可见性管理器（`core/freya_download_core/src/nomedia.rs`）
- `NomediaDirectoryRole`: `AppData` | `Fonts` | `Models` | `Dictionaries` | `Cache` | `Downloads` | `Custom`。
- `protected` 目录清单（默认锁定 `locked = true`，禁止普通取消隐藏，除非显式 `force = true`）：
  - `.freya/`、`fonts/`（如 `.freya/shared/fonts`）、`.freya/shared/models`、`.freya/shared/dictionaries`、`.freya/shared/cache`。
- 用户下载目录清单：从 `DownloadRootsRegistry` 读取所有 `FsPath` 根，默认 `desired_hidden = false`、`locked = false`。
- `inspect_nomedia_entries(layout, registry)` 返回每个目录的路径、角色、是否锁定、当前磁盘是否存在 `.nomedia` 文件及推荐状态。
- `set_directory_nomedia(layout, registry, path, hidden, force)` 校验锁定保护后创建或移除 `<dir>/.nomedia`，持久化用户偏好至 `nomedia_policy.json`，并返回 `NomediaMutationResult { path, hidden, changed, needs_media_rescan }`。

## Risks / Trade-offs
- **外接盘/SAF 权限失效**：跨重启或拔出外接盘时，`FsPath` 或 `AndroidSafTree` 可能暂时不可达；通过 `permission_ok` 与离线状态保留历史条目而非静默删除索引，避免误清空用户记录。
- **单文件行数限制**：`freya_download_core` 新增能力按职责拆分为 `roots.rs`、`migration.rs`、`nomedia.rs` 及独立测试文件，确保每个文件远低于 1000 行红线。
