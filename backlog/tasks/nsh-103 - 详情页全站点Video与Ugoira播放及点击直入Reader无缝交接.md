---
id: NSH-103
title: '详情页按当前页播放及点击交接'
status: In Progress
assignee:
  - '@coordinator'
created_date: '2026-12-30 23:40'
labels:
  - ptilo
  - detail
  - video
  - ugoira
milestone: m-2
dependencies:
  - NSH-102
priority: high
ordinal: 103000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
PtiloDetailMedia 仅给当前页挂播放表面，相邻页显示海报。点击画面打开 Reader，播放控制独立响应。详情在 Reader 真正接管前保留租约，导航失败继续可用。加载、缓冲、播放、暂停、失败和重试由同一个原生会话驱动，异步结果按请求与租约核对。Pixiv 先通过 illustration.ugoira_resolve_gif 查共享下载和本地缓存，再按 metadata 帧延迟解析。离线缺帧或转换失败保留海报、明确重试，单有时间表不视为可播。

依据 [原生播放交接决策](../decisions/ptilo-native-media-handoff.md)。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 加载中点击或快速连点只打开一个 Reader，复用同一解析任务和网络加载，不重复创建实例。打开失败时详情可以继续控制。
- [ ] #2 覆盖播放与暂停往返、拖动、静音、倍速、循环；返回按 Reader 最后页显示，旧表面无权覆盖状态。
- [ ] #3 验证离线缓存命中、无扩展名动图、缺 GIF、仅 metadata、失败后重试及过期回调。离开当前页不留后台音轨。
<!-- AC:END -->
