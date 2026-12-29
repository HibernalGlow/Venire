---
id: 20261229-r81_hel-nsh56-search-audit
from: r81-hel
to: coordinator
task: NSH-56
type: audit
status: open
created: 2026-12-29 07:18
---

## 摘要

只读核查 `backlog/tasks/nsh-56 - 搜索功能完整闭环复原-分组-历史-预设-时间线-多站点方言.md`（基线提交 `0d3d385d` 拆分 `searchBackend` 之后）：逐项盘点 **分组 / 历史 / 预设 / 时间线 / 多站点方言** 五个维度的剩余闭环缺口与单测目标。本次**未修改任何源码**、未触碰 `vendor/` 或共享热点文件（`theme.json`、`venire-ui/src/index.ts`、`ledger/`）、未执行 `git commit`、未写 `done_queue.jsonl`。

## 环境与实测结果

- `/Users/glow/.local/zeron-cli/zeron status` → `exit_code: 0`（`Mode: synced`, `Engine: running (pid 695)`, `IPC: not listening on 127.0.0.1:27654`）。
- 行数红线核查（`wc -l`）：`exit_code: 0`
  - `nsh/workbench/search/searchBackend.ts`: **538 行**（`0d3d385d` 由 975 行拆分收敛，`<= 1000`）
  - `nsh/workbench/search/searchBackendHelpers.ts`: **356 行**
  - `nsh/workbench/search/searchBackendTypes.ts`: **207 行**
  - `nsh/workbench/search/searchErrorHelpers.ts`: **164 行**
  - `nsh/workbench/App.tsx`: **437 行**（满足 `<= 600` 目标）
- `nsh/packages/venire-ui/src/components/search_workspace/`：共 56 个文件，无 `.gen.tsx` 遗留占位壳。
- `/opt/homebrew/bin/bun test nsh/workbench/search/booruCrossSourceContract.test.ts` → `exit_code: 0`，**6 pass / 0 fail**，77 个 `expect()` 断言通过（耗时 14.27s）。
- **沙箱拦截 / 待宿主复跑项（暂不标 `VERIFIED`）**：
  - `/Users/glow/.nsh/bin/nsh --version` → `/bin/sh: /Users/glow/.nsh/bin/nsh: Operation not permitted`。
  - 宿主需复跑：`nsh check --offline` 以及 `nsh test search/searchBackend.test.ts search/searchClosure.test.ts search/searchEdge.test.ts search/searchFilterAndError.test.ts search/searchPaging.test.ts search/SearchResultsPane.test.tsx`。

## 五维度剩余闭环缺口盘点

### 1. 分组（Grouping）
- **已有组件未接线**：`nsh/packages/venire-ui/src/components/search_workspace/PtiloSearchCategoryGroupedWrap.tsx` 与 `PtiloSearchCategoryGroupHeader.tsx` 已存在且已完成移植，但 `PtiloSearchBoardView.tsx` **未 import 也未渲染**。
- **分组语义单一**：`searchBackendHelpers.ts` 将所有预设固定归入单个 `"已保存预设"` 组；`searchBackend.ts` 仅将历史分为 `"置顶"` / `"最近搜索"`，缺少按标签/角色/画师/作品语义分类分组与计数徽标。
- **布局定制按钮为空操作**：`PtiloSearchBoardView.tsx` 中的 `customizing()` 仅切换「定制布局 / 完成布局」按钮文案，未驱动卡片排序、显隐或持久化。

### 2. 历史（History）
- **持久化错误静默吞掉**：`executeWorksSearch`、`executeArtistsSearch`、`executeNovelsSearch`（`searchBackend.ts`）均通过 `void recordHistoryTerm(...)` 异步写入，未把写入失败状态回传给 UI 或错误提示。
- **切换模式按钮未生效**：`PtiloSearchBoardView.tsx` 的 `historyGroupMode` 按钮在「分组 / 列表」间切换 state，但下方渲染分支**没有根据 `historyGroupMode()` 切换视图**，始终输出同一组结构。
- **隐藏偏好未持久化**：`historyHidden` 仅保存在局部 `signal(false)` 中，重启后丢失，未与 `~/.freya/` 偏好打通。
- **缺少时间戳字段**：`HistoryItem`（`searchBackendTypes.ts`）仅含 `{ label, pinned? }`，无法直接支撑时间线分桶展示。

