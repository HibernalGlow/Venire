# 20261230-r182_hel-port-shell-a — venire_shell_ui 布局蓝图与视口 1:1 移植

- 任务ID：`V29-R182-HEL-PORT-SHELL-A`
- 产出文件：`nsh/workbench/src/flutter_parity/venire_shell_ui/layout_and_viewport.tsx`
- 真源目录：`flutter/packages/venire_shell_ui/lib/src/`
  - `expressive_layout_blueprint.dart`
  - `expressive_screen_layout.dart`
  - `venire_viewport_scope.dart`
  - `venire_window_service.dart`
  - `venire_window_target.dart`

## 已复刻的 Flutter 同名导出符号（13/13 + 求解纯函数）

- `ExpressiveFormFactor`（5 档断点及 `isCompact` / `supportsNavigationRail` / `supportsDualPane`）
- `ExpressivePaneSplitMode`（`single` / `dualPane` / `hingeAware`）
- `ExpressiveLayoutRhythm`（`standard` / `dense` / `editorial` 预设及 `gutterFor`）
- `ExpressiveResolvedLayout`（`isCompact` / `isDesktop` / `toBlueprintSummary`）
- `resolveExpressiveLayoutMetrics`（断点与竖直铰链 `DisplayFeature` 纯函数求解器）
- `ExpressivePaneScope`（Context Provider + `maybeOf` / `of`）
- `ExpressiveScreenLayout`（6 槽位声明式布局、`onLayout` 响应、`ExpressivePaneScope` 发布）
- `ExpressiveSectionContainer`（标题/副标题/图标/尾槽/可点击头带 `accessibilityLabel`）
- `VenireViewportClass`（`compact` / `medium` / `expanded` 及 `fromWidth`）
- `VenireViewportScope`（Context Provider + `maybeOf` / `widthOf` / `classOf` / `isCompactOf` / `isManualOverrideOf` / `inSwimlaneOf`）
- `VenireResponsiveContainer`（`onLayout` 捕获宽度、`inSwimlane` / `forcedViewportClass` / `viewportClassResolver`）
- `VenireWindowMode`（`singleWindow` / `desktopMultiWindow` / `androidMultiTask`）
- `VenireWindowService`（监听通知、`android` 工厂、`broadcastAndroidAppearance`、`dispatchAndroidHandoff`、`setAndroidInboundHandler`、窗口开关/置顶快捷方式）
- `VenireWindowTarget`（不可变窗口标识、`isModuleWindow` / `key` / `equals` / `toString`）

## 约束核对

- 未使用 `run_command` / `grep_search` / `list_dir`
- 无箭头函数 `style` / `accessibilityLabel` / `accessibilityState`，无 `numberOfLines` / `accessibilityRole`
- 复用 `useVenireExpressiveTheme()` 语义色，未触碰未定义 token
- `role="button"` 已配备准确中文 `accessibilityLabel`
- 未改动 `App.tsx` / `vendor/` / `theme.json` / `venire-ui/src/index.ts` / `ledger/` / `done_queue.jsonl`
- 零编译；类型检查、测试与构建由宿主机 AGY 兜底
