# Proposal

## Why

桌面侧栏目前没有开启系统背景材质的用户选项。增加可选材质后，侧栏可以透出 macOS 或 Windows 的原生窗口材质，同时继续保留现有不透明默认外观。

## What Changes

- **FEATURE、BEHAVIOR、VISUAL**：在侧栏定制中提供桌面系统材质开关，默认关闭并持久化。
- 通过 Venire 共享窗口外观包调用已接入的 `window_manager` / `nativeapi` 窗口材质 API；不新增 FlClash Git 依赖。
- 仅在支持的平台请求原生材质，未支持时保持原外观；开启时侧栏背景使用半透明主题色覆盖。
- **Out of scope**：不新增独立主题设置页，不提供任意材质色值或透明度滑块，不改其他平台的侧栏布局，不批量生成其他 capability。

## Capabilities

### New Capabilities

无。

### Modified Capabilities

- `navigation`：增加可持久化的桌面侧栏系统材质设置与平台回退行为。

## Impact

- 受影响 capability 与稳定 ID：`navigation`、`feature.navigation.sidebar_material`（本变更新增注册）。
- 共享 UI：`flutter/packages/venire_design_system` 的侧栏定制控件与半透明主题背景。
- 共享窗口 API：`flutter/packages/venire_window_chrome`。
- Ptilo UI 与设置存储：`vendor/ptilo/flutter` 的侧栏定制弹窗、偏好存储、i18n 与启动设置装配。
- 无新增依赖。FlClash 当前窗口 API 位于应用/`rust_api` 集成，不能作为独立且职责匹配的 Git + path 包直接消费；Venire 已有的 `window_manager 0.7.2` 转出 `nativeapi` 窗口材质 API。