### 3. 预设（Presets）
- **CRUD 辅助已实现但未接线 UI**：`searchBackendHelpers.ts` 已实现并导出 `saveSearchPreset`、`deleteSearchPreset`、`reorderSearchPresets`、`markSearchPresetRead`，但 `PtiloSearchBoardView.tsx` **仅导入了 `loadSearchPresets`**，没有保存当前搜索为预设、编辑、删除、拖拽排序或标已读交互（`search_workspace/` 中已有 `PtiloSearchPresetAdapters.tsx` 与 `ptilo_search_preset_edit_dialog.tsx`）。
- **切换模式按钮未生效**：`PtiloSearchBoardView.tsx` 的 `presetGroupMode` 按钮在「分组 / 时间线」间切换 state，但下方渲染分支**未读取 `presetGroupMode()`**。
- **缺少时间与未读字段**：`PresetItem` 仅含 `{ id, label, query, count, providerId? }`，缺少 `updatedAt` / `createdAt` / `unreadCount` 等字段，无法驱动时间线与增量未读提示。
- **补全与热词未接线**：`fetchSearchAutocomplete` 与 `loadTrendingTags` 已在 `searchBackendHelpers.ts` 实现并 re-export，但 `PtiloSearchBoardView.tsx` 未接入输入联想与热词面板。

### 4. 时间线（Timeline）
- **组件已移植但未接入主看板**：`PtiloSearchTimelineView.tsx` 与 `_TimelineBucketSection.tsx` 已存在于 `search_workspace/`，但 `PtiloSearchBoardView.tsx` **未 import 也未渲染** `PtiloSearchTimelineView`。
- **数据契约缺失**：`PtiloSearchTimelineView` 需要 `timestampOf: (item: T) => number`，但 `HistoryItem` 与 `PresetItem` 目前均无数字时间戳字段，需从 Rust 返回并在 `searchBackendTypes.ts` 补齐契约。

### 5. 多站点方言（Multi-site Dialects）与后端直连
- **源枚举漂移**（`booruCrossSourceContract.test.ts` 已锁定）：`search_tokens.ts` 含 `"all_prisma"` 但缺 `"konachan"`；`searchBackend.ts` 含 `"Konachan"` / `providerId: "konachan"` 但缺 `"all_prisma"`。
- **`mapBooruPost` 字段丢失与 ID 规范化**（`searchBackend.ts`）：
  - `booru:${source.toLowerCase()}:${rawId}` 对 `"Yande.re"` 生成 `"booru:yande.re:<id>"`，未归一化为 `"booru:yandere:<id>"`。
  - 未映射 `ExternalPostItem::to_summary_json()` 提供的 `authorName`、`originalUrl`、`nativeId`、`totalBookmarks`。
  - `isR18` 仅判断 `rating === "e" || rating === "explicit"`，未优先读取 `raw.isR18` 且未覆盖 `"nsfw"` / `"r18"` 别名。
  - `ptiloBackend.ts` 仍保留重复的 `mapBooruPost`，应收敛为单一真源 mapper。
- **Booru 筛选条件未透传**：`executeWorksSearch` 的 Booru 分支仅传递 `sourceId`/`engine`/`tags`/`page`/`limit`（热门多传 `range: "day"`），**忽略了 `sortLabel`、`aiMode`、`r18Mode`、`usersTier`、`mediaPill`**，仅在前端做了 `minBookmarks` 对 `score` 的二次过滤。
- **RPC 参数契约漂移**（`booruCrossSourceContract.test.ts` 已锁定）：`catalog.gen.ts` 要求 `booru.fanout_search` 传 `sources`、`search.unified_merge` 传 `batches`、`booru.popular` 传 `engine` + `range`；`ptilo_bridge_client.ts` 使用 `siteIds`/`query`，`ptiloBackend.ts` 调 `booru.popular` 漏传 `range`。
- **源选择交互简陋**：`PtiloSearchBoardView.tsx` 顶栏图源芯片点击仅做线性轮换 `(sourceIdx() + 1) % SOURCE_OPTIONS.length`，未接入已有的 `PtiloSearchSourceScopeSheetAdapter.tsx` / `PtiloSearchSourceScopeStrip.tsx`。
- **Rust-First / `nshm` 迁移未完**：目前仅 `parseSmartSearchRoute` 调用 `PtiloSearchFacade.parseSmartRoute`（`venire-ptilo-native`），其余搜索/历史/预设/补全/筛选仍走 `dispatchRpc`，且 `executeWorksSearch` 保留前端 `.filter()` 过滤。
- **其余未接入主看板的组件**：`PtiloSearchArtistScopeBar.tsx`、`PtiloSearchHeaderTogglePill.tsx`、`PtiloSearchMiniDockPill.tsx`、`PtiloSearchTypeSwitcher.tsx`、`PtiloSearchFavoriteTagsCardAdapter.tsx`、`ptilo_search_syntax_guide.tsx`。

