# Handoff: group-search-ranking -> coordinator (`V28-BIG-NSH5-6-REALDATA-R35`)

- **From**: `@group-search` / `@group-ranking`
- **To**: `coordinator`
- **Tasks**: `NSH-5`（搜索真实后端契约）、`NSH-6`（本地榜单契约）
- **Date**: `2026-12-28`
- **Status**: `PARTIAL`（`searchBackend.ts` 12 条 RPC 契约与 `local_ranking/` 导出核查完成，零假数据兜底确认；新增纯函数单测 `searchBackend.test.ts`；待宿主机执行 `nsh check` / `nsh test`）

## 1. 写域与边界合规
- 仅新增：
  - `nsh/workbench/search/searchBackend.test.ts`
  - 本 handoff 文件
- **未触碰**：热点文件（`App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`）。
- **未执行**：`git commit`。

## 2. `searchBackend.ts` 真实后端 RPC 契约审计（633 行）
- **零假数据兜底确认**：无 mock presets、无 mock history、无静默回退到无关推荐流；后端不可用时 `loadSearchPresets` / `loadSearchHistory` 返回空数组 + 显式 `error` 文案。
- **全部 12 条 RPC 调用清单**：
  | 方法名 | 传入参数 | 返回/边界处理 |
  | --- | --- | --- |
  | `search.presets.list` | `{}` | 过滤空名/空 query，`catch` 透传 `error` |
  | `search.history.list` | `{ providerId }` | 分 `置顶` / `最近搜索` 两组，`catch` 透传 `error` |
  | `search.history.record` | `{ providerId, term, maxPerProvider: 20 }` | 空词短路，异步记录不阻塞搜索 |
  | `search.history.remove` | `{ providerId, term }` | 透传 `providerId` |
  | `search.history.pin_toggle` | `{ providerId, term, maxPerProvider: 20 }` | 透传 `providerId` |
  | `search.history.clear` | `{ providerId }` | 透传 `providerId` |
  | `search.illustrations` | `{ query, sort, searchTarget, aiMode, r18Mode, limit, offset, contentType? }` | 默认 `query="オリジナル"`，支持 `minBookmarks` 过滤与 `ugoira` 显式提示 |
  | `booru.search` | `{ sourceId, engine, tags, page, limit }` | 有关键词时调用，`minBookmarks` 按 `score` 过滤 |
  | `booru.popular` | `{ sourceId, engine, range: "day", page, limit }` | 空词时调用 |
  | `search.users` | `{ query, offset, limit }` | 非 Pixiv 返回 `unsupported: true` + `reason`；空词直接返回空数组 |
  | `search.novels` | `{ query, sort, searchTarget: "partial_match_for_tags", offset, limit }` | 非 Pixiv 返回 `unsupported: true` + `reason`；空词直接返回空数组 |
  | `local_ranking.list` | `{ presetId, sort, hideAi, hideR18, mediaType, keyword, limit, offset }` | 按 `offset + rawItems.length < totalCount` 计算 `hasMore` |

- **契约差异提醒（仅记录不改行为）**：`executeLocalRankingSearch` 当前未消费 `filters.minBookmarks` 与 `filters.usersTier`（仅 `executeWorksSearch` 消费），若后续需要跨模式筛选完全对称，建议在 Rust `local_ranking.list` 或适配层对齐。

## 3. `local_ranking/` 导出与契约核查
- `PtiloLocalRankingMotion.ts`（54 行）：`PTILO_LOCAL_RANKING_MOTION`、`evalRankingProgress`（`0.20 → 0.85` / `240ms`，单调递增且边界钳制）。
- `PtiloLocalRankingToolbar.tsx`（127 行）：`sortLabel` / `periodLabel` / `filterCount` / `showReset` / `onPressSort` / `onPressPeriod` / `onPressFilter` / `onPressReset`。
- `PtiloLocalRankingRunControls.tsx`（205 行）：运行/暂停态、状态文本、线性进度条。
- `PtiloLocalRankingGlyph.tsx`（179 行）：纯 Canvas 2D 矢量图标。

## 4. 本轮新增纯函数单测
- `nsh/workbench/search/searchBackend.test.ts`：
  - `SOURCE_OPTIONS` 与 `sourceToProviderId` 5 源确定性映射断言；
  - `isBackendAvailable` 返回结构契约断言；
  - `executeArtistsSearch` / `executeNovelsSearch` 对 4 个 Booru 源返回 `unsupported: true` 且零假数据、以及 Pixiv 空查询短路断言；
  - `evalRankingProgress` 钳制边界（`-100`, `0`, `240`, `740ms`）与全区间单调非递减断言。
