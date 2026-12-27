---
id: NSH-33
title: '[重复归档][P0][基础组件] Connected Group 分组组件复刻与首/中/末/单项状态验收'
status: Done
assignee:
  - '@unassigned'
created_date: '2026-12-28T01:25:00Z'
labels:
  - p0
  - foundation
  - connected-group
  - component
milestone: m-1
dependencies: []
references:
  - flutter/packages/venire_design_system/lib/src/ui/venire_connected_button_group.dart
  - flutter/packages/venire_design_system/lib/src/ui/venire_connected_button_models.dart
  - vendor/ptilo/flutter/lib/features/settings/ptilo_settings_sections.dart
  - vendor/rossi/lib/workspace/mobile/mobile_workspace_motion.dart
  - nsh/packages/venire-ui/src/components/chrome/VenireSegmentedBar.tsx
  - nsh/workbench/src/freyaSharedStore.ts
priority: high
ordinal: 33000
workflow_history:
  - at: '2026-12-28T01:25:00Z'
    status: To Do
  - at: '2026-12-28T01:39:00Z'
    status: Done
---

## Duplicate-card resolution

已由总控作为重复卡归档，不代表实现完成。唯一活动卡为 `backlog/tasks/nsh-33 - P0-基础组件-Connected-Group-分组组件复刻与状态验收.md`。本文件保留原始计划与验收内容，供历史追溯。

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
用户 P0 优先级第 ② 项：搭建可复用的 Connected Group 分组组件并接入真实页面。

Flutter 真源：`ConnectedButtonGroup`（`flutter/packages/venire_design_system/lib/src/ui/venire_connected_button_group.dart` + `venire_connected_button_models.dart`）、`PtiloConnectedPillGroup`（`vendor/ptilo/flutter/lib/features/settings/ptilo_settings_sections.dart`）与 `MobileConnectedPillTabs`（`vendor/rossi/lib/workspace/mobile/mobile_workspace_motion.dart`）。NSH 现有 `VenireSegmentedBar.tsx` 仅为近似片段，缺少统一的首/中/末/单项圆角、分隔线与选中/禁用语义。

本卡独立于站点适配；仅写自有组件目录与独立截图目录，不改 `nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、既有 `.gen.tsx` 或生成器，不提交。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 核对 Flutter `ConnectedButtonGroup` / `PtiloConnectedPillGroup` / `MobileConnectedPillTabs` 的首/中/末/单项圆角、分隔线、选中、禁用、紧凑态语义并记录源码行号
- [ ] #2 在 `nsh/packages/venire-ui/src/components/chrome/` 新增可复用 `ConnectedButtonGroup` 组件（独立文件，不修改共享出口），覆盖 4 种边界位置与状态组合
- [ ] #3 编写离线无头测试覆盖首/中/末/单项 4 态、选中切换、禁用与分隔线，执行 `nsh check --offline`、`nsh build --offline`、`nsh test --offline --target macos` 并回报退出码
- [ ] #4 在独立 harness 目录采集桌面 `1920×1209` 与移动 `585×1209` 真实截图，用 `nsh/migration/tools/compare_parity.py` 生成四联图并记录 MAE / Match(<=12)；接入至少一处真实页面（设置段或工具栏），写回 handoff 至 `nsh/migration/handoffs/`
<!-- AC:END -->
