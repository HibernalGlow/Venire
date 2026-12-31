---
id: NSH-104
title: 'Reader 原生播放面、混排续读和宿主验收'
status: In Progress
assignee:
  - '@coordinator'
created_date: '2026-12-30 23:40'
labels:
  - ptilo
  - rossi
  - reader
  - video
  - ugoira
  - gpui
milestone: m-2
dependencies:
  - NSH-74
  - NSH-100
  - NSH-102
priority: high
ordinal: 104000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
PtiloReaderHost 依据 ReaderLaunch 原始页码切换图片和 dev.venire/media，同源交接只换租约。NSH-100 复用本层处理 Rossi/Breeze 章节，章节读取与书签沿用原 Reader。换到静态图立即暂停，切到另一视频先释放旧解码器。最近 32 个媒体按 LRU 保留时刻、暂停、静音、音量和倍速，无帧或播放器常驻。切回命中项从上次位置与播放状态恢复，淘汰项从头开始。最后租约撤销即暂停，500 ms 内若无换手则销毁。

依据 [原生播放交接决策](../decisions/ptilo-native-media-handoff.md)。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 混排图片→视频→图片→原视频按原页码恢复，跨 33 个媒体验证淘汰。双页、上一页、下一页、关闭及 Rossi 换章无后台音轨。
- [ ] #2 缓冲中交接、快速返回、加载失败、重试和缺库时保留导航；同源进度和暂停状态无跳变。
- [ ] #3 分别实测 image-viewport 的两个 GPUI 宿主和 appkit-media 普通 macOS 宿主；NSH-104 负责移动端触控、前后台与可用性验证，缺少原生后端时明确列为未覆盖。
<!-- AC:END -->
