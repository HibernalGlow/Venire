---
id: 20261228-1535_group-page-me-to-coordinator_v28-core-sidebar-carbon-r1
from: group-page-me
to: coordinator
task: NSH-1
type: handoff
status: open
created: 2026-12-28 15:35
---

## 摘要

按 `[V28-CORE-SIDEBAR-CARBON-R1]` 完成核心组件 `VenireSidebar` 及其全部 7 个子组件的硬编码表面/边框/文字色值清零与 `nsh-m3@0.3.3` / `VenireExpressiveThemeProvider` 语义色统一，并补齐 `SidebarShowcase.test.tsx` 底部行断言。因沙箱无法调用 `cargo metadata` 重跑 `SidebarShowcase.test.tsx` 与 `run_sidebar_matrix_compare.py`，`NSH-1` 诚实保持 `In Progress` / `PARTIAL`（未标 `VERIFIED`）。

## 改动文件

- **新增**：`nsh/packages/venire-ui/src/components/sidebar/sidebar_theme.ts`（165 行，`hex_count=0`）
- **修改**：
  - `nsh/packages/venire-ui/src/components/sidebar/VenireSidebar.tsx`（176 行，`hex_count=0`）
  - `nsh/packages/venire-ui/src/components/sidebar/VenireSidebarNavItem.tsx`（250 行，表面/文字/Calm M3E `hex_count=0`；仅保留 `ENERGY_FAMILIES` 32 个规范色系值）
  - `nsh/packages/venire-ui/src/components/sidebar/VenireSidebarWorkspaceHeader.tsx`（132 行，`hex_count=0`）
  - `nsh/packages/venire-ui/src/components/sidebar/VenireSidebarWorkspaceQuickStrip.tsx`（117 行，`hex_count=0`）
  - `nsh/packages/venire-ui/src/components/sidebar/VenireSidebarFooterRow.tsx`（55 行，`hex_count=0`）
  - `nsh/packages/venire-ui/src/components/sidebar/VenireSidebarGroupHeader.tsx`（45 行，`hex_count=0`，收起态改用 `nsh-m3` `Divider`）
  - `nsh/packages/venire-ui/src/components/sidebar/VenireWorkspaceEmblem.tsx`（66 行，`hex_count=0`）
  - `nsh/packages/venire-ui/src/components/sidebar/VenireNavigationMark.tsx`（137 行，`hex_count=0`）
  - `nsh/workbench/SidebarShowcase.test.tsx`（补齐 `Dock 与导航定制` / `收起` 断言）
  - `backlog/tasks/nsh-1 - Group-A-VenireSidebar-真实基线复核与-95-像素-动效验收.md`（追加本轮记录，保持 `In Progress`）
- **本文件**：`nsh/migration/handoffs/20261228-1535_group-page-me-to-coordinator_v28-core-sidebar-carbon-r1.md`

未修改 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`；未执行 `git commit`。

## 核心改动

1. **统一语义色解析 (`sidebar_theme.ts`)**：
   - `resolveSidebarPalette(isCalm, isDark, expressive)` 在 `calm_m3e` 下优先读取 `useVenireExpressiveTheme()` 语义角色（`surfaceContainer`、`surfaceContainerHigh`、`surfaceContainerHighest`、`outlineVariant`、`onSurface`、`onSurfaceVariant`、`primary`、`onPrimary`、`secondaryContainer`、`onSecondaryContainer`），不匹配时回退至 `VENIRE_EXPRESSIVE_SURFACES`。
   - `energy` 模式下读取 `VENIRE_ENERGY_SURFACES` 与 `VENIRE_ENERGY_HUE_PAIRS.blue.core`，彻底移除分散在 8 个文件内的重复色值与 `parseHex`/`lerpHex` 函数。
   - **注意**：`energy` 模式 `paneBg` 现映射至 `VENIRE_ENERGY_SURFACES.{dark,light}.surfaceLow`（`#0D0E10` / `#F7F8FA`），与先前硬编码 `#07080B` / `#F8F9FC` 略有差异，请在宿主机重跑 `run_sidebar_matrix_compare.py` 复核 Dark/Light Match%。
2. **保留既有一致布局**：`64..220px` 宽、`4px` 上下内边距、`8px` 切换间距、`w-[196px]` 工作区头部 + `whitespace-nowrap` + `font-extrabold`、`verticalPadding={false}` 底部行与 `nsh-m3` `Icon` (`STAR`)。
3. **收起态分隔线复用 `nsh-m3`**：`VenireSidebarGroupHeader.tsx` 收起态由裸 `<View h-[1px]>` 替换为 `<Divider orientation="horizontal" thickness={1} />`。

## 命令与退出码

- `python3` 全目录硬编码色值扫描与括号配平校验：**exit `0`**
  - 8 个文件 `hex_count=0`；`VenireSidebarNavItem.tsx` 仅余 `ENERGY_FAMILIES` 32 个色系定义值。
  - 全部 9 个文件 `{}` / `()` 完全配平。

## 阻塞与宿主机后续命令

- 沙箱无法运行 `cargo metadata`，请在宿主机执行：
  ```bash
  cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
  nsh check --offline
  nsh test --offline SidebarShowcase.test.tsx
  python3 /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/run_sidebar_matrix_compare.py
  ```
- 待宿主机确认全矩阵 `Match(<=12px) >= 95%` 后再评估更新 `NSH-1` 状态。
