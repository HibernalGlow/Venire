---
id: NSH-25
title: '[多站点适配] Realbooru UI 适配与 Flutter 基准截图验收'
status: In Progress
assignee:
  - '@unassigned'
created_date: '2026-12-27T14:35:00Z'
labels:
  - multi-site
  - site-realbooru
  - baseline
  - screenshots
  - parity
milestone: m-1
dependencies:
  - NSH-13
  - NSH-14
references:
  - nsh/migration/screenshots/flutter_latest/realbooru/
  - vendor/ptilo/flutter/lib/shell/ptilo_site_archetype.dart
  - vendor/ptilo/flutter/lib/shell/ptilo_direct_site_catalog.dart
  - vendor/ptilo/flutter/lib/site_icons/realbooru.png
priority: low
ordinal: 25000
workflow_history:
  - at: '2026-12-27T14:35:00Z'
    status: To Do
  - at: '2026-12-28T00:48:00Z'
    status: In Progress
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
父任务：`NSH-14`（多站点适配总追踪）。

站点信息（来源于代码库 `ptilo_site_archetype.dart` / `ptilo_external_engine_resolver.dart` 及 `~/.freya/projects/ptilo/database/ptilo_rust.db` `__workspaces__`）：
- **规范站点键**：`realbooru`
- **原型分类**：`booru`
- **引擎映射**：`gelbooru`
- **说明**：Booru / Gelbooru 引擎原型

当前状态：尚无独立桌面端/移动端真实 App 基准截图，也尚未进行 NSH UI 适配与 4-Panel 像素对比。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 采集 `Realbooru` 真实 App 桌面端（1920×1209）与移动端（585×1209）基准截图，落盘至 `nsh/migration/screenshots/flutter_latest/realbooru/{desktop,mobile}/`
- [ ] #2 盘点 `Realbooru` 相对 Pixiv 主站及同原型站点的 UI 差异（顶栏/侧栏导航项、搜索筛选、卡片元信息、详情页字段、站点专属设置项与 Dock 定制）
- [ ] #3 按 `NSH-13` 对齐后的 `~/.freya/` 默认设置完成 NSH 侧 UI 适配（复用 `@venire/ui` 原子组件，避免单站点硬编码污染公共组件）
- [ ] #4 完成 4-Panel 对比且 `Match(<=12px) >= 95%`（有独立动画则补齐 Keyframe Filmstrip），写回 handoff 至 `nsh/migration/handoffs/`
<!-- AC:END -->

## nsh-m3 设计系统基线（2026-12-28）

- 按 [`backlog/decisions/nsh-m3-vanilla-design-system.md`](../decisions/nsh-m3-vanilla-design-system.md) 使用已锁定的 `nsh-m3 0.3.3`。Flutter 组件、主题、状态与 AST 对照见 [`nsh-m3-flutter-design-system-ast-mapping.md`](../../nsh/migration/handoffs/nsh-m3-flutter-design-system-ast-mapping.md)。
- 不新增或平行手搓通用 M3 组件。保留当前实现及测试证据，迁移时优先复用库组件，只保留必要的 Venire token、未覆盖状态和领域行为适配。
- API 差异、真实 Flutter 对照和页面接入未完成前继续标记 PARTIAL，不以 harness 截图单独宣称验收完成。

## V28-BIG-NSH25-SITE-R28 进展（2026-12-28）

- **状态**：`In Progress` / `PARTIAL`（`flutter_latest/realbooru/{desktop,mobile}/` 仍为 0 PNG，未虚标 `VERIFIED`/`Done`）。
- **共享组件与契约升级**：
  - `nsh/packages/venire-ui/src/components/sites/PtiloSiteGlyph.tsx`：1:1 补齐 Flutter `_gSiteRealbooru`（RB 双字母折线图标，`ptilo_site_glyphs.dart:240-264`）。
  - `nsh/packages/venire-ui/src/components/sites/PtiloSiteHomeView.tsx`：修复 `booruTitleMode === "HIDDEN"` 时仍通过 `semanticTitle || item.fallbackTitle` 泄露回退标题的缺陷；已全量消费 `nsh-m3@0.3.3`（`Button`, `ButtonGroup`, `ButtonGroupItem`, `Card`, `Chip`）与动态语义色 token。
  - `nsh/packages/venire-ui/src/components/sites/site_archetype_config.ts`：新增 `REALBOORU_SITE_PRESET`（`accentRole: "primary"`，零硬编码 hex），并恢复并发覆写丢失的 `SITE_RATING_FILTER_OPTIONS` / `SiteRatingFilter` / `accentRole` 导出。
- **独立 Harness 与测试扩充（`nsh/migration/screenshots/group_multisite_realbooru_real/`）**：
  - `nsh.json` 锁定 `"nsh-m3": "0.3.3"`，补齐 `nsh.lock` 与 `tsconfig.json`。
  - `RealbooruRealParity.tsx` 复用 `REALBOORU_SITE_PRESET` 与 `PtiloSiteHomeView`，清零硬编码 `#2B6CB0`，补齐全部 `accessibilityLabel`、Dark/Light/Energy 三主题、Desktop/Mobile 双尺寸、空态/错误态/重试恢复、分页与 `HIDDEN` 标题模式切换。
  - `RealbooruRealParity.test.tsx` 扩充覆盖双尺寸、固定 2-Tab（`最新`/`最高分`）、无 `日榜`/`周榜`/`月榜`/`随机`/`日期`、语义标题、评级筛选空态恢复、错误态重试恢复、分页边界、Dark/Light/Energy 三主题及 `HIDDEN` 防泄露断言。
- **命令校验**：
  - Zeron CLI（`glow-air`）`nsh check --offline`（`group_multisite_realbooru_real`）→ **`exit 0`**（`durationMs: 294`，`✓ No type errors in .`）。
  - Zeron CLI（`glow-air`）`nsh test --offline --target macos RealbooruRealParity.test.tsx` → 超时（`45018 ms`，`exitCode: null`，等待并发进程占用 `/Users/glow/.nsh/builds/a0fe2a7e5c007498/.describe.lock`）。
- **Handoff**：`nsh/migration/handoffs/20261228-1650_group-realbooru-to-coordinator_v28-big-nsh25-site-r28.md`。
