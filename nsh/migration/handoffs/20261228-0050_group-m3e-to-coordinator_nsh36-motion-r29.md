# Handoff: `[V28-BIG-NSH36-MOTION-R29]` M3E 动效与 Expressive 组件库深化

- **任务 ID**: `NSH-36`
- **日期**: 2026-12-28T00:50-08:00
- **整体结论**: `PARTIAL`（全目录静态审计、最小语义色与无障碍加固、`ExpressiveShowcase.test.tsx` 扩充已完成；本沙箱无权调用 `/Users/glow/.local/bin/nsh`，未重跑 `nsh test`）
- **提交状态**: 未执行 `git commit`

## 全目录审计结果（`nsh/packages/venire-ui/src/components/expressive/`，20 文件）

- **零违规项**：全部 20 个文件 `numberOfLines=0`、内联 `<svg>=0`。
- **超长文件提示**：`VenireActionGlowLayer.tsx` 为 `1212` 行（> 1000 行，建议后续轮次按 pure painter / controller / layer 拆分；本轮未做破坏性重构）。
- **硬编码 `#hex` 盘点**：
  - `VenireEnergyDecorators.tsx`（86 处，Energy 调色板/光谱定义）
  - `expressive_theme.tsx`（22 处，8 预设种子色 + AMOLED/Energy 黑白表面覆写）
  - `VenireShapedWidgets.tsx`（7 处）、`VenireSurfaceTint.tsx`（2 处，`#121417`/`#F6F8FA` 兜底基准）、`VenireCoverTintedBentoCard.tsx`（1 处）
  - `VenireExpressiveAvatar.tsx`（原 2 处 `#4ADE80`/`#15803D` → **本轮已清零**，改为 `theme().colors.tertiary`）
- **无障碍与语义色核查**：
  - `VenireTactileDockCluster.tsx`（333 行）：`hex=0`、`nol=0`、`svg=0`、`a11y=5`，三种停靠模式（`compactFloating` / `railDocked` / `sidebarDocked`）与 `IconButton` / `Tooltip` 均使用语义色 `surfaceContainerHigh` / `onSurface` / `onSurfaceVariant` 与完整 `accessibilityLabel`。
  - `VenireActionGlowLayer.tsx`（1213 行）：`hex=0`、`nol=0`、`svg=0`，本轮已为 `VenireActionGlowTriggerProps` 新增可选 `accessibilityLabel?: string` 并透传至触发 `<View>`。

## 改动文件清单

1. `nsh/packages/venire-ui/src/components/expressive/VenireExpressiveAvatar.tsx`
   - 在线圆点颜色从硬编码 `#4ADE80`/`#15803D` 替换为动态语义色 `theme().colors.tertiary`。
   - 为在线圆点 `<View>` 补齐 `accessibilityLabel={`${props.label} 在线`}`。
2. `nsh/packages/venire-ui/src/components/expressive/VenireActionGlowLayer.tsx`
   - 为 `VenireActionGlowTriggerProps` 补齐可选 `accessibilityLabel?: string` 并透传至触发 `<View>`。
3. `nsh/workbench/ExpressiveShowcase.test.tsx`
   - 新增 `R29 keyframes`：覆盖 `0 / 40 / 80 / 120 / 160 / 200 / 240ms` 关键帧边界（全部 `VENIRE_CRITICAL_SPRINGS` 单调非减、严格落于 `[0, 1]`、零过冲）与 `VenireActionGlow` 时长常量校验（`handOverMs=160`, `favoriteOn=1400`, `ratingCommit=1700/1300`, `shuffleOn=800`, `shuffleOff=550`, `translationWave=1900`）。
   - 新增 `R29 themes`：覆盖 `Dark / Light / Energy` 三主题光晕透明度上限（`glowCapDark=0.42`, `glowCapLight=0.40`）与 `buildVenireM3ThemeOptions` 表面覆写。
   - 新增 `R29 touch feedback`：覆盖 `resolveVenireTactileDockMode` 三断点（`390` / `640` / `960`）与 `VenireActionGlowController` 生命周期（`fireGlow` / `recordTapDots` / `firePlayPauseBurst` / `setPlayHeld` / `hasActive` / `clear`）。

## 禁改边界检查

- `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`：**未修改**。
- `git commit`：**未执行**。

## 后续步骤

- 宿主机执行 `cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench && nsh test --offline ExpressiveShowcase.test.tsx` 验证新增 3 组 R29 断言。
- 后续可选：将 `VenireActionGlowLayer.tsx`（1213 行）按纯渲染函数 / 控制器 / 组件三文件拆分至 `< 600` 行。
