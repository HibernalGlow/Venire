---
id: NSH-74
title: venire_media_player（libmpv）原生模块接入与 M3E 播放控制 UI 迁移
status: To Do
assignee: []
created_date: '2026-12-29 00:05'
updated_date: '2027-01-01 22:36'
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

本任务按「**双栈统一核心 + 可插拔原生 Surface**」最终选型推进（2027-01-01 调研定稿）：
1. **100% 共享核心（`core/venire_media_core`）**：
   - 保留 `core/venire_media_core` 作为框架无关 Rust 单一事实源（`L1_NSH_VIDEO` / `L2_LIBMPV_NSHM` / `L3_WEBVIEW_FALLBACK` 路由、`MediaTransportCommand` 全量命令翻译、100ms 位置节流、`dlopen` 动态加载 `libmpv >= 0.40`）。
   - **通用 HTTP Header 校验与透传**：参考 `gpui-mpv` (`bretanac93/gpui-mpv`, Apache-2.0) 与 `Nexus` (`MareDevi/nexus`, MIT) 校验规则，拒绝名称含 `:` / `,` / `\` 或控制字符、值含换行或尾部 `\` 的非法 Header，安全编码 `http-header-fields`（支持在线视频 `Referer` / `Cookie` / `User-Agent` / 自定义 Token）。
   - **`glsl-shaders` 原子热切换与 Anime4K 预设**：通过 `MPV_FORMAT_NODE_ARRAY` 原子写入 `glsl-shaders`（避免路径含 `:` 转义与旧版 `clr ""` 残留），内置仅 MIT/LGPL 许可的滤镜预设目录（`Off`、`LightSharpenCas`、`Anime4kModeAFast`、`Anime4kModeAHq`、`Anime4kModeBFast`、`Anime4kModeBHq`、`Anime4kModeCFast`、`Anime4kModeCHq`、`ArtCnn2x`、`GeneralHq`；严禁打包 GPLv3 `FSRCNNX`），并保留移动端 GLES `textureLod` 改写扩展口。
   - **全量命令转发**：放行 `venire-reader/src/playback.rs` 此前静默丢弃的剩余 12/19 条命令（`SeekRelative`、`StepFrame`、`JumpChapter`、`SetAbLoop`、`SetFilter`、`SetSubtitleStyle`、`SetSubtitleDelay`、`SelectSubtitleTrack`、`SelectAudioTrack`、`AddSubtitleFile`、`SetVideoEnabled`、`Screenshot`）及 `SetGlslShaders` / `ClearGlslShaders` 滤镜命令。
2. **按 Target 薄替换的 Surface 适配层（`venire.mpv-surface` `NativeComponent`）**：
   - **桌面 GPUI（`nsh-platform-gpui`）**：复用 `gpui-mpv`（`CAOpenGLLayer` GL 3.2 + HDR `RGBA16Float`/PQ on macOS、DirectComposition on Windows、Wayland subsurface on Linux）置于 GPUI 下方透明层，TSX 控制条置顶（`.occlude()`）；缺失 `libmpv`/GPU 时回退 `SoftwarePlayer`。
   - **桌面 Native（`nsh-platform-macos`）**：直接复用同一套 `NSView` + `CAOpenGLLayer` 渲染代码。
   - **移动端 Native（Android / iOS）**：Android 绑定 `ANativeWindow`（`hwdec=mediacodec`）；iOS 默认 `L1_NSH_VIDEO` (`AVPlayer`)，按需启用 `L2_LIBMPV_NSHM` (`CAEAGLLayer` / MoltenVK)。
3. **M3E 播放控制 UI 迁移（TSX 仅绘制）**：
   - 基于 `nsh-m3 0.3.3` 在 `nsh/packages/venire-ui/` 迁移播放器控制条、轨道/字幕弹层、A-B 循环标记、倍速与 Anime4K 滤镜预设菜单；进度条拖拽与手势调节在 UI 线程本地响应。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #0 完成开源生态源码核验并定稿「双栈统一核心 + `gpui-mpv` Surface + Nexus MIT/LGPL Shader 预设」选型（排除 GPLv3 `FSRCNNX` / AGPL-3.0 `Sip` / `GPUTube` / 无协议 `maomi-ui-video` / 虚标 `freesurfacemodules/gpui-video`）
- [ ] #1 明确 `NSH Video`（轻量预览/移动端默认）与 `libmpv nshm`（完整播放器）的分流策略，不破坏简单视频缩略预览
- [ ] #2 `core/venire_media_core` 补齐通用 HTTP Header 校验、`MPV_FORMAT_NODE_ARRAY` `glsl-shaders` 热切换与 Anime4K 预设、全量命令翻译与 `venire-reader` 12 条缺失命令转发及单测
- [ ] #3 独立 `venire-media-nshm` / `venire.mpv-surface` 薄适配接入 `gpui-mpv`（桌面 GPUI/Native）与移动端 Native 边界，无逐帧跨桥拷贝
- [ ] #4 M3E 播放控制 UI 沉淀至 `nsh/packages/venire-ui/`，进度条拖拽与手势调节无逐帧跨桥阻塞，补齐桌面端实机播放回归与四联图验证
<!-- AC:END -->
