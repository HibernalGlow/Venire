# R159 HEL-UI-DL-STOR-TL Handoff

- **Task**: `V29-R159-HEL-UI-DL-STOR-TL`（下载存储磁贴硬编码色值迁移）
- **Date**: 2026-12-30 (local 2026-12-29)
- **File Modified**: `nsh/packages/venire-ui/src/components/downloads/PtiloDownloadStorageTilesAdapter.tsx`

## Changes
1. 在 `PtiloDownloadRootEntryTileAdapter` 中将 2 处硬编码 danger hex 色值迁移为 `useVenireExpressiveTheme()` 动态语义色 token：
   - `chipBg`: `dark() ? "#5A1A1A" : "#FADBD8"` → `c().error`
   - `chipFg`: `dark() ? "#FFB4AB" : "#93000A"` → `c().onError`
2. 同步移除 `PtiloDownloadRootEntryTileAdapter` 中不再引用的局部 `const dark`，与同文件其余两个 Adapter 保持一致；`props.isDark` 契约保留不变。
3. 未引入未核实的 `getDownloadScheme` 导入（已核实 `expressive_theme.tsx` 的 `VenireResolvedColors` 完整提供 `error` / `onError`）。

## Contract & Constraint Checks
- 紧凑（`isNarrow()`）/ 宽屏排版结构完全不变。
- 所有 `export` 类型、函数与 `props` 契约完全不变。
- 未改动 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/` 及 `done_queue.jsonl`。
- 未运行 `run_command` / `grep_search` / `list_dir`；类型检查/测试/构建/提交交由宿主机 AGY 兜底。
