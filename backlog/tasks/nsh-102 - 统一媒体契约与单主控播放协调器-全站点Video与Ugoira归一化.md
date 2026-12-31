---
id: NSH-102
title: 统一媒体契约与单主控播放协调器（MediaPlaybackCoordinator + 全站点 Video/Ugoira 归一化）
status: In Progress
assignee:
  - '@coordinator'
created_date: '2026-12-30 23:40'
labels:
  - ptilo
  - media
  - video
  - ugoira
  - architecture
milestone: m-2
dependencies: []
priority: high
ordinal: 102000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
建立跨 Detail 与 Reader 共享的统一媒体描述符与单主控播放状态机，消除站点差异和双播放器状态漂移：

1. **统一媒体分类与契约 (`nsh/packages/venire-ui/src/components/detail/media_playback_session.ts`)**：
   - 定义 `VenireMediaKind = "image" | "video" | "ugoira"` 与 `VenireMediaDescriptor`（`mediaKey`, `kind`, `src`, `posterUrl`, `mimeType`, `ugoiraIllustId`, `siteKey`, `durationSec`）。
   - 提供纯函数 `detectMediaKindFromUrl(url, hints)`，统一识别 `.mp4/.webm/.mov/.m4v/.mkv/.m3u8/.ogv/.avi`、Pixiv Ugoira（`ugoira` 类型或 `isAnimatedGif` + Pixiv `illustId`）、以及各站点动画/视频 MIME。
   - 实现 `MediaPlaybackCoordinator`（基于 `nsh` `signal` 的无 DOM 状态中心）：
     - `ensureSession(descriptor)` / `getSession(mediaKey)`
     - `claimOwnership(mediaKey, owner, snapshot?)`：递增 `generation` 令牌，强制单主控互斥（`detail` 与 `reader` 永不同时活跃）
     - `transferOwnership(mediaKey, fromOwner, toOwner, snapshot?)`：Detail ↔ Reader 无缝交接，保留 `currentTimeSec` / `frameIndex` / `playing` / `rate` / `muted` / `volume` / `resolvedSrc` / `ugoiraMeta`
     - `updateProgress(mediaKey, owner, generation, patch)`：带代际防抖（stale generation fencing），丢弃已失权表面的延迟回调，防止旧播放器覆盖新进度
     - `releaseOwnership(mediaKey, owner, snapshot?)`
2. **全站点后端解码与 Detail 数据归一化**：
   - 更新 `nsh/workbench/src/ptiloBackendCodec.ts`：`LivePtiloArtwork` 增加 `mediaKind`、`primaryFileType`、`ugoiraIllustId`、`pageMedia`；`mapBooruPost` 消费 `raw.primaryFileType` 与原始/样本 URL 扩展名，不再把 Booru/Kemono/X 视频误判为静态图。
   - 更新 `nsh/packages/venire-ui/src/components/detail/detail_tokens.ts`：`PtiloArtworkDetailData` 扩展 `mediaItems?: readonly VenireMediaDescriptor[]`、`isUgoira?: boolean`、`ugoiraIllustId?: number`。
   - 更新 `nsh/workbench/src/ptilo/imageDetail.ts`：为所有站点作品构造规范化 `mediaItems`（含 poster 与 canonical `mediaKey`）。
   - 更新 `nsh/workbench/src/ptiloBackend.ts`：封装 `resolvePtiloUgoiraPlayback(illustId)`，调用既有 Rust RPC `illustration.ugoira_resolve_gif` / `illustration.ugoira_metadata` / `illustration.ugoira_frames`（不新增重复 Rust 代码）。
3. **Reader 启动契约扩展 (`nsh/workbench/src/ptilo/readerLaunch.ts`)**：
   - 放开 `artworkReaderLaunch` 对 Pixiv Ugoira 与全站点视频 URL 的过滤限制（不再因不含 `/img-original/` 而拒绝 Ugoira）。
   - `downloadReaderLaunch` 支持本地视频文件（`.mp4/.webm/.mov/.m4v/.mkv`）。
   - 在 `PtiloReaderLaunch` 中携带 `mediaItems` 与 `playbackMediaKey`，供 Reader 直接接管会话。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 `MediaPlaybackCoordinator` 具备互斥所有权、双向交接与 generation 防陈旧写入保护，并有完整单测覆盖
- [ ] #2 全站点（Pixiv Ugoira / Booru / Kemono / Coomer / X / 本地视频）均可正确归类为 `video` 或 `ugoira` 并生成 `mediaItems`
- [ ] #3 `artworkReaderLaunch` 与 `downloadReaderLaunch` 不再拒绝 Pixiv Ugoira 或视频文件，并透传 `mediaItems` / `playbackMediaKey`
<!-- AC:END -->
