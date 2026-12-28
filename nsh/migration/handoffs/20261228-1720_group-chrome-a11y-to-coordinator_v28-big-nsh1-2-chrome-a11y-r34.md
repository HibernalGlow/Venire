# V28-BIG-NSH1-2-CHROME-A11Y-R34 Handoff

- **时间**：2026-12-28 17:20
- **任务**：`NSH-1` / `NSH-2` 侧栏 + 气泡无障碍、键盘、聚焦环、硬编码色值与 `nsh-m3@0.3.3` 复用深化审计
- **状态**：`PARTIAL`（静态审计与最小安全修复完成；宿主机需复验 `nsh check` / `nsh test`）
- **写域约束**：未修改 `nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`；未执行 `git commit`。

## 1. 全量审计矩阵（19 个文件）

- **硬编码 `numberOfLines`**：全量 `0`。
- **内联 `<svg>`**：全量 `0`。
- **硬编码 hex 分类**：
  - `nsh/workbench/SidebarShowcase.tsx`：3 处 workspace `accentColor` 示例色（`#3186FF`、`#00B853`、`#FFCA00`）；R33 已清零全部 4 处背景 hex。
  - `nsh/workbench/BubblesShowcase.tsx`：3 处 workspace `accentColor` 示例色（`#3186FF`、`#00B853`、`#FFCA00`）。
  - `nsh/packages/venire-ui/src/components/sidebar/VenireSidebarNavItem.tsx`：32 行 `ENERGY_FAMILIES` 常量（EnergyUI 规范图标色族，**保留不替换**）。
  - `nsh/packages/venire-ui/src/components/bubbles/types.ts`：50 行调色板/回退色常量（待后续按 `venire_theme.ts` 收敛评估）。
  - `nsh/workbench/BubblesShowcase.test.tsx`：26 行断言基准 hex（测试期望值）。
- **硬编码 `rgba(...)`**：
  - 修复前：`VenireBubbleInlineEntry.tsx`（line 112）与 `VenireSidebarWorkspaceBubbles.tsx`（lines 107–108）存在固定中性 `rgba(242,243,245,...)` / `rgba(24,26,31,...)`。
  - 修复后：两处均已改为 `hexWithAlpha(s.onSurface, ...)`，静态复核 `rgba=0`。
  - 其余保留：`VenireWorkspaceSwitcherPopover.tsx`（lines 384, 400）弹层遮罩 `rgba(0, 0, 0, ...)`。
- **无障碍（a11y）与焦点环**：
  - `accessibilityLabel` 已覆盖：`VenireSidebar` (1)、`VenireSidebarFooterRow` (1)、`VenireSidebarNavItem` (1)、`VenireSidebarWorkspaceHeader` (1)、`VenireSidebarWorkspaceQuickStrip` (2)、`VenireBubbleInlineEntry` (3)、`VenireSidebarWorkspaceBubbles` (3)、`VenireWorkspaceSwitcherPopover` (4)。
  - **关键缺口（后续波次）**：全量 19 个文件中 `accessibilityRole` / `accessibilityState` 均为 `0`（当前使用 `role="button"`，尚未补齐语义选中/展开状态）；`components/sidebar/` 下全部 UI `.tsx` 均无键盘事件或显式焦点环样式（仅 `bubbles/` 在 `VenireBubbleInlineEntry.tsx`、`VenireSidebarWorkspaceBubbles.tsx`、`VenireWorkspaceSwitcherPopover.tsx` 具备 focus 状态色处理）。
- **`nsh-m3@0.3.3` 复用**：
  - `VenireSidebarGroupHeader.tsx`：复用 `Divider` from `"nsh-m3"`。
  - `VenireSidebarWorkspaceHeader.tsx`：复用 `Icon` from `"nsh-m3"` 与 `STAR` from `"nsh-m3/icons/rounded"`。
  - `components/bubbles/`：当前无直接 `nsh-m3` 导入（可后续评估遮罩/按钮/分割线复用）。

## 2. 本轮已落地的最小安全修复

1. `nsh/packages/venire-ui/src/components/sidebar/VenireSidebarNavItem.tsx`
   - 为导航项标签容器补齐 `flex-1 min-w-0`，为 `<Text>` 补齐 `truncate`，防止超长标题溢出。
2. `nsh/packages/venire-ui/src/components/sidebar/VenireSidebarFooterRow.tsx`
   - 将动态 Tailwind `opacity-[${opPct()}%]` 替换为内联 `style={{ opacity: labelOpacity() }}`，并补齐 `flex-1 min-w-0` + `truncate`。
3. `nsh/packages/venire-ui/src/components/sidebar/VenireSidebarGroupHeader.tsx`
   - 将动态 Tailwind `opacity-[${textOpacityPct()}%]` 替换为内联 `style={{ opacity: textOpacity() }}`，并补齐 `min-w-0` + `truncate`。
4. `nsh/packages/venire-ui/src/components/bubbles/VenireBubbleInlineEntry.tsx`
   - `base` 半透明背景改为 `hexWithAlpha(s.onSurface, s.isDark ? 0.06 : 0.04)`。
5. `nsh/packages/venire-ui/src/components/bubbles/VenireSidebarWorkspaceBubbles.tsx`
   - 溢出展开胶囊半透明背景改为 `hexWithAlpha(s.onSurface, s.isDark ? 0.08 : 0.05)`。

## 3. 静态校验结果（exit `0`）

- `VenireSidebarNavItem.tsx`：`balanced=True, rgba=0, numberOfLines=0, svg=0`
- `VenireSidebarFooterRow.tsx`：`balanced=True, rgba=0, numberOfLines=0, svg=0`
- `VenireSidebarGroupHeader.tsx`：`balanced=True, rgba=0, numberOfLines=0, svg=0`
- `VenireBubbleInlineEntry.tsx`：`balanced=True, rgba=0, numberOfLines=0, svg=0`
- `VenireSidebarWorkspaceBubbles.tsx`：`balanced=True, rgba=0, numberOfLines=0, svg=0`

## 4. 宿主机复验命令与剩余事项

- 当前 `client:run_command` 环境的 `PATH` 无 `nsh` CLI，未实际运行 `nsh check` / `nsh test`，**不得标为 `VERIFIED`**。
- 宿主机复验命令：
  ```bash
  cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench && nsh check --offline && nsh test --offline --target macos --headless SidebarShowcase.test.tsx BubblesShowcase.test.tsx
  ```
- 后续建议：
  1. 为 `components/sidebar/` 补充键盘聚焦环 token（对齐 `outline` / `primary`）及 `role="button"` 配套的选中/展开语义状态。
  2. 评估将 `components/bubbles/VenireSidebarWorkspaceBubbles.tsx` 顶部分割线替换为 `nsh-m3` 的 `Divider`。
