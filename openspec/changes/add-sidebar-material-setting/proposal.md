# Proposal

## Why

桌面侧栏目前没有开启系统背景材质的用户选项。增加可选材质后，侧栏可以透出 macOS 或 Windows 的原生窗口材质，同时继续保留现有不透明默认外观。

## What Changes

- **FEATURE、BEHAVIOR、VISUAL**：在侧栏定制中提供桌面系统材质开关，默认关闭并持久化。
- 在 `venire_window_chrome` 内提供仅包含窗口材质能力的小型 Rust/FRB 适配层，提取 FlClash macOS 与 Windows 实现中需要的材质逻辑，不引入完整 FlClash 仓库或完整 `rust_api` crate。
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
- 共享窗口包只构建 macOS 与 Windows 材质原语；上游来源、commit、许可证与本地改动范围须记录清楚，FRB 契约只暴露材质支持探测与设置，不复制其窗口管理、托盘、IPC、网络等无关能力。
