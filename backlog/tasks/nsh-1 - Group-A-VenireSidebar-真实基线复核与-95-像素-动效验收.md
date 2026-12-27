---
id: NSH-1
title: '[Group A] VenireSidebar 真实基线复核与 95% 像素/动效验收'
status: To Do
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
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
来源：nsh/migration/ledger/ptilo_batch1_ledger.md（AUDIT_PENDING）。原基线脚本未落盘，Dark 仅 93.2%，需使用真实实机/真实导入基线完成全状态矩阵复核。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 核对 OpenSpec、venire.DESIGN 与 ~/.freya/ 真实默认排序
- [ ] #2 补齐 Expanded/Collapsed × Expressive/Energy × Shape ON/OFF 4-Panel 对比且 Match(<=12px) >= 95%
- [ ] #3 补齐展开/折叠 Motion Keyframe Filmstrip 对比并写回 handoff
<!-- AC:END -->
