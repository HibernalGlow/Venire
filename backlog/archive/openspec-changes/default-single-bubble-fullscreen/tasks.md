# 多气泡回到单气泡时默认全屏

## 1. Rust 气泡核心
- [x] 1.1 `BubbleEngine` 增加 `single_bubble_window_mode`（默认 `Fullscreen`），支持初始化载荷与 `setSingleBubbleWindowMode` 命令。
- [x] 1.2 `dismiss_workspace` 在数量由 >1 变为 1 且仍有聚焦工作区时应用该模式，并同步剩余气泡的 `preferred_window_mode`。
- [x] 1.3 核心测试覆盖默认全屏、配置悬浮与关闭单个气泡不触发。

## 2. Flutter 气泡包
- [x] 2.1 `WorkspaceBubbleController.setSingleBubbleWindowMode` 经 Rust dispatch 生效；回退状态机镜像同一转换。
- [x] 2.2 包内测试覆盖 2→1 默认全屏与配置悬浮两种路径。

## 3. Ptilo 设置接线
- [x] 3.1 `applyHydratedSettingsToController` 读取 `navigation.singleBubbleWindowMode`（默认 `FULLSCREEN`）并同步到气泡控制器。
- [x] 3.2 「工作区气泡与摆位」卡片增加「单气泡全屏」开关（默认开，关闭即保持悬浮），并登记设置搜索索引。

## 4. 验证门禁
- [x] 4.1 `cargo test`（`core/venire_bubbles_core`）。
- [x] 4.2 `flutter test test/bubble_stack_test.dart`（`flutter/packages/venire_workspace_bubbles`）。
- [x] 4.3 `flutter analyze` 针对改动文件；`openspec validate default-single-bubble-fullscreen --strict`。
