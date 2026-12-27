---
id: NSH-4
title: '[Group F] PtiloImageDetailPage 像素对齐至 >=95%'
status: In Progress
assignee:
  - '@group-f'
created_date: '2026-12-27T13:14:56Z'
labels:
  - group-f
  - parity
milestone: m-0
dependencies: []
references:
  - nsh/packages/venire-ui/src/components/detail/
  - nsh/workbench/DetailParityShowcase.tsx
priority: high
ordinal: 4000
workflow_history:
  - at: '2026-12-27T13:14:56Z'
    status: In Progress
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
来源：ptilo_batch1_ledger.md（REAL_BASELINE_COMPARED）。Wide Dark 已达 93.5%，Energy Dark/Light 受并发改动回退，需收敛样式与布局使全模式 >=95%。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Wide Dark、Energy Dark、Energy Light 4-Panel Match(<=12px) 均 >= 95%
- [ ] #2 保持 ~/.freya 真实工具栏与模块顺序默认配置
- [ ] #3 DetailShowcase 与 DetailParityShowcase 无头测试全绿
<!-- AC:END -->
