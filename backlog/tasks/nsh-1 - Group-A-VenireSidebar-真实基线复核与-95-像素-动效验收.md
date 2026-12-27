---
id: NSH-1
title: '[Group A] VenireSidebar 真实基线复核与 95% 像素/动效验收'
status: In Progress
assignee:
  - '@group-a'
created_date: '2026-12-27T13:14:55Z'
labels:
  - group-a
  - audit-pending
milestone: m-0
dependencies: []
references:
  - nsh/packages/venire-ui/src/components/sidebar/
  - nsh/workbench/SidebarShowcase.tsx
priority: high
ordinal: 1000
workflow_history:
  - at: '2026-12-27T13:14:55Z'
    status: To Do
  - at: '2026-12-27T13:50:00Z'
    status: In Progress
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
来源：nsh/migration/ledger/ptilo_batch1_ledger.md（AUDIT_PENDING）。原基线脚本未落盘，Dark 仅 93.2%，需使用真实实机/真实导入基线完成全状态矩阵复核。

本轮已完成（2026-12-27 `@group-a`）：
- 核对 `backlog/docs/specs/navigation.md`、`motion-tier-system.md`、`freya_defaults.ts` 与 `venire_sidebar_{panes,rows,workspace}.dart`（`feb1cebb`）。
- 复跑 `run_sidebar_matrix_compare.py` 并定位逐行像素误差热区：底部 `Dock 与导航定制`（`avg_diff=45.9`）、`WorkspaceQuickStrip`（`21.2`）、`WorkspaceHeader`（`19.9`）、`收起` 行（`14.1`）及 `t=060ms` 动画副标题换行。
- 已修复 `VenireSidebar.tsx`（`verticalPadding={false}`）、`VenireSidebarWorkspaceHeader.tsx`（`w-[196px]` + `whitespace-nowrap` + `font-extrabold`）、`VenireSidebarWorkspaceQuickStrip.tsx`（pill 尺寸/间距/透明度/字重 1:1 对齐 Dart）。
- 已写回 handoff：`nsh/migration/handoffs/20261227-2150_group-a-to-coordinator_sidebar-parity-audit.md`。
- 阻塞：当前沙箱未连接 `/Users/glow/.local/zeron-cli` 且 `nsh` 不在沙箱 `PATH` 内，需宿主环境重跑 `SidebarShowcase.test.tsx` 复采及补齐 `calm_m3e` Expressive 4 态基线。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 核对 OpenSpec、venire.DESIGN 与 ~/.freya/ 真实默认排序
- [ ] #2 补齐 Expanded/Collapsed × Expressive/Energy × Shape ON/OFF 4-Panel 对比且 Match(<=12px) >= 95%
- [ ] #3 补齐展开/折叠 Motion Keyframe Filmstrip 对比并写回 handoff
<!-- AC:END -->
