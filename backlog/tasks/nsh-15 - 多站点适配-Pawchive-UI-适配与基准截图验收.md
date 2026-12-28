---
id: NSH-15
title: '[多站点适配] Pawchive UI 适配与 Flutter 基准截图验收'
status: In Progress
assignee:
  - '@multi-site'
created_date: '2026-12-27T14:35:00Z'
labels:
  - multi-site
  - site-pawchive
  - baseline
  - screenshots
  - parity
milestone: m-1
dependencies:
  - NSH-13
  - NSH-14
references:
  - nsh/migration/screenshots/flutter_latest/pawchive/
  - nsh/migration/docs/sites/pawchive_ui_audit.md
  - vendor/ptilo/flutter/lib/shell/ptilo_site_archetype.dart
  - vendor/ptilo/flutter/lib/shell/ptilo_direct_site_catalog.dart
  - vendor/ptilo/flutter/lib/site_icons/pawchive.png
priority: high
ordinal: 15000
workflow_history:
  - at: '2026-12-27T14:35:00Z'
    status: To Do
  - at: '2026-12-27T14:58:00Z'
    status: In Progress
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
父任务：`NSH-14`（多站点适配总追踪）。

站点信息（来源于代码库 `ptilo_site_archetype.dart` / `ptilo_external_engine_resolver.dart` 及 `~/.freya/projects/ptilo/database/ptilo_rust.db` `__workspaces__`）：
- **规范站点键**：`pawchive`
- **原型分类**：`creator_archive`
- **引擎映射**：`pawchive`
- **说明**：创作者归档原型（关注创作者 / 搜索 / Fanbox & Patreon 投稿流）

当前状态：已完成 AC #2（源码与 `~/.freya/` 差异盘点）；尚待采集独立桌面端/移动端真实 App 基准截图、NSH UI 适配与 4-Panel 像素对比。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 采集 `Pawchive` 真实 App 桌面端（1920×1209）与移动端（585×1209）基准截图，落盘至 `nsh/migration/screenshots/flutter_latest/pawchive/{desktop,mobile}/`
- [x] #2 盘点 `Pawchive` 相对 Pixiv 主站及同原型站点的 UI 差异（顶栏/侧栏导航项、搜索筛选、卡片元信息、详情页字段、站点专属设置项与 Dock 定制）— 见 `nsh/migration/docs/sites/pawchive_ui_audit.md`
- [ ] #3 按 `NSH-13` 对齐后的 `~/.freya/` 默认设置完成 NSH 侧 UI 适配（复用 `@venire/ui` 原子组件，避免单站点硬编码污染公共组件）
- [ ] #4 完成 4-Panel 对比且 `Match(<=12px) >= 95%`（有独立动画则补齐 Keyframe Filmstrip），写回 handoff 至 `nsh/migration/handoffs/`
<!-- AC:END -->

## nsh-m3 设计系统基线（2026-12-28）

- 按 [`backlog/decisions/nsh-m3-vanilla-design-system.md`](../decisions/nsh-m3-vanilla-design-system.md) 使用已锁定的 `nsh-m3 0.3.3`。Flutter 组件、主题、状态与 AST 对照见 [`nsh-m3-flutter-design-system-ast-mapping.md`](../../nsh/migration/handoffs/nsh-m3-flutter-design-system-ast-mapping.md)。
- 不新增或平行手搓通用 M3 组件。保留当前实现及测试证据，迁移时优先复用库组件，只保留必要的 Venire token、未覆盖状态和领域行为适配。
- API 差异、真实 Flutter 对照和页面接入未完成前继续标记 PARTIAL，不以 harness 截图单独宣称验收完成。

## R26 推进记录（2026-12-28）

- 新增独立 `nsh-m3@0.3.3` 验证套件 `nsh/migration/screenshots/group_pawchive/`（`nsh.json` / `nsh.lock` / `tsconfig.json` / `App.tsx` / `PawchiveM3SiteHome.tsx` / `PawchiveM3Parity.test.tsx` / `assets/`），对齐同原型 `group_kemono`。
- 完整复用 `nsh-m3@0.3.3`：`ThemeProvider`、`NavigationRail`/`NavigationRailItem`、`NavigationBar`/`NavigationBarItem`、`AppBar`、`Badge`、`Button`、`ButtonGroup`/`ButtonGroupItem`、`Card`、`Chip`、`Divider`；覆盖动态流、关注创作者视图、来源平台筛选（`all / fanbox / patreon / fantia / gumroad`）、账户同步/导入快捷卡、空态与错误态重试。
- 静态清零审计通过：`0` 硬编码 hex、`0` `numberOfLines`、`0` 内联 `<svg>`，补齐全量 `accessibilityLabel` 与动态语义主题 token（`VENIRE_EXPRESSIVE_SURFACES` + `VENIRE_CALM_SEEDS`）。
- 5 个 `*.gen.tsx` 仍为 `bulk_emit.py` 自动生成桩，保留未直接修改（由独立适配器承载）。
- 交接单：`nsh/migration/handoffs/20261228-0030_group-pawchive-to-coordinator_v28-big-nsh15-pawchive-r26.md`。
