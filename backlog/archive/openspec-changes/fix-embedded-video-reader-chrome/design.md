# Design

## Context

参见 [proposal.md](proposal.md) 与 [specs/embedded-media-playback/spec.md](specs/embedded-media-playback/spec.md)。共享控制条位于 `venire_media_player`，Rossi 阅读器通过 `ReaderVideoControlsScope` 承载该控制条。Venire 宿主的标题栏拖动区域由 `VenireWindowChromeScope` 提供。

## Goals / Non-Goals

**Goals:**

- 将播放器顶角动作合并到响应宽度变化的共享视频控制条。
- 用 transport 的实际 backend ID 推导 Rossi、Fushi 或 WebView 标识。
- 仅在标题栏无交互内容的拖动区域接管窗口拖动。

**Non-Goals:**

- 不改动播放器 transport、后端选择持久化与视频解码流程。
- 不改写根 `venire.DESIGN` 或增加新的设计 token。

## Decisions

- 复用 `VideoControlOverlay` 与现有 `_AdaptiveVideoToolbar`，通过其已有的工具项和自适应布局容纳宿主动作及后端标识。这样内嵌式控制条与独立播放页使用相同的交互与键盘/焦点语义。
- 后端标识从 `VideoTransport.backendId` 映射，映射依据 transport ID 前缀。读取设置值可能早于新 transport 就绪，无法准确表明当前正在驱动视频的后端。
- 继续使用 `VenireTitleBarDragArea`。顶部拖动覆盖只放在保留的标题栏空白区，播放器动作移出该区域以免点击目标被拖动层覆盖。
- 底栏沿用 `venire.DESIGN` 的 `components.media_progress_bar`、Material 3 Expressive 公共组件与宿主主题 token。本变更不修改设计契约文件。

## Risks / Trade-offs

- [窄屏工具项可能换行] → 沿用现有自适应工具栏分组，并添加窄宽度测试。
- [未知 transport ID] → 显示原 ID 的可读值，避免错误地宣称为已知后端。
- [共享播放器调用点不止 Rossi Reader] → 可选的后端状态与动作属性保持向后兼容，并为独立播放壳回归测试。

## Migration Plan

先更新共享播放器包及测试，再更新 `vendor/rossi` 阅读器接线与测试，最后在主仓独立更新 Rossi gitlink。无需数据迁移；若验证失败，可回退本次共享包与 Rossi 子模块改动。

## Design verification

使用 `venire.DESIGN` 的 `components.media_progress_bar` 和 M3 Expressive 公共组件，遵循 `tokens.radius`、`tokens.spacing` 与 `policy.a11y.target_size`。根设计契约无 added、removed 或 modified 项，暂无 regression。截图前无法确认运行时实机的实际密度与视觉对齐，状态为 Needs Verification。
