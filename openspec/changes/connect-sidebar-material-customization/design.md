# Design

## Context

See proposal.md for the reported behavior. 独立 Ptilo 根组件监听 `PtiloSettingsStore` 并将开关传入 `VenireWindowChromeHost`，Venire 单窗口与多窗口入口没有这一接线。共享侧栏当前使用固定 50% 的主题表面覆盖，Ptilo 定制弹窗仅提供开关。

## Goals / Non-Goals

**Goals:** 统一两种桌面入口的窗口材质状态；让用户在现有侧栏定制弹窗中调节背景不透明度；沿用现有设置存储与公共滑块控件。

**Non-Goals:** 更换 Rust/FRB 材质 API、让用户选择 macOS/Windows 材质类型、增加自定义颜色、改变移动端侧栏、执行 Windows 目标编译。

## Decisions

- 在 Venire 单窗口根部用设置监听器更新 `VenireWindowChromeHost.sidebarMaterialEnabled`。监听器复用已有 Ptilo 设置真源，并将内容子树作为 `ListenableBuilder.child` 保持稳定，避免每次设置变更都重建应用树。
- 多窗口通过 `VenireDesktopMultiWindowApp` 的逐窗包装回调将窗口宿主放入每个 `Window` 内。宿主按模块 ID 只为 Ptilo 窗口启用材质，避免把侧栏效果应用到 Rossi 窗口。替代方案是在 `ViewCollection` 外应用单个宿主，无法确定目标模块窗口，因此不采用。
- 将不透明度保存为 `appearance.sidebarMaterialOpacity` 的整数百分比，用 `PtiloSettingsStore.intValue` 读取，默认值设为 `50` 并将输入限制在 0 到 100。侧栏渲染时换算为 0 到 1，开关关闭时保留该值。
- `VenireSidebar` 增加可选的不透明度参数，沿用现有主题表面和主题色，不新增颜色令牌。Ptilo 侧栏定制复用 `VenireSlider`，百分比标签使用 Ptilo i18n。
- 原生材质仍由当前平台支持探测自动选择。替代方案是在设置中提供 macOS/Windows 材质类型菜单，但平台能力不同且会暴露无效组合，因此不采用。

## Risks / Trade-offs

- 半透明主题表面的对比度会随系统材质变化。调节范围需遵循现有 `venire.DESIGN` 的对比度要求，并以侧栏行为测试确认取值与默认效果。
- 新设置在旧数据中缺失时回退到 50%，无需迁移或覆盖其他 Ptilo 设置。
- Flutter widget 测试会执行 workspace native-assets hooks。若本机 Rust 缓存卷仍不可写，聚焦测试可能受环境阻塞，需保留分析、OpenSpec 和格式检查结果并明确说明。

## Migration Plan

新设置使用缺省值兼容既有用户数据。回滚 UI 时可忽略该键，无需删除持久化值。Windows 原生目标编译和桌面截图验证保留为 Unknown/Needs Verification。

## Out of scope

不改写 `venire.DESIGN`，不新增视觉令牌，不更新迁移账本状态，也不归档其他 OpenSpec 变更。
