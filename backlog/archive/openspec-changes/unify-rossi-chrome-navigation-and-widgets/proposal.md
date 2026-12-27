# Proposal: 统一 Rossi 顶部自定义工作区、导航 Dock/侧栏、任意高度小组件与内嵌标题栏拖拽适配

## Why
1. **顶部工作区与泳道自定义割裂**：Rossi 泳道工作台的自定义入口深埋在设置页（`SwimlanePanelSettingPage`），顶部栏（`WorkspaceTopChrome`）仍使用硬编码 `IconButton`，未接入 `VenireTopWorkspaceBar` 与 `ConnectedButtonGroup`；同时 Ptilo 侧 `ptilo_top_bar.dart` 也保留了独立的 `PtiloAdaptiveSegmentedTabs` / `PtiloCustomizableActionGroup` 实现，未完全收口到 Venire 统一组件。
2. **导航侧栏与底栏停留在旧版**：Rossi 仍使用本地旧版 `NavigationSidebar` / `NavigationDock` / `CustomNavigationDialog`，未接入最新版 Ptilo/Venire 的 `VenireSidebar`、`VenireFloatingNavigation`、`VenireNavigationLayerBuilder`（随机系统形状、层叠图标、EnergyUI 光效与着色器动效、多风格底栏）及 `VenireNavigationCustomizationDialog`。
3. **小组件系统不支持任意高度**：Rossi 面板小组件仍引用本地旧版 `vendor/rossi/lib/workspace/widgets/grid/`，缺少 `venire_widget_grid` 的自由像素高度拖拽调整（`customHeightDp` / `onResizeCardFree`）。
4. **内嵌标题栏拖拽失效 Bug**：Ptilo 开启内嵌/透明标题栏（`VenireTitleBarStyle.fused` / `transparent`）后，统一壳通过 `VenireWindowChromeHost` 注入 `VenireWindowChromeScope`，但 Rossi 未依赖 `venire_window_chrome` 也未放置 `VenireTitleBarDragArea` / `VenireTrafficLightsSpacer`，导致标题栏透明但无拖拽区域且可能与红绿灯重叠。

## What Changes
- **Change Classification**: `FEATURE` + `BEHAVIOR` + `BUGFIX` + `INTEGRATION`
- **Unified Top Workspace (`ConnectedButtonGroup`)**:
  - 在 `venire_design_system` 中保持 `VenireTopWorkspaceBar` / `VenireAdaptiveSegmentedTabs` / `VenireCustomizableActionGroup` / `showVenireTopWorkspaceCustomizer` 为单一真源。
  - 将 Ptilo 的 `PtiloAdaptiveSegmentedTabs` 与 `PtiloCustomizableActionGroup` 统一委托至 `VenireAdaptiveSegmentedTabs` / `VenireCustomizableActionGroup`。
  - 升级 Rossi `WorkspaceTopChrome` 与 `SwimlaneColumn` / `LaneMoreMenu`：接入 `VenireTopWorkspaceBar` 与 `ConnectedButtonGroup`，将泳道聚焦切换、泳道/虫洞模式切换、独占泳道、面板排序模式、泳道宽度徽标、悬停聚焦、关闭当前漫画、重置布局、退出工作台、**直达泳道与面板看板自定义**及**自定义顶部工作区**全部接入顶部自定义工作区，支持直接打开泳道看板和顶栏自定义弹窗。
- **Unified Sidebar & Bottom Dock**:
  - 将 Rossi `NavigationSidebar` 委托升级为 `VenireSidebar`，`NavigationDock` 委托升级为 `VenireFloatingNavigation`，并在 `NavigationBar` 与 `CustomNavigationDialog` 中接入 `VenireNavigationLayers`（随机系统形状、层叠图标）、`VenireEnergyAccentFamily`、多风格底栏（EnergyUI / Expressive 动效光效着色器）与统一自定义弹窗。
- **Arbitrary-Height Widget Grid**:
  - 为 `vendor/rossi` 添加 `venire_widget_grid` 依赖；为 `CardLayout` 增加 `customHeightDp` 及 `resizeCardFree`（含 JSON 持久化）；将 `PanelCardList` 迁移至 `package:venire_widget_grid/venire_widget_grid.dart` 并接入 `onResizeCardFree`。
- **Embedded Titlebar Drag Fix**:
  - 为 `vendor/rossi` 添加 `venire_window_chrome` 依赖；在 `NavigationBar`、`BreezeWorkspacePage`、`WorkspaceTopChrome` 与 `MainApp` 适配 `VenireWindowChromeScope`，在 `fused` / `transparent` 模式下正确提供 `VenireTrafficLightsSpacer` 与 `VenireTitleBarDragArea`。
- **Unified Download Center (Rossi as a Special Site)**:
  - 在 `venire_shared_download` 中新增进程内响应式站点下载注册表 `SharedDownloadSiteRegistry`（`SharedDownloadSiteTask` / `SharedDownloadSiteController`），将 Rossi 漫画下载队列与离线下载统一抽象为一个特殊站点（`siteId: 'rossi'`）。
  - Rossi 侧通过 `RossiSharedDownloadSiteBridge` 将 `DownloadQueueManager` 实时任务桥接注册到 `SharedDownloadSiteRegistry`；Ptilo 统一 `PtiloDownloadsView` 与 `PtiloActiveSiteScope` 支持按「当前站点 / 全部站点 / Rossi 漫画」切换筛选并直接暂停、继续、重试、取消 Rossi 下载任务。

## Impact
- `flutter/packages/venire_shared_download`（新增 `SharedDownloadSiteRegistry`）
- `flutter/modules/module_rossi`（初始化时挂载 `RossiSharedDownloadSiteBridge`）
- `vendor/ptilo/flutter`（分支 `venire`，统一 `ptilo_top_bar.dart` 与 `PtiloDownloadsView` / `PtiloActiveSiteScope` 站点下载汇聚）
- `vendor/rossi`（分支 `venire`，依赖 `venire_window_chrome` 与 `venire_widget_grid`，升级导航/顶栏/小组件/标题栏适配及下载站点桥接）
- 不修改 `venire.DESIGN`（所有改动严格遵循既有设计契约）。
