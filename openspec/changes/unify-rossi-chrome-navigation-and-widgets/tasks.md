# Tasks: unify-rossi-chrome-navigation-and-widgets

- [x] 1. 为 `vendor/rossi/pubspec.yaml` 添加 `venire_window_chrome: any`、`venire_widget_grid: any` 与 `venire_shared_download: any` 依赖并执行 `dart pub get --offline`
- [x] 2. 修复 Rossi 内嵌/透明标题栏拖拽 Bug（`NavigationBar`、`BreezeWorkspacePage`、`WorkspaceTopChrome`、`MainApp` 适配 `VenireWindowChromeScope` + `VenireTitleBarDragArea` + `VenireTrafficLightsSpacer`）
- [x] 3. 升级 Rossi 侧栏与底栏 Dock 为最新版 `VenireSidebar` + `VenireFloatingNavigation`（支持随机系统形状、层叠图标、EnergyUI 光效/着色器/动效、多风格底栏）并升级自定义弹窗
- [x] 4. 统一 Ptilo 与 Rossi 顶部自定义工作区组件（均使用 `VenireAdaptiveSegmentedTabs` / `VenireCustomizableActionGroup` / `VenireTopWorkspaceBar` + `ConnectedButtonGroup`），并在 Rossi 顶部工作区接入所有泳道/工作台功能及直达泳道看板自定义弹窗
- [x] 5. 升级 Rossi 面板小组件系统至 `venire_widget_grid`，为 `CardLayout` / `WorkspaceBoardLayout` / `WorkspaceCubit` / `PanelCardList` 增加任意像素高度支持（`customHeightDp` + `onResizeCardFree`）
- [x] 6. 结合 Ptilo 与 Rossi 下载中心（`SharedDownloadSiteRegistry` + `RossiSharedDownloadSiteBridge` + `PtiloDownloadsView` 将 Rossi 作为特殊站点统一筛选与调度）
- [x] 7. 运行静态分析（`dart analyze`）、纯 Dart 布局自检与 `openspec validate --specs --strict` 验证
