# Handoff: R90-HEL-NSH78-SEARCH-THEME

- **Task ID**: `NSH-78` (`backlog/tasks/nsh-78 - 视觉对照修复-搜索页接入动态主题色消除硬编码橄榄绿青色.md`)
- **Date**: `2026-12-29`
- **Executor**: `r90_hel` (Helium / `--neon-limited`)
- **Target Branch Policy**: 未执行 `git commit`，未修改 `vendor/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`。

## Changes

- **`nsh/workbench/PtiloSearchBoardView.tsx`** (930 lines, `<= 1000`):
  - 新增导入 `useVenireExpressiveTheme`（`../packages/venire-ui/src/components/expressive/expressive_theme`）。
  - 在组件内调用 `const theme = useVenireExpressiveTheme();` 并派生 `const c = () => theme().colors;`。
  - 完全移除原第 136–148 行的 **13 处硬编码橄榄绿/青色 Hex**，全部替换为语义化 M3 动态主题色令牌：
    - `rootBg`: `c().surface`
    - `sidePaneBg`: `c().surfaceContainerLow`
    - `pillBg`: `c().surfaceContainer`
    - `pillBorder`: `c().outlineVariant`
    - `activePillBg`: `c().secondaryContainer`
    - `activePillText`: `c().onSecondaryContainer`
    - `searchCardBg`: `c().primaryContainer`
    - `historyCardBg`: `c().tertiaryContainer`
    - `textPrimary`: `c().onSurface`
    - `textSecondary`: `c().onSurfaceVariant`
    - `textMuted`: `c().onSurfaceVariant`
    - `accentGreen`: `c().primary`
    - `catTeal`: `c().onTertiaryContainer`（与 `historyCardBg` 的 `tertiaryContainer` 配对保证对比度）
  - 保留了工作区原有未提交改动（如第 614 行离线降级提示文案）。

## Static Verification

- **硬编码 Hex 残留扫描**：
  - `grep -nE '#[0-9a-fA-F]{3,8}' nsh/workbench/PtiloSearchBoardView.tsx` → `ZERO_HEX_MATCHES`（0 处残留）。
- **行数与红线检查**：
  - `nsh/workbench/PtiloSearchBoardView.tsx`: `930` 行（`<= 1000`）。
  - `nsh/workbench/App.tsx`: `437` 行（`<= 600`）。
- **热点隔离检查**：
  - 仅修改 `nsh/workbench/PtiloSearchBoardView.tsx` 并新增本 handoff 文件；未触碰 `vendor/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`。

## Host Verification Pending (Sandbox Blocked)

- 本执行沙箱拦截了 `~/.nsh/bin/`（`ls: /Users/glow/.nsh/bin/: Operation not permitted`），且 `nsh/workbench/node_modules/.bin/` 不存在，无法在沙箱内直接执行 `nsh check` / `nsh test` / 实机动态主题色截图。
- 请在宿主环境复跑以下验证：
  1. `cd nsh/workbench && nsh check --offline`
  2. 搜索工作台相关单测（如 `SearchWorkspaceShowcase.test.tsx`、`search/SearchResultsPane.test.tsx`）
  3. 视觉复核：在至少两种动态种子色（`ptiloSage` 苔青绿与蓝青色系统强调色）及深/浅模式下确认搜索主卡片、预设卡片、历史卡片与 `nsh-m3` 按钮配色统一协调。
