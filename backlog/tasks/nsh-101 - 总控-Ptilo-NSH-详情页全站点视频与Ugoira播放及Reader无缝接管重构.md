---
id: NSH-101
title: 'Ptilo 全站点视频与 Pixiv Ugoira 从详情进入 Reader 的原生播放验收'
status: In Progress
assignee:
  - '@coordinator'
created_date: '2026-12-30 23:40'
labels:
  - ptilo
  - media
  - video
  - ugoira
  - reader
  - gpui
  - architecture
milestone: m-2
dependencies:
  - NSH-74
  - NSH-100
  - NSH-102
  - NSH-103
  - NSH-104
  - NSH-105
priority: high
ordinal: 101000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
详情、Reader 和 GPUI 嵌入入口共用 Rust 播放会话。NSH-74 提供 venire_media_core 和 libmpv 驱动，NSH-102 完成描述、租约与解码门禁，NSH-103/104 接入详情和 Reader，NSH-100 负责 Rossi 章节视频识别与章节内翻页，NSH-105 负责 Telegram / Skwir 的入口与退出。两套定制 GPUI 都关闭 video，统一注册 dev.venire/media。普通 macOS 走 appkit-media。TSX 只绘制、派发命令、订阅投影。

依据 [原生播放交接决策](../decisions/ptilo-native-media-handoff.md)。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 单测分别报告媒体分类、原始索引、租约竞争、失效命令与回调、LRU、Quill / Skwir 转换的通过数和失败项。
- [ ] #2 构建分别记录 venire-gpui-host 和 venire-skwir-gpui-host 的 with-full、普通 macOS AppKit 宿主结果与依赖版本。共享内盘 target，区分编译、链接与启动。
- [ ] #3 真帧实测用带时间轴的本地视频与非均匀延时动画，对比详情、Reader、返回后的实例号、帧变化、时钟、音轨数量及关闭后的实例数。暂停时刻一致，播放时无归零、无第二个解码器。
- [ ] #4 实机逐项记录 Pixiv、Booru 各源、Kemono/Coomer/Pawchive、X、Rossi、下载、本地、Quill、Skwir 的素材、结果与缺口。模拟源、未登录、移动端缺口单列，未跑真机不标 VERIFIED。
<!-- AC:END -->
