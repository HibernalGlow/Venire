---
id: NSH-105
title: 'Quill 和 Skwir 的 GPUI 媒体入口及退出'
status: In Progress
assignee:
  - '@coordinator'
created_date: '2026-12-30 23:40'
labels:
  - quill
  - telegram
  - skwir
  - wulfperl
  - gpui
  - video
  - reader
milestone: m-2
dependencies:
  - NSH-102
  - NSH-103
  - NSH-104
priority: high
ordinal: 105000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Quill 的 src/ui/media_viewer/navigation.rs 和 src/ui/venire_ipc.rs 同时识别进程内回调与独立 IPC。只交接已完成的实际视频，未就绪留给 Quill 下载。Venire 的 quillContract.ts、quillMedia.ts 和 AppWorkspacePages.tsx 负责事件校验、相册原索引映射及导航。

Skwir 的原生 open 与浏览器事件共用路径。普通视频可单文件打开，有同目录可用列表时通过 ReaderLaunch.mediaItems 传有序图片/视频列表及选中索引；SkwirBookNavigation 仅保留原来的压缩包和目录语义。保留原浏览器实例，关闭后恢复原路径、滚动位置、选中项与筛选。

依据 [原生播放交接决策](../decisions/ptilo-native-media-handoff.md)。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 用 GPUI 实测 Quill 发出完整视频原文件，禁止缩略图、未下载临时文件和错位相册；覆盖 open_image_detail 与 open_in_reader 及无 socket 的进程内回调。
- [ ] #2 Telegram 打开自身详情后，切回 Pixiv/Rossi、关闭聊天或移除视图均清理该聊天的 Reader、详情与租约，其他站点详情不受影响。
- [ ] #3 Skwir GPUI 原生和回退浏览器覆盖单视频、混排、关闭返回、滚动与选中项恢复，目录和压缩包导航不退化。
- [ ] #4 两个 GPUI 宿主共用同名媒体表面，分别记录转换单测和真实点击证据。普通 AppKit 和移动端由 NSH-104 验收。
<!-- AC:END -->
