# Handoff: `[V28-BIG-NSH36-TOKENS-R30]` 主题桥梁与动态色预设全矩阵

- **任务 ID**: `NSH-36` + `NSH-37`
- **日期**: 2026-12-28T00:52-08:00
- **整体结论**: `PARTIAL`（全矩阵数学对比度审计与 `ExpressiveShowcase.test.tsx` 扩充已完成；本沙箱无权调用 `/Users/glow/.local/bin/nsh`，未重跑 `nsh test`）
- **提交状态**: 未执行 `git commit`

## 审计结果

1. **`expressive_theme.tsx`（473 行）**：
   - `VENIRE_PALETTE_PRESETS` 完整覆盖 8 套预设（`ptiloSage` / `fuyunjian` / `rossiCrimson` / `emeraldMist` / `sakuraClay` / `indigoNight` / `energy` / `system`），`VENIRE_PALETTE_PRESET_ORDER` 一一对应。
   - `resolveVenireThemeSeed` 严格执行优先级 `customSeedColor > explicit preset (non-system) > systemAccent > ptiloSage (#5D7A44)`；非法 hex 自动回退。
   - `buildVenireM3ThemeOptions` 支持 `amoledBlack`（深色 `surface`/`background`/`surfaceContainerLowest` 压至 `#000000`，`surfaceContainerLow` 为 `#0A0C0E`）与 `energy` 中性灰度基底覆写（`primary` / `onPrimary` / `outlineVariant`）。
2. **`VenireSurfaceTint.tsx`（303 行）**：
   - 完整实现 `guardDarkCalmContainer`（T45→T26）、`ensureMinContrast`（12 步逼近直至达标）与 `deriveCoverTintedSurface`（正文 `>= 4.5:1`、徽标标签 `>= 3.0:1`）。
3. **Python 3 WCAG 2.1 对比度实测**：
   - `VENIRE_ENERGY_SURFACES`：
     - `dark`：`ink/canvas=18.91`、`ink/surfaceHigh=14.69`、`ink/neutralTonal=13.66`、`border/canvas=1.44`
     - `light`：`ink/canvas=17.41`、`ink/surfaceHigh=14.33`、`ink/neutralTonal=14.34`、`border/canvas=1.30`
   - `VENIRE_EXPRESSIVE_SURFACES`：
     - `dark`：`onSurface/canvas=14.34`、`onSurfaceVar/canvas=10.90`、`onPrimary/primary=7.74`、`onPrimaryC/primaryC=7.28`、`onSecC/secC=7.31`
     - `light`：`onSurface/canvas=16.24`、`onSurfaceVar/canvas=8.90`、`onPrimary/primary=6.47`、`onPrimaryC/primaryC=13.31`、`onSecC/secC=13.62`

## 改动文件清单

1. `nsh/workbench/ExpressiveShowcase.test.tsx`（544 行，`balance=(0, 0, 0)`）
   - 新增 `VENIRE_PALETTE_PRESET_ORDER` 导入。
   - 新增 `R30 tokens: all 8 palette presets valid hex, order complete, seed priority & AMOLED overrides`。
   - 新增 `R30 tokens: EnergyUI surface & border semantics and WCAG contrast across all 8 presets`。
2. `backlog/tasks/nsh-36 - M3E-基础能力补齐-主题桥梁-临界阻尼动效-全局形状作用域与高价值表现力适配.md`（追加 R30 记录）
3. `backlog/tasks/nsh-37 - 主题与动态色-接入系统动态强调色-Dynamic-Color-与-EnergyUI-主题全量实测.md`（追加 R30 记录）

## 禁改边界与阻塞

- `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`：**未修改**。
- `git commit`：**未执行**。
- **阻塞**：本沙箱无权调用 `/Users/glow/.local/bin/nsh`（`Operation not permitted`），待宿主机执行 `cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench && nsh test --offline ExpressiveShowcase.test.tsx` 验证新增 R30 断言。
