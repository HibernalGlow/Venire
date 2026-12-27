---
id: NSH-2
title: '[Group B] SidebarWorkspaceBubbles 真实基线复核与验收'
status: In Progress
assignee:
  - '@group-b'
created_date: '2026-12-27T13:14:55Z'
labels:
  - group-b
  - audit-pending
milestone: m-0
dependencies: []
references:
  - nsh/packages/venire-ui/src/components/bubbles/
  - nsh/workbench/BubblesShowcase.tsx
priority: high
ordinal: 2000
workflow_history:
  - at: '2026-12-27T13:14:55Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
来源：nsh/migration/ledger/ptilo_batch1_ledger.md（AUDIT_PENDING）。Dark 94.5% / Light 95.4%，原测试脚本未保留，需用真实导入基线复核并达标 >=95%。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 确认真实导入 Dart 基线与时间戳新鲜度
- [ ] #2 Dark 与 Light 4-Panel Match(<=12px) 均 >= 95%
- [ ] #3 更新 handoff 给 coordinator 以合入 ledger
<!-- AC:END -->
