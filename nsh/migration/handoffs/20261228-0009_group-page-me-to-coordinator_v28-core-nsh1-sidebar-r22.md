# Handoff: V28-CORE-NSH1-SIDEBAR-R22

- **From**: `@group-page-me`
- **To**: Coordinator
- **Task**: `NSH-1` (`backlog/tasks/nsh-1 - Group-A-VenireSidebar-真实基线复核与-95-像素-动效验收.md`)
- **Status**: `In Progress` / `PARTIAL`（待宿主机跑通 `nsh test --offline SidebarShowcase.test.tsx` 与 `run_sidebar_matrix_compare.py` 确认 `Match(<=12px) >= 95%`）

## `sidebar/` 全量审计结果（9 个文件）

- **`numberOfLines`**：`0`（全部 9 个文件均为 0）
- **内联 `<svg>`**：`0`（全部 9 个文件均为 0）
- **硬编码 `hex`**：8 个文件为 `hex=0`；仅 `VenireSidebarNavItem.tsx` 保留 32 个 `ENERGY_FAMILIES` 规范色系值
- **`accessibilityLabel`**：
  - `VenireSidebarFooterRow.tsx`：`a11y=1`（对应 1 个按钮）
  - `VenireSidebarNavItem.tsx`：`a11y=1`（对应 1 个按钮）
  - `VenireSidebarWorkspaceHeader.tsx`：`a11y=1`（对应 1 个按钮）
  - `VenireSidebarWorkspaceQuickStrip.tsx`：`a11y=2`（对应 2 个按钮）
  - `VenireSidebar.tsx`：本轮在根节点补充 `accessibilityLabel="侧边导航栏"`
- **`nsh-m3@0.3.3` 复用**：已在 `VenireSidebar.tsx`、`VenireSidebarGroupHeader.tsx`、`VenireSidebarWorkspaceHeader.tsx`、`sidebar_theme.ts` 接入。

## 改动文件

1. `nsh/packages/venire-ui/src/components/sidebar/VenireSidebar.tsx`（180 → 181 行）
   - 在 `<View testID="venire-sidebar">` 补充 `accessibilityLabel="侧边导航栏"`。
2. `nsh/workbench/SidebarShowcase.test.tsx`（140 行）
   - 展开态补充工作区角标（`PT`、`BF`、`UN`）与导航标签（`发现`、`推荐`、`搜索`）断言，并补充选中项切换交互（`推荐` → `发现`）。
   - 折叠态（`64x800`）补充断言：保留紧凑角标 `PT`，隐藏 `Dock 与导航定制` 与 `收起`。
3. `backlog/tasks/nsh-1 - Group-A-VenireSidebar-真实基线复核与-95-像素-动效验收.md`
   - 追加 `V28-CORE-NSH1-SIDEBAR-R22` 审计与断言补齐进展（保持 `In Progress` / `PARTIAL`）。
4. `nsh/migration/handoffs/20261228-0009_group-page-me-to-coordinator_v28-core-nsh1-sidebar-r22.md`（本文件）

未触碰 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`，未执行 `git commit`。

## 命令与退出码

- `python3` 全量审计 `sidebar/`：**exit 0**
- `python3` 改动后校验：**exit 0**
  - `VenireSidebar.tsx: lines=181, hex=0, nol=0, svg=0, d_brace=0, d_paren=0, d_bracket=0`
  - `SidebarShowcase.test.tsx: lines=140, hex=0, nol=0, svg=0, d_brace=0, d_paren=0, d_bracket=0`

## 阻塞

- 沙盒环境缺少 `~/.cargo/bin/cargo`，未直接运行 `nsh check` / `nsh test`；请在宿主机执行 `cd nsh && nsh check --offline` 与 `nsh test --offline SidebarShowcase.test.tsx` 复核。
