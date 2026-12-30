# 20261230-r181_hel-port-win-chrome

- **任务**: `V29-R181-HEL-PORT-WIN-CHROME`（Flutter -> NSH 1:1 复刻，跳过 FRB 胶水）
- **源文件**:
  - `flutter/packages/venire_window_chrome/lib/src/rust/api.dart`
  - `flutter/packages/venire_window_chrome/lib/src/venire_title_bar_drag_area.dart`
  - `flutter/packages/venire_window_chrome/lib/src/venire_window_chrome.dart`
  - `flutter/packages/venire_window_chrome/lib/src/venire_window_chrome_host.dart`
  - `flutter/packages/venire_window_chrome/lib/src/venire_window_chrome_scope.dart`
  - 辅助参考：`venire_title_bar_style.dart`、`venire_window_chrome_metrics.dart`
- **产物**: `nsh/packages/venire-ui/src/components/chrome/venire_window_chrome_parity.tsx`

## 已复刻同名符号（6/6）

1. `WindowMaterial` — `none` / `blur` / `mica` / `glass` 枚举（无 FRB 胶水）
2. `VenireTitleBarDragArea` — 桌面标题栏拖拽与双击（`300ms` 窗口动作，非桌面/禁用态透传）
3. `VenireTrafficLightsSpacer` — 透明/内嵌档红绿灯顶部占位拖拽条（`height <= 0` 返回 `null`）
4. `VenireWindowChrome` — `setAdapter` / `getAdapter` / `ensureMaterialInitialized` / `applySidebarMaterial` / `apply` / `isNativeTitleBarHidden`
5. `VenireWindowChromeHost` — `windowNumberForView` 异步解析、`queueMicrotask` 合并应用档位与侧栏材质并下发 `Scope`
6. `VenireWindowChromeScope` — Context Provider 与静态查询（`maybeOf` / `topInsetOf` / `trafficLightsAreaOf` / `fusesIntoSidebarOf` / `sidebarTrafficLightsAreaOf` / `styleOf` / `setStyleOf` / `sidebarMaterialEnabledOf`）

## 约束核对

- 未触碰 `theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`App.tsx`、`done_queue.jsonl`、`NSH-88`
- 零箭头函数 `style`/`accessibilityLabel`/`accessibilityState`，无 `numberOfLines`/`accessibilityRole`
- 零编译、零 git 操作，交由宿主机 AGY 统一校验与合入
