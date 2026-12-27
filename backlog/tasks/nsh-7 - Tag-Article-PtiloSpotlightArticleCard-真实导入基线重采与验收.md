---
id: NSH-7
title: '[Tag & Article] PtiloSpotlightArticleCard 真实导入基线重采与验收'
status: In Progress
assignee:
  - '@group-tag-article'
created_date: '2026-12-27T13:14:57Z'
labels:
  - group-tag-article
  - needs-real-baseline
milestone: m-0
dependencies: []
references:
  - nsh/packages/venire-ui/src/components/tag_article_cards/
  - nsh/workbench/TagArticleCardsShowcase.tsx
priority: medium
ordinal: 7000
workflow_history:
  - at: '2026-12-27T13:14:57Z'
    status: To Do
  - at: '2026-12-27T13:48:00Z'
    status: In Progress
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
来源：ptilo_batch1_ledger.md（NEEDS_REAL_BASELINE）。手写基线测试已删除，NSH 测试零警告，等待真实导入基线验收。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 采集真实导入 Dart 基线并生成 4-Panel 对比图
- [ ] #2 Match(<=12px) >= 95% 且写回 handoff
<!-- AC:END -->
