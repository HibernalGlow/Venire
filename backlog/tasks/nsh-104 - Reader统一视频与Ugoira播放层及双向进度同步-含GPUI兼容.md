---
id: NSH-104
title: Reader 统一视频与 Ugoira 播放层及双向进度同步（含 GPUI 兼容渲染）
status: To Do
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
  - NSH-102
priority: high
ordinal: 104000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
在 `PtiloReaderHost` 与 `RossiNativeReader` 中建立与 GPUI 完全兼容的统一视频/Ugoira 播放层，彻底解决“详情页能播、进 Reader 播不了”和“进度不同步”问题：

1. **GPUI 兼容的 Reader 媒体播放表面**：
   - 由于 GPUI 宿主跳过 `GpuView`（`venire-reader/viewport` 仅用于位图 GPU 瓦片），Reader 检测到当前页为 `video` 或 `ugoira` 时，直接挂载纯 NSH TSX 播放表面（`<Video>` / `PtiloDetailUgoiraPlayerLayout`），在 macOS GPUI、桌面端与移动端均可直接播放，不依赖 `GpuView`。
   - 支持单视频/单 Ugoira 作品，也支持「静态图 + 视频/动图混排」多页作品：翻页到静态图时走既有 `RossiNativeReader` 位图渲染，翻页到视频/动图页时自动切换至媒体播放层并按页接管/释放所有权。
2. **精确接管与回写同步**：
   - Reader 打开时对目标 `mediaKey` 调用 `claimOwnership(mediaKey, "reader")`，读取详情页留下的 `currentTimeSec` / `frameIndex` / `playing` / `rate` / `muted`，视频在 `onLoad` 时精确 `seek(currentTimeSec)`，Ugoira 从 `frameIndex` 继续。
   - Reader 播放期间持续以当前 `generation` 更新协调器；关闭或切页时刷回最新快照并将所有权交还 `"detail"`（若来自详情页）或 `"none"`。
   - 提供完整的 Reader 顶部返回栏、页码/媒体类型徽标、以及底部播放控制栏（播放/暂停、快退/快进、倍速、静音、循环）。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 `PtiloReaderHost` 支持直接打开单视频、Pixiv Ugoira 以及图文/视频混排多页作品
- [ ] #2 Reader 媒体播放层不依赖 `GpuView`，在 GPUI 环境下可直接渲染与播放
- [ ] #3 进入 Reader 精确续播详情页进度，退出 Reader 将最新进度/播放态/倍速同步回详情页
<!-- AC:END -->
