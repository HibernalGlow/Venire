# Proposal: Freya 可见下载域、下载根目录注册表、一键迁移与 Android `.nomedia` 管理

## Why

当前 Freya（ADR-0023）把所有应用数据与用户下载媒体都放在隐藏目录 `.freya/` 下（如 `.freya/shared/downloads/`），并在 `.freya/.nomedia` 写入隐藏标记：
- 在 macOS/Windows/Linux 文件管理器和 Android 系统相册/文件管理器中，用户无法直接看到自己下载的图片、动画、视频与小说；
- 若为了“能看见”而再复制一份到系统相册或外部文件夹，会导致同一份媒体双份占盘、删除不同步、空间浪费；
- 当用户切换自定义下载目录（外接磁盘、不同文件夹、Android SAF 目录）时，旧目录中已下载作品若没有多根目录注册表支撑，容易变成悬空路径或无法被应用识别；
- Android 上缺少对 Freya 内部隐藏目录（`.freya/`、`fonts/`、`models/`、`dictionaries/`、`cache/`）与用户下载目录的 `.nomedia` 统一检查与可见性开关，用户既难以排查“为何相册扫出了内部资源/扫不出下载图”，也无法一键触发 MediaStore 重扫刷新。

## What Changes

1. **双域存储分离（App Data Domain vs. User Download Domain）**：
   - 应用数据域保持在 `.freya/`（默认隐藏并由受保护的 `.nomedia` 隔离，存放数据库、配置、字体、模型、词典、缓存与下载元数据索引 `.freya/shared/metadata/downloads/*.json`）。
   - 用户下载域默认落盘到不带点号的可见目录 `Freya/`，避免同一媒体双份拷贝：
     - 桌面端（macOS/Windows/Linux）：默认系统下载目录下的 `Freya/`（如 `~/Downloads/Freya/`、`%USERPROFILE%\Downloads\Freya\`），直写无强制后台同步，支持任意自定义目录（含外接磁盘）。
     - Android 端（Scoped Storage / MediaStore / SAF）：零旧存储权限直写 MediaStore 公共集合（`Pictures/Freya/<app>/...`、`Movies/Freya/<app>/...`、`Download/Freya/<app>/...`），提供可选“全部统一落盘到 `Download/Freya/`”模式；自定义目录走 SAF `ACTION_OPEN_DOCUMENT_TREE` + 持久化 URI 授权。
2. **下载交付模式切换与可断点续传的一键迁移**：
   - 支持两种模式：**直写可见目录（默认）** 与 **私有库 + 可选单向发布/导出**（明确不做双向同步，不把系统相册的删除反向传播到应用私有库）。
   - 提供一键迁移引擎（`MigrationPlan` dry-run 文件数与总字节预览 → 原子拷贝 + 大小校验 → 索引路径与 `root_id` 重写 → 可选旧文件清理 → 持久化 checkpoint 支持中断续传），覆盖旧 `.freya/shared/downloads/` 到新可见目录及任意历史根目录间的迁移。
3. **多根目录注册表（`download_roots`）与跨根目录索引解析**：
   - 在 `.freya/shared/metadata/download_roots.json` 维护全部历史下载根目录（`root_id`、`label`、`kind`: `fs_path` | `android_mediastore` | `android_saf_tree`、`location` / `tree_uri`、`is_active`、`file_count`、`permission_ok`、`last_seen_at`）。
   - 向后兼容地扩展 `SharedAssetEntry`（新增可选 `root_id`、`relative_path`、`content_uri`），切换当前下载目录后仍能按注册表解析全部历史已下载作品。
4. **Android `.nomedia` 可见性管理**：
   - 统一巡检并管理 Freya 内部受保护目录（`.freya/`、`fonts/`、`models/`、`dictionaries/`、`cache/`，默认锁定防误删）与所有已注册下载根目录（默认可见、用户可按需开关）。
   - 切换 `.nomedia` 状态时向宿主返回 `needs_media_rescan` 信号，供 Android `MediaScannerConnection` 立即刷新系统相册。

## Capabilities

### Modified Capabilities
- `shared-data`: 将用户下载域从 `.freya/` 隐藏应用数据域分离至可见 `Freya/` 目录，新增多根目录注册表、交付模式与一键迁移引擎、以及 `.nomedia` 媒体可见性管理契约。

## Impact

- `core/freya_core`: 扩展平台可见下载根目录解析、Android MediaStore 相对路径策略、`.freya/shared/metadata/download_roots.json` 与 `.nomedia` 策略路径。
- `core/freya_download_core`: 新增 `roots.rs`、`migration.rs`、`nomedia.rs`，向后兼容扩展 `SharedAssetEntry` 与 `index.rs` 跨根目录解析。
- 后续阶段（Android Kotlin Bridge 与 Flutter Settings UI）：对接 Android MediaStore / SAF / `MediaScannerConnection` 原生桥接及下载目录/迁移向导/相册可见性设置界面。
