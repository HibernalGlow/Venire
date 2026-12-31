---
id: NSH-101
title: 总控：Ptilo NSH 详情页全站点视频/Ugoira 播放与无缝接管 Reader 重构（含 Quill/Skwir GPUI 适配）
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
  - NSH-102
  - NSH-103
  - NSH-104
  - NSH-105
priority: high
ordinal: 101000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
针对原版 Flutter 中「详情页能播放视频/Ugoira，但点击进入 Reader 后无法播放、进度/倍速/静音不同步、或重复创建播放器导致双音轨/泄漏」的顽疾，在 NSH 架构下通过**单主控播放会话协调器 + 互斥表面所有权（Exclusive Surface Ownership）+ 统一全站点媒体契约**彻底重构解决：

1. **全站点媒体归一化**：覆盖 Pixiv Ugoira、Booru（Danbooru / Gelbooru / Yande.re / Konachan / Rule34 / Safebooru / Realbooru / Wallhaven / Anime-Pictures / AIBooru / BooruFlow）、CreatorArchive（Kemono / Coomer / Pawchive）、X、Rossi/Breeze、本地下载，以及 GPUI 宿主 **Telegram Quill (`dev.venire/quill`)** 与 **Wulfperl Skwir (`dev.venire/skwir`)**。
2. **单主控会话与互斥所有权（Root-Cause Fix）**：
   - 引入全局无 DOM 依赖的 `MediaPlaybackCoordinator`，按规范化 `mediaKey`（如 `pixiv:ugoira:<id>`、`video:<canonicalSrc>`）保存唯一播放真相：`{ owner: "none" | "detail" | "reader", generation, playing, currentTimeSec, durationSec, frameIndex, rate, muted, volume, resolvedSrc, posterUrl, ugoiraMeta }`。
   - **同一时刻仅允许一个表面持有活跃播放器**：Detail 持有 `owner === "detail"` 时才挂载 `<Video>` 或驱动 Ugoira 帧计时器；点击进入 Reader 时，先同步当前播放时间/帧号/倍速/静音状态，再原子转移 `owner -> "reader"`（Detail 立即释放/暂停播放器并保留海报占位，彻底杜绝双播放器与重音）。
   - Reader 挂载后从同一会话快照精确续播（`<Video>` 在 `onLoad` 时 `seek(currentTimeSec)`，Ugoira 从 `frameIndex` 继续），退出 Reader 时将最新状态刷回并将 `owner` 交还 `"detail"`，实现双向无损同步。
3. **GPUI 专项适配**：
   - GPUI Fast 跳过 `GpuView`，因此 Reader 内视频/Ugoira 播放层采用纯 NSH TSX `<Video>` / 帧播放表面（不依赖 `GpuView`），确保 macOS GPUI 与移动端一致可播。
   - 补齐 `QuillTelegramTabView` → `AppWorkspacePages` 的 `onOutboundEvent`（`open_image_detail` / `open_in_reader`，含 `kind: "video"`），并在 `App.tsx` 允许 Telegram 工作区打开详情侧栏与 Reader。
   - 扩展 `skwirOpenContract` / `skwirReaderBridge` / `WulfperlSkwirReaderPane` / `WulfperlSkwirTabView` 识别本地视频文件，支持 GPUI Skwir 视图点击视频进入详情或直接进入 Reader 播放。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 `NSH-102` 统一媒体契约、`MediaPlaybackCoordinator` 与全站点视频/Ugoira 解析完成并通过单元测试
- [ ] #2 `NSH-103` 详情页支持全站点视频与 Pixiv Ugoira 播放，点击媒体可直入 Reader 且释放详情页播放器所有权
- [ ] #3 `NSH-104` Reader 支持视频与 Ugoira 播放（含混合多页作品与 GPUI 兼容层），进度/播放态/倍速/静音与详情页双向精确同步
- [ ] #4 `NSH-105` Telegram Quill 与 Wulfperl Skwir（GPUI）视频/动图点击可进入详情页及 Reader 正常播放
- [ ] #5 全量新增单测与既有契约测试通过，无 TypeScript/NSH 回归
<!-- AC:END -->

## Implementation Notes

实施前核对发现两个 GPUI Cargo manifest 都关闭了 video。以 [原生播放交接决策](../decisions/ptilo-native-media-handoff.md) 修订上面的 Video 重挂方案，验收增加同一解码器实例和真实画面检查。
