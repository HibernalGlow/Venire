---
id: 20261229-r73_hel-nsh56-search
from: r73-hel
to: coordinator
task: NSH-56
type: handoff
status: open
created: 2026-12-29 03:58
---

## 摘要

以只读方式完成 `NSH-56` 对应的 `nsh/workbench/search/searchBackend.ts`（975 行）与 `nsh/workbench/search/booruCrossSourceContract.test.ts`（194 行）复核，输出收口缺口清单与无破坏拆分方案。本次未修改任何源码、未触碰 `vendor/` 或共享热点文件、未执行 `git commit`。

## 实测与验收证据

- **环境与约束核查**：
  - `/Users/glow/.local/zeron-cli/zeron status` → `exit_code: 0`（`Mode: synced`, `Engine: running (pid 695)`, `IPC: not listening on 127.0.0.1:27654`）。
  - `wc -l nsh/workbench/search/*.ts nsh/workbench/search/*.tsx nsh/workbench/App.tsx` → `exit_code: 0`：`searchBackend.ts` **975 行**（距 `AGENTS.md` 硬上限 1000 行仅余 25 行）、`booruCrossSourceContract.test.ts` **194 行**、`App.tsx` **437 行**（满足 `<= 600` 行红线）。
  - `git status --short -- nsh/workbench/search/ nsh/workbench/App.tsx "backlog/tasks/nsh-56*"` → `exit_code: 0`：`nsh/workbench/search/` 无未提交改动，仅既有 `M nsh/workbench/App.tsx`。
  - `find_by_name *.gen.tsx`（`nsh/`）→ **0 个命中**，未发现遗留 `.gen.tsx` 占位壳。
- **已运行测试**：
  - `/opt/homebrew/bin/bun test nsh/workbench/search/booruCrossSourceContract.test.ts` → `exit_code: 0`，**6 pass / 0 fail**，77 个 `expect()` 断言通过（耗时 21.57s）。
- **沙箱受限 / 待宿主复跑项（未标 `VERIFIED`）**：
  - `/Users/glow/.nsh/bin/nsh check --offline`（`Cwd: nsh/`）→ `exit_code: 126`，`stderr: /bin/sh: /Users/glow/.nsh/bin/nsh: Operation not permitted`（沙箱拦截 `/Users/glow/.nsh/bin`），**待宿主复跑**。
  - `/Users/glow/.nsh/bin/nsh test workbench/search/`（`Cwd: nsh/`）→ `exit_code: 126`，同上拦截，**待宿主复跑**。
  - `/opt/homebrew/bin/bun x tsc --noEmit -p nsh/tsconfig.json` → `exit_code: 0`（管道 `head -n 40`），输出 `error: DNSResolveFailed downloading package manifest typescript`，因离线未完成独立 TS 检查；`booruCrossSourceContract.test.ts` 0 TS 报错状态沿用任务说明，未在此环境独立复核。
- **状态结论**：当前为 **AUDIT ONLY（未标为 `VERIFIED`）**，待以下收口缺口修复并由宿主通过 `nsh check --offline` + `nsh test workbench/search/` + 真实 Rust 联调后方可流转。

## `searchBackend.ts`（975 行）结构与拆分建议

`searchBackend.ts` 现有 **10 个直接引用方**（`PtiloSearchBoardView.tsx`、`SearchResultsPane.tsx`、`SearchFilterDialog.tsx`、`SearchResultsPaneTestHarness.tsx`、`SearchResultsPane.test.tsx`、`searchBackend.test.ts`、`searchClosure.test.ts`、`searchEdge.test.ts`、`searchFilterAndError.test.ts`、`booruCrossSourceContract.test.ts`），建议保留 `searchBackend.ts` 作为门面并 re-export，避免破坏现有 import：

| 目标文件 | 预估行数 | 迁入内容（对应现行 `searchBackend.ts` 行号） |
| --- | ---: | --- |
| `searchTypes.ts` | ~120 | 全部导出类型/接口、`SOURCE_OPTIONS`、`SOURCE_CONFIG`、`sourceToProviderId`（32–150、767–790） |
| `searchRequestGuard.ts` | ~90 | `SearchRequestChannel`、`SearchRequestGuard`、`createSearchRequestGuard`、`runLatestSearchTask`、`CHANNEL_GUARDS`、`getSearchChannelGuard`（152–233） |
| `searchMappers.ts` | ~125 | `RawIllustSummary`、`RawBooruPost`、`mapIllust`、`mapBooruPost`、`extractRawList`、`applyUsersTier`、`parseMinBookmarks`、`normalizeCursor`、`normalizeTagList`（262–356、485–490、792–822） |
| `searchHistoryPresets.ts` | ~220 | `loadSearchPresets`、`loadSearchHistory`、`recordHistoryTerm`、`removeHistoryTerm`、`togglePinHistoryTerm`、`clearHistoryTerms`、`fetchSearchAutocomplete`、`loadTrendingTags`、`saveSearchPreset`、`deleteSearchPreset`、`reorderSearchPresets`、`markSearchPresetRead`（358–483、824–942） |
| `searchBackend.ts`（门面） | ~320 | `parseSmartSearchRoute`、`isBackendAvailable`、`executeWorksSearch`、`executeArtistsSearch`、`executeNovelsSearch`、`executeLocalRankingSearch`、`filterWorksLocalV3` + 完整 re-export（与既有 `searchErrorHelpers.ts` 风格一致） |

