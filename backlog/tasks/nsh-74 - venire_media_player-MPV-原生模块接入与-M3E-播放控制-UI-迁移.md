---
id: NSH-74
title: venire_media_player（libmpv）原生模块接入与 M3E 播放控制 UI 迁移
status: To Do
assignee: []
created_date: '2026-12-29 00:05'
updated_date: '2026-12-29 00:05'
labels:
  - nsh
  - media-player
  - mpv
  - nshm
  - rossi
  - ptilo
  - p2
dependencies:
  - NSH-60
  - NSH-61
priority: medium
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
NSH 内置 `Video` 仅封装各平台系统播放器（AVPlayer / MediaPlayer / GStreamer / Media Foundation），适合基础视频预览，但无法覆盖 `venire_media_player`（`media_kit + libmpv`）在 Rossi 与 Ptilo 中的高级能力。

本任务按「继续复用 MPV 后端 + 迁移 M3E 控制 UI」策略推进：
1. **Rust / NSHM 播放引擎接入**：
   - 通过独立 Rust crate + 薄 `nshm` 适配层暴露 `libmpv` 播放会话，保留字幕轨、音轨、A-B 循环、滤镜、截图、章节、播放列表、波形/帧预览与 PiP 等核心能力。
   - 保持视频帧/纹理走原生视频表面句柄，严禁跨桥拷贝帧数据。
2. **M3E 播放控制 UI 迁移**：
   - 基于 `nsh-m3` 与 `nsh/base` 在 `nsh/packages/venire-ui/` 迁移播放器控制条、轨道/字幕弹层、A-B 循环标记、倍速与快捷键 HUD。
   - 进度条拖拽与音量/亮度手势在 UI 线程本地响应，结束或节流后下发 seek/属性命令至 MPV。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 明确 `NSH Video`（轻量预览）与 `libmpv nshm`（完整播放器）的分流策略，不破坏简单视频缩略预览
- [ ] #2 Rust + 薄 `nshm` 暴露 MPV 会话控制（播放/暂停、seek、音轨、字幕轨、A-B 循环、滤镜、截图、章节、播放列表）
- [ ] #3 M3E 播放控制 UI 沉淀至 `nsh/packages/venire-ui/`，进度条拖拽与手势调节无逐帧跨桥阻塞
- [ ] #4 补齐播放状态机/命令契约单测及桌面端实机播放回归验证
<!-- AC:END -->
