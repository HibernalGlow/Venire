---
id: NSH-11
title: '[Group B / Design System] 修复 VenireInteractiveSurface 双层边框叠画 Bug 并对齐热区/间距'
status: In Progress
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
- [x] #1 将 `VenireInteractiveSurface` 内 `Material` 的 `shape` 改为不带 `side`，保留 `ShapeDecoration` 单层绘制
- [x] #2 核对并对齐 `VenireBubbleInlineEntry` 关闭按钮热区与 `VenireSidebarWorkspaceBubbles` 标题底部间距
- [ ] #3 重采 `sidebar_bubbles_real_{dark,light}.png` 并复核 4-Panel `Match(<=12px) >= 95%`
<!-- AC:END -->
