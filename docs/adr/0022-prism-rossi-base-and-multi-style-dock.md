# ADR-0022：以 `prism_ui` + Rossi 修改版为 UI 底座，多风格底栏与小组件体系收敛

- **状态**：已采纳（2026-12-07 修订：引入 FlClash `prism_ui` 全量动效与可交互控件、新增动效等级系统 `VenireMotionTier`）
- **日期**：2026-12-07
- **关联决策**：[ADR-0004](./0004-shared-ui-packages-and-interaction.md)、[ADR-0005](./0005-shared-ui-packages-and-fushi-md3e.md)、[ADR-0007](./0007-unified-widget-board-and-fushi-scope.md)、[ADR-0008](./0008-pluggable-design-system-themes.md)、[ADR-0009](./0009-three-mode-sidebar-fushi-and-spring-motion.md)、[ADR-0016](./0016-library-first-flutter-ui.md)、[ADR-0021](./0021-retire-standalone-app-shells.md)

## 决策背景

1. `venire_design_system` 现状是「手搓组件 + 选择性透出第三方」的混合体：`VenireSurfaceCard`、`VenireBadge`、`VenireSegmentedTabs`、`VenireToast` 等核心表面与控件是手搓 `Material + InkWell + Container`，未复用已透出的 `M3ECard` / `M3EChip` / `M3ESegmentedButton`，与 [ADR-0016](./0016-library-first-flutter-ui.md)「UI 组件必须复用，禁止手搓」相悖。
2. 上游已有两套成熟底座未被系统性接入：
   - **FlClash `prism_ui`**（`vendor/FlClash/plugins/prism_ui`，149 个 dart 文件）已通过 `path` 零拷贝直连，但 Venire 仅接入 25 个入口；底栏（`navigation_dock.dart` / `foot_bar.dart` / `bar_item_presence.dart`）、进度加载（`loading.dart` / `skeleton.dart` / `null_status.dart`）、列表（`list_row.dart` / `prism_list.dart` / `sliver_list/`）、图表（`line_chart.dart` / `proportion_bar.dart`）、弹层（`paged_sheet.dart` / `form_sheet.dart` / `sheet_header.dart`）等高价值能力全部未接入。
   - **Rossi `CalmUI`**（`vendor/rossi/lib/ui/components/calm_*.dart` 5958 行 + `lib/ui/theme/calm_theme.dart` 976 行）是一套自研的跨端人机工学组件体系，Venire 侧只有 6 个近似对应物，其余 30+ 类零对应。
3. **CalmUI 可干净移植**：`calm_*.dart` 的 import 只有 `material_ui`（pub 包）+ 自身 `calm_theme.dart`；`calm_theme.dart` 只有 `dart:ui` / `flutter/foundation` / `material_ui`。零 `zephyr/icons`、零 `global_setting`、零 `strings.g` 依赖。CalmUI 是 Rossi 自研（非 FlClash 移植），可自由改造。
4. **Rossi 设置层不可移植**：`vendor/rossi/lib/page/setting/common/`（`setting_ui.dart` 502 / `setting_group.dart` 197 / `setting_scroll_spy.dart` 1062 / `setting_browser.dart` 909 等）依赖 5 个 zephyr 私有模块（`icons` / `config/global/global_setting` / `widgets/motion/*` / `widgets/spring_lens/elastic_press` / `widgets/{fluent_dropdown,popup_panel,toast,common_popup}`）。
5. **形状与动效存在三套并行真源**：
   - Venire `VenireShapes`（`expressive_shapes.dart`，7 档圆角 4/8/12/16/24/28/999 + 超椭圆令牌）与 `VenireMotion`（`expressive_motion.dart`，4 个临界阻尼弹簧，零过冲）；
   - prism `shape.dart` 的 `AppCorner`（xs 4 / sm 8 / **md 16** / lg 20 / xl 24 / xxl 28 / **full 1000**）与 `motion.dart`（`dropletSpring` mass 1 / stiffness 165 / ratio 0.8、`fadeTabDuration` 220ms）；
   - Rossi `ExpressiveMotion`（`lib/widgets/motion/expressive_motion.dart`，stiffness 460 / ratio 1.0）。
   - CalmUI 自身**零 radius 令牌、零弹簧**：全域 `RoundedSuperellipseBorder` 命中 0 次，一律内联 `BorderRadius.circular`（圆弧）+ 内联 `Duration` / `Curves.easeOutCubic`。
   - Venire `VenireShapes` 的 `medium=12` / `full=999` 与 prism `AppCorner` 的 `md=16` / `full=1000` 数值直接冲突。
