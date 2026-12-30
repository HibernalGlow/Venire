# V29-R178-HEL-SPLIT-PG-ME-SEC

- 日期：2026-12-30
- 范围：`nsh/workbench/pages/ptilo_me_page_sections.tsx` → 新增 `nsh/workbench/pages/ptilo_me_page_sections_parts.tsx`
- 拆分结果：
  - `ptilo_me_page_sections.tsx`：保留 `MePageTitleRow`、`MeHeroSection`、`MeDirectEntriesSection` 及其 Props 接口；清理未使用的 `Button`/`Card`/`LinearProgressIndicator`/`PtiloDownloadActiveStrip`/`PtiloDownloadTaskSummary` 导入；文件尾完整再导出拆出模块（共 408 行，`<430`）。
  - `ptilo_me_page_sections_parts.tsx`：承接 `MeDownloadStatusAndAuthBanners`（含 `MeDownloadStatusAndAuthBannersProps` 及原中段导入的 `signal as readerSignal`/`PtiloReaderHost`/`downloadReaderLaunch`/`ReaderLaunch`）与 `MeWorkbenchBoardHeader`（含 `MeWorkbenchBoardHeaderProps`），共 332 行。
- 兼容性与约束核对：
  - 原文件既有导出零改动、零删除（原名再导出全部 4 个符号）。
  - 未把 `style`/`accessibilityLabel`/`accessibilityState` 写成箭头函数，未使用 `numberOfLines`/`accessibilityRole`，未引入 `errorContainer`/`outline` 等未定义 token。
  - 未触碰 `vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88` Telegram 业务码及 `done_queue.jsonl`。
- 验证：零编译/零运行命令，交由宿主机 AGY 兜底 typecheck / 测试 / 提交。
