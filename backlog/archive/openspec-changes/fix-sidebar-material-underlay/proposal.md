# Proposal

## Why

Ptilo 的桌面侧栏材质开关已启用且侧栏表面已半透明，但主导航窗口背景仍以不透明颜色覆盖系统材质，用户看不到设置所承诺的透出效果。修复后只在侧栏区域露出窗口材质，右侧内容表面维持原有不透明外观。

## What Changes

- **BUGFIX、VISUAL**：启用桌面侧栏材质时移除 Ptilo 主导航根背景对原生材质的遮挡，关闭时恢复既有不透明背景。
- 修复 macOS app bundle 中原生材质 FRB library 的定位。Native Asset 以 framework 形式打包，宿主需要从 app 的 `Contents/Frameworks` 加载。
- 增加窗口背景状态的 Flutter 回归测试，并在 macOS 实际窗口验证透出效果。Windows 原生视觉检查继续标记为 Unknown/Needs Verification。
- **Out of scope**：不改变 Windows 原生材质实现、侧栏透明度设置、右侧内容面板、移动端布局或主题设计；不批量生成其他 capability。

## Capabilities

### New Capabilities

无。

### Modified Capabilities

- `navigation`：材质开启时，窗口背景不得遮挡侧栏下方的原生材质，同时其他内容面板保持原样。

## Impact

- Ptilo 子模块 `flutter/lib/shell/ptilo_navigation_shell.dart` 的桌面根背景。
- Ptilo 子模块 `flutter/test/workspace-navigation/ptilo_sidebar_shared_component_test.dart` 的材质状态测试。
- `flutter/packages/venire_window_chrome` 的 macOS Native Asset 加载路径与定位测试。
- 稳定 ID `feature.navigation.sidebar_material_underlay`。