6. **底栏存在四方实现且语义错位**：
   - Rossi `CalmBottomNavBar`（`calm_navigation.dart:23`，胶囊选中 + 微徽章）；
   - prism `NavigationDock`（`navigation_dock.dart:518`，iOS 27 风格，硬要求 `NavigationDockDestination{glyph: Glyph, label}`）+ `FloatingFootBar{bar, body}`（`foot_bar.dart:13`）+ `BarItemPresence` / `BarItemGlyph`（`bar_item_presence.dart:97/836`）；
   - Ptilo 原版（Kotlin/CMP）`DockStyle{FLOATING_BOTTOM, DOCKED_BOTTOM, SIDE_RAIL}` / `DockLabelMode{SELECTED_ONLY, ALWAYS, ICON_ONLY}` / `GlobalHubAnchor` 5 档 / `MobileBubblePlacement` 3 档（`core/domain/src/commonMain/kotlin/org/ptilo/core/domain/Models.kt:140-200`），渲染用 MD3E `HorizontalFloatingToolbar` + `vibrantFloatingToolbarColors`；`DOCKED_BOTTOM` 是 `Surface(RoundedCornerShape(topStart/topEnd = 24.dp), tonalElevation = 3.dp)` + `navigationBarsPadding` + `Row(SpaceEvenly)`；
   - Venire `VenireFloatingNavigation`（`venire_floating_navigation.dart`）当前**用第三方 `salomon_bottom_bar` 实现**。
   - `module_ptilo` 的 `navigation.dockStyle` 实际存的是 `PtiloSidebarStyle{fushiExpressiveRail, floatingIslands, classicRail}`（`ptilo_navigation_shell.dart:168`），与原版 `DockStyle` 枚举不同名，是一处语义错位。
7. **图标体系天然同构**：Rossi `vendor/rossi/lib/icons/glyph.dart` 头部注明来源 FlClash（上游提交 841d6035 / ee6a4971），「相对原文只改了 import 路径，逻辑逐字未动」。因此 prism `NavigationDock` 要求的 `Glyph` 与 Rossi 图标零适配成本。
8. **小组件体系分层未完成**：`venire_widget_board`（897 行，**纯 Dart，无 flutter 依赖**）已按 [ADR-0007](./0007-unified-widget-board-and-fushi-scope.md)「底座复用 Rossi、契约融合 Ptilo」建立，但 Rossi 的 grid **渲染层**（`vendor/rossi/lib/workspace/widgets/grid/` 1669 行：`Grid` / `MotionGrid` / `SuperGrid` / `CardResizeHandle` / `CardLayoutScope` / `WorkspaceCardMetrics` / `defer_pointer`）仍在 rossi 私有。
9. **Ptilo 独有通用能力散落在模块内**：`ptilo_settings_preview_kit.dart`(400，零业务语义，3 个消费方)、`ptilo_masonry_grid.dart`(162)、`PtiloBentoTileSurface`(`ptilo_settings_sections.dart:567`)、`PtiloDetailBentoSurface` / `SectionHeader` / `MiniPill`(`ptilo_detail_bento_cards.dart:12/691/755`)，以及两个近乎逐行重复的 `PtiloMeWidgetCardShell`(`ptilo_me_widgets.dart:13`) 与 `PtiloSearchWidgetCardShell`(`ptilo_search_board_widgets.dart:15`)。
10. **死代码与重复**：`venire_bento_detail/lib/src/detail_presentation_host.dart`(648) 未在 barrel 导出、全仓零引用；`module_ptilo` 的 `PtiloSpatialAdaptiveEngine`(180) 与包内 `spatial_adaptive_engine.dart`(547) 重复；`module_prisma/pubspec.yaml:15` 声明 `venire_bento_detail` 依赖但零 import。
11. **CalmUI 组件层有 20+ 处中文硬编码**（`calm_controls.dart:77/84/91`、`calm_feedback.dart:1284/1520/1521/1522/1560`、`calm_layout.dart:45/201/202`、`calm_overlay_actions.dart:629/664/765`、`calm_selection.dart:397/417/425/473`、`calm_theme.dart:8-13/23`），而公共包按 [AGENTS.md](../../AGENTS.md) §5 不得硬编码中文、且各模块自带 slang 翻译表不做跨模块共享生成包。

