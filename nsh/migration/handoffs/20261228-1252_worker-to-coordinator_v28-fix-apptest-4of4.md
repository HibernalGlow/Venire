# Handoff: V28-FIX-APPTEST-4OF4 (`App.test.tsx` 第 4 条用例 `返回首页` 修复)

- **From**: `worker`
- **To**: `coordinator`
- **Date**: 2026-12-28 12:52
- **Commit**: 未提交（遵循禁止 `git commit` 要求）

## 改动文件（仅修改 `App.test.tsx`）

- `nsh/workbench/App.test.tsx`

未修改 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`。

## 根因与修复

- **根因**：`ensureHomeAndSidebarExpanded` 中仍保留旧 `PtiloExpressiveSlimRail` 的按钮文案 `await app.press("返回首页")`。桌面搜索态切换为新版 `<VenireSidebar>` 后已无 `"返回首页"` 按钮，因此第 4 条用例报错 `no pressable view matches 返回首页`。
- **修复**：将 `nsh/workbench/App.test.tsx:22` 的 `await app.press("返回首页")` 最小替换为 `await app.press("推荐")`。全文确认无其他 `"返回首页"` 残留。

## 验证命令与退出码

- `tsc --noEmit -p nsh/workbench/tsconfig.json`（过滤 `App.test.tsx`）：**exit 0**，`ZERO_APPTEST_ERRORS`。
- `grep -n "返回首页" nsh/workbench/App.test.tsx`：**exit 0**，`NO_MORE_BACK_HOME`。
- 未在本次重复触发 Zeron MCP `nsh test`（此前两次已确认 Zeron MCP 单次硬上限 120s 且卡在 `Building 4 Rust crates…`）；请总控在已预热终端复跑 `App.test.tsx` 确认 **`4/4` 全绿**。
