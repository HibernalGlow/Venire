# Handoff: [V28-NSH40-FIX1LINE-R9] 修复 PtiloLibraryPage.tsx:1614 `background` → `surface`

- **From**: `group-polish-audit`
- **To**: `coordinator`
- **Round**: `V28-NSH40-FIX1LINE-R9`
- **Date**: `2026-12-28`
- **Status**: `PARTIAL`（1 行修改已完成；本机沙箱受离线 `crates.io` 索引缺少 `libc` 阻塞，请在宿主环境复跑 `nsh check --offline`）

## 1. 修改文件（严格遵守写域）
- 仅修改：`nsh/workbench/pages/PtiloLibraryPage.tsx`（L1614）
  - `style={{ backgroundColor: theme().colors.background }}` → `style={{ backgroundColor: theme().colors.surface }}`
- 新增只追加 handoff：
  - `nsh/migration/handoffs/20261228-2139_group-polish-audit-to-coordinator_nsh40-fix1line-r9.md`
- 未修改：`nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`；未执行 `git commit`。

## 2. 验证与退出码
- `client:replace_file_content`（L1612–L1616）：`success = true`、`replacements = 1`
- 说明：本机沙箱 `nsh check --offline` 仍已知受离线 `crates.io` 索引缺少 `libc` 阻塞（`venire-ptilo-native`），请在宿主环境复跑 `cd nsh/workbench && nsh check --offline` 确认清零。