## 核心决策

### 1. 底座 = `prism_ui`（零拷贝）+ Rossi 修改版

- **`prism_ui`** 以 git 依赖直连独立仓库 `https://github.com/chen08209/prism_ui.git`，固定 commit `cae9a43`（即原 `vendor/FlClash/plugins/prism_ui` 内嵌版本），零文件复制、不改上游源码，跟随独立仓库更新。pub.dev 0.1.3 缺少 `connected_button.dart` / `proportion_bar.dart`（Venire 实际 import），不可直接用作版本依赖；`ref/prism_ui` 仅为本地只读参考副本，不参与构建。
- **Rossi `CalmUI` 移植进 `venire_design_system/lib/src/calm/`**，1:1 镜像 rossi 文件名，作为「Rossi 修改版」底座；移植后按 Venire 令牌改造（见第 2 条）。
- **Calm 兼容为 opportunistic**（用户明确口径：「能兼容就兼容，不能也没事」）：**不冻结 `Calm*` API、不在 rossi 侧做 re-export shim、不为 Breeze 合并保留内联圆角**。凡与 Venire 令牌冲突处一律改造为继承 Venire 令牌。`vendor/rossi/lib/ui/**` 保持原样（108 个 `package:zephyr/ui/ui.dart` 引用零改动），Venire 侧独立演进，rossi 后续择机改为 re-export Venire。
  - 代价：rossi 与 Venire 的 calm 副本会分叉；收益：Venire 侧可自由继承超椭圆/弹簧，符合「形状系统直接继承」。

### 2. 形状系统直接继承，动效直接继承

- **形状**：`VenireShapes`（`expressive_shapes.dart`）为唯一真源。calm 移植版把内联 `BorderRadius.circular(n)` 改为 `VenireShapes.allShape(n)` / 对应语义令牌；`calm_theme.dart` 追加 `radius` 令牌字段（当前零 radius 字段）。prism `AppCorner` / `AppShape` 与 Venire 的数值冲突（`medium` 12 vs `md` 16、`full` 999 vs `full` 1000）以 Venire 为准，在 `venire_prism_bridge.dart` 的主题映射里覆盖，**不改 prism 源码**。
- **动效**：`VenireMotion`（`expressive_motion.dart`）仍为 Venire 临界阻尼空间弹簧与过渡时长的单一真源（calm 移植版把内联 `Duration` / `Curves.easeOutCubic` 改为 `VenireMotion` 临界阻尼曲线与时长；rossi `ExpressiveMotion` 后续择机改为 re-export `VenireMotion`）。在此基础上，FlClash `prism_ui` 的全量物理触感、拖拽手势、弹性按压、流光着色器、列表差分与路由转场套件（`motion.dart`、`navigation_dock.dart`、`switch.dart`、`checkbox.dart`、`slider.dart`、`goo.dart`、`theme_cross_fade.dart`、`keyed_animated_list.dart`、`drag_back.dart`、`dialog.dart`、`deferred_push.dart`、`route_motion_hold.dart` 等）以零拷贝方式接入，统一受 `VenireMotionTier` 四级动效系统门控（低等级不加载控制器、Ticker 与着色器）。
- **尺度**：`CalmMetrics`（`calm_theme.dart:457`，47 字段 3 档 desktop/tablet/phone）保留为跨端尺度令牌；prism `metrics.dart`（`listRowMinHeight` 44 / `pageToolbarHeight` 72 / `sheetToolbarHeight` 48 等）用于 prism 风格底栏与列表，两者不混用。

### 3. 进度与加载统一 Material 3 Expressive

