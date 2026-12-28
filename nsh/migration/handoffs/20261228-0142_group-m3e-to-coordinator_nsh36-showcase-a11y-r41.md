# Handoff: 【V28-IMPL-NSH36-SHOWCASE-A11Y-R41】`ExpressiveShowcase` 三大组件无障碍与 `reducedMotion` 深化

- **Date**: 2026-12-28 01:42 -08:00
- **Task**: `NSH-36`（深化 `ExpressiveShowcase.tsx/.test.tsx` 中 `VenireSuperellipse`、`VenireControlDial`、`VenireSwipeToggleCapsule` 的无障碍语义与 `reducedMotion` 断言）
- **Branch / Commit**: 未执行 `git commit`；未改动热点文件（`App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`）。

## 1. 代码改动

### `nsh/workbench/ExpressiveShowcase.tsx`（681 → **748 行**，`bal=(0, 0, 0)`）
- 导入 `VenireControlDial`、`VenireSwipeToggleCapsule` 及 `VenireControlDialActionSpec` / `VenireControlDialBindings`。
- 为第 7 节 3 处 `VenireSuperellipseSurface` 补充外层语义标签容器（因 `VenireSuperellipseSurfaceProps` 当前不含 `accessibilityLabel` 字段）：
  - `"顶部超椭圆容器 (16/4)"`
  - `"中部超椭圆容器 (4/4)"`
  - `"底部超椭圆容器 (4/16)"`
- 新增第 8 节「无障碍与减弱动效验证（`SwipeToggleCapsule` & `ControlDial`）」：
  - `VenireSwipeToggleCapsule`（`testID="swipe-capsule-demo"`、`accessibilityLabel="滑动切换收藏状态"`、`tooltip="点击或滑动切换"`）
  - `VenireControlDial`（`testID="control-dial-demo"`，`placement: "bar_bottom_center"`，`barDisplayMode: "selectedLabel"`，3 个语义动作：回到主页 / 点赞作品 / 收藏作品，复用 `HOME` / `FAVORITE` / `BOOKMARK`）
  - 状态摘要行 `testID="r41-status-summary"` 实时显示 `swipe=on/off · dial=... · reduced=...`。

### `nsh/workbench/ExpressiveShowcase.test.tsx`（706 → **732 行**，`bal=(0, 0, 0)`）
- 新增测试 `R41 a11y & reducedMotion: Superellipse, ControlDial, and SwipeToggleCapsule`：
  - 在 `reducedMotion: true` 下打开 `ExpressiveShowcase.tsx`（`960x1200` dark）。
  - 验证 `VenireSuperellipse` 3 处标签文本渲染正常、`动效: off`、`sysReduced=true`。
  - 验证第 8 节 `swipe=off` 与 `dial=home` 初始状态。
  - 触发 `id:swipe-capsule-demo` 点击，断言状态切为 `swipe=on` 且 `动效: off` 持续生效。

## 2. 验证边界
- 两份文件括号平衡均为 `(0, 0, 0)`；未修改 `components/expressive/` 库源码或任何热点文件。
- 延续沙盒限制，宿主机侧补跑 `nsh check` / `nsh test` 时请一并验证第 8 节布局与 `R41` 新增用例。
