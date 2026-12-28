---
id: NSH-30
title: '[多站点适配] BooruFlow UI 适配与 Flutter 基准截图验收'
status: In Progress
assignee:
  - '@group-booruflow'
created_date: '2026-12-27T14:35:00Z'
labels:
  - multi-site
  - site-booruflow
  - baseline
  - screenshots
  - parity
milestone: m-1
dependencies:
  - NSH-13
  - NSH-14
references:
  - nsh/migration/screenshots/flutter_latest/booruflow/
  - nsh/migration/screenshots/group_booruflow/
  - nsh/migration/handoffs/20261228-0007_group-booruflow-to-coordinator_nsh30-ui-diff-inventory.md
  - vendor/ptilo/flutter/lib/shell/ptilo_site_archetype.dart
  - vendor/ptilo/flutter/lib/shell/ptilo_direct_site_catalog.dart
  - vendor/ptilo/flutter/lib/shell/ptilo_site_logo.dart
  - vendor/ptilo/flutter/lib/features/search/ptilo_search_scope_controls.dart
  - vendor/ptilo/flutter/lib/features/dialogs/ptilo_dock_customization_dialog.dart
priority: medium
ordinal: 30000
workflow_history:
  - at: '2026-12-27T14:35:00Z'
    status: To Do
  - at: '2026-12-28T00:35:00Z'
    status: In Progress
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
父任务：`NSH-14`（多站点适配总追踪）。

站点信息（来源于代码库 `ptilo_site_archetype.dart` / `ptilo_external_engine_resolver.dart` 及 `~/.freya/projects/ptilo/database/ptilo_rust.db` `__workspaces__`）：
- **规范站点键**：`booruflow`
- **原型分类**：`custom_multi`（`instanceId: all_prisma`，`archetypeBadge: 多源`）
- **引擎映射**：`multi`
- **说明**：自定义多源聚合空间（`all_prisma` 跨源搜索与发现流）

### R28 隔离适配进展（2026-12-28）
- 已在严格隔离写域 `nsh/migration/screenshots/group_booruflow/` 完成基于 `nsh-m3@0.3.3` 的独立 Harness：
  - `nsh.json`（锁定 `"nsh-m3": "0.3.3"`）、`tsconfig.json`、`App.tsx`
  - `booruflow_preset.ts`（`BOORUFLOW_SITE_PRESET`、`BOORUFLOW_ENABLED_SOURCES`、`BOORUFLOW_MOBILE_DOCK_TABS`、`BOORUFLOW_DESKTOP_RAIL_TABS`、`BOORUFLOW_RATING_FILTERS`、`ratingBadgeMeta`、`clampAspectRatio`、`dedupeWorksByMd5`、`BOORUFLOW_FANOUT_STATS`）
  - `BooruFlowRealParity.tsx`（复用 `nsh-m3` `Badge` / `Button` / `ButtonGroup` / `Card` / `Chip` / `Divider` / `IconButton` / `NavigationBar` / `NavigationRail` / `Toolbar` + `VenireExpressiveThemeProvider` 支持 `Sage 暗/亮` 与 `Energy 暗/亮` 四模式切换）
  - `BooruFlowRealParity.test.tsx`（覆盖桌面 `960×604 @2x` 与移动 `293×604 @2x` 双尺寸、Sage/Energy 暗亮 4 主题、跨源 Dock 断言、跨源作用域切换、条件 `MD5 去重` 开关、评级/标签筛选、空态重置、错误态重试）
- 静态卫生门禁全部清零：`hex_count=0`、`numberOfLines_count=0`、`svg_count=0`、`accessibilityLabel=56`。
- `nsh check --offline`（`exit 0`，0 TS error）与 `nsh build --offline`（`exit 0`，`54.5 KB js, 168.4 KB bytecode, 4 assets`）已通过。
- `nsh test --offline --target macos --headless` 已在 `glow-air` 后台启动（与 `group_yandere` 共享 `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target` 编译 macOS headless dev host）。
- 真实 Flutter 基线 `nsh/migration/screenshots/flutter_latest/booruflow/` 仍不存在，故 **AC #1 / AC #4 如实保持 `BLOCKED`，AC #3 保持 `PARTIAL`**，不伪造 `VERIFIED`。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 采集 `BooruFlow` 真实 App 桌面端（1920×1209）与移动端（585×1209）基准截图，落盘至 `nsh/migration/screenshots/flutter_latest/booruflow/{desktop,mobile}/`（**BLOCKED**：当前目录不存在）
- [x] #2 盘点 `BooruFlow` 相对 Pixiv 主站及同原型站点的 UI 差异（顶栏/侧栏导航项、搜索筛选、卡片元信息、详情页字段、站点专属设置项与 Dock 定制）— 详见 `20261228-0007_group-booruflow-to-coordinator_nsh30-ui-diff-inventory.md`
- [ ] #3 按 `NSH-13` 对齐后的 `~/.freya/` 默认设置完成 NSH 侧 UI 适配（复用 `@venire/ui` 原子组件，避免单站点硬编码污染公共组件）— **PARTIAL**：隔离 harness 已用 `nsh-m3@0.3.3` 完成，待 headless 截图落盘及共享入口接入
- [ ] #4 完成 4-Panel 对比且 `Match(<=12px) >= 95%`（有独立动画则补齐 Keyframe Filmstrip），写回 handoff 至 `nsh/migration/handoffs/`（**BLOCKED**：缺 `flutter_latest/booruflow/` 真实 Flutter 基线）
<!-- AC:END -->

## nsh-m3 设计系统基线（2026-12-28）

- 按 [`backlog/decisions/nsh-m3-vanilla-design-system.md`](../decisions/nsh-m3-vanilla-design-system.md) 使用已锁定的 `nsh-m3 0.3.3`。Flutter 组件、主题、状态与 AST 对照见 [`nsh-m3-flutter-design-system-ast-mapping.md`](../../nsh/migration/handoffs/nsh-m3-flutter-design-system-ast-mapping.md)。
- 不新增或平行手搓通用 M3 组件。保留当前实现及测试证据，迁移时优先复用库组件，只保留必要的 Venire token、未覆盖状态和领域行为适配。
- API 差异、真实 Flutter 对照和页面接入未完成前继续标记 PARTIAL，不以 harness 截图单独宣称验收完成。