## 单测现状与建议补齐目标

| 现有单测文件 | 当前覆盖范围 | 缺口与建议新增测试目标 |
| --- | --- | --- |
| `booruCrossSourceContract.test.ts` | Rust 契约字段、别名归一化、锁定已知源枚举/RPC/mapper 漂移（`bun test` 6/6 PASS） | 修复漂移后将「记录已知漂移」断言升级为「零漂移强断言」，并改为直接导入单一 `mapBooruPost` 做行为断言（不再依赖 `readFileSync` 源码字符串截取） |
| `searchBackend.test.ts` | `SOURCE_OPTIONS`、`sourceToProviderId`、`isBackendAvailable`、Booru 不支持画师/小说、`evalRankingProgress` | 补充 `executeWorksSearch` 在 Pixiv 与 4 个 Booru 站点下的参数组装断言（方言透传、游标/页码切换、R18/AI/排序映射）；补充 `recordHistoryTerm` 失败可观测性断言 |
| `searchClosure.test.ts` | 智能路由解析、标签 chip 去重、输入模式规则、空输入短路 | 补充 `saveSearchPreset` / `deleteSearchPreset` / `reorderSearchPresets` / `markSearchPresetRead` 的 mock RPC 往返（成功与错误态）；补充 `fetchSearchAutocomplete` / `loadTrendingTags` 正常与错误返回断言 |
| `searchEdge.test.ts` | 竞态守卫 `createSearchRequestGuard` / `runLatestSearchTask`、通道隔离、空/不支持源结果 | 补充 `history` / `presets` 通道并发刷新时的过期响应丢弃测试 |
| `searchFilterAndError.test.ts` | 错误分类与文案、筛选计数/重置、空态引导、离线降级文案 | 补充 Booru 方言下筛选条件生效/提示（如 `usersTier` 仅 Pixiv、动图提示）的断言 |
| `searchPaging.test.ts` | `createLoadMoreThrottleGuard`、`resolvePaginationFooterMode`、`formatPaginationEndLabel` | 补充基于 `nextCursor` 与 `nextPage` 混用时的分页合并与去重断言 |
| `SearchResultsPane.test.tsx` | 空态（作品/画师/小说/本地）、错误重试、离线态、长标题截断、按钮回调 | 建议新增 `PtiloSearchBoardView` / 分组 / 时间线测试：验证 `presetGroupMode` 与 `historyGroupMode` 切换真正切换渲染组件、`PtiloSearchCategoryGroupedWrap` 分类渲染、`PtiloSearchTimelineView` 分桶与时间标签、`SearchFilterDialog` 应用/重置回调 |

## 涉及改动文件

- 新增 `nsh/migration/handoffs/20261229-r81_hel-nsh56-search-audit.md`（本只读审计报告）

## 后续建议优先级

1. **P0**：统一 `search_tokens.ts` 与 `searchBackend.ts` 源枚举；收敛并修复 `mapBooruPost`（`yandere` 归一化、全字段映射、`isR18` 优先级）；修复 `ptilo_bridge_client.ts` 与 `ptiloBackend.ts` 的 RPC 参数漂移。
2. **P1**：在 `HistoryItem` / `PresetItem` 补齐时间戳与未读字段，把 `PtiloSearchCategoryGroupedWrap`、`PtiloSearchTimelineView`、预设 CRUD 对话框、补全/热词面板与图源选择 Sheet 真正接入 `PtiloSearchBoardView.tsx`，并让 `presetGroupMode` / `historyGroupMode` / `customizing` 生效。
3. **P1**：消除 `void recordHistoryTerm(...)` 静默吞错；将 `minBookmarks` 与 Booru 筛选参数尽量透传或下沉 Rust Core；补齐上表建议的单测并在宿主执行 `nsh check --offline` 与 `nsh test search/`。
