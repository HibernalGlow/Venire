# Proposal

## Why

侧栏材质开关点击后写入了设置，但弹窗继续使用打开时捕获的旧值，导致开关视觉状态不变，连续点击也无法切回关闭。修复这处状态回显问题，使用户能在弹窗内确认并连续切换设置。

## What Changes

- **BUGFIX**：材质设置行在每次点击后立即显示新状态，同时继续写入现有 Ptilo 设置存储。
- 增加开关连续启用、关闭的交互回归测试。
- 不改变既有默认值、持久化键、平台范围或窗口材质策略。
- **Out of scope**：不修改窗口原生实现、侧栏材质外观或其他设置控件，不批量生成其他 capability。

## Capabilities

### New Capabilities

无。现有导航材质契约已定义启用和关闭行为，本次只修复不符合契约的弹窗状态回显。

### Modified Capabilities

无。预期用户行为不变，不新增或修改产品要求。

## Impact

- `vendor/ptilo/flutter/lib/features/dialogs/ptilo_dock_customization_dialog.dart` 的材质设置行。
- `vendor/ptilo/flutter/test/workspace-navigation/ptilo_sidebar_shared_component_test.dart` 的开关交互测试。
- `feature.navigation.sidebar_material` 保持 `unknown`，因为 Windows 编译和真实桌面截图尚未验证。
