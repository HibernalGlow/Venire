# R186-HEL-PORT-DS-ROOT2 Handoff

- **日期**: 2026-12-30
- **任务**: Flutter → NSH 1:1 迁移 `venire_design_system` 根导航与 Prism（7 个源文件）
- **产物**: `nsh/workbench/src/flutter_parity/venire_design_system/root_nav_and_prism.tsx`（451 行，<= 580 行限制）
- **未改动**: `App.tsx`、共享热点、`vendor/`、`venire_swimlane`、`venire_telegram_ui`、`done_queue.jsonl`

## 源 Dart → NSH 同名导出核对

1. `venire_prism_bridge.dart`: `PrismColorScheme`, `toPrismColorScheme`, `VenirePrismUiLocalizations`, `VenirePrismUiLocalizationsDelegate`, `kVenireMaterialUiLocalizationsDelegates`, `venireMenuShadows`, `VenirePrismThemeBridge`（含 `.isBridged` / `.ensure` / `.adapt`）
2. `venire_prism_controls.dart`: `VenireMotionTier`, `tierFlags`, `VenireSwitch`（`nsh-m3` `Switch` + `off` 静态态）, `VenireCheckbox`（含三态与 `isCircle`）, `VenireSlider`（`nsh-m3` `Slider`，已对 `SliderValue` 解包为数值）
3. `venire_prism_motion.dart`: `EntryTransition`, `EntryTransitions`, `UnfoldMotion`, `ArrivingSimulation`, `snapSheetDetents`, `AnimatedEntries`, `AnimatedVisibility`, `CollapsibleGroup`, `CollapsibleHeader`, `SliverCollapsibleGroups`, `SliverCollapsibleSection`, `FadeBox`, `FadeScaleBox`, `FadeScaleEnterBox`, `FadeScaleEnterTransition`, `FadeSlideEnterTransition`, `FadeThroughBox`, `FadeThroughTransition`, `PageTransitionSwitcher`, `OpenContainer`, `OpenContainerTransition`, `CardRouteMixin`, `HomeRoute`, `PressRegion`, `SideSheet`, `ModalSideSheetRoute`, `showModalSideSheet`, `SnapSheetRoute`, `VenireRetainedTabSwitcher`, `VenireRetainedPanelSwitcher`, `VenireStateSwitcher`, `VenireMotionSwitcher`, `VenireMotionVisibility`, `VenireStaggeredEntrance`, `VenireAdaptiveSheet`
4. `venire_prism_motion_wrappers.dart`: `VenireElasticPress`（含 `buttonStyle`/`materialUiButtonStyle`）, `VenireElasticHover`, `VenireElasticButton`, `VenireGooSurface`, `VenireGooPane`, `VenireThemeCrossFade`, `VenirePressSurface`, `VenireAnimatedGlyph`, `VenireKeyedAnimatedList`, `showVenireFloatingDialog`
5. `venire_floating_navigation.dart`: `VenireDockStyle`, `VenireDockLabelMode`, `VenireDockAnchor`, `VenireFloatingDestination`, `VenireFloatingNavigation`（含 `calm*`/`prismDock` 自动降级至 `expressiveFloating`）
6. `venire_more_menu.dart`: `PopupPlacement`, `VenireMoreMenuItem`, `showVenireAnchoredMenu`, `showVenireAnchoredPopover`, `VenireMoreMenuButton`
7. `venire_navigation_kit.dart`: `VenireSidebarMode`, `nextVenireSidebarMode`, `VenireNavItemSpec`, `VenireSidebarNavTile`, `VenireAdaptiveSidebar`

## 验证结果

- **静态核对**: 已通过
  - 行数 `451`（<= 580）
  - 仅使用 `Scroll` / `View` / `cleanup`（无 `ScrollView` / `Pressable` / `TextInput` / `onCleanup`）
  - 相对路径使用 4 层 `../../../../packages/venire-ui/src/...`
  - `Slider` 回调已通过 `Array.isArray(v) ? v[0] : v` 取数值
  - 普通 `<View role="button">` 的 `accessibilityLabel` 均为 `string`
  - 无 `Image` 非法 `resizeMode`、无非法 `pointerEvents` 样式字段
- **`nsh check`**: 沙箱环境 PATH 未找到 `cargo`（`run cargo metadata: No such file or directory (os error 2)`），已按约束回退为静态核对记录。
