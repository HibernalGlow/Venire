# V29-R75-NEON-SPLIT-SEARCH-975 · `searchBackend.ts` 三模块安全拆分交接

- **Task**: `V29-R75-NEON-SPLIT-SEARCH-975`（`r75-neon-split-search`）
- **Status**: `DONE_PENDING_HOST_NSH_TEST`（已完成 3 模块拆分、55/55 原有导出完整保留、15/15 消费方与测试文件转译检查、以及 `booruCrossSourceContract.test.ts` 6/6 全绿；沙箱拦截 `/Users/glow/.nsh/bin/nsh` 导致原生 `nsh test` 待宿主复跑，故暂不标 `VERIFIED`；未执行 `git commit`）
- **Environment Check**: `/Users/glow/.local/zeron-cli/zeron status` exit code `0`（`Mode: synced`, `Engine: running (pid 695)`, `IPC: not listening on 127.0.0.1:27654`）

## 1. 拆分结构与行数对照

将高危逼近 1000 行红线的 `nsh/workbench/search/searchBackend.ts`（原 **975 行**）安全拆分为同目录 3 个无环模块（严格 DAG：`searchBackend.ts` → `searchBackendHelpers.ts` → `searchBackendTypes.ts` / `searchErrorHelpers.ts`），主入口收敛至 **538 行（`<= 580`）**：

| 文件路径 | 拆分后行数 | 职责边界 |
| --- | ---: | --- |
| `nsh/workbench/search/searchBackendTypes.ts` | **207** | 全部搜索领域类型契约与原始 RPC 载荷类型（`SmartSearchRoute`、`SearchHeaderMode`、`SearchMediaPill`、`SearchCategoryTab`、`SearchInputMode`、`GroupMode`、`SearchSource`、`PresetItem`/`PresetGroup`、`HistoryItem`/`HistoryGroup`、`SearchArtistResult`/`SearchNovelResult`/`SearchFilterState`、`SearchWorksResult`/`SearchArtistsResult`/`SearchNovelsResult`、`HistoryMutationResult`/`PresetsLoadResult`/`HistoryLoadResult`、`SearchRequestChannel`/`SearchRequestGuard`/`LatestTaskOutcome`、`RawIllustSummary`/`RawBooruPost`、`AutocompleteTagItem`/`TagListLoadResult`/`PresetMutationResult`/`SaveSearchPresetInput`），并透传 `SearchErrorKind`/`SearchErrorPresentation` |
| `nsh/workbench/search/searchBackendHelpers.ts` | **356** | 智能路由解析（`parseSmartSearchRoute`）、单调请求竞态守卫（`createSearchRequestGuard`、`runLatestSearchTask`、`getSearchChannelGuard`）、后端可用性检查（`isBackendAvailable`）、纯数据映射与归一化工具（`mapIllust`、`extractRawList`、`applyUsersTier`、`parseMinBookmarks`、`normalizeCursor`、`normalizeTagList`），以及预设/标签/本地 V3 筛选 RPC 适配器（`loadSearchPresets`、`fetchSearchAutocomplete`、`loadTrendingTags`、`saveSearchPreset`、`deleteSearchPreset`、`reorderSearchPresets`、`markSearchPresetRead`、`filterWorksLocalV3`） |
| `nsh/workbench/search/searchBackend.ts` | **538** | 主入口：完整重导出 `searchBackendTypes.ts`、`searchBackendHelpers.ts`、`searchErrorHelpers.ts` 与 `resolveCachedImageUrl`；保留 `SOURCE_OPTIONS`、`SOURCE_CONFIG`、`sourceToProviderId`、`mapBooruPost`（满足 `booruCrossSourceContract.test.ts` 源码契约校验）、搜索历史 CRUD（`loadSearchHistory`、`recordHistoryTerm`、`removeHistoryTerm`、`togglePinHistoryTerm`、`clearHistoryTerms`）以及核心检索执行器（`executeWorksSearch`、`executeArtistsSearch`、`executeNovelsSearch`、`executeLocalRankingSearch`） |

同步核对红线：
- `nsh/workbench/search/searchErrorHelpers.ts`：164 行（未修改）
- `nsh/workbench/App.tsx`：437 行（`<= 600` PASS，未修改）

## 2. 导出完整性与契约保护核验

- **导出 1:1 完整保留**：与 `HEAD:nsh/workbench/search/searchBackend.ts` 静态比对为 **`55/55`（`missing=0, extra=0`）**，包含全部 28 个类型导出与 27 个值/函数导出；无需修改任何上游/下游消费方代码。
- **契约测试零回退**：`booruCrossSourceContract.test.ts` 直接读取 `nsh/workbench/search/searchBackend.ts` 源码校验 `"Konachan"`、`providerId: "konachan"`、`range: "day"` 及 `function mapBooruPost(` 块，拆分后 6/6 用例、77 个断言全部通过。
- **全仓消费方转译零报错**：覆盖 `PtiloSearchBoardView.tsx`、`SearchResultsPane.tsx`、`SearchResultsPane.test.tsx`、`SearchResultsPaneTestHarness.tsx`、`SearchFilterDialog.tsx` 及全部 6 个 `search/*.test.ts` 与 4 个模块文件，共 **15/15** 转译通过。

## 3. 验证命令、退出码与结果

| 命令 | 退出码 | 结果 |
| --- | ---: | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Mode: synced`, `Engine: running (pid 695)`, `IPC: not listening on 127.0.0.1:27654` |
| `wc -l nsh/workbench/search/searchBackend.ts nsh/workbench/search/searchBackendTypes.ts nsh/workbench/search/searchBackendHelpers.ts nsh/workbench/search/searchErrorHelpers.ts nsh/workbench/App.tsx` | `0` | `searchBackend.ts=538`, `searchBackendTypes.ts=207`, `searchBackendHelpers.ts=356`, `searchErrorHelpers.ts=164`, `App.tsx=437` |
| `/opt/homebrew/bin/bun test nsh/workbench/search/booruCrossSourceContract.test.ts` | `0` | `6 pass, 0 fail, 77 expect() calls` |
| `/opt/homebrew/bin/bun -e '...HEAD 导出比对 + 15 文件 Bun.Transpiler({ loader: "tsx" }) 检查...'` | `0` | `headExportCount=55, currExportCount=55, missing=[], extra=[], transpileOk="15/15"` |
| `/Users/glow/.nsh/bin/nsh --version` | `126` | 沙箱拦截：`/bin/sh: /Users/glow/.nsh/bin/nsh: Operation not permitted`（待宿主复跑） |

## 4. 待宿主复跑项（缺此证据不标 `VERIFIED`）

请在宿主机 `Venire/nsh/workbench` 目录下复跑原生 `nsh test`（上述 5 个依赖 `nsh/test` 与 `venire-ptilo-native` 的单测）：

```bash
nsh test search/searchBackend.test.ts search/searchClosure.test.ts search/searchEdge.test.ts search/searchFilterAndError.test.ts search/searchPaging.test.ts search/SearchResultsPane.test.tsx
```

## 5. 边界合规声明

- 本任务仅新增 `nsh/workbench/search/searchBackendTypes.ts`、`nsh/workbench/search/searchBackendHelpers.ts`、本 handoff，并重构 `nsh/workbench/search/searchBackend.ts`。
- 严守任务与 `AGENTS.md` 红线：未修改 `components/x/`、`PtiloLibraryPage.tsx`、`App.tsx`、`vendor/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`；未执行 `git commit`。