| 组件 | 处置 |
| :--- | :--- |
| `CalmProgressBar`（`calm_display.dart:5`） | API 不变；内部 `LinearProgressIndicator` → `M3EProgressIndicator`（已在 `venire_design_system.dart` 透出），`value == null` 走不定长 |
| `CalmLoading`（`calm_feedback.dart:1470`） | `CircularProgressIndicator` → `M3ELoadingIndicator`（已透出） |
| `CalmBottomLoader` + `CalmBottomLoaderStatus`（`:1513`） | 保留状态机（loading / error / noMore），loading 分支换 `M3ELoadingIndicator`，文案改注入 |
| `CalmSkeletonBox`（`:1423`） | 保留 calm 闪烁；**另建** `VenireSkeletonBox` 包 prism `SkeletonText` / `SkeletonPill`（`skeleton.dart`）供 Venire 原生页使用 |
| prism `ActivityIndicator` / `LoadingBar`（`loading.dart`） | 只采用 `LoadingBar` 作页面顶部加载条；`ActivityIndicator` **不引入**（避免第三套 spinner） |
| prism `NullStatus` / `EmptyIllustration`（`null_status.dart`） | 作为 `VenireEmptyState`（`venire_feedback.dart:299`）的可选插画 |
| prism `LinearProgressIndicator`（`linear_progress.dart`） | **不引入**，与 M3E 重复 |

### 4. 底栏多风格合成（Rossi 底座 + FlClash 补充 + Ptilo 反向）

新文件 `lib/src/navigation/venire_dock.dart` + `venire_dock_renderers.dart`。

**契约（超集，兼容三方）**
- `VenireDockDestination{label, icon, selectedIcon, badgeCount, shortcut}`，`icon` 类型为 sealed `VenireNavIcon`（`glyph(prism Glyph)` / `icon(IconData)` / `widget(Widget)`）——一次覆盖 `CalmNavItem`(IconData)、`NavigationDockDestination`(prism Glyph)、`VenireFloatingDestination`(Widget)。
- `VenireDockStyle{calmBottom, calmRail, prismDock, expressiveFloating, expressiveDocked, legacySalomon}`。
- `VenireDockLabelMode{selectedOnly, always, iconOnly}`（1:1 取自 Ptilo `DockLabelMode`）。
- `VenireDockAnchor{bottomCenter, bottomStart, bottomEnd, floatingBeside, topBar}`（1:1 取自 `GlobalHubAnchor`）。
- `VenireBubblePlacement{floatingAboveDock, inBottomDock, inTopBar}`（1:1 取自 `MobileBubblePlacement`）。

**三层实现**
1. **Rossi 底座**：`CalmBottomNavBar` / `CalmNavRail` / `CalmSidebarItem` / `CalmNavItem` 移植版作为 `calmBottom` / `calmRail`。
2. **FlClash 补充**：`prismDock` = prism `NavigationDock` 包 `FloatingFootBar`（body 自动避让）+ `BarItemPresence.foot` / `BarItemGlyph` 做栏位进出场与 glyph 交换；用其静态 `heightOf` / `insetOf` / `restingLensesOf` 做布局与测试。建 `VenireGlyphRegistry` 把 `PtiloVectorIconData` 映射到 prism `Glyphs.*`，缺失项显式登记而非硬凑。
3. **Ptilo 反向补充**：`expressiveFloating` 复刻原版 `HorizontalFloatingToolbar` + `vibrantFloatingToolbarColors` 饱满悬浮胶囊（`PtiloNavigationDock.kt:300`、`AppScreen.kt:223`）；`expressiveDocked` 复刻 `DOCKED_BOTTOM`（topStart / topEnd 24dp、`tonalElevation` 3、`navigationBarsPadding`、`SpaceEvenly`）；`VenireDockAnchor.floatingBeside` 复刻右侧独立大号 Expressive 悬浮按钮。

**`VenireFloatingNavigation` 处置**：类名与构造签名**冻结**（[AGENTS.md](../../AGENTS.md) 明令「悬浮导航复用 `VenireFloatingNavigation`，禁止业务页重写选中文字伸缩、点击节流或选择动画」），内部改为按新增可选 `style` 分发（默认 `expressiveFloating`）。`salomon_bottom_bar` 降为 `VenireDockStyle.legacySalomon` 一个发布周期并标 `@Deprecated`，视觉对账截图通过后移除 pubspec 依赖。业务页仍只调 `VenireFloatingNavigation`，不重写。