> 注意：`booruCrossSourceContract.test.ts` 当前通过 `readFileSync("nsh/workbench/search/searchBackend.ts")` 并硬编码 `indexOf("function mapBooruPost(")` 截取源码片段，拆分 `searchMappers.ts` 时需同步更新该测试的文件路径或改为导入真实实现函数进行行为断言。

## `NSH-56` 收口缺口清单

1. **P0 — `searchBackend.ts` 行数逼近硬上限**：当前 975 行，仅余 25 行缓冲；继续补齐多站点方言或预设字段将超过 `AGENTS.md` 的 1000 行上限，建议先按上表无破坏拆分。
2. **P0 — 跨源枚举漂移（`booruCrossSourceContract.test.ts` 已锁定）**：
   - `nsh/packages/venire-ui/src/components/search_workspace/search_tokens.ts` 含 `"all_prisma"` 但缺 `"konachan"`；
   - `nsh/workbench/search/searchBackend.ts` 含 `"Konachan"` / `providerId: "konachan"` 但缺 `"all_prisma"`。
3. **P0 — `mapBooruPost` 字段丢失与规范化不一致（`searchBackend.ts:329-344`）**：
   - 拼接 `booru:${source.toLowerCase()}:${rawId}` 对 `"Yande.re"` 会产生 `"booru:yande.re:<id>"`，应归一化为 `"booru:yandere:<id>"`（与 `external_sites/mod.rs` 一致）；
   - 未读取 `ExternalPostItem::to_summary_json()` 发出的 `raw.authorName`、`raw.originalUrl`、`raw.nativeId`、`raw.totalBookmarks`；
   - `isR18` 仅判断 `rating === "e" || rating === "explicit"`，未优先使用 `raw.isR18` 布尔值，也未覆盖 `"nsfw"` / `"r18"` 别名；
   - 与 `ptiloBackend.ts` 里的另一份 `mapBooruPost`（含 `Math.random()` 与 `totalViews: Number(raw.score ?? 0)`）存在重复与分叉，应收敛为单一真源 mapper。
4. **P1 — RPC 参数契约漂移（`booruCrossSourceContract.test.ts` 已锁定）**：
   - `catalog.gen.ts` 要求 `booru.fanout_search` 传 `sources`、`search.unified_merge` 传 `batches`、`booru.popular` 传 `engine` + `range`；
   - `ptilo_bridge_client.ts` 使用了 `siteIds` / `query`，与 `catalog.gen.ts` 不一致；
   - `ptiloBackend.ts` 调用 `booru.popular` 时遗漏 `range` 参数（`searchBackend.ts` 已传 `range: "day"`）。
5. **P1 — Rust-First / `nshm` 桥接与过滤边界**：
   - `searchBackend.ts` 目前仅 `parseSmartSearchRoute` 调用 `PtiloSearchFacade.parseSmartRoute`（`venire-ptilo-native`），其余搜索/历史/预设/补全/本地筛选仍全部通过 `dispatchRpc`；
   - `executeWorksSearch` 内部仍存在前端 `minBookmarks` 二次过滤（`rawItems.filter` / `rawPosts.filter`），不符合 `AGENTS.md` “过滤下沉 Rust Core” 方向；
   - `executeWorksSearch` / `executeArtistsSearch` / `executeNovelsSearch` 内 `void recordHistoryTerm(...)` 静默吞掉了持久化失败结果，无法向 UI 呈现真实错误态。
6. **P1 — 宿主门禁待补齐**：`nsh check --offline` 与 `nsh test workbench/search/` 在当前沙箱被拦截，且 `NSH-56` AC #1（逐项对照原版 Flutter 搜索全部设置字段与多站点方言）与 AC #2（真实 Rust 后端分页/错误态/空态/加载态端到端联调）仍需后续实测闭环。

## 涉及改动文件

- 新增 `nsh/migration/handoffs/20261229-r73_hel-nsh56-search.md`（本只读复核 handoff）

## 需要对方处理的事项 / 共享文件变更单

- [ ] 宿主环境复跑 `/Users/glow/.nsh/bin/nsh check --offline` 与 `/Users/glow/.nsh/bin/nsh test workbench/search/` 并回填结果。
- [ ] 由认领 `NSH-56` 的分组按上述 5 模块方案拆分 `searchBackend.ts`，同步修复 `search_tokens.ts` 枚举漂移、`mapBooruPost` 字段/ID/R18 规范化，以及 `ptilo_bridge_client.ts` / `ptiloBackend.ts` RPC 参数漂移。
- [ ] 如需修改 `nsh/migration/ledger/` 或 `nsh/packages/venire-ui/src/index.ts`，由 `coordinator` 统一合入。
