# V28-BIG-NSH1-2-ACCESSIBILITY-R38 Handoff

- **时间**：2026-12-28 18:00
- **任务**：`NSH-1` / `NSH-2` 侧栏、气泡、`components/chrome/` 与 3 份 Showcase 测试的无障碍 / 焦点顺序 / 窄屏折叠终审
- **状态**：`PARTIAL`（静态终审与边界断言补充完成；宿主机需执行 `nsh check` / `nsh test`）
- **写域约束**：未修改 `nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`；未执行 `git commit`。

## 1. 全量 `role="button"` 与 `accessibilityLabel` 终审

- **统计总览**：`components/sidebar/`、`components/bubbles/`、`components/chrome/` 共 **16 处** `role="button"`、**30 处** `accessibilityLabel`，**缺失标签的 `role="button"` 数量 = `0`**。
- **分目录明细**：
  - `sidebar/`：`VenireSidebar` (a11y=1)、`VenireSidebarFooterRow` (btn=1, a11y=1)、`VenireSidebarNavItem` (btn=1, a11y=1)、`VenireSidebarWorkspaceHeader` (btn=1, a11y=1)、`VenireSidebarWorkspaceQuickStrip` (btn=2, a11y=2)。
  - `bubbles/`：`VenireBubbleInlineEntry` (btn=3, a11y=3)、`VenireSidebarWorkspaceBubbles` (btn=2, a11y=3)、`VenireWorkspaceSwitcherPopover` (btn=4, a11y=4)。
  - `chrome/`：`ConnectedButtonGroup` (a11y=3)、`PtiloTopBar` (a11y=6)、`VenireEnergyOverlapBadge` (a11y=3)、`VenireSegmentedBar` (btn=2, a11y=2)。
- **`onPress` 无 `role` 启发式复核**：`VenireSidebar.tsx`（lines 99, 131, 158, 173）、`ConnectedButtonGroup.tsx`（lines 380, 424）、`PtiloTopBar.tsx`（lines 301, 313, 407, 535, 591）均为向下透传给子组件或 `nsh-m3` 原语（`Button` / `ButtonGroupItem` / `IconButton` / `MenuItem`）的回调属性。

## 2. 本轮新增窄屏边界断言（总计 21 条测试）

- `nsh/workbench/SidebarShowcase.test.tsx`（**6 条**）：新增 `V28-R38: sidebar narrow-screen collapse leaves usable main viewport width`（`390 - 64 >= 320`、`220 - 64 === 156`）。
- `nsh/workbench/BubblesShowcase.test.tsx`（**10 条**）：新增 `V28-R38: workspace switcher popover width fits narrow 390px viewport with margins`（`390 - 336 >= 48`）。
- `nsh/workbench/TopBarShowcase.test.tsx`（**5 条**）：保持 R37 终态。

## 3. 静态校验结果（exit `0`）

- `SidebarShowcase.test.tsx`：`tests=6, balanced=True, numberOfLines=0, svg=0`
- `BubblesShowcase.test.tsx`：`tests=10, balanced=True, numberOfLines=0, svg=0`
- `TopBarShowcase.test.tsx`：`tests=5, balanced=True, numberOfLines=0, svg=0`

## 4. 宿主机复验命令

当前 `client:run_command` 环境的 `PATH` 无 `nsh` CLI，未实际运行 `nsh check` / `nsh test`，**不得标为 `VERIFIED`**。

```bash
cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench && nsh check --offline && nsh test --offline --target macos --headless SidebarShowcase.test.tsx BubblesShowcase.test.tsx TopBarShowcase.test.tsx
```