**`navigation.dockStyle` 语义错位纠正**：新增 `navigation.dock.style`（存 `DockStyle.name`：`FLOATING_BOTTOM` / `DOCKED_BOTTOM` / `SIDE_RAIL`）与 `navigation.sidebar.style`（存 `PtiloSidebarStyle.name`）；`PtiloDockConfig.fromSettings`（`ptilo_navigation_shell.dart:168`）读新键，旧 `navigation.dockStyle` 仅作迁移回退（读时若等于 `PtiloSidebarStyle` 值则搬到 sidebar 键）。迁移写入走 [ADR-0018](./0018-ptilo-rustification-and-dual-bindings.md) 的 Rust `settings.set`，在 [docs/PTILO_MIGRATION_LEDGER.json](../PTILO_MIGRATION_LEDGER.json) 登记并出对账报告；同步改写 `ptilo_settings_panes_visual_nav.dart:260/369/403`、`ptilo_me_control_widgets.dart:351`、`ptilo_interactive_workspace.dart:464/488/724/755`。

### 5. 设置层留在 Rossi，不进 Venire

`setting_ui.dart` / `setting_group.dart` / `setting_scroll_spy.dart`(1062) / `setting_browser.dart`(909) 依赖 5 个 zephyr 私有模块，且 `module_ptilo` 已有自己的设置面板，收益低冲突高。Rossi 侧仅做依赖解耦：`scroll_spy` 从 `path: vendor/scroll_spy` 改 pub `scroll_spy: ^1.0.5`（单文件，需先 diff 确认与 pub 版一致）。

### 6. 小组件体系：Rossi grid 渲染层进新包 `venire_widget_grid`

- 新建 `flutter/packages/venire_widget_grid`（依赖 flutter + `venire_design_system` + `venire_widget_board`），移植 `grid.dart` / `motion_grid.dart` / `super_grid.dart` / `card_resize_handle.dart` / `card_layout_scope.dart` / `workspace_card_metrics.dart` / `defer_pointer.dart`（1669 行）。import 改写：`zephyr/workspace/model/workspace_grid_layout.dart` → `venire_widget_board`、`zephyr/icons` → prism glyph、`zephyr/widgets/motion/expressive_motion.dart` → `VenireMotion`、`zephyr/i18n/strings.g.dart` → 注入标签；`HiddenCardEntry` 的 `Glyph` 换 prism。
- **不塞进 `venire_widget_board`**：保持后者纯 Dart（可 `dart run` 直接验断言），[ADR-0007](./0007-unified-widget-board-and-fushi-scope.md) 决策不变。
- 合并两个重复卡片外壳：`PtiloMeWidgetCardShell`(`ptilo_me_widgets.dart:13`) + `PtiloSearchWidgetCardShell`(`ptilo_search_board_widgets.dart:15`) → `VenireWidgetCardShell`，落 `venire_widget_grid`（需 `M3EShapeKind`，不能进纯 Dart 包）。

### 7. Ptilo 独有通用能力反向上提

- **预览舞台**：`ptilo_settings_preview_kit.dart`(400) → `venire_design_system/lib/src/ui/venire_preview_stage.dart`，改名 `VenirePreviewStage` / `VenireStageLiveBadge` / `VenireVisualOptionCard<T>` / `VenireStageStatusChip` / `VenireStageArtworkTile`；`badgeText` / `testHintText` 改必填注入。3 个消费方（`ptilo_settings_reader_stage.dart` / `ptilo_settings_pulse_qr_stage.dart` / `ptilo_settings_browse_stage.dart`）改 import。
- **masonry**：`ptilo_masonry_grid.dart`(162) → `venire_design_system/lib/src/ui/venire_masonry_grid.dart`。
- **bento**：`PtiloBentoTileSurface`(`ptilo_settings_sections.dart:567`)、`PtiloDetailBentoSurface` / `SectionHeader` / `MiniPill`(`ptilo_detail_bento_cards.dart:12/691/755`) → `venire_bento_detail` 并去 Ptilo 前缀。
- **清理**：删 `venire_bento_detail/lib/src/detail_presentation_host.dart`(648，零引用死代码)；`module_ptilo` 的 `PtiloSpatialAdaptiveEngine`(180) 改用包内 `spatial_adaptive_engine.dart`(547)；移除 `module_prisma/pubspec.yaml:15` 空挂依赖。

### 8. i18n：公共包内不得出现中文字面量，也不得用 `context.t`

