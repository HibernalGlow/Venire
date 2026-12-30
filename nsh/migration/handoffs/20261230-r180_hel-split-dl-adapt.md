# V29-R180-HEL-SPLIT-DL-ADAPT

- **状态**: 已完成（零编译，待宿主机 AGY 运行 typecheck/test/build/commit）
- **目标文件**: `nsh/packages/venire-ui/src/components/downloads/PtiloDownloadsViewAdapter.tsx`
- **新增子模块**: `nsh/packages/venire-ui/src/components/downloads/ptilo_downloads_view_adapter_helpers.ts`

## 变更摘要
1. 将纯映射、状态分组、统计、历史查询/筛选、Tab 描述符、站点筛选配置、确认弹窗文案及通用 pill/card 样式构造函数抽离至 `ptilo_downloads_view_adapter_helpers.ts`（零 JSX、零 `signal`）。
2. `PtiloDownloadsViewAdapter.tsx` 从 595 行瘦身至约 320 行（`< 360` 目标达成）。
3. 完整保留全部既有导出，零调用方破坏：
   - `export type { PtiloDownloadSiteFilter } from "./ptilo_downloads_view_adapter_helpers"`
   - `export interface PtiloDownloadsViewAdapterProps`
   - `export function PtiloDownloadsViewAdapter`

## 类型与约束自检
- 未使用 `style` / `accessibilityLabel` / `accessibilityState` 箭头函数。
- 未使用 `numberOfLines` / `accessibilityRole`。
- 未引入任何未定义色板 token（沿用 `ptilo_download_models.ts` 中 `PtiloDownloadColorScheme` 已定义字段，含 `errorContainer` / `onErrorContainer`）。
- 未修改 `vendor/`、共享热点（`theme.json` / `venire-ui/src/index.ts` / `ledger/`）、`NSH-88` Telegram 业务码或 `done_queue.jsonl`。
- 工具纪律：仅使用 `connect_folders`、`view_file`、`replace_file_content`、`write_to_file`。
