---
id: NSH-34
title: '[P0][基础组件] 顶部自定义区域配置、编辑与真实渲染复刻'
status: To Do
assignee:
  - '@unassigned'
created_date: '2026-12-28T01:25:00Z'
labels:
  - p0
  - foundation
  - topbar
  - customization
milestone: m-1
dependencies:
  - NSH-32
references:
  - vendor/ptilo/flutter/lib/shell/ptilo_top_bar_customizer.dart
  - vendor/ptilo/flutter/lib/shell/ptilo_virtual_top_bar_settings_page.dart
  - vendor/ptilo/flutter/lib/shell/ptilo_top_bar_config.dart
  - vendor/ptilo/flutter/lib/shell/ptilo_top_bar_host.dart
  - nsh/packages/site-shell/src/shell/ptilo_top_bar_customizer.gen.tsx
  - nsh/packages/venire-ui/src/components/chrome/PtiloTopBar.tsx
  - nsh/workbench/src/freyaSharedStore.ts
priority: high
ordinal: 34000
workflow_history:
  - at: '2026-12-28T01:25:00Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
用户 P0 优先级第 ③ 项：按原版配置、编辑与真实渲染复刻顶部自定义区域。

Flutter 真源：`vendor/ptilo/flutter/lib/shell/ptilo_top_bar_customizer.dart`、`ptilo_virtual_top_bar_settings_page.dart`、`ptilo_top_bar_config.dart` 与 `ptilo_top_bar_host.dart`。NSH 已有 `nsh/packages/site-shell/src/shell/ptilo_top_bar_customizer.gen.tsx`（271 行结构桩，尚无真实编辑/渲染）及 `freyaSharedStore.resolveTopBarConfigForPage`（单一真源读取 `navigation.topBarCustomization`）。

要求编辑面板按原版配置（全局/按页、`visible`/`hidden`/`overflow` 放置、`shaped` 标志）修改后经 `settings.set('navigation.topBarCustomization', ...)` 写回原版 Rust 后端，并即时驱动 `PtiloTopBar` 重渲染；不自建第二套配置存储。

本卡独立于站点适配；仅写自有 shell/chrome 目录与独立截图目录，不改 `nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、既有 `.gen.tsx` 或生成器，不提交。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 核对 Flutter `ptilo_top_bar_customizer.dart` / `ptilo_top_bar_config.dart` 的全局与按页配置结构、编辑器选项和 `visible/hidden/overflow` / `shaped` 渲染规则
- [ ] #2 实现顶部自定义编辑面板（独立适配器，不修改公共出口），支持按页/全局切换与条目放置变更
- [ ] #3 编辑后经 `settings.set('navigation.topBarCustomization', ...)` 写回，并在真实页面即时驱动 `PtiloTopBar` 重渲染；验证重启后恢复（不新建第二套配置存储）
- [ ] #4 离线无头测试 + 独立 harness 桌面 `1920×1209` / 移动 `585×1209` 截图与四联图，回报命令、退出码、MAE / Match(<=12) 并写回 handoff 至 `nsh/migration/handoffs/`
<!-- AC:END -->
