---
id: NSH-98
title: 'Rossi 漫画页 OCR 与翻译'
status: To Do
assignee: []
created_date: '2026-12-31T07:20:00Z'
labels: [nsh, rossi, reader]
milestone: m-2
dependencies: [NSH-93]
priority: medium
ordinal: 98000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
沿用原有翻译配置和页面处理缓存，连接 Reader 的翻译控制与实际处理状态。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 同页重开复用缓存，切书取消旧请求，离线或模型不可用时可继续阅读原图。
- [ ] #2 补齐后端、桥接和 Reader 交互回归，附上实机验收证据。
<!-- AC:END -->
