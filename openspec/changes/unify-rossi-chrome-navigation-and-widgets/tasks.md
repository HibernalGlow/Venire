# Tasks: unify-rossi-chrome-navigation-and-widgets

- [ ] 1. 为 `vendor/rossi/pubspec.yaml` 添加 `venire_window_chrome: any` 与 `venire_widget_grid: any` 依赖并执行 `flutter pub get`
- [ ] 2. 修复 Rossi 内嵌/透明标题栏拖拽 Bug（`NavigationBar`、`BreezeWorkspacePage`、`WorkspaceTopChrome`、`MainApp` 适配 `VenireWindowChromeScope` + `VenireTitleBarDragArea` + `VenireTrafficLightsSpacer`）
- [ ] 3. 升级 Rossi 侧栏与底栏 Dock 为最新版 `VenireSidebar` + `VenireFloatingNavigation`（支持随机系统形状、层叠图标、EnergyUI 光效/着色器/动效、多风格底栏）并升级自定义弹窗
- [ ] 4. 统一 Ptilo 与 Rossi 顶部自定义工作区组件（均使用 `VenireAdaptiveSegmentedTabs` / `VenireCustomizableActionGroup` / `VenireTopWorkspaceBar` + `ConnectedButtonGroup`），并在 Rossi 顶部工作区接入所有泳道/工作台功能及直达泳道看板自定义弹窗
- [ ] 5. 升级 Rossi 面板小组件系统至 `venire_widget_grid`，为 `CardLayout` / `WorkspaceBoardLayout` / `WorkspaceCubit` / `PanelCardList` 增加任意像素高度支持（`customHeightDp` + `onResizeCardFree`）
- [ ] 6. 运行静态分析（`flutter analyze`）、相关单元测试/组件测试与 `openspec validate --specs --strict` 验证