公共包是领域无关的，各模块按 [AGENTS.md](../../AGENTS.md) §5 自带 slang 翻译表、不做跨模块共享生成包。做法：
- 新增纯 Dart `VenireUiStrings`（**默认值为英文**）+ `VenireUiStringsScope` InheritedWidget；各模块用自身 slang 表注入。
- calm 移植版的全部中文默认值改为 `null`，`build` 里回退 `VenireUiStringsScope.of(context)`；`CalmSeed.label` 与 `CalmDensity.label` 从枚举移出，改为 `calmSeedLabel(context, seed)` / `calmDensityLabel(context, density)` 查注入表。
- 新增机械门禁 `test/no_hardcoded_cjk_test.dart`：扫 `lib/**` 的 CJK 正则，命中即红。

### 9. 补齐 `prism_ui` 全量动效与高价值交互能力（零拷贝接入，含防重名门面）

**按需 re-export（无符号冲突）**：
- 原有入口：`press_sparkle.dart`（`PressSparkles`）、`press_surface.dart`（`PressSurface`）、`effect.dart`（`commonProxyDecorator`）、`sortable.dart`（`SortableItem` / `SortHandle` / `DisclosureIndicator` / `DetailButton` 等）、`list_row.dart`（`ListRow` / `ListRowAlignment`）、`prism_list.dart`（`PrismListView` / `SliverPrismList` / `PrismReorderableListView` / `SliverPrismReorderableList`）、`sliver_list/`（`SuperSliverList` / `ListController` / `ExtentList` 等）、`line_chart.dart`（`LineChart`）、`proportion_bar.dart`（`ProportionBar`）、`paged_sheet.dart`（`PagedSheetRoute` / `PagedSheet` / `NestedPagedSheet`）、`form_sheet.dart`（`FormSheetRoute`）、`sheet_header.dart`（`SheetDragHandle` / `SheetToolBar` / `FloatingHeader` / `FloatingHeaderBody` / `SheetOverhangLift`）、`search_field.dart`（`SearchField`）、`banner.dart`（`BannerHost` / `BannerLevel`）、`segmented_control.dart`（`SegmentedControl`）、`connected_button.dart`（`ConnectedButtonGroup` / `ConnectedButton` / `ConnectedButtonBar`）、`shapes/`（M3 形变动画，按需前缀导入）。
- **2026-12-07 新增全量动效与交互原语**：
  - 触感与表面物理：`navigation_dock.dart` 追加 `ElasticPress` / `ElasticHover` / `ElasticButton` / `ElasticPressHandle`；`goo.dart`（`GooSurface` / `GooPane`）；`card_surface.dart`（`CardSurface` / `PressLook`）；`button.dart`（`MoreActionButton` / `TonalButton` / `TonalButtonGroup` / `TonalButtonSize` / `TonalButtonTheme`）；
  - 切换、列表与图标：`theme_cross_fade.dart`（`ThemeCrossFade`）；`keyed_animated_list.dart`（`KeyedAnimatedList`）；`icons/animated_glyph.dart`（`AnimatedGlyph`）；`icons/caption_icon.dart`（`CaptionGlyph` / `CaptionIcon`）；`loading.dart` 追加 `ActivityPresence`；`selection_mark.dart`（`SelectionCheck` / `SelectionBadge`）；`slider.dart`（`SliderShape`）；`motion.dart` 追加 `fadeTabDuration` / `fadeTabCurve` / `frameIntervalOf`；
  - 路由、弹窗与滚动：`drag_back.dart`（`DragBackRouteMixin`）；`dialog.dart`（`AlertHostRoute` / `AlertMotionRouteMixin` / `showFloatingDialog`）；`deferred_push.dart`（`DeferredPushRouteMixin` / `ArrivalHold`）；`route_motion_hold.dart`（`RouteMotionHoldMixin` / `RouteSettledMixin` / `ArrivalCacheExtentBuilder` / `ArrivalCacheExtentMixin` / `NextFrame` / `isRouteMoving`）；`popup.dart`（`AnchoredPopupRoute` / `PopupAnchor` / `PopupMenuSection` / `PopupValueText`、`PopupPlacement`）；`caret_popup.dart`（`CaretPopupLayout`）；`context_menu.dart`（`ContextMenuRegion`）；`scroll.dart`（`FloatingScrollbar` / `ScrollToEndBox`）；`scroll_behavior.dart`（`NextClampingScrollPhysics` / `FollowEndScrollPhysics` / `ScrubbableScrollPosition`）；`text_loupe.dart`（`TextLoupe`）。

