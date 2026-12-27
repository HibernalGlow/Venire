## 1. 规格与稳定 ID

- [x] 1.1 通过 `openspec new change` 创建 `add-ptilo-download-history-and-clear-guard` 并编写 proposal/design/spec/tasks。
- [x] 1.2 在 `openspec/ids.yaml` 登记 `feature.ptilo.download_history_and_clear_guard`，在 `vendor/ptilo/docs/DOWNLOAD_HISTORY.md` 记录改动边界。

## 2. Rust 下载记录核心与清理保护

- [x] 2.1 修复 `shared_tasks.rs` 的 `save_dismissed_shared_keys` 缺少 `updatedAt` 的缺陷，并新增 `undismiss_shared_key`。
- [x] 2.2 新增 `booru_download_and_diag/history.rs`（表结构、归档、一次性幂等回填、存在性检测、搜索筛选、隐私脱敏、删除与清空）。
- [x] 2.3 在 `local_store/support.rs`、`local_store.rs`、`local_extended.rs`、`booru_download_and_diag.rs`、`enqueue.rs`、`service/local_download_pages.rs`、`external_sites/bulk_and_challenge.rs`、`state_rpc.rs` 接线生命周期归档、`forceRedownload` 与 `tasks.history.*` / `tasks.clear_completed` 可选过滤（含 `cancel_task_by_key`）。

## 3. Dart 桥接与回环传输

- [x] 3.1 新增 `PtiloDownloadHistoryItem` / `PtiloDownloadHistoryPage` 模型。
- [x] 3.2 更新 `PtiloCoreClient` 下载方法与 `PtiloBackendRouter`（`tasks.history` 为 Rust-only）。
- [x] 3.3 新增 `ptilo_loopback_download_history.dart` 并接入 `ptilo_loopback_transport.dart`（930 行，低于 1000 行）。

## 4. i18n 与控制器

- [x] 4.1 在 `zh_CN.i18n.json` 与 `en_US.i18n.json` 增加确认弹窗与下载记录文案并重新生成 slang。
- [x] 4.2 新增 `ptilo_workspace_download_history.dart` 并更新 `ptilo_workspace_controller.dart` 与 `ptilo_workspace_controller_actions.dart`（移除误删 `CANCELLED` 的 `clearFinishedDownloads()` 调用）。

## 5. 二次确认弹窗与下载记录 UI

- [x] 5.1 新增 `ptilo_download_history_widgets.dart`（清理已完成/清空记录确认弹窗、搜索筛选条、记录卡片、桌面菜单与移动 Sheet）。
- [x] 5.2 在 `PtiloDownloadsView`、`PtiloDownloadCenterToolbar`、`PtiloBulkDownloadManager` 接入二次确认与「下载记录」Tab / 空态快捷入口 / 任务菜单「重新下载」。

## 6. 三层验证与规格校验

- [x] 6.1 运行 Rust 单元测试：`cargo test -p ptilo-engine --lib booru_download`（24/24 通过）与 `local_download_pages`（2/2 通过）。
- [x] 6.2 运行 Dart 桥接测试：`flutter test --no-pub` 覆盖 `ptilo_backend_router_test.dart`、`ptilo_download_history_bridge_test.dart`（含完整回环往返）、`venire_state_store_test.dart`（15/15 通过）。
- [x] 6.3 运行 Flutter Widget 测试：`ptilo_download_feed_test.dart`、`ptilo_download_center_tools_test.dart`、`ptilo_download_center_widget_test.dart`（16/16 通过）与 `ptilo_download_history_and_clear_guard_test.dart`（6/6 通过，含 360/400/1040dp）。
- [x] 6.4 运行 `dart analyze`（改动文件 0 问题；16 项提示均位于未改动既有文件）、`openspec validate add-ptilo-download-history-and-clear-guard --strict`（通过）与非 `vendor/` 文件行数检查（均 < 1000 行）。注：`openspec validate --specs --strict` 为 12/13，既有 `spec/ptilo-reader-auto-save` 存在 Purpose 过短告警（未改动）。
