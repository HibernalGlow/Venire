---
id: NSH-3
title: '[Group D] PtiloFeedCards 真实导入基线重采与 4-Panel 对比'
status: To Do
assignee:
  - '@group-d'
created_date: '2026-12-27T13:14:55Z'
labels:
  - group-d
  - needs-real-baseline
milestone: m-0
dependencies: []
references:
  - nsh/packages/venire-ui/src/components/cards/
  - nsh/workbench/FeedCardsShowcase.tsx
priority: high
ordinal: 3000
workflow_history:
  - at: '2026-12-27T13:14:56Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
来源：ptilo_batch1_ledger.md（NEEDS_REAL_BASELINE）。此前基线使用手写 Dart 重构已回滚，需从真实 ptilo_feed_cards.dart 或 flutter_latest/ptilo/ 采集基线并对比。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 采用真实导入 ptilo_feed_cards.dart 或 flutter_latest/ptilo/ 实机基线（禁止手写 mock）
- [ ] #2 全状态 4-Panel Match(<=12px) >= 95%
- [ ] #3 补齐收藏心形/悬停动效 Keyframe Filmstrip
<!-- AC:END -->
