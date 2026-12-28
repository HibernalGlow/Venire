---
id: NSH-26
title: '[多站点适配] Rule34 UI 适配与 Flutter 基准截图验收'
status: In Progress
assignee:
  - '@group-rule34'
created_date: '2026-12-27T14:35:00Z'
labels:
  - multi-site
  - site-rule34
  - baseline
  - screenshots
  - parity
milestone: m-1
dependencies:
  - NSH-13
  - NSH-14
references:
  - nsh/migration/screenshots/flutter_latest/rule34/
  - vendor/ptilo/flutter/lib/shell/ptilo_site_archetype.dart
  - vendor/ptilo/flutter/lib/shell/ptilo_direct_site_catalog.dart
  - vendor/ptilo/flutter/lib/site_icons/rule34.png
priority: medium
ordinal: 26000
workflow_history:
  - at: '2026-12-27T14:35:00Z'
    status: To Do
  - at: '2026-12-28T00:38:00Z'
    status: In Progress
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
父任务：`NSH-14`（多站点适配总追踪）。

站点信息（来源于代码库 `ptilo_site_archetype.dart` / `ptilo_external_engine_resolver.dart` 及 `~/.freya/projects/ptilo/database/ptilo_rust.db` `__workspaces__`）：
- **规范站点键**：`rule34`
- **原型分类**：`booru`
- **引擎映射**：`gelbooru`
- **说明**：Booru / Gelbooru 引擎原型

当前状态：尚无独立桌面端/移动端真实 App 基准截图，暂保持 `In Progress`（未达 95% 像素对比阈值，不虚标 `VERIFIED`）。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 采集 `Rule34` 真实 App 桌面端（1920×1209）与移动端（585×1209）基准截图，落盘至 `nsh/migration/screenshots/flutter_latest/rule34/{desktop,mobile}/`（目前目录均为空，0 PNG）
- [x] #2 盘点 `Rule34` 相对 Pixiv 主站及同原型站点的 UI 差异（`20261227-2359_group-rule34-to-coordinator_nsh26-ui-diff-inventory.md`）
- [x] #3 按 `NSH-13` 对齐后的 `~/.freya/` 默认设置完成 NSH 侧 UI 适配（R28：`PtiloSiteHomeView.tsx` + `Rule34RealParity.tsx` 已清零硬编码 hex、`numberOfLines`、内联 `<svg>`，接入 `nsh-m3@0.3.3`、`VenireExpressiveThemeProvider` 三主题、空态/错误态/分页与 `accessibilityLabel`）
- [ ] #4 完成 4-Panel 对比且 `Match(<=12px) >= 95%`（有独立动画则补齐 Keyframe Filmstrip），写回 handoff 至 `nsh/migration/handoffs/`
<!-- AC:END -->

## V28-BIG-NSH26-SITE-R28 进展（2026-12-28）

- **改动文件**：
  - `nsh/packages/venire-ui/src/components/sites/PtiloSiteHomeView.tsx`（`#FFFFFF` → `VENIRE_EXPRESSIVE_SURFACES.light.onPrimary`，补齐 6 处 `accessibilityLabel`，`hex=0, nol=0, svg=0`）。
  - `nsh/migration/screenshots/group_multisite_rule34_real/Rule34RealParity.tsx`（升级 `nsh-m3@0.3.3` + `VenireExpressiveThemeProvider`，`#AAE5A4` → `VENIRE_EXPRESSIVE_SURFACES.dark.primary`，补齐 Dark/Light/Energy 三主题、空态、错误态+重试、分页及 12 处 `accessibilityLabel`，`hex=0, nol=0, svg=0`）。
  - `nsh/migration/screenshots/group_multisite_rule34_real/Rule34RealParity.test.tsx`（覆盖桌面/移动双尺寸、2-Tab、语义标题、分页、空/错恢复及三主题断言）。
- **校验与阻塞**：`python3` 扫描与括号平衡退出码 `0`；`flutter_latest/rule34/{desktop,mobile}/` 仍为空（0 PNG）；当前沙箱 `PATH` 无 `nsh` 且 `group_multisite_rule34_real/nsh.json` 尚未锁定 `nsh-m3@0.3.3`。
- **Handoff**：`nsh/migration/handoffs/20261228-0038_group-rule34-to-coordinator_v28-big-nsh26-site-r28.md`。

## nsh-m3 设计系统基线（2026-12-28）

- 按 [`backlog/decisions/nsh-m3-vanilla-design-system.md`](../decisions/nsh-m3-vanilla-design-system.md) 使用已锁定的 `nsh-m3 0.3.3`。Flutter 组件、主题、状态与 AST 对照见 [`nsh-m3-flutter-design-system-ast-mapping.md`](../../nsh/migration/handoffs/nsh-m3-flutter-design-system-ast-mapping.md)。
- 不新增或平行手搓通用 M3 组件。保留当前实现及测试证据，迁移时优先复用库组件，只保留必要的 Venire token、未覆盖状态和领域行为适配。
- API 差异、真实 Flutter 对照和页面接入未完成前继续标记 PARTIAL，不以 harness 截图单独宣称验收完成。
