# Handoff: `[V28-BIG-NSH36-DOC-AUDIT-R33]` `expressive/` 全目录导出与 API 清单收口

- **任务 ID**: `NSH-36`
- **日期**: 2026-12-28T01:02-08:00
- **整体结论**: `READY_FOR_COORDINATOR_MERGE`（导出清单零内部冲突、零 `venire-ui/src/index.ts` 冲突；严禁本轮代改 `venire-ui/src/index.ts`，由 coordinator 统一合入）
- **提交状态**: 未执行 `git commit`

## 冲突校验汇总

- 扫描目录：`nsh/packages/venire-ui/src/components/expressive/`（19 个实现文件 + `index.ts`）
- 导出符号总数：**`250`** 个（含值导出与类型导出）
- 内部同名冲突：**`0`**（`{}`）
- 与 `nsh/packages/venire-ui/src/index.ts`（含直接导出与 1 层 `export *`）同名冲突：**`0`**（`[]`）
- **禁改合规**：未修改 `nsh/packages/venire-ui/src/index.ts`、`App.tsx`、`theme.json`、`ledger/`、`vendor/`、`flutter/`。

## 可直接合入 `venire-ui/src/index.ts` 的零冲突导出语句

```ts
// Material 3 Expressive (M3E) foundations & thin adapters (`NSH-36`)
export * from "./components/expressive";
```

或按分批显式合入（与 `components/expressive/index.ts` 完全等价）：

```ts
export * from "./components/expressive/expressive_theme";
export * from "./components/expressive/expressive_motion";
export * from "./components/expressive/expressive_shapes";
export * from "./components/expressive/VenireShapedWidgets";
export * from "./components/expressive/VenireExpressiveAvatar";
export * from "./components/expressive/VenireSettingsToggleList";
export * from "./components/expressive/VenireFloatingDock";
export * from "./components/expressive/VenireSuperellipse";
export * from "./components/expressive/VenireSurfaceTint";
export * from "./components/expressive/VenireCoverTintedBentoCard";
export * from "./components/expressive/VenireTriCheckbox";
export * from "./components/expressive/VenireSwipeToggleCapsule";
export * from "./components/expressive/VenireMetaphorSegmentedSlider";
export * from "./components/expressive/VenireTactileDockCluster";
export * from "./components/expressive/VenireControlDial";
export * from "./components/expressive/VenireNonModalSideDrawer";
export * from "./components/expressive/VenireActionGlowLayer";
export * from "./components/expressive/VenireAutoMotion";
export * from "./components/expressive/VenireEnergyDecorators";
```

## 19 文件完整 API、`nsh-m3@0.3.3` 复用与无障碍矩阵

