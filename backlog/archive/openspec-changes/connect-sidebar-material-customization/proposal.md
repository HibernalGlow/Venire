# Proposal

## Why

桌面侧栏材质在独立 Ptilo 入口与 Venire 聚合入口的窗口宿主接线不一致，因此在 Venire 中启用后看不到系统材质效果。现有侧栏定制也没有背景透明度调节，用户无法按主题和可读性偏好微调侧栏。

## What Changes

- **BUGFIX、INTEGRATION**：让 Venire 单窗口入口监听 Ptilo 外观设置；多窗口入口在每个模块原生窗口内安装窗口宿主，并只为 Ptilo 窗口同步材质开关。
- **FEATURE、BEHAVIOR、VISUAL**：在侧栏定制中增加材质背景透明度滑块，默认 50%，设置持久化并实时反映在侧栏表面。
- macOS 与 Windows 继续自动选择平台材质；其他平台保持当前无材质行为。
- **Out of scope**：不增加材质类型选择、任意颜色选择、其他平台原生材质或 Windows 目标编译；不批量生成其他 capability。

## Capabilities

### New Capabilities
无。

### Modified Capabilities

- `navigation`：增加统一入口即时应用与侧栏材质透明度定制要求。

## Impact

- `flutter/apps/unified/lib/main.dart` 的统一单窗口和多窗口窗口宿主。
- `flutter/packages/venire_design_system` 的侧栏透明度参数与控件测试。
- `vendor/ptilo/flutter` 的侧栏设置、设置存储读取、文案和 widget 测试。
- `openspec/specs/navigation` 与 `openspec/ids.yaml`。