**门面封装（解决符号冲突并接入 `VenireMotionTier` 门控）**：
- `switch.dart`、`checkbox.dart`、`slider.dart` **不再排除**，因与 Flutter/M3E 同名而不裸导出，改由 `VenireSwitch`、`VenireCheckbox`、`VenireSlider`（`venire_prism_controls.dart`）封装导出：在 `standard` / `rich` 等级直连 FlClash 可拖拽开关、描边动画复选框与分段缺口滑块，自动保障 `VenirePrismThemeBridge` 上下文；在 `reduced` 退化至 `M3ESwitch` / `M3ECheckbox` / SDK `Slider`；在 `off` 挂载零 `AnimationController` 静态实现。
- `ElasticPress` / `ElasticHover` / `ElasticButton`、`GooSurface` / `GooPane`、`ThemeCrossFade`、`PressSurface`、`AnimatedGlyph`、`KeyedAnimatedList` 与 `showVenireFloatingDialog` 提供对应的 `Venire*` 等级门控包装（`venire_prism_motion_wrappers.dart`）。

**仍不直接导出**（与 Material / M3E 裸控件同名或被 M3E/Calm 替代）：`common_button.dart`、`card.dart`、`chip.dart`、`text_field.dart`、`input.dart`、`input_border.dart`、`linear_progress.dart`、`loading.dart` 的 `ActivityIndicator`、`dialog.dart` 的 `AlertDialog`、`popup.dart` 的 `PopupMenuItem`、`scroll.dart` 的 `Scrollbar`、`tab_view.dart` 的 `TabController` / `TabBarView`。

**保持 LiquidGlass 禁用**：`venire_prism_bridge.dart` 的 `LiquidGlassScope(enabled: false)` 默认保持关闭（符合 [ADR-0008](./0008-pluggable-design-system-themes.md)）；上述全量 FlClash 动效与物理控件在纯 M3E 表面上均可完整运行。`venire_more_menu.dart` 不直接 import `liquid_glass.dart`，改由 `venire_prism_bridge.dart` 提供 `venireMenuShadows` 桥接辅助函数，避免上游语义变更直接波及菜单层。

### 10. 动效等级系统 `VenireMotionTier` 与零开销按需加载

为同时满足「全量丰富 FlClash 动效」与「低端设备/省电模式下节省 CPU 与内存占用」的双重目标，在 `venire_design_system` 中引入四级动效等级体系（`VenireMotionScope` + `VenireMotionTier`）：

| 等级 | 定位 | 拖拽开关/复选/滑块 | 空间弹簧与转场 | `KeyedAnimatedList` | `ElasticPress` / `GooSurface` | `PressSparkles` 着色器 / `ThemeCrossFade` 快照 / `AnimatedGlyph` | 响应光效 `VenireActionGlowLayer` |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `off` | 极致省电零负载 | 静态无控制器实现 | 关闭（时长归零，注入 `MediaQuery.disableAnimations = true`） | 退化为普通 `ListView` | 不挂载（透传子树） | 全部不挂载（零 `AnimationController` / `Ticker` / `FragmentProgram` / `ui.Image`） | 不挂载（零 `Ticker` / `CustomPaint` / `DotLayers`） |
| `reduced` | 精简清晰过渡 | 退化 `M3ESwitch` / `M3ECheckbox` / SDK `Slider` | 缩短过渡（≤ 150ms） | 退化为普通 `ListView` | 不挂载 | 全部不挂载 | 不挂载（零 `Ticker` / `CustomPaint` / `DotLayers`） |
| `standard` | 标准物理动效 | FlClash `Switch` / `Checkbox` / `Slider` | 全量 `VenireMotion` 弹簧与弹性抽屉/弹窗 | 启用 | 不挂载 | 全部不挂载（`VenirePressSurface` 的 `ink` 降级为 `tint`，不加载 `.frag` 着色器） | 仅柔和核心光晕与播放/暂停爆发（无粒子、无蓄力、无等待/方向扫流） |
| `rich`（默认） | 全量 FlClash 质感 | FlClash `Switch` / `Checkbox` / `Slider` | 全量 `VenireMotion` 弹簧与弹性抽屉/弹窗 | 启用 | 启用 | 全量启用 | 全量 1:1 Yoin（19 种光效 + 六角点阵 `TapDots` + 蓄力汇聚 + 等待扫光 + 方向扫流） |

