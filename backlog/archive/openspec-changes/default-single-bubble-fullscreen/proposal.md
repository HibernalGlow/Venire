# 多气泡回到单气泡时默认全屏

## Why
悬浮台（多气泡状态）下关闭其它工作区后会只剩一个气泡，此时继续保留悬浮窗体既没有气泡切换价值，也压缩了内容视野。空白状态应回到独占全屏，同时允许用户在导航与气泡设置里改回悬浮。

## What Changes
- 变更分类：BEHAVIOR、INTEGRATION。
- Rust 气泡核心新增 `singleBubbleWindowMode` 配置（默认 `fullscreen`）：工作区数量由多个减少到 1 且仍处于聚焦态时，窗口按该配置切换；默认全屏，并同步写回剩余气泡的首选窗口模式。
- Dart 回退状态机镜像同一规则；`WorkspaceBubbleController` 暴露 `setSingleBubbleWindowMode`，经现有 Rust dispatch 生效，不新增第二套状态。
- Ptilo 导航设置新增 `navigation.singleBubbleWindowMode`（`FULLSCREEN` 默认 / `FLOATING`），在「工作区气泡与摆位」卡片内提供「单气泡全屏」开关（默认开，关闭即保持悬浮），并随设置真源实时同步到气泡控制器。
- 不改关闭表单（`dismiss`）的返回栈、休眠策略与多气泡各自的 `preferredWindowMode` 保留语义；仅覆盖“减少到单个气泡”这一刻。

## Capabilities
### New Capabilities
无。

### Modified Capabilities
- `ptilo-artist-workspace`：新增「单气泡默认窗口模式」行为契约。

受影响 ID：`openspec/ids.yaml` 无该行为既有条目；以新增 Requirement 标题作为稳定 ID 锚点。

## Impact
- `core/venire_bubbles_core/src/{engine,ffi}.rs`
- `flutter/packages/venire_workspace_bubbles/lib/src/{bubble_controller,bubble_controller_fallback}.dart`
- `vendor/ptilo/flutter/lib/core/ptilo_theme_sync.dart`
- `vendor/ptilo/flutter/lib/workspace/ptilo_workspace_rust_review_bubbles.dart`
- `vendor/ptilo/flutter/lib/features/settings/ptilo_settings_navigation_live_stage.dart`
- `vendor/ptilo/flutter/lib/features/settings/ptilo_settings_search_index.dart`
