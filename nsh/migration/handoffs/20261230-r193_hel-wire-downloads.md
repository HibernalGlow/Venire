# V29-R193-HEL-WIRE-DOWNLOADS 回执

## 变更文件
- `nsh/packages/venire-ui/src/components/downloads/PtiloDownloadsViewAdapter.tsx`（323 行，<=1000）
  - 移除「全部重试」按钮中的 `scheme().errorContainer` / `scheme().onErrorContainer`，改为 `scheme().surfaceContainerHighest` 与 `scheme().error`（对齐 `ptilo_me_page_sections.tsx` `me_download_summary_pill` 规范）。
  - 保留全部无障碍文案（`accessibilityLabel` / `accessibilityState`）。
- `nsh/workbench/src/AppWorkspacePages.tsx`（351 行，<=1000）
  - 原有 `selectedNav() === "downloads"` 会落入默认 `PtiloRecommendPage` 分支，未挂载下载中心。
  - 新增 `downloads` 活页面入口：以 `<VenireExpressiveThemeProvider>` + `<Scroll>` 包裹挂载真实导出的 `<PtiloDownloadsViewAdapter>`。
  - 接入真实队列状态（`downloadSnapshot().tasks`、`liveDownloadStorageBytes`、`SharedDownloadSiteRegistry.instance.onChanged` 监听刷新）、重试回调（`retryFailedDownloads`）及路径规划模板状态（`download.pathTemplate` 读写 `sharedStore` 并支持 `previousPathTemplate` 撤回上一版）。
  - 进入 `"downloads"` 或 `"me"` 且 `backendReady()` 时触发 `refreshDownloadQueue()`。

## 目录核查说明
- `nsh/workbench/src/flutter_parity/venire_shared_download/` 不存在；其 1:1 TS 实现已位于 `nsh/packages/venire-ui/src/components/downloads/shared_download_parity.ts`（已直接复用到 `AppWorkspacePages.tsx`）。

## 校验结果
- 行数与禁用 token 扫描（`wc -l` + `grep`）：
  - `PtiloDownloadsViewAdapter.tsx`：323 行，零硬编码 Hex、零 `errorContainer`/`onErrorContainer`、零 `numberOfLines`/`accessibilityRole`/`outline`。
  - `AppWorkspacePages.tsx`：351 行，零硬编码 Hex、零 `errorContainer`/`onErrorContainer`、零 `numberOfLines`/`accessibilityRole`/`outline`。
- 约束遵守：未改动 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`appStartupCache.ts`、`appFallbackData.ts`、`appBackendController.ts`、`expressive_theme.tsx`、`vendor/`、`venire_swimlane`、`venire_telegram_ui`、`done_queue.jsonl`。
- 类型检查 / 构建说明：在无网络沙箱下执行 `npx tsc --noEmit -p tsconfig.json` 长时间挂起（疑似 `npx` 联网等待），已终止，未在此环境跑 `cargo`/`nsh test --target macos` 或真截图。

## 后续建议
- 在具备本地依赖/CLI 权限的终端执行：
  - `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target CARGO_INCREMENTAL=0 CARGO_BUILD_JOBS=1 COPYFILE_DISABLE=1` 下的 `nsh test --target macos` 与真截图验收。
  - 若需下载历史列表真实持久化，可继续将 `history` 从 `freya_download_core` 历史 RPC 接入 `AppWorkspacePages.tsx`。
