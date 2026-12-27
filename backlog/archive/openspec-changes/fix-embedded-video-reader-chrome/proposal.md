# Proposal

## Why

Ptilo 在 Rossi Reader 内嵌视频时，播放器与阅读器 chrome 争用顶部命中区域，导致全屏时标题栏难以拖动、右上角动作不可达。底部控制条也没有说明当前实际使用的 Rossi、Fushi 或 WebView 后端，切换结果不够明确。

## What Changes

- 变更分类为 `BUGFIX`、`BEHAVIOR`、`VISUAL`、`INTEGRATION`。
- 让嵌入阅读器里的窗口标题拖动区域在视频全屏模式可用，且不遮挡播放器控件。
- 将视频播放器的顶角动作移至安全、可交互的控制区域，避免阅读器顶栏覆盖。
- 改进共享视频底栏的 Expressive 视觉层级，并显示当前实际后端 Rossi、Fushi 或 WebView。
- 保持视频后端选择与 Rossi/Fushi 的既有共享播放器契约一致。

## Capabilities

### New Capabilities

- `embedded-media-playback`：跨宿主嵌入视频播放时的窗口 chrome 命中、控制操作可达性和活动后端提示。

### Modified Capabilities

- 无。当前没有覆盖嵌入式媒体播放的既有根级 capability。

## Impact

- `flutter/packages/venire_media_player` 的共享视频控制叠层与本地化。
- `vendor/rossi` 的阅读器 chrome 和视频控制宿主接线，遵循先子后主。
- `openspec/specs/embedded-media-playback`、`openspec/ids.yaml` 与 `venire.DESIGN` 的现有媒体进度条契约。
- 新增及现有播放器 UI 测试；截图证据按现有 parity 目录约定保存。

## Out of scope

- 不改动 Rossi、Fushi 或 WebView 的解码、网络和播放策略。
- 不在 Ptilo 或 Venire 业务模块复制阅读器或播放器 UI。
- 不修改 `venire.DESIGN` 的 token 或 locked 路径，也不批量生成迁移账本条目。
