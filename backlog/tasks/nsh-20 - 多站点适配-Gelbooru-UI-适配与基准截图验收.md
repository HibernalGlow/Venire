---
id: NSH-20
title: '[多站点适配] Gelbooru UI 适配与 Flutter 基准截图验收'
status: In Progress
assignee:
  - '@group-gelbooru'
created_date: '2026-12-27T14:35:00Z'
labels:
  - multi-site
  - site-gelbooru
  - baseline
  - screenshots
  - parity
milestone: m-1
dependencies:
  - NSH-13
  - NSH-14
references:
  - nsh/migration/screenshots/flutter_latest/gelbooru/
  - nsh/migration/screenshots/group_gelbooru/
  - vendor/ptilo/flutter/lib/shell/ptilo_site_archetype.dart
  - vendor/ptilo/flutter/lib/shell/ptilo_direct_site_catalog.dart
  - vendor/ptilo/flutter/lib/workspace/ptilo_qjs_gelbooru.dart
  - vendor/ptilo/flutter/lib/site_icons/gelbooru.png
priority: high
ordinal: 20000
workflow_history:
  - at: '2026-12-27T14:35:00Z'
    status: To Do
  - at: '2026-12-28T10:16:00Z'
    status: In Progress
  - at: '2026-12-28T16:32:00Z'
    status: In Progress
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
父任务：`NSH-14`（多站点适配总追踪）。

站点信息（来源于代码库 `ptilo_site_archetype.dart` / `ptilo_external_engine_resolver.dart` 及 `~/.freya/projects/ptilo/database/ptilo_rust.db` `__workspaces__`）：
- **规范站点键**：`gelbooru`
- **原型分类**：`booru`
- **引擎映射**：`gelbooru`
- **说明**：Booru / Gelbooru DAPI 原型（全量标签帖子流）

当前状态（`V28-BIG-NSH20-GELBOORU-R27` / `PARTIAL`）：
- 已完成 Flutter/Dart 真源 UI 差异盘点与独立 NSH harness（`nsh/migration/screenshots/group_gelbooru/`）；
- **R17 基线记录**：已通过 `zeron` MCP 跑通 `nsh check --offline`（`0`）与 `nsh build --offline`（`0`，`72.3 KB js, 196.9 KB bytecode, 4 assets, 33ms`），并用同原型 `safebooru` 基线产出**诊断四联图**（桌面 `MAE=29.03, Match(<=12)=54.4%`、移动 `MAE=41.93, Match(<=12)=46.6%`）；
- **R27 全量升级（`nsh-m3@0.3.3` + 零硬编码）**：
  - 新增 `gelbooru_contract.ts`（217 行）：`GELBOORU_SITE_PRESET`（单一 Dart 种子 `#0E7490`）、`GELBOORU_PAGE_SIZE = 42`、`normalizeGelbooruRating`（`safe`→`general`）、语义 `ColorRole` 评级徽标映射、详情链接构造（`buildGelbooruPostUrl`）、过滤与分页（`filterGelbooruItems` / `paginateGelbooruItems`）、响应式网格计算（`computeGelbooruGridMetrics`）；
  - 新增 `GelbooruComponents.tsx`（381 行）：复用 `nsh-m3@0.3.3`（`SearchBar`、`Chip`、`Card`、`Badge`、`Button`）实现 `GelbooruSearchAndRatingBar`、`GelbooruGalleryCard`（含 G/S/Q/E 评级角标、排名角标、瀑布流/信息流切换）、`GelbooruPaginationBar`、`GelbooruEmptyState`（`Nobody here but us chickens!`）、`GelbooruErrorState` 与 1:1 `_gSiteGelbooru` 动态色 `GelbooruGlyphMark`；
  - 升级 `GelbooruRealParity.tsx`（475 行）：采用 `ThemeProvider render={(scheme) => ...}` 驱动全部颜色，复用 `NavigationRail`、`NavigationBar`、`ButtonGroup variant="connected"`（3 Tab：`最新 / 最高分 / 随机`）、`Divider` 与 `Scroll`；
  - 扩充 `GelbooruRealParity.test.tsx`（151 行）：覆盖 preset/评级/分页契约单测及桌面/移动暗亮双尺寸、布局切换、Explicit 空态恢复、错误态重试与分页边界测试；
  - **静态审计与类型校验实测**：UI 组件硬编码 hex = `0`、`numberOfLines` = `0`、内联 `<svg>` = `0`（仅 `gelbooru_contract.ts` 保留 Dart 真源 `0xFF0E7490` 单一种子色 `#0E7490`）；`accessibilityLabel` 分布于契约/组件/页面合计 `50` 处；修复 `ScrollProps` 不存在 `showsHorizontalScrollIndicator` 属性后，`tsc --noEmit -p nsh/migration/screenshots/group_gelbooru/tsconfig.json` → **`TSC_EXIT=0`**。
- 因 `nsh/migration/screenshots/flutter_latest/gelbooru/{desktop,mobile}/` 尚无真实 Gelbooru Flutter 基线，且本轮受限未重跑 `nsh` headless 截图（`/Users/glow/.local/bin/nsh` 返回 `Operation not permitted`），保持 `In Progress`，不虚标 `VERIFIED`。
- 交接报告：
  - `nsh/migration/handoffs/20261228-1016_group-gelbooru-to-coordinator_nsh20-r1-harness-and-baseline-blocker.md`
  - `nsh/migration/handoffs/20261228-1528_group-gelbooru-to-coordinator_v28-nsh20-gelbooru-r17.md`
  - `nsh/migration/handoffs/20261228-1632_group-gelbooru-to-coordinator_v28-big-nsh20-gelbooru-r27.md`
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 采集 `Gelbooru` 真实 App 桌面端（1920×1209）与移动端（585×1209）基准截图，落盘至 `nsh/migration/screenshots/flutter_latest/gelbooru/{desktop,mobile}/`
- [x] #2 盘点 `Gelbooru` 相对 Pixiv 主站及同原型站点的 UI 差异（顶栏/侧栏导航项、搜索筛选、卡片元信息、详情页字段、站点专属设置项与 Dock 定制）
- [ ] #3 按 `NSH-13` 对齐后的 `~/.freya/` 默认设置完成 NSH 侧 UI 适配（复用 `nsh-m3@0.3.3` 与 `@venire/ui`，避免单站点硬编码污染公共组件）（**PARTIAL**：R27 隔离 harness 已完成升级并通过 `tsc --noEmit`，待重跑 `nsh` headless 截图及共享热点合入）
- [ ] #4 完成 4-Panel 对比且 `Match(<=12px) >= 95%`（有独立动画则补齐 Keyframe Filmstrip），写回 handoff 至 `nsh/migration/handoffs/`
<!-- AC:END -->

## nsh-m3 设计系统基线（2026-12-28）

- 按 [`backlog/decisions/nsh-m3-vanilla-design-system.md`](../decisions/nsh-m3-vanilla-design-system.md) 使用已锁定的 `nsh-m3 0.3.3`。Flutter 组件、主题、状态与 AST 对照见 [`nsh-m3-flutter-design-system-ast-mapping.md`](../../nsh/migration/handoffs/nsh-m3-flutter-design-system-ast-mapping.md)。
- 不新增或平行手搓通用 M3 组件。保留当前实现及测试证据，迁移时优先复用库组件，只保留必要的 Venire token、未覆盖状态和领域行为适配。
- API 差异、真实 Flutter 对照和页面接入未完成前继续标记 PARTIAL，不以 harness 截图单独宣称验收完成。
