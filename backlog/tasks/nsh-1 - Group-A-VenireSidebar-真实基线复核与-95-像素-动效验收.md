---
id: NSH-1
title: '[Group A] VenireSidebar 真实基线复核与 95% 像素/动效验收'
status: In Progress
assignee:
  - '@group-a'
created_date: '2026-12-27T13:14:55Z'
labels:
  - group-a
  - audit-pending
milestone: m-0
dependencies: []
references:
  - nsh/packages/venire-ui/src/components/sidebar/
  - nsh/workbench/SidebarShowcase.tsx
priority: high
ordinal: 1000
workflow_history:
  - at: '2026-12-27T13:14:55Z'
    status: To Do
  - at: '2026-12-27T13:50:00Z'
    status: In Progress
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
来源：nsh/migration/ledger/ptilo_batch1_ledger.md（AUDIT_PENDING）。原基线脚本未落盘，Dark 仅 93.2%，需使用真实实机/真实导入基线完成全状态矩阵复核。

本轮已完成（2026-12-27 `@group-a`）：
- 核对 `backlog/docs/specs/navigation.md`、`motion-tier-system.md`、`freya_defaults.ts` 与 `venire_sidebar_{panes,rows,workspace}.dart`（`feb1cebb`）。
- 复跑 `run_sidebar_matrix_compare.py` 并定位逐行像素误差热区：底部 `Dock 与导航定制`（`avg_diff=45.9`）、`WorkspaceQuickStrip`（`21.2`）、`WorkspaceHeader`（`19.9`）、`收起` 行（`14.1`）及 `t=060ms` 动画副标题换行。
- 已修复 `VenireSidebar.tsx`（`verticalPadding={false}`）、`VenireSidebarWorkspaceHeader.tsx`（`w-[196px]` + `whitespace-nowrap` + `font-extrabold`）、`VenireSidebarWorkspaceQuickStrip.tsx`（pill 尺寸/间距/透明度/字重 1:1 对齐 Dart）。
- 已写回 handoff：`nsh/migration/handoffs/20261227-2150_group-a-to-coordinator_sidebar-parity-audit.md`。
- Zeron 验证：已通过 Zeron MCP（`nsh 0.11.1`）运行 `nsh check --offline`，`venire-ptilo-native` 构建通过且 `components/sidebar/`、`SidebarShowcase.*` 零 TS 错误（仅无关文件 `GlyphShowcase.*` 有 2 处既有错误）。
- 当前阻塞：`nsh test --offline SidebarShowcase.test.tsx` 等待并行分组（`FeedCardsShowcase.test.tsx`，PID `7517`）释放 `.nsh/rust/.describe.lock`，未干预对方进程。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 核对 OpenSpec、venire.DESIGN 与 ~/.freya/ 真实默认排序
- [ ] #2 补齐 Expanded/Collapsed × Expressive/Energy × Shape ON/OFF 4-Panel 对比且 Match(<=12px) >= 95%
- [ ] #3 补齐展开/折叠 Motion Keyframe Filmstrip 对比并写回 handoff
<!-- AC:END -->

## nsh-m3 设计系统基线（2026-12-28）

- 按 [`backlog/decisions/nsh-m3-vanilla-design-system.md`](../decisions/nsh-m3-vanilla-design-system.md) 使用已锁定的 `nsh-m3 0.3.3`。Flutter 组件、主题、状态与 AST 对照见 [`nsh-m3-flutter-design-system-ast-mapping.md`](../../nsh/migration/handoffs/nsh-m3-flutter-design-system-ast-mapping.md)。
- 不新增或平行手搓通用 M3 组件。保留当前实现及测试证据，迁移时优先复用库组件，只保留必要的 Venire token、未覆盖状态和领域行为适配。
- API 差异、真实 Flutter 对照和页面接入未完成前继续标记 PARTIAL，不以 harness 截图单独宣称验收完成。

## V28-CORE-SIDEBAR-CARBON-R1 语义色清零与 `nsh-m3` 统一（2026-12-28，状态仍为 `In Progress` / `PARTIAL`）

