---
from: group-e
to: coordinator
task: NSH-9
round: R31
tag: V28-BIG-NSH9-ME-FIX-R31
status: PARTIAL / BLOCKED
date: 2026-12-28T16:53:00-08:00
---

# NSH-9 `components/me/` `palette` 类型清零与多态收口 R31 交接说明

## 1. 本轮核查与改动

严禁 `git commit`，未修改 `App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/` 及自动生成 `*.gen.tsx`。

1. **`palette` 与 `MeWidgetBaseProps` 类型一致性核查**
   - 核查 `PtiloMeWidgetShell.tsx`、`PtiloMeAccountHeader.tsx`、`PtiloDownloadActiveStrip.tsx`、`PtiloMeContentWidgets.tsx`、`PtiloMeControlWidgets.tsx` 全部 props 类型：
     - `MeWidgetBaseProps` 已声明 `readonly palette?: () => MeThemePalette`，5 个内容小组件、4 个控制小组件及 `MeFrequentSettingsWidget` 全部继承并透传 `palette`。
     - `PtiloMeWidgetCardShell`、`MeSelectablePill`、`MeSegmentedGroup`、`MeMiniToggle`、`PtiloMeAccountHeader`、`PtiloDownloadActiveStrip` 均一致接收 `readonly palette?: () => MeThemePalette` 并默认回退 `"ptilo_sage"`。
   - 在 `nsh/packages/venire-ui/src/components/me/index.ts`（61 行）补齐导出 `type MeThemePalette`，消除外部引用时类型缺失风险。
   - 复跑 `tsc --noEmit -p nsh/workbench/tsconfig.json`，过滤 `components/me/|MeShowcase|MeStripParityShowcase|palette` 输出 **`ZERO_ME_OR_PALETTE_TSC_ERRORS`**（此前 15 处 `Property 'palette' does not exist on type 'MeWidgetBaseProps'` 已清零）。

2. **清零 `PtiloMeContentWidgets.tsx`（683 行）剩余硬编码色值**
   - 移除 `DEFAULT_PREVIEW_COVERS` 中 8 处硬编码 hex，改为 `resolveDefaultPreviewCovers(isDark, palette)` 动态读取 `getMeScheme` 的 `primaryContainer` / `secondaryContainer` / `tertiaryContainer` / `surfaceContainerHighest` / `surfaceContainerLow`。
   - 移除深色标题遮罩前景硬编码 `#FFFFFF`，改为 `props.isDark() ? s().onSurface : s().surface`，保证暗/亮双主题对比度。

3. **扩充 `nsh/workbench/MeShowcase.test.tsx`（118 行）**
   - 新增桌面 **Energy Light** 用例与断言。
   - 移动端 `open()` 显式传入 `safeArea: { top: 47, bottom: 34, left: 0, right: 0 }`，验证 `Expressive` / `Energy`、`Dark` / `Light`、未登录态与凭证导入引导在 `safeAreaBottom` 避让下完整渲染。

## 2. 静态审计与校验结果

- **全手写 `me/` UI 文件 + Showcases**（8 个文件：`PtiloMeWidgetShell.tsx`、`PtiloMeAccountHeader.tsx`、`PtiloDownloadActiveStrip.tsx`、`PtiloMeContentWidgets.tsx`、`PtiloMeControlWidgets.tsx`、`me_freya_board.ts`、`MeShowcase.tsx`、`MeStripParityShowcase.tsx`）：
  - 硬编码 `#hex` / `numberOfLines` / 内联 `<svg>`：**`ZERO_HEX_NUMBEROFLINES_SVG`（0 处）**。
- **文件行数**：全部 `<= 1000` 行（最大 `MeShowcase.tsx` 699 行）。
- **TypeScript 校验**：`tsc --noEmit -p nsh/workbench/tsconfig.json` 过滤 `components/me/|MeShowcase|MeStripParityShowcase|palette` → **`ZERO_ME_OR_PALETTE_TSC_ERRORS`**。

## 3. 阻塞点与剩余步骤（`PARTIAL / BLOCKED`）

- 仍受沙箱限制（`/Users/glow/.local/bin/nsh` `Operation not permitted`，Zeron IPC `127.0.0.1:27654` 未监听），需在宿主终端执行：
  `cd nsh/workbench && nsh test --offline --target macos --headless MeShowcase.test.tsx MeStripParityShowcase.test.tsx`
  并对照 `flutter_latest/ptilo/{desktop,mobile}/tab-me.png` 执行 `compare_parity.py` 完成四联图与 `Match(<=12px) >= 95%` 校验。
