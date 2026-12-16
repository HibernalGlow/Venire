# Tasks

## 1. 搜索操作与通用 UI

- [x] 1.1 为全局消息搜索、频道搜索和论坛会话搜索增加可选“保存为气泡”回调及可访问按钮；添加中英双语文案，并运行 `flutter test --no-pub test/telegram_search_bubble_test.dart`（工作目录 `flutter/packages/venire_telegram_ui`）。

## 2. Ptilo 气泡创建与恢复

- [x] 2.1 保存全局查询、频道查询和论坛会话查询时调用现有 workspace bubble 接口，验证查询范围、会话 ID、重复聚焦与本地持久化 metadata，运行 `flutter test --no-pub test/sites-platforms/ptilo_telegram_search_bubbles_test.dart`（工作目录 `vendor/ptilo/flutter`）。
- [x] 2.2 增加 Telegram 搜索气泡路由和启动参数，使全局及会话查询重新走既有授权与搜索流程；运行同一 Ptilo 搜索气泡测试并验证会话 ID 与 query 到达搜索入口。

## 3. 集成验证与规格

- [x] 3.1 运行 `flutter analyze`（工作目录 `flutter/packages/venire_telegram_ui`）和 `flutter analyze`（工作目录 `vendor/ptilo/flutter`），再运行 `openspec validate add-ptilo-telegram-search-bubbles --strict`。
- [x] 3.2 将新 Requirement 与实现、widget 测试及 `openspec/ids.yaml` 对账；记录未执行真实 Telegram 登录后的手工视觉验证为 Needs Verification，不更新 Ptilo 迁移账本状态。

## Verification notes

- 搜索气泡定向测试通过 8 项，通用 Telegram UI 测试通过 3 项；两处定向分析未发现错误。
- `flutter analyze`（`venire_telegram_ui`）报告 8 项 info，无错误；Ptilo 全量 analyze 仍有无关测试文件错误，包括 `tmp_stage_preview_test.dart`、`ptilo_gap_ranking_catalog_test_part.dart`、`ptilo_qjs_all_sites_test.dart` 和 `ptilo_notifications_bridge_test.dart`。
- 未进行真实 Telegram 登录与登录后视觉验证，保持 Needs Verification。

## Out of Scope

- 不运行或更新无关迁移账本，不标记 `screen.ptilo.telegram` 为 `VERIFIED`。
- 未使用真实私人账号执行授权、频道读取或登录后实机截图；该运行时证据保持 Needs Verification。
