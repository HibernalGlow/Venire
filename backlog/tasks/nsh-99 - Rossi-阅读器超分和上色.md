---
id: NSH-99
title: 'Rossi 阅读器超分和上色'
status: In Progress
assignee: []
created_date: '2026-12-31T07:20:00Z'
labels: [nsh, rossi, reader]
milestone: m-2
dependencies: [NSH-93]
priority: medium
ordinal: 99000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
将既有超分与上色入口连接到实际处理管线，沿用 Rossi 的全局和单书偏好。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 验证强制超分、切页取消、重开复用及回退原图，记录显存与首屏开销。
- [ ] #2 补齐后端、桥接和 Reader 交互回归，附上实机验收证据。
<!-- AC:END -->

## 超分接入范围

当前页原图先显示，按阅读顺序预取相邻页。只有完整增强图可显示时才切换，原图对比保持位置并保留增强结果。翻页、切模型和关闭后旧结果不得覆盖当前页。模型缺失、超预算和推理失败时保留原图。上色另行验收。
