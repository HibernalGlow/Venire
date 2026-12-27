# Design

## Context

当前 Ptilo 下载中心直接以活跃任务表 `ptilo_booru_downloads` 与 Freya 共享下载索引合并作为 `tasks.list` 数据源，缺少独立的历史台账。点击「清理已完成」会无确认直接执行 `DELETE FROM ptilo_booru_downloads WHERE state = 'COMPLETED'`，并且控制器还会顺带触发 `stateStore.clearFinishedDownloads()`（在 `state_rpc.rs` 中连同 `CANCELLED` 一并删除）。同时 `shared_tasks.rs` 的 `save_dismissed_shared_keys` 因缺少 `ptilo_settings_kv.updatedAt` 列而静默失败。

## Goals / Non-Goals

**Goals:**
- 所有「清理已完成」与「清空记录」入口都必须先经统一 `showVenireDialog<bool>` 二次确认。
- Rust core 持有 `ptilo_download_history` 作为下载记录单一真源，跨重启保留、不随队列清理而丢失。
- 实时检测本地文件是否仍存在（`fileExists`），支持按关键词与本地可用/缺失状态筛选，并提供覆盖 Pixiv 插画/小说、Telegram、X 与外站的一键重下。
- 对 `webpage` 来源永不持久化 `mediaReferer`，且不存储任何 Cookie/Authorization。

**Non-Goals:**
- 不改变文件命名模板、并发调度器或范围续传算法。
- 不在清理已完成或清空下载记录时删除任何磁盘文件。
- 不改动 `venire.DESIGN` 或 `locked` 视觉令牌。

## Decisions

1. **独立持久化台账 `ptilo_download_history`（Rust单一真源）**
   - 表结构位于 `vendor/ptilo/rust/crates/ptilo-engine/src/booru_download_and_diag/history.rs`，主键 `canonicalKey`。
   - 仅当真实发生新完成（`increment_completion == true`）且此前非已完成/曾被移出队列/时间戳更新时递增 `downloadCount`。
   - `ensure_backfilled_download_history` 仅在 `ptilo_settings_kv['download.historyBackfilledV1'] != '1'` 时执行一次幂等回填，防止用户主动删除历史记录后又被旧表复活。
2. **先归档后清理 + 修复 `dismissed_shared_keys`**
   - `clear_completed_tasks(conn, source_filter, task_ids)` 先归档匹配 `COMPLETED` 行到 `ptilo_download_history`（写入 `clearedFromQueueAt`），再删除队列行，并把对应 `canonicalKey` 与未被隐藏的共享索引条目写入 `dismissed_shared_keys`（含 `updatedAt`）。
   - `delete_task_by_key` 在删除前同样先归档。
   - `clearCompletedDownloads()` 与 `PtiloBulkDownloadManager._clearCompleted()` 不再调用 `stateStore.clearFinishedDownloads()`，确保 `CANCELLED` 任务得以保留。
   - `state_rpc.rs` 的 `ClearFinishedDownloads` 仍保留先归档再删除的安全保护。
3. **支持 `forceRedownload` 与解除隐藏**
   - `booru_download.enqueue` 新增 `forceRedownload: bool`，允许跳过非失败早退检查并重新入队；所有入队与 `RUNNING`/`QUEUED` upsert 都调用 `undismiss_shared_key`。
   - 桥接层 `enqueueAndExecuteExternalDownload` 支持 `forceRedownload`，在强制重下时只有本地缓存文件实际存在才复用视频路径。
4. **隐私约束**
   - `record_download_history_entry` 对 `sourceId == "webpage"` 强制将 `mediaReferer` 置为 `None`，且不接受/不存储 Cookie 或 Authorization。
5. **UI 复用与布局**
   - 全部弹窗使用 `showVenireDialog<bool>`；下载记录视图复用 `ConnectedButtonGroup`、`VenireSurfaceCard`、`M3ECard`、`PtiloDownloadThumbnail`、`showVenireAnchoredMenu`、`VenireAdaptiveSheet` 与 `CalmToast`。
   - 保留 `PtiloDownloadsView` 原有 `0..3` 标签含义以及 `layout` 为默认首位页面动作，追加第 5 个标签 `4 = 下载记录` 与紧凑遥测条快捷入口。

## Ptilo 修改边界与补丁清单

所有 Ptilo 源码改动直接落在 `vendor/ptilo` 子模块的 `venire` 分支，未新增外部补丁或独立应用壳，详情同步记录于 `vendor/ptilo/docs/DOWNLOAD_HISTORY.md`：

- Rust 引擎（`vendor/ptilo/rust/crates/ptilo-engine/src/`）：
  - `booru_download_and_diag/history.rs`（新增）
  - `booru_download_and_diag/shared_tasks.rs`（修复 `updatedAt` + `undismiss_shared_key`）
  - `booru_download_and_diag/enqueue.rs`（`forceRedownload` + `undismiss_shared_key`）
  - `booru_download_and_diag.rs`（导出历史 API、`upsert_download_task`/`delete_task_by_key`/`clear_completed_tasks` 接线）
  - `local_store/support.rs`（建表初始化）
  - `local_store.rs`（注册 `tasks.history.*`）
  - `local_extended.rs`（`tasks.clear_completed` 可选过滤 + `tasks.history.*` 分发）
  - `service/local_download_pages.rs`、`external_sites/bulk_and_challenge.rs`、`state_rpc.rs`（生命周期归档钩子）
- Dart 桥接（`bridges/ptilo_bridge/lib/src/`）：
  - `ptilo_bridge_models.dart`（`PtiloDownloadHistoryItem` / `PtiloDownloadHistoryPage`）
  - `ptilo_core_client_downloads.dart`（历史 RPC 与 `forceRedownload`）
  - `ptilo_backend_router.dart`（`tasks.history` 设为 Rust-only）
  - `ptilo_loopback_download_history.dart`（新增）与 `ptilo_loopback_transport.dart`
- Ptilo Flutter（`vendor/ptilo/flutter/lib/`）：
  - `i18n/{zh_CN,en_US}.i18n.json` 及生成的 `strings*.g.dart`
  - `workspace/ptilo_workspace_controller.dart`、`workspace/ptilo_workspace_download_history.dart`（新增）、`workspace/ptilo_workspace_controller_actions.dart`、`workspace/ptilo_bulk_download_manager.dart`
  - `features/downloads/ptilo_download_history_widgets.dart`（新增）、`ptilo_downloads_view.dart`、`ptilo_download_center_tools.dart`

## Risks / Trade-offs

- **360dp 窄屏顶栏 5 个 Tab 宽度** → `PtiloUnifiedControlRow` 顶部 Tab 支持横向滚动；测试会专门验证 360/400/1040dp 下零溢出且保留 `layout` 动作可点。
- **既有历史数据可能缺少原始 `mediaUrl`** → 一键重下在 `mediaUrl` 为空时通过 `resolveArtworkForDownloadTask` 回落到 `enqueueDownload`，尽量恢复可下载来源。
- **合并小说本地导出（`novel-merge:`）无远端单一源** → 明确提示用户该条目为本地合并导出产物，避免无效重试。

## Migration Plan

升级后首次调用 `tasks.history.list` 时自动执行一次幂等回填并写入 `download.historyBackfilledV1 = '1'`，不删除或破坏既有任务数据与磁盘文件。
