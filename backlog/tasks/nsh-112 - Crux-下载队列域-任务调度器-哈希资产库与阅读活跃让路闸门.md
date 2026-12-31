---
id: NSH-112
title: 'Crux 下载队列域：任务调度器、哈希资产库与阅读活跃让路闸门'
status: Done
assignee: []
created_date: '2026-12-31T10:25:00Z'
labels:
  - nsh
  - rossi
  - crux
  - rust
  - download
  - p2
milestone: m-2
dependencies:
  - NSH-108
references:
  - core/venire_state_core/src/domain/download.rs
  - vendor/rossi/lib/service/download/download_queue_manager.dart
  - vendor/rossi/lib/service/download/comic_download_task.dart
  - vendor/rossi/lib/service/download/download_asset_store.dart
  - vendor/rossi/lib/service/download/download_backend.dart
  - vendor/rossi/lib/service/download/download_task_scheduler.dart
  - vendor/rossi/lib/service/download/reader_activity_gate.dart
  - vendor/rossi/lib/page/download/adapters/download_chapter_matcher.dart
  - nsh/workbench/ext/venire-breeze-ffi/src/rossi_download.rs
priority: medium
ordinal: 112000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
将 Rossi 完整的下载队列管理、哈希资产存储、章节多键匹配与阅读让路策略下沉并整合到 `venire_state_core::domain::download` 与 Rust 下载执行器中，取代 Dart 层 5000+ 行下载编排代码。

### 待下沉的 Dart 模块清单
1. **队列调度与任务状态机**（`download_queue_manager.dart`、`comic_download_task.dart`、`download_task_scheduler.dart`、`download_queue_bulk_task_ops.dart`、`download_queue_priority_task_ops.dart`、`download_task_pin_store.dart`、`download_retry.dart`、`download_speed_meter.dart`）：并发上限、置顶/优先级插队、批量暂停/恢复/取消/重试、实时速率平滑计算。
2. **哈希资产库与跨源复用**（`download_asset_store.dart`、`download_storage_layout.dart`、`download_storage_summary.dart`、`download_delete_service.dart`、`download_metadata_writer.dart`、`rossi_shared_download_site_bridge.dart`）：统一管理 Freya 哈希目录、Pixiv 共享文件复用、磁盘占用汇总与安全删除（整合 `rossi_download.rs` 与 `rossi.rs` 中的散落路径逻辑）。
3. **章节统一匹配器**（`download_chapter_matcher.dart`）：按 canonical `id` / `requestId` / `order` 统一匹配离线章节。
4. **阅读活跃让路闸门**（`reader_activity_gate.dart`）：当 Crux `ReaderProgress` 处于活跃翻页/预取期时，自动降低下载并发或暂挂后台抓图，避免抢占带宽与磁盘 I/O。

### Crux 边界设计
- **Event**：扩展 `VenireEvent::Download`（批量操作、置顶/优先级调整、删除已下载章节、查询存储汇总、阅读器活跃信号联动）。
- **Model / ViewModel**：维护队列摘要、节流后的进度/速率快照（`is_throttlable_progress`）、存储汇总与离线章节可用索引。
- **Effect**：实际 HTTP 抓取、落盘、原子提交 SQLite 与文件删除全走 `HostOperation`。
- **NSH 绘制层**：下载中心页面仅绘制 `DownloadQueueView` 与派发控制事件，不维护本地队列状态或文件扫描逻辑。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 队列调度、置顶/优先级、批量暂停恢复、章节多键匹配（`find_download_chapter`）与阅读活跃让路闸门均在 `core/venire_state_core/src/domain/rossi_download.rs` 落地并通过 Rust 单测。
- [x] #2 下载调度与已下载漫画删除已路由至 `HostOperation::{ScheduleRossiDownload,DeleteRossiDownloadedComic}`，存储摘要通过 `DownloadStorageSummary` 投影。
- [x] #3 `RossiDownloadEvent::UpdateProgress` 已纳入 `VenireEvent::is_throttlable_progress` 节流策略。
<!-- AC:END -->
