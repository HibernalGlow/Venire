---
id: NSH-114
title: 'Crux 同步与配置域：字段级时间戳合并、工作台布局同步与整库备份恢复'
status: Done
assignee: []
created_date: '2026-12-31T10:25:00Z'
labels:
  - nsh
  - rossi
  - crux
  - rust
  - sync
  - p2
milestone: m-2
dependencies:
  - NSH-108
  - NSH-96
references:
  - vendor/rossi/lib/config/global/setting_updated_at.dart
  - vendor/rossi/lib/network/sync/sync_service.dart
  - vendor/rossi/lib/network/sync/comic_sync_core.dart
  - vendor/rossi/lib/network/sync/parts/sync_service_rossi_part.dart
  - vendor/rossi/lib/network/sync/plugin_sync_merge.dart
  - vendor/rossi/lib/network/sync/workspace_sync_codec.dart
  - vendor/rossi/lib/network/sync/settings_sync_payload.dart
  - vendor/rossi/lib/database/backup_restore.dart
  - vendor/rossi/lib/service/app_identity/freya_preferences.dart
  - nsh/workbench/ext/venire-breeze-ffi/src/sync_ops.rs
priority: medium
ordinal: 114000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
将 Rossi 留在 Dart 层的全局配置字段级 LWW 时间戳合并、扩展同步载荷（插件同步合并、工作台布局同步）、整库 zip 备份恢复与 Freya 偏好管理统一下沉到 Rust（`breeze-core/src/sync` + `venire_state_core`），由 Crux 驱动全量 WebDAV/S3 同步与配置读写。

### 待下沉的 Dart 模块清单
1. **全局配置字段级 LWW 合并**（`setting_updated_at.dart`、`settings_sync_payload.dart`）：所有全局设置字段写入时自动维护 `settingUpdatedAt` 时间戳，云端合并按字段级最后写入胜出（LWW），消除多端覆盖。
2. **Rossi 扩展云同步合并**（`sync_service.dart`、`comic_sync_core.dart`、`sync_service_rossi_part.dart`、`plugin_sync_merge.dart`、`workspace_sync_codec.dart`）：将插件配置/启停合并、工作台布局编解码、单书偏好与搜索订阅同步补齐到 Rust `breeze-core::sync`，收口 `sync_ops.rs` 旁路。
3. **整库备份与恢复**（`database/backup_restore.dart`、`vendor/rossi/rust/src/api/data_backup.rs` 编排层）：统一 `config.json` + SQLite 导出/校验/事务恢复流程。
4. **Freya 偏好与路径契约**（`service/app_identity/freya_preferences.dart`、`freya_paths.dart`）：统一 `~/.freya/projects/rossi/` 的偏好读写与迁移校验，不向 UI 暴露代理凭据或同步密钥。

### Crux 边界设计
- **Event**：扩展 `VenireEvent::AccountSync` / 新增 `RossiSyncConfigEvent`（更新设置字段、测试连接、触发自动/上传/下载同步、导出/导入整库备份）。
- **Model / ViewModel**：输出脱敏后的同步配置、同步阶段/进度/冲突合并计数、备份恢复状态与错误摘要（永不回传密钥原文）。
- **Effect**：WebDAV/S3 网络同步、SQLite 读写与 zip 打包解压全部走 `HostOperation`。
- **NSH 绘制层**：同步与备份设置页仅绑定 `ViewModel` 展示状态与派发操作事件。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 字段级 LWW 时间戳合并（`flatten_setting_json`/`merge_settings_lww`）与插件同步合并（`merge_plugin_sync_lists`）已在 `core/venire_state_core/src/domain/rossi_sync_config.rs` 实现并通过 Rust 单测。
- [x] #2 云端同步与整库备份导出/恢复已建模为 `RossiSyncConfigEvent` 并路由至 `HostOperation::{RunRossiCloudSync,RunRossiBackupExport,RunRossiBackupRestore}`。
- [x] #3 `RossiSyncConfigView` 严格脱敏，仅暴露 provider 类型、展示端点、阶段与合并计数，不回传任何凭据或密钥。
<!-- AC:END -->