| 文件 | 行数 | `a11y` | `nsh-m3@0.3.3` 复用 | 值导出数 | 类型导出数 | 核心导出组件 / 函数 |
| --- | ---: | ---: | --- | ---: | ---: | --- |
| `expressive_theme.tsx` | 473 | 0 | `M3`, `ThemeProvider`, `ColorOverrides`, `ColorRole`, `ComponentDefaults`, `M3Theme`, `SchemeVariant`, `Shapes`, `ThemeOptions`, `Typography` | 9 | 7 | `VENIRE_PALETTE_PRESETS`, `VENIRE_PALETTE_PRESET_ORDER`, `resolveVenireThemeSeed`, `buildVenireM3ThemeOptions`, `VenireExpressiveThemeProvider`, `useVenireExpressiveTheme` |
| `expressive_motion.tsx` | 445 | 0 | —（纯物理/动效） | 17 | 7 | `VENIRE_CRITICAL_SPRINGS`, `VENIRE_MOTION_DURATIONS`, `isCriticallyDamped`, `evaluateVenireSpringCurve`, `resolveVenireMotionSpec`, `buildVenireLayoutSpring`, `VenireMotionScope`, `useVenireMotion`, `useVenireMotionRole` |
| `expressive_shapes.tsx` | 341 | 0 | `MaterialShape` | 21 | 8 | `VENIRE_EXPRESSIVE_SHAPES`, `VENIRE_WIDGET_CONTAINER_POOL`, `VENIRE_ENTITY_SHAPES`, `VENIRE_SHAPE_PRESETS`, `createVenireShapeConfigFromKeyValues`, `resolveSurfaceShapeKind`, `VenireShapeScope`, `useVenireShapeConfig` |
| `VenireSuperellipse.tsx` | 344 | 0 | —（Canvas/SVG 轮廓） | 10 | 4 | `VENIRE_SHAPE_TOKENS`, `superellipseAll`, `clampSuperellipseCorners`, `buildSuperellipseSvgPath`, `traceSuperellipsePath`, `VenireSuperellipseSurface` |
| `VenireSurfaceTint.tsx` | 303 | 0 | `M3` | 13 | 4 | `VENIRE_SURFACE_TINT_TOKENS`, `contrastRatio`, `guardDarkCalmContainer`, `ensureMinContrast`, `deriveCoverTintedSurface` |
| `VenireCoverTintedBentoCard.tsx` | 240 | 1 | `ButtonGroup`, `ButtonGroupItem`, `Icon`, `Shape` | 1 | 3 | `VenireCoverTintedBentoCard` |
| `VenireShapedWidgets.tsx` | 302 | 3 | `ColorRole`, `Icon`, `MaterialShape`, `Shape` | 4 | 5 | `VenireShapedBox`, `VenireShapedButton`, `VenirePageBadge`, `VenireTonalIconBadge` |
| `VenireExpressiveAvatar.tsx` | 268 | 2 | `Avatar`, `AvatarTone`, `CHECK`, `ColorRole`, `Icon`, `MaterialShape`, `Shape` | 5 | 2 | `VenireExpressiveAvatar`, `resolveExpressiveAvatarInitials`, `resolveExpressiveAvatarPlaceholderColors`, `resolveExpressiveAvatarShape` |
| `VenireSettingsToggleList.tsx` | 206 | 2 | `Switch` | 3 | 4 | `VenireSettingsToggleList`, `resolveSegmentedListPosition`, `resolveSegmentedListCorners` |
| `VenireFloatingDock.tsx` | 147 | 4 | `Icon`, `Toolbar` | 3 | 3 | `VenireFloatingDock`, `VENIRE_DOCK_LABEL_MODES`, `shouldShowDockLabel` |
| `VenireTriCheckbox.tsx` | 141 | 1 | `CHECK`, `Checkbox`, `Icon`, `REMOVE` | 3 | 3 | `VenireTriCheckbox`, `nextVenireTriState`, `DEFAULT_VENIRE_TRI_STATE_LABELS` |
| `VenireSwipeToggleCapsule.tsx` | 367 | 3 | `Tooltip` | 4 | 3 | `VenireSwipeToggleCapsule`, `resolveSwipeToggleTravel`, `resolveSwipeToggleCommit` |
| `VenireMetaphorSegmentedSlider.tsx` | 444 | 4 | `ButtonGroup`, `ButtonGroupItem`, `ColorRole`, `Icon`, `MaterialShape`, `Shape`, `Slider` | 6 | 6 | `VenireMetaphorSegmentedSlider`, `VenireDotMatrixMetaphor`, `VenireMorphTrailMetaphor` |
| `VenireTactileDockCluster.tsx` | 333 | 5 | `ButtonGroup`, `IconButton`, `Tooltip` | 2 | 3 | `VenireTactileDockCluster`, `resolveVenireTactileDockMode` |
| `VenireControlDial.tsx` | 766 | 6 | `ADD_CIRCLE`, `Badge`, `ButtonGroup`, `ButtonGroupItem`, `CLOSE`, `Icon`, `IconButton`, `Shape` | 12 | 8 | `VenireControlDial`, `VenireControlDialThumb`, `VenireControlDialPreview`, `resolveVenireDialPlacement`, `normalizeVenireDialBindings` |
| `VenireNonModalSideDrawer.tsx` | 198 | 2 | `CLOSE`, `Divider`, `Icon`, `IconButton` | 2 | 2 | `VenireNonModalSideDrawer`, `computeVenireSideDrawerWidth` |
| `VenireActionGlowLayer.tsx` | 1214 | 3 | —（Canvas 2D 光晕） | 11 | 10 | `VENIRE_ACTION_GLOW_METRICS`, `createVenireGlowPalette`, `VenireActionGlowController`, `VenireActionGlowLayer`, `VenireActionGlowTrigger` |
| `VenireAutoMotion.tsx` | 707 | 0 | —（共享飞行与自动布局） | 11 | 13 | `VENIRE_AUTO_MOTION_CONSTANTS`, `resolveSharedFlightFrame`, `VenireSharedOriginScope`, `VenireSharedOriginAnchor`, `VenireSharedFlightOverlay`, `VenireAutoLayout`, `VenireAutoSize` |
| `VenireEnergyDecorators.tsx` | 933 | 1 | `Badge`, `Icon`, `MaterialShape`, `Shape` | 11 | 7 | `VENIRE_ENERGY_ACCENT_FAMILIES`, `VENIRE_ENERGY_OVERLAP_PAIRS`, `VenireEnergyOverlapBadge`, `VenireEnergyHeaderHorizon`, `VenireEnergyHaloDecorator`, `VenireEnergyOverlapLab` |

## 备注与后续建议

- 全部 19 个文件中仅 `VenireActionGlowLayer.tsx`（1214 行）超过 1000 行，建议后续合入后按 painter / controller / component 拆分。
- 注：合入 `nsh/packages/venire-ui/src/index.ts` 前，请 coordinator 在宿主机执行 `cd nsh/workbench && nsh check --offline && nsh test --offline ExpressiveShowcase.test.tsx` 完成 R29/R30/R32 新增用例验证。
