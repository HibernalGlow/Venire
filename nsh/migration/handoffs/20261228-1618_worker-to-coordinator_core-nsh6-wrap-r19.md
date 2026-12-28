# 【V28-CORE-NSH6-WRAP-R19】Local Ranking ThemeProvider 包裹、硬编码 hex 清零与断言增强（`NSH-6`）

- **时间**: 2026-12-27 23:51 (-08:00)
- **任务**: `NSH-6`（保持 `In Progress` / `PARTIAL`，未采真实 Flutter 基线且未达 95%，不虚标 `VERIFIED`）
- **改动文件**（严格遵守禁改约束，未触碰 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`，未执行 `git commit`）：
  1. `nsh/workbench/LocalRankingShowcase.tsx`
     - 外层包裹 `<VenireExpressiveThemeProvider preset="energy" appearanceOverride={isDark() ? "dark" : "light"}>`（内部包裹 `nsh-m3` `<ThemeProvider>`）。
     - 拆分 `LocalRankingStage`，根背景色改为 `theme().colors.surface`。
     - 新增交互式 `filterCount = signal(2)`（`onPressFilter` 切换 `2 <-> 0`，`onPressReset` 归零）与 `theme:dark` / `theme:light` 标签供测试断言。
  2. `nsh/packages/venire-ui/src/components/local_ranking/PtiloLocalRankingRunControls.tsx`
     - 清除全部 6 行 12 处硬编码 hex，改为 `useVenireExpressiveTheme().colors` 语义 token（`primary`、`surfaceContainer`、`surfaceContainerHighest`、`onSurface`、`onSurfaceVariant`、`outlineVariant`）。
  3. `nsh/packages/venire-ui/src/components/local_ranking/PtiloLocalRankingToolbar.tsx`
     - 清除全部 3 行 6 处硬编码 hex，改为 `useVenireExpressiveTheme().colors` 语义 token（`surfaceContainer`、`outlineVariant`、`onSurfaceVariant`）。
  4. `nsh/workbench/LocalRankingShowcase.test.tsx`
     - 新增 `theme:dark` ↔ `theme:light` 暗/亮色切换断言。
     - 新增 `filterBadge` 交互断言（`筛选 (2)` → `筛选` → `筛选 (2)` → 重置归零 `筛选`）。
  5. `backlog/tasks/nsh-6 - Local-Ranking-PtiloLocalRankingRunControls-Toolbar-真实导入基线重采.md`
     - 追加 R19 记录，保持 `In Progress` / `PARTIAL`。

## 审计与退出码

- `python3` 硬编码 hex 与 `numberOfLines` 审计 + `nsh-6` 更新：`exit 0`
  - `remaining_hex_hits: []`
  - `numberOfLines_hits: []`（仅 3 处既有 `textOverflow: "ellipsis"`：`RunControls` L85/L167、`Toolbar` L69）
  - `LocalRankingShowcase wrapped with VenireExpressiveThemeProvider: OK`
  - `updated nsh-6 card`
- `which nsh`：`nsh_not_on_path`

## 阻塞说明

- 当前沙箱 `PATH` 未提供 `nsh` CLI，且既有记录表明 `flutter test` 在 `cnativeapi-0.6.3` native hook 编译时超时，仍无法在本会话内实跑 `nsh test nsh/workbench/LocalRankingShowcase.test.tsx` 或采集 `ptilo_local_ranking_real_{dark,light}.png`。
- 请在本机通过 `zeron` / 终端执行 `nsh test nsh/workbench/LocalRankingShowcase.test.tsx` 验证 R19 全部用例与 ThemeProvider 渲染。
