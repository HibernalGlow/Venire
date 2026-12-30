# V29-R187-HEL-WIRE-APP-CHROME

- **日期**：2026-12-30
- **状态**：已完成真实入口接线并通过 `bun build` 校验
- **约束核对**：未改动 `appStartupCache.ts`、`appFallbackData.ts`、`appBackendController.ts`、`expressive_theme.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl` 及 `vendor/`。

## 改动文件与行数

- 修改：`nsh/workbench/App.tsx`（**466 行**，满足 `<= 490` / `<= 520`）
- 新增：`nsh/workbench/src/appShellChromeHost.tsx`（**109 行**，满足 `<= 600`）

## 真实页面新增 import

1. `nsh/workbench/App.tsx`
   - 从 `./src/appShellChromeHost` 导入 `AppFloatingNotificationsOverlay`、`AppShellChromeScope`、`createAppNotificationCenter`、`publishAppShellErrorNotification`
2. `nsh/workbench/src/appShellChromeHost.tsx`
   - 从 `../../packages/venire-ui/src/components/chrome/venire_window_chrome_parity` 导入 `VenireWindowChromeScope`、`VenireWindowChromeMetrics`、`VENIRE_ZERO_SIZE`、`detectVenireTargetPlatform`、`isVenireWindowMaterialSupported`、`reservesTrafficLightInset`、`type VenireTitleBarStyle`
   - 从 `./flutter_parity/venire_notifications_core` 导入 `VenireAppNotification`、`VenireNotificationCenter`、`VenireTopNotificationPosition`
   - 从 `./flutter_parity/venire_notifications_widgets` 导入 `VenireFloatingNotificationHost`、`VenireNotificationScope`

## 根渲染树接线与用户肉眼可见变化

- `App.tsx` 在 `VenireExpressiveThemeProvider` 内使用 `AppShellChromeScope` 包裹根视图，真实挂载 **`VenireWindowChromeScope`**（桌面端 `fused`、紧凑/移动视图 `native`，计算 `topInset`/`trafficLightsArea`/`sidebarMaterialEnabled`）与 **`VenireNotificationScope`**（全应用共享单一 `VenireNotificationCenter` 实例）。
- 在根 `relative` 视图末尾挂载 `AppFloatingNotificationsOverlay` -> **`VenireFloatingNotificationHost`**（按 `isCompact` / `sidebarExpanded` 自动对齐 `startInset`：`0` / `220` / `68`）。
- 原先仅 `console.warn` 与写入未渲染 `shellError` 的 `reportShellError`，现已真实调用 `publishAppShellErrorNotification(...)` 发布错误通知，运行时如 `setDarkMode` / `setSidebarExpanded` / `saveSession` / `switchActiveWorkspace` 失败，界面顶部会真实弹出可关闭的浮动错误胶囊通知（4 秒自动消失）。

## 验证结果

- `bun build App.tsx --outdir=/tmp/venire-r187-check --target=browser --packages=external`：240 modules，79ms，零报错。
- `bun build src/appShellChromeHost.tsx --outdir=/tmp/venire-r187-host --target=browser --packages=external`：5 modules，13ms，零报错。
- 未并发运行 cargo `nsh check`。
