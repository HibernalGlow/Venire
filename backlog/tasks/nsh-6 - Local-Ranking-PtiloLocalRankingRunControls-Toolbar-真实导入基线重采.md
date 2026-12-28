---
id: NSH-6
title: '[Local Ranking] PtiloLocalRankingRunControls & Toolbar 真实导入基线重采'
status: In Progress
assignee:
  - '@group-ranking'
created_date: '2026-12-27T13:14:56Z'
labels:
  - group-ranking
  - needs-real-baseline
milestone: m-0
dependencies: []
references:
  - nsh/packages/venire-ui/src/components/local_ranking/
  - nsh/workbench/LocalRankingShowcase.tsx
priority: medium
ordinal: 6000
workflow_history:
  - at: '2026-12-27T13:14:57Z'
    status: To Do
  - at: '2026-12-27T13:57:00Z'
    status: In Progress
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
来源：ptilo_batch1_ledger.md（NEEDS_REAL_BASELINE）。此前手写基线已回滚，需重新采集真实导入基线并验证 >=95%。
<!-- SECTION:DESCRIPTION:END -->

## Progress Notes

- 2026-12-27: 已认领并完成 `PtiloLocalRankingGlyph.tsx`、`PtiloLocalRankingRunControls.tsx`、`PtiloLocalRankingToolbar.tsx` 与真实 Dart 源码（`ptilo_local_ranking_run_controls.dart`、`ptilo_local_ranking_preset_strip.dart`、`ptilo_local_ranking_toolbar.dart`）逐行核对。
- 已修复几何与图标偏差：
  - 新增 filled `bookmark` glyph，对齐 `AppGlyphs.bookmark`（`fill: 1`）。
  - Preset strip 高度 `40->44`、箭头 `15->18`、间距 `8/6/4`；More 按钮 `40->44`；状态行 `EdgeInsets.fromLTRB(6,4,6,2)`；进度条 `marginTop: 4` 且高度 `4->3`。
  - Toolbar `sort` / `period` 下拉高度 `38->44`、主图标 `16/15->17`、箭头 `14->16`。
- 2026-12-27: 已通过 Zeron MCP（`glow-air`）实测尝试运行 `nsh test` 与真实导入 Flutter 基线采集：
  - `nsh test LocalRankingShowcase.test.tsx` 因 5+ 个并行会话同时争用 `.nsh/rust/.describe.lock`，排队 120s 超时。
  - `flutter test test/_tmp_nsh6_local_ranking_baseline_test.dart --no-pub` 在 `cnativeapi-0.6.3` native build hook 编译 `libcnativeapi.dylib` 时阻塞/超时，未产出 `ptilo_local_ranking_real_{dark,light}.png`；临时文件 `_tmp_nsh6_local_ranking_baseline_test.dart` 已清理。
- 已更新 handoff `nsh/migration/handoffs/20261227-2200_group-ranking-to-coordinator_nsh6-dart-parity-fixes-and-baseline-blocker.md`，保持 `In Progress` 待锁释放及 hook 排查后重跑验收。

- 2026-12-28 【V28-CORE-NSH6-RANK-R18】`nsh-m3@0.3.3` 复用迁移与测试深化：
  - `PtiloLocalRankingRunControls.tsx`：站点药丸改为 `nsh-m3` `Chip`（`variant="assist"`），主采集/暂停/刷新按钮改为 `nsh-m3` `Button`（`variant="filled"`）；保留 `44px` 预设条（filled `bookmark` + `chevronDown: 18`）、`44×44` 更多按钮、`EdgeInsets.fromLTRB(6,4,6,2)` 状态行与 `3px` 进度条，补齐无障碍标签。
  - `PtiloLocalRankingToolbar.tsx`：排序/周期切换改为 `nsh-m3` `ButtonGroup`（`variant="connected"`）+ `ButtonGroupItem`，筛选按钮改为 `nsh-m3` `Chip`（`variant="filter"`，`selected={filterBadge > 0}`）；保留搜索框与 `36×36` 重置按钮，补齐无障碍标签。
  - **注**：`nsh-m3` `IconButton` 因本地工作区未安装 `node_modules/nsh-m3`（无 `.d.ts`）未盲猜属性，待本机 `nsh-m3` 类型可见后评估替换 `actions` / `reset` 按钮。
  - `nsh/workbench/LocalRankingShowcase.test.tsx`：新增 `evalRankingProgress boundaries (0ms / 120ms / 240ms / clamp)` 单测与 Toolbar `sort`/`period`/`filter`/`reset` 交互按压断言。
  - 静态检查：`exit 0`；因沙箱 `PATH` 无 `nsh` CLI 且无真实 Flutter 基线，继续保持 **`In Progress` / `PARTIAL`**（未虚标 `VERIFIED`）。

- 2026-12-28 【V28-CORE-NSH6-WRAP-R19】ThemeProvider 补齐、硬编码 hex 清零与断言增强：
  - `nsh/workbench/LocalRankingShowcase.tsx`：外包 `<VenireExpressiveThemeProvider preset="energy" appearanceOverride={isDark() ? "dark" : "light"}>`（内部包裹 `nsh-m3` `<ThemeProvider>`）；根背景改走 `theme().colors.surface`；接线交互式 `filterCount`（`2 <-> 0` 与重置归零）与 `theme:dark` / `theme:light` 可见标签。
  - `PtiloLocalRankingRunControls.tsx` 与 `PtiloLocalRankingToolbar.tsx`：清零全部 18 处硬编码 hex（RunControls 6 行 12 个、Toolbar 3 行 6 个），统一改走 `useVenireExpressiveTheme().colors` 语义 token（`primary`、`surfaceContainer`、`surfaceContainerHighest`、`onSurface`、`onSurfaceVariant`、`outlineVariant`）。
  - `numberOfLines` 审计：`local_ranking/` 下 **0** 处 `numberOfLines` 字面量（仅 3 处 `textOverflow: "ellipsis"`）。
  - `nsh/workbench/LocalRankingShowcase.test.tsx`：补充 `theme:dark` ↔ `theme:light` 切换断言与 `filterBadge`（`筛选 (2)` → `筛选` → `筛选 (2)` → 重置归零）断言。
  - 静态扫描：`exit 0`（`remaining_hex_hits: []`、`numberOfLines_hits: []`）；因沙箱 `PATH` 无 `nsh` CLI 且无真实 Flutter 基线，继续保持 **`In Progress` / `PARTIAL`**（未虚标 `VERIFIED`）。

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 采集真实导入 Dart 基线并生成 4-Panel 对比图
- [ ] #2 Match(<=12px) >= 95% 且无头测试通过
<!-- AC:END -->

## nsh-m3 设计系统基线（2026-12-28）

- 按 [`backlog/decisions/nsh-m3-vanilla-design-system.md`](../decisions/nsh-m3-vanilla-design-system.md) 使用已锁定的 `nsh-m3 0.3.3`。Flutter 组件、主题、状态与 AST 对照见 [`nsh-m3-flutter-design-system-ast-mapping.md`](../../nsh/migration/handoffs/nsh-m3-flutter-design-system-ast-mapping.md)。
- 不新增或平行手搓通用 M3 组件。保留当前实现及测试证据，迁移时优先复用库组件，只保留必要的 Venire token、未覆盖状态和领域行为适配。
- API 差异、真实 Flutter 对照和页面接入未完成前继续标记 PARTIAL，不以 harness 截图单独宣称验收完成。
