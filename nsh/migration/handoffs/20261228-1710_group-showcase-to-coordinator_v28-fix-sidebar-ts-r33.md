# Handoff: V28-FIX-SIDEBAR-TS-R33 (`group-showcase` → `coordinator`)

- **Date**: 2026-12-28
- **Task**: `NSH-1` (`SidebarShowcase` TS 错误修复与背景硬编码清理)
- **Branch / Head**: `venire`（未执行 `git commit`）
- **Write Scope Compliance**: 仅修改 `nsh/workbench/SidebarShowcase.test.tsx`、`nsh/workbench/SidebarShowcase.tsx` 并新增本 R33 handoff；严禁且未触碰 `nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`。

## 1. Fixes Applied

1. **`nsh/workbench/SidebarShowcase.test.tsx`**（修复 8 处 TS 错误）：
   - 按 `nsh/packages/venire-ui/src/components/sidebar/sidebar_theme.ts` 的真实签名 `resolveSidebarPalette(isCalm: boolean, isDark: boolean, expressive: VenireExpressiveThemeState)` 补齐第 3 参数（通过 `buildVenireM3ThemeOptions` + `M3.theme` + `resolveVenireThemeColors` 构造真实 `expressive` 状态，并修正前两个参数为 `(isCalm, isDark)` 布尔值）。
   - 将不存在的 `SidebarResolvedPalette.surface` 替换为真实字段 `paneBg`（`energyDark.paneBg` / `energyLight.paneBg` / `calmDark.paneBg` / `calmLight.paneBg`）。
2. **`nsh/workbench/SidebarShowcase.tsx`**（清零 4 处背景硬编码 hex）：
   - 将 `bg-[#11140E]` / `bg-[#F9FAEF]` / `bg-[#000000]` / `bg-[#FFFFFF]` 替换为 `style={{ backgroundColor: rootBg() }}`，其中 `rootBg()` 读取 `VENIRE_EXPRESSIVE_SURFACES[mode].canvas` 与 `VENIRE_ENERGY_SURFACES[mode].canvas`。

## 2. Verification & Remaining Host Check
- 静态检查确认 `SidebarShowcase.tsx` 背景色硬编码 hex 已清零（仅保留 3 处工作区 `accentColor` 种子色：`#3186FF`、`#00B853`、`#FFCA00`），`numberOfLines = 0`，内联 `<svg> = 0`。
- 宿主机可复跑：
  `cd nsh/workbench && nsh check --offline && nsh test --offline --target macos --headless SidebarShowcase.test.tsx`
