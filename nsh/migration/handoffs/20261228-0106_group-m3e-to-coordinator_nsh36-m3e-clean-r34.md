# Handoff: 【V28-BIG-NSH36-M3E-CLEAN-R34】`expressive/` 全目录语法 / 行数 / 语义色终审

- **Date**: 2026-12-28 01:06 -08:00
- **Task**: `NSH-36`（`components/expressive/` 全目录终审 + `ExpressiveShowcase.test.tsx` 边界断言补充）
- **Branch / Commit**: 未执行 `git commit`；严格未改动 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`。

## 1. 终审结果总览

对 `/Users/glow/Base/Code/Freya/Venire/nsh/packages/venire-ui/src/components/expressive/` 全部 **22 个文件**（21 个实现文件 + `index.ts`）执行静态扫描（`exit_code: 0`）：

| 检查项 | 结果 | 备注 |
| --- | --- | --- |
| 文件行数 `<= 1000` | **22/22 通过** | `VenireActionGlowLayer.tsx` 已拆分为 3 个模块（465 / 482 / 329 行）；当前最大文件为 `VenireEnergyDecorators.tsx`（933 行） |
| 硬编码 `#6B8E42` 绿色 | **0** | 全目录清零 |
| `numberOfLines` | **0** | 全目录清零 |
| 内联 `<svg` | **0** | 全目录清零 |
| 括号语法平衡 | **22/22 通过** | 21 个文件直接 `OK`；`VenireActionGlowPalette.ts:261` 的 `raw=MISMATCH` 为既有正则字面量 `/rgba?\((\d+),\s*(\d+),\s*(\d+)/` 内转义 `\(` 引起的扫描误报 |
| 导出全匹配 | **通过** | `index.ts` 直接导出 19 个模块；其余 2 个拆分模块 `VenireActionGlowPainter`、`VenireActionGlowPalette` 均通过 `VenireActionGlowLayer.tsx` 执行 `export *` 透传 |
| 导出符号冲突 | **0 冲突** | `EXPR_SYMBOLS=271`，`INTERNAL_DUPS={}`，`ROOT_COLLISIONS=[]`（对照 `nsh/packages/venire-ui/src/index.ts` 直接导出与 1 层 `export *`） |

### 残留 Hex 字面量核查（非 `#6B8E42` 遗留）
- `VenireCoverTintedBentoCard.tsx`（1 处）：`color: "#FFFFFF"`（第 154 行）
- `VenireShapedWidgets.tsx`（7 处）：能量色板配对前景色 `#FFFFFF` / `#003452` / `#522600` / `#003928` 及 `#7C5CFF`（第 175–185 行）
- `VenireSurfaceTint.tsx`（2 处）：对比度回退极值目标色 `#121417` / `#F6F8FA`（第 217 行）
- `VenireEnergyDecorators.tsx`（86 处）与 `expressive_theme.tsx`（22 处）：EnergyUI 色板预设与主题种子定义，均非 UI chrome 硬编码旧绿 `#6B8E42`。

## 2. 逐文件行数与合规明细

| 文件 | 行数 | `#6B8E42` | `numberOfLines` | `<svg` | `hex` |
| --- | ---: | ---: | ---: | ---: | ---: |
| `VenireActionGlowLayer.tsx` | 465 | 0 | 0 | 0 | 0 |
| `VenireActionGlowPainter.ts` | 482 | 0 | 0 | 0 | 0 |
| `VenireActionGlowPalette.ts` | 329 | 0 | 0 | 0 | 0 |
| `VenireAutoMotion.tsx` | 707 | 0 | 0 | 0 | 0 |
| `VenireControlDial.tsx` | 766 | 0 | 0 | 0 | 0 |
| `VenireCoverTintedBentoCard.tsx` | 240 | 0 | 0 | 0 | 1 |
| `VenireEnergyDecorators.tsx` | 933 | 0 | 0 | 0 | 86 |
| `VenireExpressiveAvatar.tsx` | 268 | 0 | 0 | 0 | 0 |
| `VenireFloatingDock.tsx` | 147 | 0 | 0 | 0 | 0 |
| `VenireMetaphorSegmentedSlider.tsx` | 444 | 0 | 0 | 0 | 0 |
| `VenireNonModalSideDrawer.tsx` | 198 | 0 | 0 | 0 | 0 |
| `VenireSettingsToggleList.tsx` | 206 | 0 | 0 | 0 | 0 |
| `VenireShapedWidgets.tsx` | 302 | 0 | 0 | 0 | 7 |
| `VenireSuperellipse.tsx` | 344 | 0 | 0 | 0 | 0 |
| `VenireSurfaceTint.tsx` | 303 | 0 | 0 | 0 | 2 |
| `VenireSwipeToggleCapsule.tsx` | 367 | 0 | 0 | 0 | 0 |
| `VenireTactileDockCluster.tsx` | 333 | 0 | 0 | 0 | 0 |
| `VenireTriCheckbox.tsx` | 141 | 0 | 0 | 0 | 0 |
| `expressive_motion.tsx` | 445 | 0 | 0 | 0 | 0 |
| `expressive_shapes.tsx` | 341 | 0 | 0 | 0 | 0 |
| `expressive_theme.tsx` | 473 | 0 | 0 | 0 | 22 |
| `index.ts` | 28 | 0 | 0 | 0 | 0 |

## 3. 测试补充（`nsh/workbench/ExpressiveShowcase.test.tsx`）

新增测试 `R34 clean audit: zero legacy #6B8E42 seed & edge-case boundaries across expressive helpers`（文件从 604 行扩至 **653 行**，`naive_bal=(0, 0, 0)`）：
- 断言 8 套 `VENIRE_PALETTE_PRESETS` 均不包含旧硬编码 `#6B8E42`，验证显式自定义种子归一化与 `ptiloSage` 默认种子 `#5D7A44`。
- 断言 `buildSuperellipseSvgPath`（负宽/零高）与 `clampSuperellipseCorners(0, 0, ...)` 安全退化不抛异常。
- 断言 `resolveSegmentedListCorners` 在单条目、负 `pressedIndex`、越界 `pressedIndex` 下圆角语义正确。
- 断言 `VenireActionGlowController` 面对零尺寸锚点可安全触发与清理。
- 断言 `evaluateVenireSpringCurve` 在 `t = -0.5` 与 `t = 1.5` 下稳定钳制到 `0` / `1`。

## 4. 环境与阻塞说明

- 静态审计与文件语法平衡检查均通过（`exit_code: 0`）。
- 延续沙盒限制：本环境 `nsh` CLI 不可直接执行，未在本次声称运行 `nsh check` / `nsh test`；请协调者在合入 `export * from "./components/expressive";` 至 `venire-ui/src/index.ts` 前于宿主机补跑验证。
