---
id: NSH-5
title: '[Group G] PtiloSearchWorkspace 解除 zephyr Rust hook 阻塞并补齐整页基线'
status: To Do
assignee:
  - '@group-g'
created_date: '2026-12-27T13:14:56Z'
labels:
  - group-g
  - blocked
milestone: m-0
dependencies: []
references:
  - nsh/packages/venire-ui/src/components/search_workspace/
  - nsh/workbench/SearchWorkspaceShowcase.tsx
priority: medium
ordinal: 5000
workflow_history:
  - at: '2026-12-27T13:14:56Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
来源：ptilo_batch1_ledger.md（ENERGY_VERIFIED）。Energy halo 已通过，但完整 ptilo_search_*.dart 整页基线被 zephyr Rust hook 阻塞。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 绕过或注入 zephyr Rust hook 以采集真实整页基线（或使用 flutter_latest/ptilo/ 实机截图）
- [ ] #2 整页 4-Panel Match(<=12px) >= 95%
<!-- AC:END -->
