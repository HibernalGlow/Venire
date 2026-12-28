---
id: NSH-24
title: '[多站点适配] Safebooru UI 适配与 Flutter 基准截图验收'
status: To Do
assignee:
  - '@unassigned'
created_date: '2026-12-27T14:35:00Z'
labels:
  - multi-site
  - site-safebooru
  - baseline
  - screenshots
  - parity
milestone: m-1
dependencies:
  - NSH-13
  - NSH-14
references:
  - nsh/migration/screenshots/flutter_latest/safebooru/
  - vendor/ptilo/flutter/lib/shell/ptilo_site_archetype.dart
  - vendor/ptilo/flutter/lib/shell/ptilo_direct_site_catalog.dart
  - vendor/ptilo/flutter/lib/site_icons/safebooru.png
priority: medium
ordinal: 24000
workflow_history:
  - at: '2026-12-27T14:35:00Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
父任务：`NSH-14`（多站点适配总追踪）。

站点信息（来源于代码库 `ptilo_site_archetype.dart` / `ptilo_external_engine_resolver.dart` 及 `~/.freya/projects/ptilo/database/ptilo_rust.db` `__workspaces__`）：
- **规范站点键**：`safebooru`
- **原型分类**：`booru`
- **引擎映射**：`gelbooru`
- **说明**：Booru / Gelbooru 引擎原型（全年龄标签流）

当前状态：尚无独立桌面端/移动端真实 App 基准截图，也尚未进行 NSH UI 适配与 4-Panel 像素对比。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 采集 `Safebooru` 真实 App 桌面端（1920×1209）与移动端（585×1209）基准截图，落盘至 `nsh/migration/screenshots/flutter_latest/safebooru/{desktop,mobile}/`
- [ ] #2 盘点 `Safebooru` 相对 Pixiv 主站及同原型站点的 UI 差异（顶栏/侧栏导航项、搜索筛选、卡片元信息、详情页字段、站点专属设置项与 Dock 定制）
- [ ] #3 按 `NSH-13` 对齐后的 `~/.freya/` 默认设置完成 NSH 侧 UI 适配（复用 `@venire/ui` 原子组件，避免单站点硬编码污染公共组件）
- [ ] #4 完成 4-Panel 对比且 `Match(<=12px) >= 95%`（有独立动画则补齐 Keyframe Filmstrip），写回 handoff 至 `nsh/migration/handoffs/`
<!-- AC:END -->

## nsh-m3 设计系统基线（2026-12-28）

- 按 [`backlog/decisions/nsh-m3-vanilla-design-system.md`](../decisions/nsh-m3-vanilla-design-system.md) 使用已锁定的 `nsh-m3 0.3.3`。Flutter 组件、主题、状态与 AST 对照见 [`nsh-m3-flutter-design-system-ast-mapping.md`](../../nsh/migration/handoffs/nsh-m3-flutter-design-system-ast-mapping.md)。
- 不新增或平行手搓通用 M3 组件。保留当前实现及测试证据，迁移时优先复用库组件，只保留必要的 Venire token、未覆盖状态和领域行为适配。
- API 差异、真实 Flutter 对照和页面接入未完成前继续标记 PARTIAL，不以 harness 截图单独宣称验收完成。

## V28-BIG-NSH24-SAFEBOORU-R28 全闭环 `nsh-m3@0.3.3` 升级与双尺寸三主题测试（2026-12-28）

- 见 handoff `20261228-0040_group-safebooru-to-coordinator_v28-big-nsh24-safebooru-r28.md`。
- **新建独立 `group_safebooru/` 全闭环套件**（对齐 R27 `group_gelbooru/` 架构，复用 `nsh-m3@0.3.3`）：
  - `safebooru_contract.ts`（210 行）：`SAFEBOORU_SITE_PRESET`（`canonicalKey: "safebooru"`, `providerId: "gelbooru"`, `defaultMaxRating: "GENERAL"`, 单一种子色 `#4F9D69`）、`SAFEBOORU_PAGE_SIZE = 40`、`normalizeSafebooruRating`（强制 `general`）、`resolveSafebooruRatingBadge`（语义 `ColorRole`）、`buildSafebooruPostUrl`、`filterSafebooruItems`、`paginateSafebooruItems`、`resolveSafebooruThemeConfig`（`dark` / `light` / `energy`）、`computeSafebooruGridMetrics`。
  - `SafebooruComponents.tsx`（384 行）：`SafebooruGlyphMark`（1:1 移植 `ptilo_site_glyphs.dart:177-195` `_gSiteSafebooru` 柔和盾徽 + `S` 印记）、`SafebooruSearchAndFilterBar`（`SearchBar` + `Chip` 分类筛选）、`SafebooruGalleryCard`（`Card` + 语义 `Badge`）、`SafebooruPaginationBar`、`SafebooruEmptyState`、`SafebooruErrorState`。
  - `SafebooruRealParity.tsx`（500 行）：`ThemeProvider` 动态语义色（`dark` / `light` / `energy`）、`NavigationRail`、`NavigationBar`、`ButtonGroup variant="connected"`、`Divider`、`Scroll`、瀑布流/信息流切换。
  - `SafebooruRealParity.test.tsx`（167 行）：契约单测 + 桌面（`960×604`）/移动（`390×806`）× Dark/Light/Energy 全矩阵、布局切换、分页边界、空态恢复与错误态重试。
  - `nsh.json`（锁定 `nsh-m3: 0.3.3`）、`tsconfig.json` 及示例封面资源 `assets/*.png`。
- **验证与合规结果**：
  - `tsc --noEmit`（TypeScript 5.9.3，借用 `group_gelbooru/.nsh/tsconfig.json` 临时配置）：**`TSC_EXIT=0`**（零错误）。
  - 静态合规审计：`ALL_OK=True`，全部 4 个源码/测试文件 `balance=(0, 0, 0)`、`numberOfLines=0`、内联 `<svg>=0`、UI/Showcase/测试硬编码 hex `=0`（仅契约文件保留单一种子色 `#4F9D69`）、`accessibilityLabel` 共 **`54`** 处，单文件最大 `500` 行。
  - 未触碰 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`，未执行 `git commit`。
- **阻塞与后续**：沙箱无权调用 `/Users/glow/.local/bin/nsh`（`Operation not permitted`），本轮未重跑 `nsh check --offline` / `nsh test --offline --target macos --headless` 与 `compare_parity.py`，**AC #4 暂不标 `VERIFIED`**。
