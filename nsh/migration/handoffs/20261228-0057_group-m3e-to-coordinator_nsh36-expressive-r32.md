# Handoff: `[V28-BIG-NSH36-EXPRESSIVE-R32]` Expressive Reduced-Motion 与焦点环强化

- **任务 ID**: `NSH-36`
- **日期**: 2026-12-28T00:57-08:00
- **整体结论**: `PARTIAL`（全目录 20 文件 reducedMotion / 定时器 / 无障碍审计与 `ExpressiveShowcase.test.tsx` 扩充已完成；本沙箱无权调用 `/Users/glow/.local/bin/nsh`，未重跑 `nsh test`）
- **提交状态**: 未执行 `git commit`

## 全目录动画与焦点审计结果

- **含定时器文件（3 个，全部已接入 `useVenireMotion` 门控停表）**：
  - `VenireActionGlowLayer.tsx`（1214 行，`timers=2 motion=4 a11y=3`）：`off` / `reduced` 下零 `<Canvas>`、零定时器。
  - `VenireAutoMotion.tsx`（707 行，`timers=2 motion=15`）：完整响应 `useVenireMotion` 与系统 `reducedMotion`。
  - `expressive_shapes.tsx`（341 行，`timers=1 motion=2`）：`PERIODIC` 定时器在 `off` 时自动停止。
- **交互与无障碍**：全部交互组件（`VenireControlDial`、`VenireFloatingDock`、`VenireMetaphorSegmentedSlider`、`VenireNonModalSideDrawer`、`VenireSettingsToggleList`、`VenireShapedWidgets`、`VenireSwipeToggleCapsule`、`VenireTactileDockCluster`、`VenireTriCheckbox`、`VenireExpressiveAvatar`、`VenireCoverTintedBentoCard`）均已具备 `accessibilityLabel`。
- **焦点环现状**：当前组件层均复用 `nsh-m3@0.3.3` 原生控件（`Button`、`IconButton`、`Switch`、`Chip`、`ButtonGroup` 等），由 `nsh-m3` 统一提供键盘焦点环；自定义 `View` 容器无手写 `onFocus`/`onBlur` 覆写冲突。

## 改动文件清单

1. `nsh/workbench/ExpressiveShowcase.test.tsx`（596 行，`balance=(0, 0, 0)`）
   - 新增 `R32 reducedMotion: all 12 roles degrade cleanly with zero timers & null layout springs`。
   - 新增 `R32 focus & three-theme boundary: reducedMotion desktop/mobile preserve theme semantics`。
2. `backlog/tasks/nsh-36 - M3E-基础能力补齐-主题桥梁-临界阻尼动效-全局形状作用域与高价值表现力适配.md`（追加 R32 记录）

## 禁改边界与阻塞

- `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`：**未修改**。
- `git commit`：**未执行**。
- **阻塞**：本沙箱无权调用 `/Users/glow/.local/bin/nsh`（`Operation not permitted`），待宿主机执行 `cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench && nsh test --offline ExpressiveShowcase.test.tsx`。
