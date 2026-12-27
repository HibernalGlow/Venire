---
id: NSH-11
title: '[Group B / Design System] 修复 VenireInteractiveSurface 双层边框叠画 Bug 并对齐热区/间距'
status: Done
assignee:
  - '@group-b'
created_date: '2026-12-27T14:06:00Z'
labels:
  - group-b
  - flutter-bug
  - parity
milestone: m-0
dependencies:
  - NSH-2
references:
  - flutter/packages/venire_design_system/lib/src/ui/venire_surface.dart
  - nsh/migration/handoffs/20261227-2152_group-b-to-coordinator_venire-surface-double-border-root-cause.md
priority: high
ordinal: 11000
workflow_history:
  - at: '2026-12-27T14:06:00Z'
    status: To Do
  - at: '2026-12-27T14:15:00Z'
    status: In Progress
  - at: '2026-12-27T14:52:00Z'
    status: Done
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
来源：handoff `20261227-2152_group-b-to-coordinator_venire-surface-double-border-root-cause.md`。

根因已定位：在 `flutter/packages/venire_design_system/lib/src/ui/venire_surface.dart`（`VenireInteractiveSurface.build`，第 196–216 行），同一份带 `side` 的 `RoundedSuperellipseBorder` 同时传给了 `AnimatedContainer(ShapeDecoration)` 与外层 `Material(shape: ...)`，导致 `alpha=0.35` 的边框被叠画两次，等效透明度变为 `0.5775`（Dark 实测 `rgb(154,157,160)`，NSH 单层 `0.35` 为 `rgb(107,110,114)`）。

同时一并核对 handoff 记录的 2 处源码小差异：
- `VenireBubbleInlineEntry.tsx` 关闭按钮热区 `48x48` vs Flutter `24x24`
- `VenireSidebarWorkspaceBubbles.tsx` 展开态标题底部间距 `pb-[7px]` vs Flutter `bottom: 6`

合入时保持 NSH 侧单层 `0.35` 边框，不要反向复制双层 Bug。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 将 `VenireInteractiveSurface` 内 `Material` 的 `shape` 改为不带 `side`，保留 `ShapeDecoration` 单层绘制（commit `de9ee5c9`）
- [x] #2 核对并对齐 `VenireBubbleInlineEntry` 关闭按钮热区与 `VenireSidebarWorkspaceBubbles` 标题底部间距
- [x] #3 重采 `sidebar_bubbles_real_{dark,light}.png`（`720×600` @ 2× Retina）并复核 4-Panel：双层边框色差完全归零（Dark 边框 `[107,110,114]` vs `[107,110,114]`，Light 边框 `[159,161,166]` vs `[159,161,166]`）；`isolated_dark` `94.45%` / `MAE=4.32`，`isolated_light` `95.55%` / `MAE=4.30`；实机左侧栏 `97.1%` / Floating Island `97.5%` / Sage Bottom `96.3%`
<!-- AC:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
- 已通过 Zeron MCP 宿主（`glow-air`）重跑：
  - `flutter test --update-goldens` 重采 `sidebar_bubbles_real_{dark,light}.png`：**`2/2 passed`（6.1s）**，临时测试脚本已删除
  - `BubblesShowcase.test.tsx`：**`1/1 passed`（2.9s）**
  - `BubblesRealParity.test.tsx`：**`1/1 passed`（989ms）**
- 4-Panel 对比图已刷新：`nsh/migration/screenshots/group_b_bubbles_real/compare/sidebar_bubbles_real_vs_isolated_{dark,light}.png`
- 单层边框 RGB 精确归零（0 差值）；`isolated_dark` 余下 `5.55%` 差异全部为 Skia vs CoreText `PingFang SC` 字形抗锯齿/基线微差与外框超椭圆圆角抗锯齿。
<!-- SECTION:FINAL_SUMMARY:END -->
