## ADDED Requirements

### Requirement: 跨模块统一顶部自定义工作区（ConnectedButtonGroup）
Ptilo 与 Rossi 的顶部自定义工作区 SHALL 统一复用 `venire_design_system` 中的 `VenireTopWorkspaceBar`、`VenireAdaptiveSegmentedTabs`、`VenireCustomizableActionGroup` 及 `ConnectedButtonGroup`，支持按键排序、「显示 / 更多 / 隐藏」分流、无溢出项时自动隐藏「更多」按钮，以及从顶栏直接打开自定义面板。

#### Scenario: Rossi 顶部泳道工作区直达自定义
- **WHEN** 用户在 Rossi 工作台顶栏或泳道栏头触发泳道/顶部工作区自定义
- **THEN** 系统 SHALL 直接打开泳道与面板看板自定义弹窗或顶部工作区规则自定义弹窗，无需跳转到全局设置页，且所有工作台与泳道级功能 SHALL 可配置地接入顶部自定义工作区

### Requirement: Rossi 导航侧栏与底栏升级至最新 Venire 共享组件
Rossi 的桌面侧栏与移动悬浮底栏 SHALL 复用 `venire_design_system` 的 `VenireSidebar` 与 `VenireFloatingNavigation`，支持随机系统形状层叠图标（`VenireNavigationLayers`）、EnergyUI 动效/光效/着色器渲染及统一导航自定义能力。

#### Scenario: 渲染 Rossi 侧栏与底栏
- **WHEN** Rossi 在桌面或移动端展示主导航
- **THEN** 侧栏 SHALL 由 `VenireSidebar` 渲染、底栏 SHALL 由 `VenireFloatingNavigation` 渲染，并应用对应的形状、主题光效与动效

### Requirement: Rossi 窗口内嵌标题栏拖拽适配
当统一壳通过 `VenireWindowChromeHost` 启用内嵌（`fused`）或透明（`transparent`）标题栏时，Rossi 主导航页、工作台与推入子页 SHALL 响应 `VenireWindowChromeScope`，保留系统窗口控制避让并提供可拖拽标题栏区域。

#### Scenario: Ptilo 开启内嵌标题栏后切换到 Rossi
- **WHEN** 窗口处于 `VenireTitleBarStyle.fused` 或 `transparent` 模式且当前显示 Rossi
- **THEN** Rossi 顶部 SHALL 包含 `VenireTrafficLightsSpacer` 避让与 `VenireTitleBarDragArea` 拖拽区域，用户可正常拖动窗口且不遮挡红绿灯按钮

### Requirement: Rossi 小组件网格支持任意高度调整
Rossi 工作台面板小组件网格 SHALL 使用共享包 `venire_widget_grid` 的 `SuperGrid`，并支持通过 `onResizeCardFree` 调整与持久化任意像素高度（`customHeightDp`）。

#### Scenario: 自由调整小组件高度并持久化
- **WHEN** 用户拖拽调整 Rossi 面板中小组件高度
- **THEN** `CardLayout.customHeightDp` SHALL 更新并随工作台布局快照序列化与恢复，渲染高度按自由像素高度生效
