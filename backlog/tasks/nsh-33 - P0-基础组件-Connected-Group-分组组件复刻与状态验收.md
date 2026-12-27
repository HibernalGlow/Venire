---
id: NSH-33
title: '[P0][基础组件] Connected Group 分组组件复刻与首/中/末/单项状态验收'
status: In Progress
assignee: []
created_date: '2026-12-28T01:25:00Z'
labels:
  - p0
  - foundation
  - connected-group
  - component
  - design-system
milestone: m-1
priority: high
ordinal: 33000
dependencies: []
references:
  - flutter/packages/venire_design_system/lib/src/ui/venire_connected_button_group.dart
  - flutter/packages/venire_design_system/lib/src/ui/venire_connected_button_models.dart
  - vendor/ptilo/flutter/lib/features/settings/ptilo_settings_sections.dart
  - vendor/rossi/lib/workspace/mobile/mobile_workspace_motion.dart
  - nsh/packages/venire-ui/src/components/chrome/VenireSegmentedBar.tsx
  - nsh/workbench/src/freyaSharedStore.ts
workflow_history:
  - at: '2026-12-28T01:25:00Z'
    status: To Do
  - at: '2026-12-28T01:30:00Z'
    status: In Progress
---

## Description

实现可复用 NSH Connected Group 基础组件，依据 Flutter 的 `ConnectedButtonGroup`、`PtiloConnectedPillGroup` 与 `MobileConnectedPillTabs`。统一首项、中间项、末项、单项的外圆角、内部接缝、分隔线、图标、选中与禁用状态，优先组合现有基础组件，避免页面重复绘制。该卡为 NSH-33 唯一活动卡，替代此前同编号重复卡。最新实现与验证记录见 `nsh/migration/handoffs/20261228-0140_worker-to-coordinator_nsh33-connected-group-verify-r1.md`。

## Acceptance Criteria

- [x] 核对 Flutter `ConnectedButtonGroup`、`PtiloConnectedPillGroup`、`MobileConnectedPillTabs` 的边界位置、圆角、分隔、选中/禁用和紧凑态语义；实现记录见 NSH-33 handoff。
- [x] 在 `nsh/packages/venire-ui/src/components/chrome/` 新增可复用 `ConnectedButtonGroup`，含 `PtiloConnectedPillGroup` 复用封装，不修改公共 index 热点。
- [x] 离线测试覆盖首/中/末/单项、选中/禁用及紧凑宽度；`nsh check --offline`、`nsh build --offline`、`nsh test --offline --target macos ConnectedGroup.test.tsx` 均 exit 0，3/3 passed。
- [x] 接入真实 NSH 设置工具栏并验证交互状态变化；桌面/移动 NSH harness 原图已采集。
- [ ] 采集可比的真实 Flutter 桌面与移动基线，生成两端 Flutter/NSH 四联对比图并记录 MAE 与 Match(<=12)。达到 95% 后方可通过视觉验收。当前只有桌面四联图，MAE=17.39、Match(<=12)=80.6%，移动 Flutter 基线缺失，保持 PARTIAL。

## Duplicate-card resolution

总控于 2026-12-28 01:39 选定此文件作为 canonical NSH-33。原重复卡已完整移至 `backlog/archive/tasks/nsh-33 - P0-基础组件-Connected-Group-分组组件复刻与首中末单项状态验收.md`。执行记录在 `~/.local/state/gemini-nsh-dispatch/progress.md`。