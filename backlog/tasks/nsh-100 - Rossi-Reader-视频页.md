---
id: NSH-100
title: 'Rossi Reader 视频页'
status: To Do
assignee: []
created_date: '2026-12-31T07:20:00Z'
labels: [nsh, rossi, reader]
milestone: m-2
dependencies: [NSH-93, NSH-74]
priority: medium
ordinal: 100000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
复用 NSH-74 的播放器能力处理章节中的视频页，保持图文页和视频页共用阅读会话。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 验证切页后停止播放、回到原页和关闭会话释放资源，缺少 libmpv 时保留可用导航。
- [ ] #2 补齐后端、桥接和 Reader 交互回归，附上实机验收证据。
<!-- AC:END -->