- 新增 `nsh/packages/venire-ui/src/components/sidebar/sidebar_theme.ts`（165 行）：集中收敛 `resolveSidebarPalette(...)` 与颜色计算工具，统一从 `useVenireExpressiveTheme()`（`nsh-m3@0.3.3`）、`VENIRE_EXPRESSIVE_SURFACES` 与 `VENIRE_ENERGY_SURFACES` 解析语义色角色。
- 重构全部 8 个 `sidebar/*.tsx` 组件，清除全部表面/边框/文字/Calm M3E 硬编码十六进制色值（仅保留 `ENERGY_FAMILIES` 32 个规范色系值）；`VenireSidebarGroupHeader.tsx` 收起态分隔线改用 `nsh-m3` `<Divider orientation="horizontal" thickness={1} />`。
- `nsh/workbench/SidebarShowcase.test.tsx`：补齐 `Dock 与导航定制` 与 `收起` 底部行断言。
- 校验：`python3` 扫描全部 9 个文件 `hex_count=0`（除 `ENERGY_FAMILIES`）、括号/圆括号全部配平（exit `0`）。
- 阻塞（未标 `VERIFIED` 原因）：沙箱环境无 `cargo metadata`，待宿主机重跑 `nsh check --offline`、`nsh test --offline SidebarShowcase.test.tsx` 与 `python3 nsh/migration/tools/run_sidebar_matrix_compare.py` 复核 `Match(<=12px) >= 95%`。
- 详单：`nsh/migration/handoffs/20261228-1535_group-page-me-to-coordinator_v28-core-sidebar-carbon-r1.md`。

## V28-CORE-SIDEBAR-R2 展开/收起过渡与断言深化（2026-12-28，状态仍为 `In Progress` / `PARTIAL`）

- `VenireSidebar.tsx`：将动态模板类名 `w-[${paneWidth()}px]` 改为响应式 `style={{ width: paneWidth() }}`，避免过渡动画帧（`64..220px`）任意宽度类名未生成导致的宽度跳变；补齐 `testID="venire-sidebar"` 与 `testID="sidebar-toggle-expand"`。
- `VenireSidebarNavItem.tsx`：移除动态 `opacity-[${opPct()}%]` 与未使用的 `opPct` 计算，改用响应式 `style={{ opacity: labelOpacity() }}`，确保收起/展开文字淡入淡出连续平滑。
- `VenireSidebarWorkspaceQuickStrip.tsx`：将动态 `opacity-[${opPct()}%]` 改为响应式 `style={{ opacity: opacity() }}`，补齐 `testID="sidebar-workspace-pill-${ws.id}"` 与 `accessibilityLabel`。
- `nsh/workbench/SidebarShowcase.test.tsx`：补充 Energy 暗/亮展开态、Expressive 暗/亮展开态、Energy 暗/亮收起态（断言隐藏 `Dock 与导航定制` 与 `收起`）及 Expressive 暗/亮收起态断言。
- 校验：`nsh/workbench` 下 `nsh check --offline` 过滤 `sidebar|SidebarShowcase` 为 **零 TS 错误**（整仓 raw exit `1` 仅因沙盒屏蔽 `nsh-m3/icons/rounded`）。
- 阻塞（未标 `VERIFIED` 原因）：仍待宿主机执行 `nsh test --offline SidebarShowcase.test.tsx` 与 `run_sidebar_matrix_compare.py` 实测 `Match(<=12px) >= 95%`。
- 详单：`nsh/migration/handoffs/20261228-2336_group-a-to-coordinator_v28-core-sidebar-r2.md`。

## V28-CORE-NSH1-SIDEBAR-R22 审计与断言补齐（2026-12-28，状态仍为 `In Progress` / `PARTIAL`）

- **`sidebar/` 全量审计（全部 9 个文件）**：
  - `numberOfLines`：`0`；内联 `<svg>`：`0`。
  - 硬编码 `hex`：除 `VenireSidebarNavItem.tsx` 保留的 32 个 `ENERGY_FAMILIES` 规范色系值外，其余 8 个文件均为 `hex=0`；`nsh-m3@0.3.3` 已在 `VenireSidebar.tsx`、`VenireSidebarGroupHeader.tsx`、`VenireSidebarWorkspaceHeader.tsx`、`sidebar_theme.ts` 复用。
  - `accessibilityLabel`：全部子交互组件（`VenireSidebarFooterRow`、`VenireSidebarNavItem`、`VenireSidebarWorkspaceHeader`、`VenireSidebarWorkspaceQuickStrip`）均为 1:1 覆盖；本轮在 `VenireSidebar.tsx` 根节点补充 `accessibilityLabel="侧边导航栏"`。
- **`nsh/workbench/SidebarShowcase.test.tsx`（140 行）**：
  - 补充工作区角标（`PT`、`BF`、`UN`）与展开/折叠态（`64x800` 下保留 `PT` 角标、隐藏 `Dock 与导航定制` / `收起`）断言。
  - 补充展开态选中项切换断言（点击 `推荐` → `发现`）。
- **校验**：`python3` 审计与改动文件校验均为 **exit 0**（`VenireSidebar.tsx: lines=181, hex=0, nol=0, svg=0, d_brace=0, d_paren=0, d_bracket=0`；`SidebarShowcase.test.tsx: lines=140, hex=0, d_brace=0, d_paren=0, d_bracket=0`）。
- **交接记录**：`nsh/migration/handoffs/20261228-0009_group-page-me-to-coordinator_v28-core-nsh1-sidebar-r22.md`。
