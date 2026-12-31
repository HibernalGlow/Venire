---
id: NSH-103
title: 详情页全站点 Video 与 Ugoira 播放及点击直入 Reader 无缝交接
status: To Do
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
将详情页媒体舞台升级为全站点 Video + Pixiv Ugoira 原生播放舞台，并与 `MediaPlaybackCoordinator` 绑定实现点击直入 Reader 无缝交接：

1. **详情页视频播放器与 Ugoira 播放器接入 (`PtiloDetailMedia.tsx` / `PtiloDetailMediaModules.tsx`)**：
   - 当当前页 `media.kind === "video"` 且 `owner === "detail"` 时，渲染 NSH 原生 `<Video>`（受控 `paused` / `muted` / `rate` / `repeat`，挂载 `onLoad` 一次性回放 seek 与 `onProgress` 同步，底部提供 M3E 风格播放/暂停、倍速、静音、时间进度与「进入 Reader」操作条）。
   - 当当前页 `media.kind === "ugoira"` 时，接入既有 `PtiloDetailUgoiraPlayerLayout`，通过 `resolveUgoira` 自动解析 GIF/帧时间表并与协调器同步 `frameIndex` / `playing` / `rate`；当 `owner !== "detail"`（例如 Reader 已接管）时自动停止计时器并进入海报/接管占位态。
   - **零双播放器保证**：当 `owner === "reader"` 时，详情页不挂载 `<Video>`（回退海报 +「已在 Reader 中播放」提示），避免音画重叠或解码器重复创建。
2. **点击直入 Reader 交接 (`PtiloImageDetailPage.tsx` / `DesktopDetailSidebarHost.tsx`)**：
   - 点击详情页视频/Ugoira 画面或「在 Reader 中播放」按钮时，调用 `coordinator.transferOwnership(mediaKey, "detail", "reader", liveSnapshot)` 后打开 `PtiloReaderHost`。
   - `PtiloReaderHost` 关闭回调中，将所有权从 `"reader"` 交还 `"detail"`，详情页无缝从 Reader 停下的时间点/帧号继续播放。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 详情页可直接播放全站点视频（`<Video>`）与 Pixiv Ugoira（`PtiloDetailUgoiraPlayerLayout`）
- [ ] #2 点击详情页视频/Ugoira 直接进入 Reader，且进入瞬间详情页立即释放播放所有权，不出现双播放器
- [ ] #3 退出 Reader 返回详情页时，自动同步回 Reader 最新播放进度、帧号、倍速与播放状态
<!-- AC:END -->
