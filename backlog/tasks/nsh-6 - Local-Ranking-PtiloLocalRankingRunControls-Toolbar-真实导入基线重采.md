---
id: NSH-6
title: '[Local Ranking] PtiloLocalRankingRunControls & Toolbar 真实导入基线重采'
status: To Do
assignee:
  - '@group-ranking'
created_date: '2026-12-27T13:14:56Z'
labels:
  - group-ranking
  - needs-real-baseline
milestone: m-0
dependencies: []
references:
  - nsh/packages/venire-ui/src/components/local_ranking/
  - nsh/workbench/LocalRankingShowcase.tsx
priority: medium
ordinal: 6000
workflow_history:
  - at: '2026-12-27T13:14:57Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
来源：ptilo_batch1_ledger.md（NEEDS_REAL_BASELINE）。此前手写基线已回滚，需重新采集真实导入基线并验证 >=95%。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 采集真实导入 Dart 基线并生成 4-Panel 对比图
- [ ] #2 Match(<=12px) >= 95% 且无头测试通过
<!-- AC:END -->