- **真不加载原则**：低等级不是把 `duration` 调成 `0` 了事，而是在 `build` 阶段根本**不创建/不挂载**对应的 `StatefulWidget`、`AnimationController`、`Ticker`、`RenderObject`（`GooSurface`）、离屏快照层（`ThemeCrossFade`）或 `FragmentProgram` 着色器（`PressSparkles`），切实降低 CPU、GPU 与内存开销。
- **系统无障碍协同**：当宿主 `MediaQuery.disableAnimationsOf(context) == true` 且 `respectSystemDisableAnimations == true` 时，有效等级自动钳制至 `VenireMotionTier.off`。
- **持久化契约**：设置键 `appearance.motionTier`（取值 `off` / `reduced` / `standard` / `rich`，默认 `rich`）写入 Rust SQLite，并与旧键 `appearance.reducedMotion` 保持双向兼容同步（`off` / `reduced` ↔ `true`，`standard` / `rich` ↔ `false`）。

## 验证门禁

按 [ADR-0006](./0006-parity-and-verification-gates.md) 三层覆盖：Venire 包单测 → 适配层接线测试 → 上层 UI 测试与截图对账。

**新增测试**（`flutter/packages/venire_design_system/test/`）
- `calm_widget_smoke_test.dart`：移植组件在 `CalmTheme` 与 `VenireTheme` 双主题下 pump。
- `venire_motion_spring_test.dart`：断言 `damping == 2 * sqrt(k * m)`、零过冲（当前完全缺失）。
- `venire_shapes_values_test.dart`：圆角数值断言（现有只断言类型）。
- `venire_dock_style_test.dart`：6 风格 × 3 labelMode × 5 anchor 组合。
- `no_hardcoded_cjk_test.dart`：扫 `lib/**` CJK 正则。
- `venire_preview_stage_test.dart`、`venire_widget_grid_test.dart`（新包）。

**修改测试**
- `venire_superellipse_shapes_test.dart`：现有断言全部保留（calm 移植版已改超椭圆，应更绿），补 calm 目录的形状断言。
- `expressive_settings_list_test.dart`：保留 `M3ECard` 拼接圆角 + 按压形变断言。
- `venire_floating_navigation_test.dart`：现有 7 个 `testWidgets` 保留（API 冻结），新增 `style` 参数覆盖。

**门禁命令**
- `flutter analyze` + `flutter test`（`venire_design_system` / `venire_widget_board` / `venire_widget_grid` / `venire_bento_detail`）。
- rossi 侧 `flutter analyze` + 全量 widget 测试（因不做 shim，108 个 `package:zephyr/ui/ui.dart` 引用应天然零影响）。
- 底栏：`task verify:migration` 贴命令行原始输出 + 各风格原版（CMP）/ Venire 截图并排对账（`docs/parity/reports/dock_*.md`，按 [docs/VISUAL_SCREENSHOT_PARITY_GUIDE.md](../VISUAL_SCREENSHOT_PARITY_GUIDE.md)）。

**汇报红线**：按 [AGENTS.md](../../AGENTS.md) §4，严禁宣称「已完整迁移 / 1:1 完成」，一切以 `VERIFIED / TOTAL` 实测数字为准。

## 后续影响

- `venire_design_system` 从「手搓 + 选择性透出」转为「prism_ui 零拷贝 + CalmUI 修改版 + M3E 控件」三层底座；`venire_superellipse_shapes_test.dart` 门禁覆盖面扩大。
- `vendor/rossi/lib/ui/**` 与 Venire 侧 calm 副本将分叉，rossi 后续择机改为 re-export Venire 以重新收敛。
- `salomon_bottom_bar` 在一个发布周期后移除；`VenireFloatingNavigation` API 不变，业务页零改动。
- `module_ptilo` 的 `navigation.dockStyle` 键迁移需在账本登记并出对账报告。
