---
id: NSH-110
title: 'Crux 书架工作台域：文件夹管理、历史洞察、便携导入导出与上下文菜单引擎'
status: Done
assignee: []
created_date: '2026-12-31T10:25:00Z'
labels:
  - nsh
  - rossi
  - crux
  - rust
  - bookshelf
  - p1
milestone: m-2
dependencies:
  - NSH-108
  - NSH-109
references:
  - vendor/rossi/lib/page/bookshelf/service/comic_folder_service.dart
  - vendor/rossi/lib/page/bookshelf/service/comic_link_service.dart
  - vendor/rossi/lib/page/bookshelf/service/folder_cover_service.dart
  - vendor/rossi/lib/workspace/model/history_insights.dart
  - vendor/rossi/lib/workspace/model/shelf_library_query.dart
  - vendor/rossi/lib/workspace/model/bookmark_library_portable.dart
  - vendor/rossi/lib/workspace/model/history_library_portable.dart
  - vendor/rossi/lib/page/bookshelf/method/import_comic.dart
  - vendor/rossi/lib/page/comic_info/method/export_comic.dart
  - vendor/rossi/lib/page/comic_edit/method/comic_edit_service.dart
  - vendor/rossi/lib/model/context_menu/context_menu_resolver.dart
priority: high
ordinal: 110000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
将 Rossi 书架、工作台聚合分析、本地漫画导入导出、元数据编辑与上下文菜单解析引擎全部下沉为 Crux 领域状态机，NSH 仅渲染菜单计划、热力图桶与书架投影。

### 待下沉的 Dart 模块清单
1. **书架文件夹与关联完整服务**（`comic_folder_service.dart`、`comic_link_service.dart`、`folder_cover_service.dart`）：文件夹创建/重命名/排序/删除、`ComicLink` 事务维护、文件夹多图封面解析（收口 `rossi_shelf.rs` 临时逻辑）。
2. **书签/历史查询与时间线分组**（`shelf_library_query.dart`、`shelf_timeline.dart`）：统一繁简归一化搜索、本地源判据（`isLocalComicSource`）与时间线分组排序。
3. **阅读历史洞察纯聚合**（`history_insights.dart`、`heatmap_buckets.dart`、`history_week_heatline.dart`、`history_insight_activity.dart`）：热力图分桶、周活跃热力线与来源分布汇总。
4. **便携 JSON 导入导出**（`bookmark_library_portable.dart`、`history_library_portable.dart`）：可读 JSON 导出与逐条校验按 `uniqueKey` 合并导入（输出明确跳过原因，不动其他表）。
5. **本地漫画扫描/导入、导出与元数据编辑**（`import_comic.dart`、`local_comic_import.dart`、`local_comic_scanner.dart`、`export_comic.dart`、`comic_edit_service.dart`、`comic_edit_document.dart`）。
6. **上下文菜单渲染计划解析器**（`context_menu_resolver.dart`、`workspace/model/*_menu_definition.dart`）：根据菜单定义 + 用户偏好输出顶部图标条 / 列表 / 折叠「更多」/ 底部固定的确定性渲染计划及坏配置兜底。

### Crux 边界设计
- **Event**：`RossiShelfEvent`（文件夹 CRUD、关联变更、查询/排序条件切换、便携导入导出、本地导入/导出任务触发、漫画元数据保存、菜单偏好更新）。
- **Model / ViewModel**：输出分页书架视图、洞察统计卡片数据、导入导出校验报告、以及已解析好的 `ContextMenuRenderPlan`。
- **Effect**：SQLite 事务与磁盘扫描/打包走 `HostOperation`；文件选择器路径回传走 `ShellBridgeOperation`。
- **NSH 绘制层**：直接按 `ContextMenuRenderPlan` 渲染菜单项，按洞察数据绘制热力图卡片，零聚合与排序逻辑。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 文件夹/关联状态、历史洞察聚合、书架查询、便携导入导出、上下文菜单解析器均在 `core/venire_state_core/src/domain/rossi_shelf.rs` 落地并通过 Rust 单测。
- [x] #2 本地漫画导入、导出与元数据编辑已建模为 `RossiShelfEvent` 并路由至 `HostOperation::{RunRossiLocalImport,RunRossiComicExport,PersistRossiComicMetadata,PersistRossiFolderOp,PersistRossiFolderLink}`。
- [x] #3 `venire-state-nshm` 已通过 `StateFacade::rossi_query`（`resolve_context_menu`/`history_insights`/`portable_export`/`portable_import`）与 `RossiShelfView` 提供确定性渲染计划。
<!-- AC:END -->
