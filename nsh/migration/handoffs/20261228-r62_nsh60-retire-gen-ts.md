---
id: 20261228-r62_nsh60-retire-gen-ts
from: r62-nsh60-retire-gen-ts
to: coordinator
task: NSH-60
type: handoff
status: open
created: 2026-12-28 05:45
---

# 【V28-R62-NSH60-RETIRE-GEN-TS-MAP】剩余 2 个 `.gen.ts` 逐方法 → 官方 `nshm` Rust Facade 迁移对照表与退役顺序

- **日期**: 2026-12-28
- **状态**: DONE（只读盘点与全量对照表完成；未修改 `catalog.gen.ts`、`search.gen.ts`、任何业务源码或 `vendor/`，未执行 `git commit`）
- **对应任务卡**: `backlog/tasks/nsh-60 - 最小验证-venire_novel_nshm-验证-NSH-Native-Module-官方桥接规范.md`（`NSH-60`，`status: To Do`，`priority: high`，`dependencies: [NSH-43]`）
- **前置验证基线**: `nsh/workbench/ext/venire-novel-nshm`（`NovelFacade`，15 方法，零 FRB）与 `nsh/workbench/ext/venire-state-nshm`（`StateFacade`，4 方法，ADR-0028）已由 `nsh` 自动生成 `.nsh/types/*.d.ts`。

## 1. 盘点摘要

全仓 `nsh/` 下仅剩 **2** 个 `.gen.ts` 文件：

| 文件 | 大小 | 方法数 | 命名空间 | 生成器来源 | 当前状态 |
| --- | ---: | ---: | ---: | --- | --- |
| `nsh/workbench/src/ptilo/search.gen.ts` | 759 B | 1（`search.parse_smart_route`） | 1 | `nsh/migration/ptilo_ast/rpc_codegen.dart:38-44` | 活跃（2 处运行时调用） |
| `nsh/workbench/src/ptilo/catalog.gen.ts` | 45,439 B | **576**（唯一 576） | **72** | `nsh/migration/ptilo_ast/rpc_catalog.py:103` | 活跃（仅 10 个运行时方法被直接 `dispatch()`） |

### 直接调用点清单（`git grep` 实测）

| 文件 | 行号 | 引用符号 | 说明 |
| --- | --- | --- | --- |
| `nsh/workbench/search/searchBackend.ts` | 14, 525 | `parseSmartSearchRoute` | 运行时调用 `search.gen.ts` |
| `nsh/migration/ptilo_ast/rpc/App.tsx` | 4, 13, 30 | `parseSmartSearchRoute`, `searchMethod` | RPC 验证页调用 `search.gen.ts` |
| `nsh/migration/ptilo_ast/rpc/App.tsx` | 6, 36, 52 | `dispatch` | 直接调用 `system.capabilities`、`dictionary.presets` |
| `nsh/workbench/src/ptilo/search.gen.ts` | 2 | `dispatch` | 内部转发至 `catalog.gen.ts` |
| `nsh/workbench/src/ptiloBackend.ts` | 7, 262, 717, 723, 772, 774, 781, 791, 793 | `dispatch` | 运行时调用 `media.fetch_image`、`illustration.detail`、`illustration.comments`、`bookmark.add`、`bookmark.remove`、`keep.toggle`、`user.follow`、`user.unfollow` |
| `nsh/migration/ptilo_ast/rpc/contracts.ts` | 2, 5-20 | `type dispatch` | 纯编译期类型断言（含 `search.parse_smart_route`、`dictionary.presets`、`illustration.detail`、`x.like`、`illustration.comments`、`recommendation_history.delete`） |
| `nsh/migration/ptilo_ast/paths.dart` | 4 | `search.gen.ts` | 路径常量定义 |
| `nsh/migration/ptilo_ast/rpc_codegen.dart` | 13, 38-44 | `search.gen.ts`, `catalog.gen.ts` | 旧版生成器（随 P1/P3 退役） |
| `nsh/migration/ptilo_ast/rpc_catalog.py` | 103 | `catalog.gen.ts` | 旧版生成器（随 P3 退役） |
| `nsh/packages/venire-ui/src/components/search_workspace/PtiloSearchSmartRouter.ts` | 5 | 注释提及 `search.gen.ts` | 仅文档注释，无导入 |
| `nsh/packages/site-shell/src/ptilo_bridge_client.ts` | 66 | 同名方法 `parseSmartSearchRoute` | 独立接口封装，未导入 `.gen.ts` |

> 注：`ptiloBackend.ts:198` 的通用 `dispatchRpc()` 直接调用 `PtiloBackend.dispatchJson()`，绕开了 `catalog.gen.ts`；上述 **10 个直接 `dispatch()` + 1 个 `parseSmartSearchRoute`** 即为当前全部需要平滑切换的活跃调用点。

## 2. 目标官方 `nshm` Facade 分布汇总

| 目标 `nshm` Crate | 方法数 | 占比 | 现状 |
| --- | ---: | ---: | --- |
| `venire-ptilo-nshm` | 190 | 33.0% | 由现有 `venire-ptilo-native` 拆出类型化 Facade |
| `venire-social-nshm` | 110 | 19.1% | 待新建（按平台/feature 条件链接） |
| `venire-state-nshm` | 71 | 12.3% | 已落地（`StateFacade`，4 方法，ADR-0028） |
| `venire-download-nshm` | 53 | 9.2% | 待新建 |
| `venire-booru-nshm` | 46 | 8.0% | 待新建 |
| `venire-tags-nshm` | 38 | 6.6% | 待新建 |
| `venire-search-nshm` | 35 | 6.1% | 待新建（首批退役 `search.gen.ts`） |
| `venire-novel-nshm` | 25 | 4.3% | 已落地（`NovelFacade`，15 方法，零 FRB） |
| `venire-agent-nshm` | 8 | 1.4% | 待新建 |

## 3. 安全退役顺序（零破坏渐进切换）

严格遵守 `NSH-60` 原则：**不把 576 个原始 RPC 文字列全量暴露给 TSX**，而是在 Rust `nshm` 中按域提供强类型 Facade，由 `nsh` 自动生成 `.nsh/types/<crate>.d.ts`。按最小爆炸半径分 5 阶段退役：

1. **P1 — 率先退役 `search.gen.ts`（影响 2 个文件）**
   - 新建 `nsh/workbench/ext/venire-search-nshm`（暴露 `SearchFacade.parseSmartRoute(input: string)` 等）。
   - 将 `nsh/workbench/search/searchBackend.ts:14,525` 与 `nsh/migration/ptilo_ast/rpc/App.tsx:4,13,30` 切至 `venire-search-nshm`。
   - 运行 `nsh test --offline` 通过后，删除 `search.gen.ts` 并停用 `rpc_codegen.dart`。
2. **P2 — 对接已落地的 `venire-novel-nshm` 与 `venire-state-nshm`（覆盖 110 方法）**
   - `ptiloBackend.ts:781`（`keep.toggle`）优先切至 `StateFacade.dispatch()`（`NSH-44`）。
   - 小说阅读器与 `reader_*` 统一走 `NovelFacade`（`NSH-60` / `NSH-46`）。
3. **P3 — 退役 `catalog.gen.ts` 的全部运行时导入（核心目标）**
   - 在 `venire-ptilo-nshm`（演进自 `venire-ptilo-native`）落地 `illustration.detail`、`illustration.comments`、`media.fetch_image`、`bookmark.add`、`bookmark.remove`、`user.follow`、`user.unfollow` 共 7 个强类型方法。
   - 在 `venire-download-nshm` / `venire-tags-nshm` 补齐 `system.capabilities` 与 `dictionary.presets`。
   - 切换 `ptiloBackend.ts:7`、`rpc/App.tsx:6`、`rpc/contracts.ts:2` 后，全仓零源码导入 `catalog.gen.ts`，可安全删除 `catalog.gen.ts` 与 `rpc_catalog.py`。
4. **P4 — 补齐 `tags`/`dictionary`/`download`/`tasks`/`network`/`system` 领域 Facade**（替换 `ptiloBackend.ts:198` 的弱类型 `dispatchRpc` 字符串分发）。
5. **P5 — 补齐 `booru`/`pawchive`/`x`/`telegram`/`social_cache`/`agent_ops`/`stats` 领域 Facade**（`x`/`telegram` 按 Cargo feature 与平台 `targets` 条件链接，满足 Android/Ptilo 解耦要求）。

## 4. `search.gen.ts` 逐方法对照表（1/1）

| 原方法 / 导出 | 原 TS 签名 | 目标 `nshm` Crate | 目标 Facade 方法 | 活跃调用点 | 阶段 |
| --- | --- | --- | --- | --- | --- |
| `search.parse_smart_route`（`parseSmartSearchRoute` / `searchMethod`） | `(input: string) => Promise<{ kind: string; id: string } \| null>` | `venire-search-nshm` | `SearchFacade.parseSmartRoute(input: string)` | `search.gen.ts:4,8`；`searchBackend.ts:525`；`rpc/App.tsx:13,30`；`rpc/contracts.ts:5,16,18` | P1 |

## 5. `catalog.gen.ts` 全量逐方法对照表（576/576）

> 参数签名直接从 `nsh/workbench/src/ptilo/catalog.gen.ts` 解析，保留原始字段契约；`\|` 为表格内转义。

| # | 原 RPC 方法 | 原 TS 参数签名 | 目标 `nshm` Crate | 建议 Facade 方法 | 活跃调用点 | 阶段 |
| ---: | --- | --- | --- | --- | --- | --- |
| 1 | `agent_ops.bookmarks.apply` | `{ "planId": string, "expectedPlanHash": string, "confirmedByUser": boolean, "idempotencyKey": string }` | `venire-agent-nshm` | `AgentOpsFacade.agentOpsBookmarksApply` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 2 | `agent_ops.bookmarks.inspect` | `{ "planId": string }` | `venire-agent-nshm` | `AgentOpsFacade.agentOpsBookmarksInspect` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 3 | `agent_ops.bookmarks.list` | `{ "limit": number } & RpcObject` | `venire-agent-nshm` | `AgentOpsFacade.agentOpsBookmarksList` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 4 | `agent_ops.bookmarks.plan` | `{ "source": string, "workIds": RpcValue, "targetScope": string, "tagResolutionMode": string, "locale": string, "addTags": RpcValue, "removeTags": RpcValue } & RpcObject` | `venire-agent-nshm` | `AgentOpsFacade.agentOpsBookmarksPlan` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 5 | `agent_ops.bookmarks.retry` | `{ "planId": string, "confirmedByUser": boolean } & RpcObject` | `venire-agent-nshm` | `AgentOpsFacade.agentOpsBookmarksRetry` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 6 | `agent_ops.bookmarks.rollback` | `{ "planId": string, "confirmedByUser": boolean }` | `venire-agent-nshm` | `AgentOpsFacade.agentOpsBookmarksRollback` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 7 | `artist.identities.get` | `RpcObject` | `venire-ptilo-nshm` | `PtiloCatalogFacade.artistIdentitiesGet` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 8 | `artist.identities.list` | `{ "limit": number, "offset": number } & RpcObject` | `venire-ptilo-nshm` | `PtiloCatalogFacade.artistIdentitiesList` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 9 | `artist.identities.upsert` | `{ "workspaceId": string } & RpcObject` | `venire-ptilo-nshm` | `PtiloCatalogFacade.artistIdentitiesUpsert` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 10 | `artist.link` | `{ "workspaceId": string, "targetWorkspaceId": string }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.artistLink` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 11 | `artist.resolve` | `{ "workspaceId": string } & RpcObject \| { "workspaceId": string, "displayName": string, "links": RpcValue, "fetchRemote": boolean } & RpcObject` | `venire-ptilo-nshm` | `PtiloCatalogFacade.artistResolve` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 12 | `artist.unlink` | `{ "workspaceId": string, "targetWorkspaceId": string }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.artistUnlink` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 13 | `artist.works` | `{ "handles": RpcValue, "sort": string, "limit": number } & RpcObject` | `venire-ptilo-nshm` | `PtiloCatalogFacade.artistWorks` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 14 | `auth.list` | `Record<string, never>` | `venire-state-nshm` | `StateFacade.authList` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2 |
| 15 | `auth.login_complete` | `{ "codeOrCallbackUrl": string, "codeVerifier": string }` | `venire-state-nshm` | `StateFacade.authLoginComplete` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2 |
| 16 | `auth.login_refresh_token` | `{ "refreshToken": string }` | `venire-state-nshm` | `StateFacade.authLoginRefreshToken` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2 |
| 17 | `auth.login_start` | `Record<string, never>` | `venire-state-nshm` | `StateFacade.authLoginStart` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2 |
| 18 | `auth.remove` | `{ "userId": number }` | `venire-state-nshm` | `StateFacade.authRemove` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2 |
| 19 | `auth.status` | `Record<string, never>` | `venire-state-nshm` | `StateFacade.authStatus` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2 |
| 20 | `auth.switch` | `{ "userId": number }` | `venire-state-nshm` | `StateFacade.authSwitch` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2 |
| 21 | `bookmark.add` | `{ "illustId": number, "restrict": string } & RpcObject` | `venire-ptilo-nshm` | `PtiloCatalogFacade.bookmarkAdd` | ptiloBackend.ts:772 | P3（退 catalog.gen.ts） |
| 22 | `bookmark.list` | `{ "accountId": number, "restrict": string } & RpcObject \| { "limit": number } & RpcObject` | `venire-ptilo-nshm` | `PtiloCatalogFacade.bookmarkList` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3（退 catalog.gen.ts） |
| 23 | `bookmark.remove` | `{ "illustId": number }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.bookmarkRemove` | ptiloBackend.ts:774 | P3（退 catalog.gen.ts） |
| 24 | `bookmark_similarity.cached` | `{ "scope": string } & RpcObject` | `venire-ptilo-nshm` | `PtiloCatalogFacade.bookmarkSimilarityCached` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 25 | `bookmark_similarity.decide` | `{ "scope": string } & RpcObject` | `venire-ptilo-nshm` | `PtiloCatalogFacade.bookmarkSimilarityDecide` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 26 | `bookmark_similarity.index` | `{ "scope": string } & RpcObject` | `venire-ptilo-nshm` | `PtiloCatalogFacade.bookmarkSimilarityIndex` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 27 | `bookmark_similarity.list` | `{ "scope": string } & RpcObject` | `venire-ptilo-nshm` | `PtiloCatalogFacade.bookmarkSimilarityList` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 28 | `bookmark_similarity.remove` | `{ "scope": string } & RpcObject` | `venire-ptilo-nshm` | `PtiloCatalogFacade.bookmarkSimilarityRemove` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 29 | `bookmark_state.clear_account` | `{ "accountId": number }` | `venire-state-nshm` | `StateFacade.bookmarkStateClearAccount` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2 |
| 30 | `bookmark_state.list` | `{ "accountId": number }` | `venire-state-nshm` | `StateFacade.bookmarkStateList` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2 |
| 31 | `bookmarks.inspect` | `{ "source": string, "workId": string, "locale": string } & RpcObject` | `venire-ptilo-nshm` | `PtiloCatalogFacade.bookmarksInspect` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 32 | `bookmarks.local_tags.patch` | `{ "source": string, "workId": string, "addTags": RpcValue, "removeTags": RpcValue } & RpcObject` | `venire-ptilo-nshm` | `PtiloCatalogFacade.bookmarksLocalTagsPatch` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 33 | `booru.artist_commentary` | `{ "engine": string, "postId": string } & RpcObject` | `venire-booru-nshm` | `BooruFacade.booruArtistCommentary` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 34 | `booru.autocomplete` | `{ "engine": string, "query": string, "limit": number } & RpcObject` | `venire-booru-nshm` | `BooruFacade.booruAutocomplete` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 35 | `booru.blacklist_eval` | `{ "rules": RpcValue } & RpcObject` | `venire-booru-nshm` | `BooruFacade.booruBlacklistEval` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 36 | `booru.capabilities` | `{ "engine": string } & RpcObject` | `venire-booru-nshm` | `BooruFacade.booruCapabilities` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 37 | `booru.challenge_plan` | `{ "engine": string } & RpcObject` | `venire-booru-nshm` | `BooruFacade.booruChallengePlan` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 38 | `booru.diagnose_site` | `RpcObject` | `venire-booru-nshm` | `BooruFacade.booruDiagnoseSite` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 39 | `booru.extract_cloud_links` | `RpcObject` | `venire-booru-nshm` | `BooruFacade.booruExtractCloudLinks` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 40 | `booru.fanout_search` | `{ "sources": RpcValue, "page": number, "limitPerSource": number, "sort": string, "deduplicateByMd5": boolean, "interleave": boolean, "softRetry": boolean, "concurrency": number } & RpcObject` | `venire-booru-nshm` | `BooruFacade.booruFanoutSearch` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 41 | `booru.network_benchmark` | `{ "engine": string, "sourceId": string } & RpcObject` | `venire-booru-nshm` | `BooruFacade.booruNetworkBenchmark` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 42 | `booru.parse_dtext` | `{ "text": string } & RpcObject` | `venire-booru-nshm` | `BooruFacade.booruParseDtext` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 43 | `booru.popular` | `{ "engine": string, "range": string, "page": number, "limit": number } & RpcObject` | `venire-booru-nshm` | `BooruFacade.booruPopular` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 44 | `booru.post_comments` | `{ "engine": string, "postId": string } & RpcObject` | `venire-booru-nshm` | `BooruFacade.booruPostComments` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 45 | `booru.post_detail` | `{ "engine": string, "postId": string } & RpcObject` | `venire-booru-nshm` | `BooruFacade.booruPostDetail` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 46 | `booru.post_notes` | `{ "engine": string, "postId": string } & RpcObject` | `venire-booru-nshm` | `BooruFacade.booruPostNotes` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 47 | `booru.presets` | `Record<string, never>` | `venire-booru-nshm` | `BooruFacade.booruPresets` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 48 | `booru.related_artists` | `{ "engine": string, "artistId": string, "limit": number } & RpcObject` | `venire-booru-nshm` | `BooruFacade.booruRelatedArtists` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 49 | `booru.related_posts` | `{ "engine": string, "postId": string, "limit": number } & RpcObject` | `venire-booru-nshm` | `BooruFacade.booruRelatedPosts` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 50 | `booru.save_tag_search` | `{ "tag": string, "targetId": string, "login": string, "apiKey": string }` | `venire-booru-nshm` | `BooruFacade.booruSaveTagSearch` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 51 | `booru.search` | `{ "engine": string, "baseUrl": string, "tags": RpcValue, "page": number, "limit": number } \| { "engine": string, "page": number, "limit": number, "sort": string } & RpcObject \| { "engine": string, "sourceId": string, "tags": RpcValue, "page": number, "limit": number } & RpcObject` | `venire-booru-nshm` | `BooruFacade.booruSearch` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 52 | `booru.session.clear` | `{ "sourceId": string }` | `venire-booru-nshm` | `BooruFacade.booruSessionClear` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 53 | `booru.session.get` | `{ "sourceId": string }` | `venire-booru-nshm` | `BooruFacade.booruSessionGet` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 54 | `booru.session.list` | `Record<string, never>` | `venire-booru-nshm` | `BooruFacade.booruSessionList` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 55 | `booru.session.save` | `{ "sourceId": string, "cookie": string } & RpcObject` | `venire-booru-nshm` | `BooruFacade.booruSessionSave` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 56 | `booru.tag_candidates` | `{ "sourceId": string, "targetId": string, "tags": RpcValue, "wiki": boolean }` | `venire-booru-nshm` | `BooruFacade.booruTagCandidates` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 57 | `booru.tag_metadata` | `{ "engine": string, "tags": RpcValue } & RpcObject` | `venire-booru-nshm` | `BooruFacade.booruTagMetadata` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 58 | `booru.verify_account` | `RpcObject` | `venire-booru-nshm` | `BooruFacade.booruVerifyAccount` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 59 | `booru.web_links` | `{ "engine": string } & RpcObject` | `venire-booru-nshm` | `BooruFacade.booruWebLinks` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 60 | `booru.wiki` | `{ "engine": string, "title": string } & RpcObject` | `venire-booru-nshm` | `BooruFacade.booruWiki` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 61 | `booru_download.cancel` | `{ "canonicalKey": string }` | `venire-booru-nshm` | `BooruFacade.booruDownloadCancel` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 62 | `booru_download.clear_completed` | `Record<string, never>` | `venire-booru-nshm` | `BooruFacade.booruDownloadClearCompleted` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 63 | `booru_download.enqueue` | `RpcObject \| { "canonicalKey": string, "sourceId": string, "nativeId": string, "sourceDisplayName": string, "title": string, "mediaUrl": string } & RpcObject` | `venire-booru-nshm` | `BooruFacade.booruDownloadEnqueue` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 64 | `booru_download.execute_batch` | `{ "conflictPolicy": string, "concurrency": number, "maxTasks": number } & RpcObject` | `venire-booru-nshm` | `BooruFacade.booruDownloadExecuteBatch` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 65 | `booru_download.execute_one` | `{ "canonicalKey": string, "sourceId": string, "workId": string, "mediaUrl": string, "destFilePath": string } & RpcObject` | `venire-booru-nshm` | `BooruFacade.booruDownloadExecuteOne` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 66 | `booru_download.list` | `RpcObject` | `venire-booru-nshm` | `BooruFacade.booruDownloadList` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 67 | `booru_download.pause` | `{ "canonicalKey": string }` | `venire-booru-nshm` | `BooruFacade.booruDownloadPause` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 68 | `booru_download.plan_bulk` | `{ "items": RpcValue, "conflictPolicy": string } & RpcObject` | `venire-booru-nshm` | `BooruFacade.booruDownloadPlanBulk` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 69 | `booru_download.resume` | `{ "canonicalKey": string }` | `venire-booru-nshm` | `BooruFacade.booruDownloadResume` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 70 | `bubbles.clear` | `{ "accountId": number }` | `venire-state-nshm` | `StateFacade.bubblesClear` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2 |
| 71 | `bubbles.load` | `{ "accountId": number }` | `venire-state-nshm` | `StateFacade.bubblesLoad` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2 |
| 72 | `bubbles.save` | `{ "accountId": number, "state": RpcValue }` | `venire-state-nshm` | `StateFacade.bubblesSave` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2 |
| 73 | `cache.clear` | `Record<string, never>` | `venire-download-nshm` | `DownloadFacade.cacheClear` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4 |
| 74 | `cache.stats` | `Record<string, never>` | `venire-download-nshm` | `DownloadFacade.cacheStats` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4 |
| 75 | `collection.filter` | `{ "scope": string, "items": RpcValue } & RpcObject` | `venire-ptilo-nshm` | `PtiloCatalogFacade.collectionFilter` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 76 | `curation.folders.create` | `{ "name": string, "groupKey": string, "isPinned": boolean } & RpcObject` | `venire-ptilo-nshm` | `PtiloCatalogFacade.curationFoldersCreate` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 77 | `curation.folders.delete` | `{ "id": string }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.curationFoldersDelete` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 78 | `curation.folders.get` | `{ "id": string, "limit": number }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.curationFoldersGet` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 79 | `curation.folders.list` | `RpcObject` | `venire-ptilo-nshm` | `PtiloCatalogFacade.curationFoldersList` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 80 | `curation.folders.reorder` | `{ "folderIds": RpcValue }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.curationFoldersReorder` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 81 | `curation.folders.update` | `{ "id": string } & RpcObject` | `venire-ptilo-nshm` | `PtiloCatalogFacade.curationFoldersUpdate` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 82 | `curation.groups.delete` | `{ "groupKey": string }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.curationGroupsDelete` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 83 | `curation.groups.list` | `Record<string, never>` | `venire-ptilo-nshm` | `PtiloCatalogFacade.curationGroupsList` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 84 | `curation.groups.reorder` | `{ "groupKeys": RpcValue }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.curationGroupsReorder` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 85 | `curation.groups.upsert` | `{ "name": string } & RpcObject` | `venire-ptilo-nshm` | `PtiloCatalogFacade.curationGroupsUpsert` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 86 | `curation.items.batch_add` | `{ "folderId": string, "items": RpcValue }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.curationItemsBatchAdd` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 87 | `curation.items.batch_remove` | `{ "folderId": string, "items": RpcValue }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.curationItemsBatchRemove` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 88 | `curation.items.list` | `{ "folderId": string, "sort": string, "limit": number, "offset": number }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.curationItemsList` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 89 | `curation.items.move` | `{ "fromFolderId": string, "toFolderId": string, "items": RpcValue }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.curationItemsMove` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 90 | `curation.items.reorder` | `{ "folderId": string, "items": RpcValue }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.curationItemsReorder` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 91 | `curation.work.memberships` | `{ "sourceId": string, "workId": string }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.curationWorkMemberships` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 92 | `danmaku.detect_language` | `{ "text": string, "targetLang": string }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.danmakuDetectLanguage` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 93 | `danmaku.filter` | `{ "items": RpcValue, "filterSpam": boolean, "filterEmpty": boolean }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.danmakuFilter` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 94 | `danmaku.schedule_regions` | `{ "items": RpcValue, "allowEmptyText": boolean, "regions": RpcValue, "tracksPerRegion": number }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.danmakuScheduleRegions` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 95 | `dictionary.alias.add` | `{ "site": string, "alias": string, "targetCanonical": string, "locale": string } & RpcObject` | `venire-tags-nshm` | `TagsFacade.dictionaryAliasAdd` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4（rpc/App.tsx:52 调用） |
| 96 | `dictionary.alias.delete` | `{ "site": string, "alias": string, "locale": string } & RpcObject` | `venire-tags-nshm` | `TagsFacade.dictionaryAliasDelete` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4（rpc/App.tsx:52 调用） |
| 97 | `dictionary.alias.list` | `RpcObject` | `venire-tags-nshm` | `TagsFacade.dictionaryAliasList` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4（rpc/App.tsx:52 调用） |
| 98 | `dictionary.check_updates` | `{ "mirror": string } & RpcObject` | `venire-tags-nshm` | `TagsFacade.dictionaryCheckUpdates` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4（rpc/App.tsx:52 调用） |
| 99 | `dictionary.crosslink.build` | `{ "source": string, "target": string }` | `venire-tags-nshm` | `TagsFacade.dictionaryCrosslinkBuild` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4（rpc/App.tsx:52 调用） |
| 100 | `dictionary.import` | `{ "site": string, "inputFormat": string, "mirror": string, "mergeWithActive": boolean } & RpcObject` | `venire-tags-nshm` | `TagsFacade.dictionaryImport` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4（rpc/App.tsx:52 调用） |
| 101 | `dictionary.list_versions` | `RpcObject` | `venire-tags-nshm` | `TagsFacade.dictionaryListVersions` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4（rpc/App.tsx:52 调用） |
| 102 | `dictionary.override.delete` | `{ "site": string, "rawTag": string, "locale": string } & RpcObject` | `venire-tags-nshm` | `TagsFacade.dictionaryOverrideDelete` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4（rpc/App.tsx:52 调用） |
| 103 | `dictionary.override.list` | `RpcObject` | `venire-tags-nshm` | `TagsFacade.dictionaryOverrideList` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4（rpc/App.tsx:52 调用） |
| 104 | `dictionary.override.set` | `{ "site": string, "rawTag": string, "locale": string, "displayName": string, "isLocked": boolean, "note": string } & RpcObject` | `venire-tags-nshm` | `TagsFacade.dictionaryOverrideSet` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4（rpc/App.tsx:52 调用） |
| 105 | `dictionary.presets` | `Record<string, never>` | `venire-tags-nshm` | `TagsFacade.dictionaryPresets` | rpc/App.tsx:52；rpc/contracts.ts:6 | P4（rpc/App.tsx:52 调用） |
| 106 | `dictionary.rollback` | `{ "site": string } & RpcObject` | `venire-tags-nshm` | `TagsFacade.dictionaryRollback` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4（rpc/App.tsx:52 调用） |
| 107 | `dictionary.status` | `Record<string, never>` | `venire-tags-nshm` | `TagsFacade.dictionaryStatus` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4（rpc/App.tsx:52 调用） |
| 108 | `dictionary.sync` | `{ "mirror": string } & RpcObject` | `venire-tags-nshm` | `TagsFacade.dictionarySync` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4（rpc/App.tsx:52 调用） |
| 109 | `dictionary.sync_progress` | `RpcObject` | `venire-tags-nshm` | `TagsFacade.dictionarySyncProgress` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4（rpc/App.tsx:52 调用） |
| 110 | `discovery.feedback` | `{ "action": string, "artwork": RpcValue }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.discoveryFeedback` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 111 | `discovery.rank` | `{ "candidates": RpcValue, "diversityPenalty": number } & RpcObject` | `venire-ptilo-nshm` | `PtiloCatalogFacade.discoveryRank` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 112 | `download.default_dir` | `Record<string, never>` | `venire-download-nshm` | `DownloadFacade.downloadDefaultDir` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4 |
| 113 | `download.find_shared_asset` | `{ "source": string, "workId": string, "slot": string } & RpcObject` | `venire-download-nshm` | `DownloadFacade.downloadFindSharedAsset` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4 |
| 114 | `download.get_work_metadata` | `{ "source": string, "workId": string }` | `venire-download-nshm` | `DownloadFacade.downloadGetWorkMetadata` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4 |
| 115 | `download.illust` | `{ "illustId": number } & RpcObject` | `venire-download-nshm` | `DownloadFacade.downloadIllust` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4 |
| 116 | `download.local_pages` | `{ "illustId": number, "pageUrls": RpcValue }` | `venire-download-nshm` | `DownloadFacade.downloadLocalPages` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4 |
| 117 | `download.migration.execute` | `{ "targetRootId": string, "deleteSourceAfterVerify": boolean, "resumeFromCheckpoint": boolean } & RpcObject` | `venire-download-nshm` | `DownloadFacade.downloadMigrationExecute` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4 |
| 118 | `download.migration.plan` | `{ "targetRootId": string, "deleteSourceAfterVerify": boolean, "resumeFromCheckpoint": boolean } & RpcObject` | `venire-download-nshm` | `DownloadFacade.downloadMigrationPlan` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4 |
| 119 | `download.nomedia.list` | `Record<string, never>` | `venire-download-nshm` | `DownloadFacade.downloadNomediaList` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4 |
| 120 | `download.nomedia.set` | `{ "path": string, "hidden": boolean, "force": boolean }` | `venire-download-nshm` | `DownloadFacade.downloadNomediaSet` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4 |
| 121 | `download.novel` | `{ "novelId": number, "tags": RpcValue } & RpcObject` | `venire-download-nshm` | `DownloadFacade.downloadNovel` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4 |
| 122 | `download.novels` | `{ "items": RpcValue, "mode": string, "format": string } & RpcObject` | `venire-download-nshm` | `DownloadFacade.downloadNovels` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4 |
| 123 | `download.plan_path` | `{ "template": string, "source": string, "artist": string, "id": string, "title": string, "page": number, "ext": string }` | `venire-download-nshm` | `DownloadFacade.downloadPlanPath` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4 |
| 124 | `download.register_shared_asset` | `{ "source": string, "workId": string, "slot": string, "path": string } & RpcObject` | `venire-download-nshm` | `DownloadFacade.downloadRegisterSharedAsset` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4 |
| 125 | `download.resolve_export_route` | `{ "kind": string, "workId": string, "title": string, "artist": string } & RpcObject` | `venire-download-nshm` | `DownloadFacade.downloadResolveExportRoute` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4 |
| 126 | `download.roots.get` | `Record<string, never>` | `venire-download-nshm` | `DownloadFacade.downloadRootsGet` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4 |
| 127 | `download.roots.register` | `{ "rootId": string, "location": string, "kind": string, "permissionOk": boolean, "setActive": boolean } & RpcObject` | `venire-download-nshm` | `DownloadFacade.downloadRootsRegister` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4 |
| 128 | `download.roots.set_active` | `{ "rootId": string }` | `venire-download-nshm` | `DownloadFacade.downloadRootsSetActive` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4 |
| 129 | `download.roots.set_android_unified` | `{ "unified": boolean }` | `venire-download-nshm` | `DownloadFacade.downloadRootsSetAndroidUnified` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4 |
| 130 | `download.roots.set_delivery_mode` | `{ "mode": string }` | `venire-download-nshm` | `DownloadFacade.downloadRootsSetDeliveryMode` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4 |
| 131 | `download.roots.update_health` | `{ "rootId": string, "permissionOk": boolean } & RpcObject` | `venire-download-nshm` | `DownloadFacade.downloadRootsUpdateHealth` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4 |
| 132 | `download.save_work_metadata` | `{ "source": string, "workId": string, "metadata": RpcValue }` | `venire-download-nshm` | `DownloadFacade.downloadSaveWorkMetadata` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4 |
| 133 | `download.summarize_queue` | `{ "tasks": RpcValue, "stateFilter": string, "typeFilter": string, "query": string }` | `venire-download-nshm` | `DownloadFacade.downloadSummarizeQueue` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4 |
| 134 | `feed.following` | `{ "restrict": string, "limit": number } & RpcObject` | `venire-ptilo-nshm` | `PtiloCatalogFacade.feedFollowing` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 135 | `feed.home` | `{ "mode": string, "limit": number, "filterMuted": boolean } & RpcObject` | `venire-ptilo-nshm` | `PtiloCatalogFacade.feedHome` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 136 | `feed.layout.get` | `{ "destination": string }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.feedLayoutGet` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 137 | `feed.layout.set` | `{ "destination": string, "layoutMode": string }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.feedLayoutSet` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 138 | `feed.new_illusts` | `{ "contentType": string, "limit": number } & RpcObject` | `venire-ptilo-nshm` | `PtiloCatalogFacade.feedNewIllusts` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 139 | `feed_progress.delete` | `{ "accountId": number, "streamKey": string } \| { "accountId": number, "streamKey": string, "deletedAt": number }` | `venire-state-nshm` | `StateFacade.feedProgressDelete` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2 |
| 140 | `feed_progress.get` | `{ "accountId": number, "streamKey": string }` | `venire-state-nshm` | `StateFacade.feedProgressGet` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2 |
| 141 | `feed_progress.list` | `{ "accountId": number }` | `venire-state-nshm` | `StateFacade.feedProgressList` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2 |
| 142 | `feed_progress.save` | `{ "accountId": number, "streamKey": string, "payloadJson": string } \| { "accountId": number, "streamKey": string, "payloadJson": string, "updatedAt": number }` | `venire-state-nshm` | `StateFacade.feedProgressSave` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2 |
| 143 | `gesture.config.get` | `Record<string, never>` | `venire-ptilo-nshm` | `PtiloCatalogFacade.gestureConfigGet` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 144 | `gesture.config.set` | `{ "config": RpcValue }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.gestureConfigSet` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 145 | `gesture.preview` | `{ "points": RpcValue, "activeScopes": RpcValue } \| { "preview": boolean, "points": RpcValue }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.gesturePreview` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 146 | `gesture.recognize` | `{ "points": RpcValue, "activeScopes": RpcValue } \| { "preview": boolean, "points": RpcValue }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.gestureRecognize` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 147 | `gesture.templates` | `Record<string, never>` | `venire-ptilo-nshm` | `PtiloCatalogFacade.gestureTemplates` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 148 | `history.add` | `{ "workId": number, "workType": string, "title": string, "authorId": number, "authorName": string, "coverUrl": string, "pageCount": number, "width": number, "height": number, "tags": RpcValue, "sourceId": string }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.historyAdd` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 149 | `history.clear` | `Record<string, never>` | `venire-ptilo-nshm` | `PtiloCatalogFacade.historyClear` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 150 | `history.compute_stats` | `{ "range": string, "bookmarks": RpcValue, "downloads": RpcValue, "keptCount": number, "watchLaterCount": number, "followingArtistCount": number, "knownPool": RpcValue } & RpcObject` | `venire-ptilo-nshm` | `PtiloCatalogFacade.historyComputeStats` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 151 | `history.list` | `{ "limit": number }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.historyList` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 152 | `illust.series` | `{ "seriesId": number } & RpcObject` | `venire-ptilo-nshm` | `PtiloCatalogFacade.illustSeries` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 153 | `illustration.comment.add` | `{ "illustId": number, "comment": string }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.illustrationCommentAdd` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3（退 catalog.gen.ts） |
| 154 | `illustration.comments` | `{ "illustId": number }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.illustrationComments` | ptiloBackend.ts:723；rpc/contracts.ts:10 | P3（退 catalog.gen.ts） |
| 155 | `illustration.detail` | `{ "illustId": number }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.illustrationDetail` | ptiloBackend.ts:717；rpc/contracts.ts:7 | P3（退 catalog.gen.ts） |
| 156 | `illustration.related` | `{ "illustId": number, "limit": number } & RpcObject` | `venire-ptilo-nshm` | `PtiloCatalogFacade.illustrationRelated` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3（退 catalog.gen.ts） |
| 157 | `illustration.ugoira_frames` | `{ "frames": RpcValue }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.illustrationUgoiraFrames` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3（退 catalog.gen.ts） |
| 158 | `illustration.ugoira_metadata` | `{ "illustId": number }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.illustrationUgoiraMetadata` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3（退 catalog.gen.ts） |
| 159 | `illustration.ugoira_resolve_gif` | `{ "illustId": number } & RpcObject` | `venire-ptilo-nshm` | `PtiloCatalogFacade.illustrationUgoiraResolveGif` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3（退 catalog.gen.ts） |
| 160 | `keep.clear_account` | `{ "accountId": number }` | `venire-state-nshm` | `StateFacade.keepClearAccount` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2（优先替换） |
| 161 | `keep.list` | `RpcObject \| { "accountId": number } & RpcObject` | `venire-state-nshm` | `StateFacade.keepList` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2（优先替换） |
| 162 | `keep.toggle` | `{ "accountId": number, "sourceId": string, "artworkId": number } & RpcObject \| { "accountId": number, "sourceId": string, "nativeId": string }` | `venire-state-nshm` | `StateFacade.keepToggle` | ptiloBackend.ts:781 | P2（优先替换） |
| 163 | `local_ranking.clear` | `{ "presetId": string } & RpcObject` | `venire-search-nshm` | `SearchFacade.localRankingClear` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P1 |
| 164 | `local_ranking.collect` | `{ "presetId": string, "mode": string, "unrestricted": boolean, "resume": boolean } & RpcObject` | `venire-search-nshm` | `SearchFacade.localRankingCollect` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P1 |
| 165 | `local_ranking.config.get` | `{ "presetId": string }` | `venire-search-nshm` | `SearchFacade.localRankingConfigGet` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P1 |
| 166 | `local_ranking.config.set` | `{ "presetId": string, "config": RpcValue }` | `venire-search-nshm` | `SearchFacade.localRankingConfigSet` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P1 |
| 167 | `local_ranking.list` | `{ "presetId": string, "sort": string, "hideAi": boolean, "hideR18": boolean, "mediaType": string, "limit": number, "offset": number } & RpcObject` | `venire-search-nshm` | `SearchFacade.localRankingList` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P1 |
| 168 | `local_ranking.revisions.list` | `{ "presetId": string }` | `venire-search-nshm` | `SearchFacade.localRankingRevisionsList` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P1 |
| 169 | `local_ranking.run.control` | `{ "presetId": string, "action": string } & RpcObject` | `venire-search-nshm` | `SearchFacade.localRankingRunControl` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P1 |
| 170 | `local_ranking.run.status` | `{ "presetId": string } & RpcObject` | `venire-search-nshm` | `SearchFacade.localRankingRunStatus` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P1 |
| 171 | `media.cache_clear` | `RpcObject` | `venire-ptilo-nshm` | `PtiloMediaFacade.mediaCacheClear` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3（退 catalog.gen.ts） |
| 172 | `media.cache_prune` | `{ "maxBytes": number } & RpcObject` | `venire-ptilo-nshm` | `PtiloMediaFacade.mediaCachePrune` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3（退 catalog.gen.ts） |
| 173 | `media.cache_stats` | `RpcObject` | `venire-ptilo-nshm` | `PtiloMediaFacade.mediaCacheStats` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3（退 catalog.gen.ts） |
| 174 | `media.fetch_external_image` | `{ "url": string, "sourceId": string, "cacheDir": string, "cacheKey": string, "isThumbnail": boolean, "headers": RpcValue }` | `venire-ptilo-nshm` | `PtiloMediaFacade.mediaFetchExternalImage` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3（退 catalog.gen.ts） |
| 175 | `media.fetch_image` | `{ "url": string }` | `venire-ptilo-nshm` | `PtiloMediaFacade.mediaFetchImage` | ptiloBackend.ts:262 | P3（退 catalog.gen.ts） |
| 176 | `media.prefetch_images` | `{ "urls": RpcValue, "maxCount": number } \| { "urls": RpcValue, "maxCount": number } & RpcObject` | `venire-ptilo-nshm` | `PtiloMediaFacade.mediaPrefetchImages` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3（退 catalog.gen.ts） |
| 177 | `mirror.facets` | `{ "filter": RpcValue, "limit": number }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.mirrorFacets` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 178 | `mirror.filter_library` | `{ "items": RpcValue, "section": string, "query": string, "mediaType": string, "r18Mode": string, "sort": string } & RpcObject` | `venire-ptilo-nshm` | `PtiloCatalogFacade.mirrorFilterLibrary` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 179 | `mirror.query` | `{ "filter": RpcValue, "limit": number, "offset": number } \| { "shelfKey": string, "tagNames": RpcValue, "ai": string, "minBookmarks": number }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.mirrorQuery` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 180 | `mirror.state` | `{ "shelfKey": string } & RpcObject` | `venire-ptilo-nshm` | `PtiloCatalogFacade.mirrorState` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 181 | `mirror.sync` | `{ "mode": string } & RpcObject` | `venire-ptilo-nshm` | `PtiloCatalogFacade.mirrorSync` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 182 | `mirror.upsert_batch` | `{ "shelfKey": string, "items": RpcValue }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.mirrorUpsertBatch` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 183 | `mute.allow_tags.add` | `{ "sourceId": string, "tag": string, "filterMode": number, "enabled": boolean }` | `venire-state-nshm` | `StateFacade.muteAllowTagsAdd` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2 |
| 184 | `mute.allow_tags.list` | `RpcObject` | `venire-state-nshm` | `StateFacade.muteAllowTagsList` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2 |
| 185 | `mute.allow_tags.remove` | `{ "sourceId": string, "tag": string } & RpcObject` | `venire-state-nshm` | `StateFacade.muteAllowTagsRemove` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2 |
| 186 | `mute.allow_tags.update` | `{ "sourceId": string, "oldTag": string, "oldFilterMode": number, "enabled": boolean } & RpcObject` | `venire-state-nshm` | `StateFacade.muteAllowTagsUpdate` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2 |
| 187 | `mute.check_conflicts` | `RpcObject` | `venire-state-nshm` | `StateFacade.muteCheckConflicts` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2 |
| 188 | `mute.context.get` | `Record<string, never>` | `venire-state-nshm` | `StateFacade.muteContextGet` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2 |
| 189 | `mute.context.set` | `RpcObject` | `venire-state-nshm` | `StateFacade.muteContextSet` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2 |
| 190 | `mute.filter_works` | `{ "context": string, "items": RpcValue }` | `venire-state-nshm` | `StateFacade.muteFilterWorks` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2 |
| 191 | `mute.list` | `Record<string, never>` | `venire-state-nshm` | `StateFacade.muteList` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2 |
| 192 | `mute.tag.add` | `{ "tag": string }` | `venire-state-nshm` | `StateFacade.muteTagAdd` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2 |
| 193 | `mute.tag.remove` | `{ "tag": string }` | `venire-state-nshm` | `StateFacade.muteTagRemove` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2 |
| 194 | `mute.user.add` | `{ "userId": number, "userName": string }` | `venire-state-nshm` | `StateFacade.muteUserAdd` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2 |
| 195 | `mute.user.remove` | `{ "userId": number }` | `venire-state-nshm` | `StateFacade.muteUserRemove` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2 |
| 196 | `mute.work.add` | `{ "workId": number, "workType": string, "title": string }` | `venire-state-nshm` | `StateFacade.muteWorkAdd` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2 |
| 197 | `mute.work.remove` | `{ "workId": number, "workType": string }` | `venire-state-nshm` | `StateFacade.muteWorkRemove` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2 |
| 198 | `network.auto_tune` | `{ "includeImageProbe": boolean } & RpcObject` | `venire-download-nshm` | `DownloadFacade.networkAutoTune` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4 |
| 199 | `network.diagnose` | `RpcObject` | `venire-download-nshm` | `DownloadFacade.networkDiagnose` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4 |
| 200 | `network.doh_resolve` | `{ "host": string } & RpcObject` | `venire-download-nshm` | `DownloadFacade.networkDohResolve` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4 |
| 201 | `network.image_host_stats` | `Record<string, never>` | `venire-download-nshm` | `DownloadFacade.networkImageHostStats` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4 |
| 202 | `network.layered_probe` | `{ "includeImageRace": boolean } & RpcObject` | `venire-download-nshm` | `DownloadFacade.networkLayeredProbe` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4 |
| 203 | `network.on_network_change` | `Record<string, never>` | `venire-download-nshm` | `DownloadFacade.networkOnNetworkChange` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4 |
| 204 | `network.race_image_hosts` | `RpcObject` | `venire-download-nshm` | `DownloadFacade.networkRaceImageHosts` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4 |
| 205 | `network.tuner_stats` | `Record<string, never>` | `venire-download-nshm` | `DownloadFacade.networkTunerStats` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4 |
| 206 | `network.validate_proxy` | `{ "url": string } \| { "url": string, "proxyUrl": string }` | `venire-download-nshm` | `DownloadFacade.networkValidateProxy` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4 |
| 207 | `notification_hub.claim` | `{ "hostId": string, "owner": string }` | `venire-download-nshm` | `DownloadFacade.notificationHubClaim` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4 |
| 208 | `notification_hub.is_claimed` | `{ "hostId": string }` | `venire-download-nshm` | `DownloadFacade.notificationHubIsClaimed` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4 |
| 209 | `notification_hub.release` | `{ "hostId": string }` | `venire-download-nshm` | `DownloadFacade.notificationHubRelease` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4 |
| 210 | `notification_hub.should_emit` | `{ "hostId": string, "globalEnabled": boolean, "channelEnabled": boolean, "sessionDnd": boolean, "progressControllerActive": boolean }` | `venire-download-nshm` | `DownloadFacade.notificationHubShouldEmit` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4 |
| 211 | `novel.bookmarks.add` | `{ "novelId": number, "restrict": string }` | `venire-novel-nshm` | `NovelFacade.novelBookmarksAdd` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2（直接迁移） |
| 212 | `novel.bookmarks.remove` | `{ "novelId": number }` | `venire-novel-nshm` | `NovelFacade.novelBookmarksRemove` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2（直接迁移） |
| 213 | `novel.export_txt` | `{ "destPath": string, "text": string, "title": string, "authorName": string, "novelId": number } & RpcObject` | `venire-novel-nshm` | `NovelFacade.novelExportTxt` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2（直接迁移） |
| 214 | `novel.following` | `{ "restrict": string, "limit": number } & RpcObject` | `venire-novel-nshm` | `NovelFacade.novelFollowing` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2（直接迁移） |
| 215 | `novel.import_txt` | `{ "sourcePath": string }` | `venire-novel-nshm` | `NovelFacade.novelImportTxt` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2（直接迁移） |
| 216 | `novel.merge` | `{ "items": RpcValue, "smartSort": boolean, "format": string } & RpcObject \| { "items": RpcValue, "sortMode": string, "smartSort": boolean, "format": string } & RpcObject` | `venire-novel-nshm` | `NovelFacade.novelMerge` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2（直接迁移） |
| 217 | `novel.merge.sort` | `{ "items": RpcValue, "sortMode": string } & RpcObject` | `venire-novel-nshm` | `NovelFacade.novelMergeSort` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2（直接迁移） |
| 218 | `novel.parse_embedded_images` | `{ "text": string }` | `venire-novel-nshm` | `NovelFacade.novelParseEmbeddedImages` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2（直接迁移） |
| 219 | `novel.read` | `{ "novelId": number }` | `venire-novel-nshm` | `NovelFacade.novelRead` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2（直接迁移） |
| 220 | `novel.recommended` | `{ "limit": number } & RpcObject` | `venire-novel-nshm` | `NovelFacade.novelRecommended` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2（直接迁移） |
| 221 | `novel.search_text` | `{ "text": string, "query": string, "regex": boolean, "caseSensitive": boolean }` | `venire-novel-nshm` | `NovelFacade.novelSearchText` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2（直接迁移） |
| 222 | `novel.series` | `{ "seriesId": number } & RpcObject` | `venire-novel-nshm` | `NovelFacade.novelSeries` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2（直接迁移） |
| 223 | `novel_rec_batches.load` | `{ "accountId": number, "recType": string, "refreshFailed": boolean }` | `venire-novel-nshm` | `NovelFacade.novelRecBatchesLoad` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2 |
| 224 | `novel_rec_batches.save` | `{ "accountId": number, "recType": string, "items": RpcValue } & RpcObject` | `venire-novel-nshm` | `NovelFacade.novelRecBatchesSave` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2 |
| 225 | `offline_queue.enqueue` | `{ "method": string, "params": RpcValue }` | `venire-state-nshm` | `StateFacade.offlineQueueEnqueue` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2 |
| 226 | `offline_queue.flush` | `Record<string, never>` | `venire-state-nshm` | `StateFacade.offlineQueueFlush` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2 |
| 227 | `offline_queue.list` | `Record<string, never>` | `venire-state-nshm` | `StateFacade.offlineQueueList` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2 |
| 228 | `pawchive.account_login` | `{ "engine": string, "sourceId": string, "username": string, "password": string } & RpcObject` | `venire-booru-nshm` | `BooruFacade.pawchiveAccountLogin` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 229 | `pawchive.account_validate` | `{ "engine": string, "sourceId": string, "username": string, "cookie": string } & RpcObject` | `venire-booru-nshm` | `BooruFacade.pawchiveAccountValidate` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 230 | `pawchive.creator_announcements` | `{ "engine": string, "service": string, "artistId": string } & RpcObject \| { "engine": string, "sourceId": string, "service": string, "artistId": string }` | `venire-booru-nshm` | `BooruFacade.pawchiveCreatorAnnouncements` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 231 | `pawchive.creator_links` | `{ "engine": string, "service": string, "artistId": string } & RpcObject \| { "engine": string, "sourceId": string, "service": string, "artistId": string }` | `venire-booru-nshm` | `BooruFacade.pawchiveCreatorLinks` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 232 | `pawchive.creator_posts` | `{ "engine": string, "service": string, "artistId": string, "page": number, "limit": number } & RpcObject \| { "engine": string, "sourceId": string, "service": string, "artistId": string, "page": number, "limit": number } & RpcObject` | `venire-booru-nshm` | `BooruFacade.pawchiveCreatorPosts` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 233 | `pawchive.creator_tags` | `{ "engine": string, "service": string, "artistId": string } & RpcObject \| { "engine": string, "sourceId": string, "service": string, "artistId": string }` | `venire-booru-nshm` | `BooruFacade.pawchiveCreatorTags` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 234 | `pawchive.creators` | `{ "engine": string, "page": number, "limit": number } & RpcObject` | `venire-booru-nshm` | `BooruFacade.pawchiveCreators` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 235 | `pawchive.health` | `{ "engine": string } & RpcObject` | `venire-booru-nshm` | `BooruFacade.pawchiveHealth` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 236 | `pawchive.import_post_favorites` | `{ "session": string }` | `venire-booru-nshm` | `BooruFacade.pawchiveImportPostFavorites` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 237 | `pool.collect` | `{ "engine": string, "baseUrl": string, "tags": RpcValue, "maxPages": number, "limitPerPage": number } & RpcObject` | `venire-ptilo-nshm` | `PtiloCatalogFacade.poolCollect` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 238 | `pool.create` | `{ "sourceId": string, "seedQuery": string, "name": string }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.poolCreate` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 239 | `pool.delete` | `{ "poolId": string }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.poolDelete` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 240 | `pool.list` | `RpcObject` | `venire-ptilo-nshm` | `PtiloCatalogFacade.poolList` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 241 | `pool.rank_growth_and_dedup` | `{ "items": RpcValue }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.poolRankGrowthAndDedup` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 242 | `preset_inspector.last` | `Record<string, never>` | `venire-ptilo-nshm` | `PtiloCatalogFacade.presetInspectorLast` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 243 | `preset_inspector.mark_read` | `{ "presetId": string, "workIds": RpcValue }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.presetInspectorMarkRead` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 244 | `preset_inspector.reset` | `{ "presetId": string }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.presetInspectorReset` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 245 | `preset_inspector.snapshot` | `{ "presetId": string, "workIds": RpcValue }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.presetInspectorSnapshot` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 246 | `query.filter_local` | `{ "items": RpcValue } & RpcObject` | `venire-search-nshm` | `SearchFacade.queryFilterLocal` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P1 |
| 247 | `query.plan` | `{ "query": string } & RpcObject` | `venire-search-nshm` | `SearchFacade.queryPlan` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P1 |
| 248 | `quick_review.advance` | `{ "accountId": number } & RpcObject` | `venire-ptilo-nshm` | `PtiloCatalogFacade.quickReviewAdvance` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 249 | `quick_review.end_batch` | `{ "accountId": number }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.quickReviewEndBatch` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 250 | `quick_review.load` | `{ "accountId": number }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.quickReviewLoad` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 251 | `quick_review.mark` | `{ "accountId": number, "workId": string, "status": string }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.quickReviewMark` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 252 | `quick_review.mark_batch_read` | `{ "accountId": number }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.quickReviewMarkBatchRead` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 253 | `quick_review.mark_seen` | `{ "accountId": number, "workId": string, "pageIndex": number, "pageCount": number, "sourceId": string, "workType": string }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.quickReviewMarkSeen` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 254 | `quick_review.next_saved_batch` | `{ "accountId": number }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.quickReviewNextSavedBatch` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 255 | `quick_review.page_state` | `{ "accountId": number }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.quickReviewPageState` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 256 | `quick_review.previous_batch` | `{ "accountId": number }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.quickReviewPreviousBatch` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 257 | `quick_review.recall_candidates` | `{ "sources": RpcValue, "seenKeys": RpcValue, "limit": number }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.quickReviewRecallCandidates` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 258 | `quick_review.reset` | `{ "accountId": number, "scope": string } & RpcObject` | `venire-ptilo-nshm` | `PtiloCatalogFacade.quickReviewReset` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 259 | `quick_review.save` | `{ "accountId": number, "state": RpcValue }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.quickReviewSave` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 260 | `quick_review.save_preferences` | `{ "accountId": number, "preferences": RpcValue }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.quickReviewSavePreferences` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 261 | `quick_review.save_viewport` | `{ "accountId": number, "batchId": string } & RpcObject` | `venire-ptilo-nshm` | `PtiloCatalogFacade.quickReviewSaveViewport` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 262 | `quick_review.start` | `{ "accountId": number, "refresh": boolean }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.quickReviewStart` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 263 | `quick_review.start_batch` | `{ "accountId": number, "candidates": RpcValue }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.quickReviewStartBatch` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 264 | `quick_review.undo` | `{ "accountId": number, "includeState": boolean }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.quickReviewUndo` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 265 | `ranking.collected_snapshot` | `{ "presetId": string, "mode": string, "cooldownSec": number, "force": boolean, "items": RpcValue }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.rankingCollectedSnapshot` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 266 | `ranking.dimensions` | `{ "category": string, "includeR18": boolean }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.rankingDimensions` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 267 | `ranking.feed` | `{ "mode": string, "limit": number, "offset": number, "filterMuted": boolean } & RpcObject` | `venire-ptilo-nshm` | `PtiloCatalogFacade.rankingFeed` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 268 | `reactions.apply_artist_to_works` | `{ "artistKey": string, "artworkKeys": RpcValue, "accountId": number } & RpcObject` | `venire-ptilo-nshm` | `PtiloCatalogFacade.reactionsApplyArtistToWorks` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 269 | `reactions.batch_apply` | `{ "subjectType": string, "subjectKeys": RpcValue, "addEmojiIds": RpcValue, "removeEmojiIds": RpcValue, "accountId": number }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.reactionsBatchApply` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 270 | `reactions.batch_get` | `{ "subjectType": string, "subjectKeys": RpcValue, "accountId": number }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.reactionsBatchGet` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 271 | `reactions.catalog.list` | `{ "includeDeleted": boolean }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.reactionsCatalogList` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 272 | `reactions.emoji.delete` | `{ "emojiId": string }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.reactionsEmojiDelete` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 273 | `reactions.emoji.reorder` | `{ "emojiIds": RpcValue }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.reactionsEmojiReorder` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 274 | `reactions.emoji.upsert` | `{ "label": string, "groupKey": string } & RpcObject` | `venire-ptilo-nshm` | `PtiloCatalogFacade.reactionsEmojiUpsert` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 275 | `reactions.get` | `{ "subjectType": string, "subjectKey": string, "accountId": number }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.reactionsGet` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 276 | `reactions.keep_vault.summary` | `{ "accountId": number } & RpcObject` | `venire-ptilo-nshm` | `PtiloCatalogFacade.reactionsKeepVaultSummary` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 277 | `reactions.rating.set` | `{ "subjectType": string, "subjectKey": string, "rating": number \| null, "accountId": number }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.reactionsRatingSet` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 278 | `reactions.recent.list` | `{ "subjectType": string, "limit": number }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.reactionsRecentList` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 279 | `reactions.set` | `{ "subjectType": string, "subjectKey": string, "emojiIds": RpcValue, "accountId": number }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.reactionsSet` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 280 | `reactions.toggle` | `{ "subjectType": string, "subjectKey": string, "emojiId": string, "accountId": number }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.reactionsToggle` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 281 | `reactions.undo` | `{ "undoToken": string }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.reactionsUndo` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 282 | `reader.wheel.step` | `{ "delta": number } & RpcObject \| { "delta": number, "nowMs": number } & RpcObject` | `venire-novel-nshm` | `NovelFacade.readerWheelStep` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2 |
| 283 | `reader_bookmark.add` | `{ "accountId": number, "workKey": string, "bookmarkId": string, "position": number, "label": string, "excerpt": string } \| { "accountId": number, "workKey": string, "position": number, "label": string, "excerpt": string }` | `venire-novel-nshm` | `NovelFacade.readerBookmarkAdd` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2 |
| 284 | `reader_bookmark.list` | `{ "accountId": number, "workKey": string }` | `venire-novel-nshm` | `NovelFacade.readerBookmarkList` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2 |
| 285 | `reader_bookmark.remove` | `{ "accountId": number, "workKey": string, "bookmarkId": string }` | `venire-novel-nshm` | `NovelFacade.readerBookmarkRemove` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2 |
| 286 | `reader_highlight.list` | `{ "accountId": number, "workKey": string }` | `venire-novel-nshm` | `NovelFacade.readerHighlightList` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2 |
| 287 | `reader_highlight.remove` | `{ "accountId": number, "workKey": string, "highlightId": string }` | `venire-novel-nshm` | `NovelFacade.readerHighlightRemove` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2 |
| 288 | `reader_highlight.save` | `{ "accountId": number, "workKey": string, "chapterIndex": number, "charOffset": number, "anchor": string, "quote": string, "color": string, "style": string, "note": string } & RpcObject` | `venire-novel-nshm` | `NovelFacade.readerHighlightSave` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2 |
| 289 | `reader_progress.clear` | `{ "accountId": number } & RpcObject` | `venire-novel-nshm` | `NovelFacade.readerProgressClear` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2 |
| 290 | `reader_progress.get` | `{ "accountId": number, "workKey": string }` | `venire-novel-nshm` | `NovelFacade.readerProgressGet` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2 |
| 291 | `reader_progress.list` | `{ "accountId": number }` | `venire-novel-nshm` | `NovelFacade.readerProgressList` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2 |
| 292 | `reader_progress.save` | `{ "accountId": number, "workKey": string, "workType": string, "position": number, "total": number, "chapterIndex": number, "scrollRatio": number }` | `venire-novel-nshm` | `NovelFacade.readerProgressSave` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2 |
| 293 | `recommendation_history.bookmark_from_feed` | `{ "anchorArtworkId": number, "accountId": number }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.recommendationHistoryBookmarkFromFeed` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 294 | `recommendation_history.bookmark_related` | `{ "batchId": string, "anchorArtworkId": number, "accountId": number }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.recommendationHistoryBookmarkRelated` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 295 | `recommendation_history.clear` | `{ "types": RpcValue, "accountId": number }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.recommendationHistoryClear` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 296 | `recommendation_history.delete` | `{ "batchId": string, "accountId": number }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.recommendationHistoryDelete` | rpc/contracts.ts:14（仅类型测试） | P3 |
| 297 | `recommendation_history.detail` | `{ "batchId": string, "offset": number, "limit": number, "accountId": number }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.recommendationHistoryDetail` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 298 | `recommendation_history.feed` | `{ "recommendationType": string, "refresh": boolean, "onEnter": boolean, "accountId": number } & RpcObject` | `venire-ptilo-nshm` | `PtiloCatalogFacade.recommendationHistoryFeed` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 299 | `recommendation_history.hydrate_visible` | `{ "batchId": string, "offset": number, "limit": number, "accountId": number }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.recommendationHistoryHydrateVisible` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 300 | `recommendation_history.import_shaft` | `{ "fileName": string, "text": string, "accountId": number }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.recommendationHistoryImportShaft` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 301 | `recommendation_history.list` | `{ "types": RpcValue, "offset": number, "accountId": number } & RpcObject` | `venire-ptilo-nshm` | `PtiloCatalogFacade.recommendationHistoryList` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 302 | `recommendation_history.open` | `{ "types": RpcValue, "offset": number, "accountId": number } & RpcObject` | `venire-ptilo-nshm` | `PtiloCatalogFacade.recommendationHistoryOpen` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 303 | `recommendation_history.prune` | `{ "accountId": number }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.recommendationHistoryPrune` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 304 | `recommendation_history.retention` | `{ "accountId": number }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.recommendationHistoryRetention` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 305 | `recommendation_history.sync_webdav` | `{ "accountId": number }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.recommendationHistorySyncWebdav` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 306 | `recommended_artists.cache_get` | `{ "accountId": number, "cacheKey": string, "ttlMs": number }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.recommendedArtistsCacheGet` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 307 | `recommended_artists.cache_put` | `{ "accountId": number, "cacheKey": string, "items": RpcValue, "generation": number, "previewCount": number }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.recommendedArtistsCachePut` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 308 | `recommended_artists.load` | `{ "accountId": number, "limit": number }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.recommendedArtistsLoad` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 309 | `recommended_artists.save_batch` | `{ "accountId": number, "items": RpcValue, "generation": number, "previewCount": number } & RpcObject` | `venire-ptilo-nshm` | `PtiloCatalogFacade.recommendedArtistsSaveBatch` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 310 | `saved_views.delete` | `{ "viewId": string }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.savedViewsDelete` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 311 | `saved_views.list` | `{ "includeDeleted": boolean }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.savedViewsList` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 312 | `saved_views.upsert` | `{ "name": string, "filterJson": string, "sortOrder": number } & RpcObject` | `venire-ptilo-nshm` | `PtiloCatalogFacade.savedViewsUpsert` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 313 | `search.autocomplete` | `{ "word": string }` | `venire-search-nshm` | `SearchFacade.searchAutocomplete` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P1（先退 search.gen.ts） |
| 314 | `search.filter_v3_local` | `{ "items": RpcValue, "minBookmarks": number, "ratioPattern": string, "aiMode": string, "startDate": string, "endDate": string }` | `venire-search-nshm` | `SearchFacade.searchFilterV3Local` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P1（先退 search.gen.ts） |
| 315 | `search.history.clear` | `RpcObject` | `venire-search-nshm` | `SearchFacade.searchHistoryClear` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P1（先退 search.gen.ts） |
| 316 | `search.history.list` | `{ "providerId": string }` | `venire-search-nshm` | `SearchFacade.searchHistoryList` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P1（先退 search.gen.ts） |
| 317 | `search.history.pin_toggle` | `{ "providerId": string, "term": string } \| { "providerId": string, "term": string, "maxPerProvider": number }` | `venire-search-nshm` | `SearchFacade.searchHistoryPinToggle` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P1（先退 search.gen.ts） |
| 318 | `search.history.record` | `{ "providerId": string, "term": string, "maxPerProvider": number }` | `venire-search-nshm` | `SearchFacade.searchHistoryRecord` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P1（先退 search.gen.ts） |
| 319 | `search.history.remove` | `{ "providerId": string, "term": string }` | `venire-search-nshm` | `SearchFacade.searchHistoryRemove` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P1（先退 search.gen.ts） |
| 320 | `search.illustrations` | `{ "query": string, "contentType": string, "searchTarget": string, "sort": string, "aiMode": string, "r18Mode": string, "hideBookmarked": boolean, "limit": number, "offset": number } & RpcObject` | `venire-search-nshm` | `SearchFacade.searchIllustrations` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P1（先退 search.gen.ts） |
| 321 | `search.iqdb` | `{ "imageUrl": string }` | `venire-search-nshm` | `SearchFacade.searchIqdb` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P1（先退 search.gen.ts） |
| 322 | `search.novels` | `{ "query": string, "sort": string, "searchTarget": string, "limit": number, "offset": number } & RpcObject` | `venire-search-nshm` | `SearchFacade.searchNovels` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P1（先退 search.gen.ts） |
| 323 | `search.parse_smart_route` | `{ "input": string }` | `venire-search-nshm` | `SearchFacade.searchParseSmartRoute` | search.gen.ts:4,8；searchBackend.ts:525；rpc/App.tsx:13,30；rpc/contracts.ts:5,16,18 | P1（先退 search.gen.ts） |
| 324 | `search.presets.delete` | `{ "id": string }` | `venire-search-nshm` | `SearchFacade.searchPresetsDelete` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P1（先退 search.gen.ts） |
| 325 | `search.presets.list` | `Record<string, never>` | `venire-search-nshm` | `SearchFacade.searchPresetsList` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P1（先退 search.gen.ts） |
| 326 | `search.presets.mark_read` | `{ "id": string }` | `venire-search-nshm` | `SearchFacade.searchPresetsMarkRead` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P1（先退 search.gen.ts） |
| 327 | `search.presets.reorder` | `{ "ids": RpcValue }` | `venire-search-nshm` | `SearchFacade.searchPresetsReorder` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P1（先退 search.gen.ts） |
| 328 | `search.presets.save` | `{ "preset": RpcValue }` | `venire-search-nshm` | `SearchFacade.searchPresetsSave` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P1（先退 search.gen.ts） |
| 329 | `search.trending_tags` | `Record<string, never>` | `venire-search-nshm` | `SearchFacade.searchTrendingTags` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P1（先退 search.gen.ts） |
| 330 | `search.unified_merge` | `{ "batches": RpcValue }` | `venire-search-nshm` | `SearchFacade.searchUnifiedMerge` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P1（先退 search.gen.ts） |
| 331 | `search.users` | `{ "query": string, "limit": number, "offset": number } & RpcObject` | `venire-search-nshm` | `SearchFacade.searchUsers` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P1（先退 search.gen.ts） |
| 332 | `search.visibility.get` | `Record<string, never>` | `venire-search-nshm` | `SearchFacade.searchVisibilityGet` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P1（先退 search.gen.ts） |
| 333 | `search.visibility.resolve` | `{ "providerId": string, "inWorkspace": boolean }` | `venire-search-nshm` | `SearchFacade.searchVisibilityResolve` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P1（先退 search.gen.ts） |
| 334 | `search.visibility.set` | `{ "providerId": string } & RpcObject` | `venire-search-nshm` | `SearchFacade.searchVisibilitySet` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P1（先退 search.gen.ts） |
| 335 | `search_session.get` | `{ "sessionId": string }` | `venire-search-nshm` | `SearchFacade.searchSessionGet` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P1 |
| 336 | `search_session.hibernate` | `{ "sessionId": string }` | `venire-search-nshm` | `SearchFacade.searchSessionHibernate` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P1 |
| 337 | `search_session.upsert` | `{ "sessionId": string, "query": string, "cursor": string, "filters": RpcValue, "results": RpcValue, "hibernated": boolean }` | `venire-search-nshm` | `SearchFacade.searchSessionUpsert` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P1 |
| 338 | `settings.activity.record` | `RpcObject` | `venire-state-nshm` | `StateFacade.settingsActivityRecord` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2 |
| 339 | `settings.activity.top` | `{ "mode": string, "limit": number } & RpcObject` | `venire-state-nshm` | `StateFacade.settingsActivityTop` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2 |
| 340 | `settings.export` | `Record<string, never> \| { "includeAccount": boolean }` | `venire-state-nshm` | `StateFacade.settingsExport` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2 |
| 341 | `settings.get` | `{ "key": string }` | `venire-state-nshm` | `StateFacade.settingsGet` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2 |
| 342 | `settings.import` | `{ "json": string }` | `venire-state-nshm` | `StateFacade.settingsImport` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2 |
| 343 | `settings.set` | `{ "key": string, "value": string }` | `venire-state-nshm` | `StateFacade.settingsSet` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2 |
| 344 | `shaft_discover.artists` | `{ "sort": string, "limit": number } & RpcObject` | `venire-ptilo-nshm` | `PtiloCatalogFacade.shaftDiscoverArtists` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 345 | `shaft_discover.discover` | `RpcObject` | `venire-ptilo-nshm` | `PtiloCatalogFacade.shaftDiscoverDiscover` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 346 | `shaft_discover.months` | `{ "type": string } & RpcObject` | `venire-ptilo-nshm` | `PtiloCatalogFacade.shaftDiscoverMonths` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 347 | `shaft_discover.series` | `{ "type": string, "limit": number } & RpcObject` | `venire-ptilo-nshm` | `PtiloCatalogFacade.shaftDiscoverSeries` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 348 | `shaft_discover.tags` | `{ "type": string, "limit": number } & RpcObject` | `venire-ptilo-nshm` | `PtiloCatalogFacade.shaftDiscoverTags` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 349 | `shaft_discover.trending_artists` | `{ "window": string, "limit": number } & RpcObject` | `venire-ptilo-nshm` | `PtiloCatalogFacade.shaftDiscoverTrendingArtists` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 350 | `shaft_discover.works` | `{ "channel": string, "workType": string, "limit": number } & RpcObject` | `venire-ptilo-nshm` | `PtiloCatalogFacade.shaftDiscoverWorks` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 351 | `shaft_discover.years` | `{ "type": string } & RpcObject` | `venire-ptilo-nshm` | `PtiloCatalogFacade.shaftDiscoverYears` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 352 | `social_cache.clear` | `RpcObject` | `venire-social-nshm` | `SocialCacheFacade.socialCacheClear` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 353 | `social_cache.prune` | `RpcObject` | `venire-social-nshm` | `SocialCacheFacade.socialCachePrune` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 354 | `social_cache.stats` | `Record<string, never>` | `venire-social-nshm` | `SocialCacheFacade.socialCacheStats` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 355 | `social_cache.telegram.chats` | `RpcObject` | `venire-social-nshm` | `SocialCacheFacade.socialCacheTelegramChats` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 356 | `social_cache.telegram.history` | `{ "chatId": number } & RpcObject` | `venire-social-nshm` | `SocialCacheFacade.socialCacheTelegramHistory` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 357 | `social_cache.telegram.search` | `{ "query": string } & RpcObject` | `venire-social-nshm` | `SocialCacheFacade.socialCacheTelegramSearch` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 358 | `social_cache.telegram.users` | `RpcObject` | `venire-social-nshm` | `SocialCacheFacade.socialCacheTelegramUsers` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 359 | `social_cache.x.dm_messages` | `{ "roomId": string } & RpcObject \| { "roomId": string, "limit": number } & RpcObject` | `venire-social-nshm` | `SocialCacheFacade.socialCacheXDmMessages` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 360 | `social_cache.x.post` | `{ "postId": string } & RpcObject` | `venire-social-nshm` | `SocialCacheFacade.socialCacheXPost` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 361 | `social_cache.x.search` | `{ "query": string } & RpcObject \| { "query": string, "limit": number } & RpcObject` | `venire-social-nshm` | `SocialCacheFacade.socialCacheXSearch` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 362 | `social_cache.x.timeline` | `{ "feedKey": string } & RpcObject \| { "feedKey": string, "limit": number } & RpcObject` | `venire-social-nshm` | `SocialCacheFacade.socialCacheXTimeline` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 363 | `social_cache.x.user` | `RpcObject` | `venire-social-nshm` | `SocialCacheFacade.socialCacheXUser` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 364 | `source.capabilities` | `RpcObject` | `venire-ptilo-nshm` | `PtiloCatalogFacade.sourceCapabilities` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 365 | `source.media.classify` | `{ "artwork": RpcValue }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.sourceMediaClassify` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 366 | `source.media.filter` | `{ "filter": string, "items": RpcValue }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.sourceMediaFilter` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 367 | `source.media.translate_query` | `{ "siteDisplayName": string, "filter": string } & RpcObject` | `venire-ptilo-nshm` | `PtiloCatalogFacade.sourceMediaTranslateQuery` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 368 | `source_bookmark.add` | `RpcObject` | `venire-ptilo-nshm` | `PtiloCatalogFacade.sourceBookmarkAdd` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 369 | `source_bookmark.export` | `Record<string, never>` | `venire-ptilo-nshm` | `PtiloCatalogFacade.sourceBookmarkExport` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 370 | `source_bookmark.import` | `{ "json": string }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.sourceBookmarkImport` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 371 | `source_bookmark.list` | `RpcObject` | `venire-ptilo-nshm` | `PtiloCatalogFacade.sourceBookmarkList` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 372 | `source_bookmark.remove` | `RpcObject` | `venire-ptilo-nshm` | `PtiloCatalogFacade.sourceBookmarkRemove` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 373 | `source_bookmark.sync_toggle` | `{ "canonicalKey": string, "bookmarked": boolean, "sourceId": string, "nativeId": string, "width": number, "height": number, "pageCount": number, "previewUrl": string, "rating": string, "score": number, "favoriteCount": number, "mediaType": string } & RpcObject` | `venire-ptilo-nshm` | `PtiloCatalogFacade.sourceBookmarkSyncToggle` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 374 | `source_bookmark.toggle` | `RpcObject` | `venire-ptilo-nshm` | `PtiloCatalogFacade.sourceBookmarkToggle` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 375 | `source_follow.add` | `{ "canonicalKey": string, "sourceId": string, "service": string, "artistId": string, "artistName": string \| null, "avatarUrl": string \| null } \| { "canonicalKey": string, "sourceId": string, "service": string, "artistId": string, "artistName": string }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.sourceFollowAdd` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 376 | `source_follow.list` | `RpcObject` | `venire-ptilo-nshm` | `PtiloCatalogFacade.sourceFollowList` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 377 | `source_follow.remove` | `{ "canonicalKey": string, "sourceId": string, "service": string, "artistId": string, "artistName": string \| null, "avatarUrl": string \| null } \| { "canonicalKey": string, "sourceId": string, "service": string, "artistId": string, "artistName": string }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.sourceFollowRemove` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 378 | `source_follow.sync_remote` | `{ "sourceId": string, "pushLocal": boolean } & RpcObject` | `venire-ptilo-nshm` | `PtiloCatalogFacade.sourceFollowSyncRemote` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 379 | `source_follow.toggle_remote` | `{ "canonicalKey": string, "following": boolean, "sourceId": string } & RpcObject` | `venire-ptilo-nshm` | `PtiloCatalogFacade.sourceFollowToggleRemote` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 380 | `spotlight.articles` | `{ "category": string, "limit": number } & RpcObject` | `venire-ptilo-nshm` | `PtiloCatalogFacade.spotlightArticles` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 381 | `state.dispatch` | `{ "event": RpcValue }` | `venire-state-nshm` | `StateFacade.stateDispatch` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2（直接迁移） |
| 382 | `state.is_artwork_muted` | `{ "source": string, "workId": string, "tags": RpcValue } & RpcObject` | `venire-state-nshm` | `StateFacade.stateIsArtworkMuted` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2（直接迁移） |
| 383 | `state.view` | `Record<string, never>` | `venire-state-nshm` | `StateFacade.stateView` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2（直接迁移） |
| 384 | `stats.query_events` | `{ "accountId": number, "limit": number } & RpcObject` | `venire-agent-nshm` | `AgentOpsFacade.statsQueryEvents` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 385 | `stats.record_event` | `{ "eventType": string, "sessionId": string, "accountId": number, "workId": number, "workType": string, "sourceId": string, "durationMs": number, "metadata": RpcValue }` | `venire-agent-nshm` | `AgentOpsFacade.statsRecordEvent` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 386 | `storage.import_room_legacy` | `{ "sourceDbPath": string }` | `venire-download-nshm` | `DownloadFacade.storageImportRoomLegacy` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4 |
| 387 | `subscription.list` | `Record<string, never>` | `venire-ptilo-nshm` | `PtiloCatalogFacade.subscriptionList` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 388 | `subscription.record_check` | `{ "id": string, "newCount": number, "failed": boolean }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.subscriptionRecordCheck` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 389 | `subscription.upsert` | `RpcObject` | `venire-ptilo-nshm` | `PtiloCatalogFacade.subscriptionUpsert` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 390 | `sync.config.save` | `RpcObject` | `venire-state-nshm` | `StateFacade.syncConfigSave` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2 |
| 391 | `sync.export_zip` | `RpcObject` | `venire-state-nshm` | `StateFacade.syncExportZip` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2 |
| 392 | `sync.github.create_repo` | `{ "repoName": string } & RpcObject` | `venire-state-nshm` | `StateFacade.syncGithubCreateRepo` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2 |
| 393 | `sync.import_zip` | `{ "sourcePath": string }` | `venire-state-nshm` | `StateFacade.syncImportZip` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2 |
| 394 | `sync.now` | `RpcObject` | `venire-state-nshm` | `StateFacade.syncNow` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2 |
| 395 | `sync.status` | `Record<string, never>` | `venire-state-nshm` | `StateFacade.syncStatus` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2 |
| 396 | `sync.test` | `RpcObject` | `venire-state-nshm` | `StateFacade.syncTest` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2 |
| 397 | `sync.widget_boards.export` | `Record<string, never> \| RpcObject` | `venire-state-nshm` | `StateFacade.syncWidgetBoardsExport` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2 |
| 398 | `sync.widget_boards.import` | `RpcObject \| { "json": string }` | `venire-state-nshm` | `StateFacade.syncWidgetBoardsImport` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2 |
| 399 | `system.capabilities` | `Record<string, never>` | `venire-download-nshm` | `SystemFacade.systemCapabilities` | rpc/App.tsx:36 | P4（rpc/App.tsx:36 调用） |
| 400 | `system.diagnostics` | `Record<string, never>` | `venire-download-nshm` | `SystemFacade.systemDiagnostics` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4（rpc/App.tsx:36 调用） |
| 401 | `system.logs` | `{ "limit": number }` | `venire-download-nshm` | `SystemFacade.systemLogs` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4（rpc/App.tsx:36 调用） |
| 402 | `system.logs_clear` | `Record<string, never>` | `venire-download-nshm` | `SystemFacade.systemLogsClear` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4（rpc/App.tsx:36 调用） |
| 403 | `tags.analyze_hints` | `{ "query": string } & RpcObject` | `venire-tags-nshm` | `TagsFacade.tagsAnalyzeHints` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4 |
| 404 | `tags.archive.observed_list` | `{ "site": string, "service": string, "limit": number } & RpcObject` | `venire-tags-nshm` | `TagsFacade.tagsArchiveObservedList` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4 |
| 405 | `tags.browse_catalog` | `{ "items": RpcValue }` | `venire-tags-nshm` | `TagsFacade.tagsBrowseCatalog` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4 |
| 406 | `tags.compose_detail_search` | `{ "selected": RpcValue } & RpcObject` | `venire-tags-nshm` | `TagsFacade.tagsComposeDetailSearch` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4 |
| 407 | `tags.cooccurrence` | `{ "anchorTag": string, "artworks": RpcValue, "limit": number }` | `venire-tags-nshm` | `TagsFacade.tagsCooccurrence` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4 |
| 408 | `tags.correspond` | `{ "site": string, "tag": string, "locale": string } & RpcObject` | `venire-tags-nshm` | `TagsFacade.tagsCorrespond` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4 |
| 409 | `tags.favorites.list` | `Record<string, never>` | `venire-tags-nshm` | `TagsFacade.tagsFavoritesList` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4 |
| 410 | `tags.favorites.toggle` | `{ "tag": string }` | `venire-tags-nshm` | `TagsFacade.tagsFavoritesToggle` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4 |
| 411 | `tags.lookup` | `{ "site": string, "tag": string, "locale": string } & RpcObject` | `venire-tags-nshm` | `TagsFacade.tagsLookup` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4 |
| 412 | `tags.map_query` | `{ "query": string, "sourceId": string } & RpcObject` | `venire-tags-nshm` | `TagsFacade.tagsMapQuery` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4 |
| 413 | `tags.parse_prime_json` | `RpcObject` | `venire-tags-nshm` | `TagsFacade.tagsParsePrimeJson` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4 |
| 414 | `tags.plan_batch_actions` | `{ "selectedTags": RpcValue, "favoriteTags": RpcValue, "mutedTags": RpcValue }` | `venire-tags-nshm` | `TagsFacade.tagsPlanBatchActions` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4 |
| 415 | `tags.resolve_for_remote` | `{ "site": string, "tags": RpcValue, "mode": string, "locale": string } & RpcObject` | `venire-tags-nshm` | `TagsFacade.tagsResolveForRemote` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4 |
| 416 | `tags.search` | `{ "site": string, "query": string, "locale": string, "limit": number } & RpcObject` | `venire-tags-nshm` | `TagsFacade.tagsSearch` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4 |
| 417 | `tags.sites.export_file` | `RpcObject` | `venire-tags-nshm` | `TagsFacade.tagsSitesExportFile` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4 |
| 418 | `tags.sites.import_file` | `{ "replace": boolean } & RpcObject` | `venire-tags-nshm` | `TagsFacade.tagsSitesImportFile` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4 |
| 419 | `tags.sites.list` | `Record<string, never>` | `venire-tags-nshm` | `TagsFacade.tagsSitesList` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4 |
| 420 | `tags.sites.merge` | `{ "sourceId": string, "targetId": string, "kind": string, "selected": RpcValue }` | `venire-tags-nshm` | `TagsFacade.tagsSitesMerge` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4 |
| 421 | `tags.sites.set` | `{ "sourceId": string, "kind": string, "tag": string, "enabled": boolean }` | `venire-tags-nshm` | `TagsFacade.tagsSitesSet` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4 |
| 422 | `tags.sites.sync_all` | `{ "sourceId": string, "kind": string, "shareBooruDialect": boolean, "dryRun": boolean, "autoSelectFirst": boolean } & RpcObject` | `venire-tags-nshm` | `TagsFacade.tagsSitesSyncAll` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4 |
| 423 | `tags.tokenize_paste` | `{ "text": string, "existing": RpcValue }` | `venire-tags-nshm` | `TagsFacade.tagsTokenizePaste` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4 |
| 424 | `tags.translate_batch` | `{ "site": string, "tags": RpcValue, "locale": string, "allowOnlineLookup": boolean, "allowLlmFallback": boolean } & RpcObject` | `venire-tags-nshm` | `TagsFacade.tagsTranslateBatch` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4 |
| 425 | `tasks.cancel` | `{ "taskId": string }` | `venire-download-nshm` | `DownloadFacade.tasksCancel` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4 |
| 426 | `tasks.clear_completed` | `RpcObject` | `venire-download-nshm` | `DownloadFacade.tasksClearCompleted` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4 |
| 427 | `tasks.delete` | `{ "taskId": string }` | `venire-download-nshm` | `DownloadFacade.tasksDelete` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4 |
| 428 | `tasks.history.clear` | `RpcObject` | `venire-download-nshm` | `DownloadFacade.tasksHistoryClear` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4 |
| 429 | `tasks.history.delete` | `{ "taskId": string }` | `venire-download-nshm` | `DownloadFacade.tasksHistoryDelete` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4 |
| 430 | `tasks.history.list` | `{ "limit": number, "offset": number } & RpcObject` | `venire-download-nshm` | `DownloadFacade.tasksHistoryList` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4 |
| 431 | `tasks.list` | `Record<string, never>` | `venire-download-nshm` | `DownloadFacade.tasksList` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4 |
| 432 | `tasks.pause` | `{ "taskId": string }` | `venire-download-nshm` | `DownloadFacade.tasksPause` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4 |
| 433 | `tasks.resume` | `{ "taskId": string }` | `venire-download-nshm` | `DownloadFacade.tasksResume` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4 |
| 434 | `tasks.retry` | `{ "taskId": string }` | `venire-download-nshm` | `DownloadFacade.tasksRetry` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4 |
| 435 | `tasks.retry_all` | `Record<string, never>` | `venire-download-nshm` | `DownloadFacade.tasksRetryAll` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4 |
| 436 | `telegram.auth.logout` | `Record<string, never>` | `venire-social-nshm` | `TelegramFacade.telegramAuthLogout` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 437 | `telegram.auth.request_code` | `{ "phone": string }` | `venire-social-nshm` | `TelegramFacade.telegramAuthRequestCode` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 438 | `telegram.auth.status` | `Record<string, never>` | `venire-social-nshm` | `TelegramFacade.telegramAuthStatus` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 439 | `telegram.auth.submit_code` | `{ "code": string }` | `venire-social-nshm` | `TelegramFacade.telegramAuthSubmitCode` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 440 | `telegram.auth.submit_password` | `{ "password": string }` | `venire-social-nshm` | `TelegramFacade.telegramAuthSubmitPassword` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 441 | `telegram.chats.list` | `RpcObject` | `venire-social-nshm` | `TelegramFacade.telegramChatsList` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 442 | `telegram.chats.mark_read` | `{ "chatId": number }` | `venire-social-nshm` | `TelegramFacade.telegramChatsMarkRead` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 443 | `telegram.chats.mute` | `{ "chatId": number, "muted": boolean }` | `venire-social-nshm` | `TelegramFacade.telegramChatsMute` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 444 | `telegram.chats.photo` | `{ "chatId": number }` | `venire-social-nshm` | `TelegramFacade.telegramChatsPhoto` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 445 | `telegram.chats.pin` | `{ "chatId": number, "pinned": boolean }` | `venire-social-nshm` | `TelegramFacade.telegramChatsPin` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 446 | `telegram.chats.resolve` | `{ "username": string }` | `venire-social-nshm` | `TelegramFacade.telegramChatsResolve` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 447 | `telegram.chats.search` | `{ "query": string } & RpcObject` | `venire-social-nshm` | `TelegramFacade.telegramChatsSearch` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 448 | `telegram.messages.delete` | `{ "chatId": number, "messageId": number }` | `venire-social-nshm` | `TelegramFacade.telegramMessagesDelete` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 449 | `telegram.messages.discussion` | `{ "chatId": number, "messageId": number } & RpcObject` | `venire-social-nshm` | `TelegramFacade.telegramMessagesDiscussion` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 450 | `telegram.messages.download` | `{ "chatId": number, "messageId": number } & RpcObject` | `venire-social-nshm` | `TelegramFacade.telegramMessagesDownload` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 451 | `telegram.messages.edit` | `{ "chatId": number, "messageId": number, "text": string }` | `venire-social-nshm` | `TelegramFacade.telegramMessagesEdit` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 452 | `telegram.messages.forward` | `{ "fromChatId": number, "toChatId": number, "messageId": number }` | `venire-social-nshm` | `TelegramFacade.telegramMessagesForward` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 453 | `telegram.messages.history` | `{ "chatId": number } & RpcObject` | `venire-social-nshm` | `TelegramFacade.telegramMessagesHistory` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 454 | `telegram.messages.image` | `{ "chatId": number, "messageId": number, "full": boolean }` | `venire-social-nshm` | `TelegramFacade.telegramMessagesImage` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 455 | `telegram.messages.react` | `{ "chatId": number, "messageId": number } & RpcObject` | `venire-social-nshm` | `TelegramFacade.telegramMessagesReact` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 456 | `telegram.messages.search` | `{ "query": string } & RpcObject` | `venire-social-nshm` | `TelegramFacade.telegramMessagesSearch` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 457 | `telegram.messages.send` | `{ "chatId": number, "text": string } & RpcObject` | `venire-social-nshm` | `TelegramFacade.telegramMessagesSend` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 458 | `telegram.messages.video` | `{ "chatId": number, "messageId": number }` | `venire-social-nshm` | `TelegramFacade.telegramMessagesVideo` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 459 | `telegram.messages.video.close` | `{ "id": string }` | `venire-social-nshm` | `TelegramFacade.telegramMessagesVideoClose` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 460 | `timeline.append_page` | `{ "existingSections": RpcValue, "existingItems": RpcValue, "newItems": RpcValue } & RpcObject` | `venire-ptilo-nshm` | `PtiloCatalogFacade.timelineAppendPage` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 461 | `timeline.build` | `{ "items": RpcValue } & RpcObject` | `venire-ptilo-nshm` | `PtiloCatalogFacade.timelineBuild` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 462 | `timeline.capabilities` | `{ "destination": string }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.timelineCapabilities` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 463 | `timeline.get_config` | `RpcObject` | `venire-ptilo-nshm` | `PtiloCatalogFacade.timelineGetConfig` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 464 | `timeline.set_config` | `{ "destination": string, "config": RpcValue }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.timelineSetConfig` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 465 | `translation.translate` | `RpcObject` | `venire-tags-nshm` | `TagsFacade.translationTranslate` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P4 |
| 466 | `ugoira.cache_get` | `{ "illustId": number }` | `venire-ptilo-nshm` | `PtiloMediaFacade.ugoiraCacheGet` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 467 | `ugoira.cache_prune_corrupt` | `Record<string, never>` | `venire-ptilo-nshm` | `PtiloMediaFacade.ugoiraCachePruneCorrupt` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 468 | `ugoira.cache_put` | `{ "illustId": number, "filePath": string, "byteSize": number, "checksum": string, "corrupt": boolean }` | `venire-ptilo-nshm` | `PtiloMediaFacade.ugoiraCachePut` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 469 | `ugoira.quantize_gif_delays` | `{ "delaysMs": RpcValue }` | `venire-ptilo-nshm` | `PtiloMediaFacade.ugoiraQuantizeGifDelays` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 470 | `ugoira.rife_status` | `Record<string, never>` | `venire-ptilo-nshm` | `PtiloMediaFacade.ugoiraRifeStatus` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 471 | `ugoira.schedule_frame` | `{ "delaysMs": RpcValue, "elapsedMs": number }` | `venire-ptilo-nshm` | `PtiloMediaFacade.ugoiraScheduleFrame` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 472 | `user.bookmarks` | `{ "userId": number, "limit": number } & RpcObject` | `venire-ptilo-nshm` | `PtiloCatalogFacade.userBookmarks` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3（退 catalog.gen.ts） |
| 473 | `user.detail` | `{ "userId": number } & RpcObject` | `venire-ptilo-nshm` | `PtiloCatalogFacade.userDetail` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3（退 catalog.gen.ts） |
| 474 | `user.filter_works` | `{ "items": RpcValue, "r18Mode": string, "aiMode": string } & RpcObject` | `venire-ptilo-nshm` | `PtiloCatalogFacade.userFilterWorks` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3（退 catalog.gen.ts） |
| 475 | `user.follow` | `{ "userId": number, "restrict": string }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.userFollow` | ptiloBackend.ts:791 | P3（退 catalog.gen.ts） |
| 476 | `user.following` | `{ "userId": number, "restrict": string } & RpcObject` | `venire-ptilo-nshm` | `PtiloCatalogFacade.userFollowing` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3（退 catalog.gen.ts） |
| 477 | `user.illustrations` | `{ "userId": number, "limit": number } & RpcObject` | `venire-ptilo-nshm` | `PtiloCatalogFacade.userIllustrations` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3（退 catalog.gen.ts） |
| 478 | `user.manga` | `{ "userId": number, "limit": number } & RpcObject` | `venire-ptilo-nshm` | `PtiloCatalogFacade.userManga` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3（退 catalog.gen.ts） |
| 479 | `user.novels` | `{ "userId": number, "limit": number } & RpcObject` | `venire-ptilo-nshm` | `PtiloCatalogFacade.userNovels` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3（退 catalog.gen.ts） |
| 480 | `user.related` | `{ "userId": number } & RpcObject` | `venire-ptilo-nshm` | `PtiloCatalogFacade.userRelated` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3（退 catalog.gen.ts） |
| 481 | `user.unfollow` | `{ "userId": number }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.userUnfollow` | ptiloBackend.ts:793 | P3（退 catalog.gen.ts） |
| 482 | `user.workspace_bundle` | `{ "userId": number } & RpcObject` | `venire-ptilo-nshm` | `PtiloCatalogFacade.userWorkspaceBundle` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3（退 catalog.gen.ts） |
| 483 | `watch_later.add` | `{ "accountId": number, "workId": number, "workType": string, "title": string, "authorName": string, "coverUrl": string }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.watchLaterAdd` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 484 | `watch_later.clear_account` | `{ "accountId": number }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.watchLaterClearAccount` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 485 | `watch_later.list` | `{ "accountId": number }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.watchLaterList` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 486 | `watch_later.remove` | `{ "accountId": number, "workId": number, "workType": string }` | `venire-ptilo-nshm` | `PtiloCatalogFacade.watchLaterRemove` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P3 |
| 487 | `workspace.active` | `Record<string, never>` | `venire-state-nshm` | `StateFacade.workspaceActive` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2 |
| 488 | `workspace.delete` | `{ "workspaceId": string }` | `venire-state-nshm` | `StateFacade.workspaceDelete` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2 |
| 489 | `workspace.list` | `Record<string, never>` | `venire-state-nshm` | `StateFacade.workspaceList` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2 |
| 490 | `workspace.move` | `{ "fromIndex": number, "toIndex": number }` | `venire-state-nshm` | `StateFacade.workspaceMove` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2 |
| 491 | `workspace.nav.back` | `{ "state": RpcValue }` | `venire-state-nshm` | `StateFacade.workspaceNavBack` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2 |
| 492 | `workspace.pack_widget_slots` | `{ "items": RpcValue, "columns": number }` | `venire-state-nshm` | `StateFacade.workspacePackWidgetSlots` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2 |
| 493 | `workspace.remove_instance` | `{ "instanceId": string }` | `venire-state-nshm` | `StateFacade.workspaceRemoveInstance` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2 |
| 494 | `workspace.reset_presets` | `Record<string, never>` | `venire-state-nshm` | `StateFacade.workspaceResetPresets` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2 |
| 495 | `workspace.resolve_widget_board` | `{ "saved": RpcValue, "defaults": RpcValue }` | `venire-state-nshm` | `StateFacade.workspaceResolveWidgetBoard` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2 |
| 496 | `workspace.session.get` | `{ "workspaceId": string }` | `venire-state-nshm` | `StateFacade.workspaceSessionGet` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2 |
| 497 | `workspace.session.save` | `{ "workspaceId": string, "snapshot": RpcValue }` | `venire-state-nshm` | `StateFacade.workspaceSessionSave` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2 |
| 498 | `workspace.set_category_order` | `{ "categoryOrder": RpcValue }` | `venire-state-nshm` | `StateFacade.workspaceSetCategoryOrder` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2 |
| 499 | `workspace.switch` | `{ "workspaceId": string }` | `venire-state-nshm` | `StateFacade.workspaceSwitch` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2 |
| 500 | `workspace.toggle_hidden_site` | `{ "siteKey": string, "hidden"?: boolean }` | `venire-state-nshm` | `StateFacade.workspaceToggleHiddenSite` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2 |
| 501 | `workspace.toggle_pin` | `{ "workspaceId": string }` | `venire-state-nshm` | `StateFacade.workspaceTogglePin` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2 |
| 502 | `workspace.upsert` | `{ "workspace": RpcValue }` | `venire-state-nshm` | `StateFacade.workspaceUpsert` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P2 |
| 503 | `x.account` | `{ "sessionRef"?: string }` | `venire-social-nshm` | `XFacade.xAccount` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 504 | `x.article` | `{ "postId": string, "sessionRef"?: string }` | `venire-social-nshm` | `XFacade.xArticle` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 505 | `x.audioSpace` | `{ "spaceId": string, "sessionRef"?: string }` | `venire-social-nshm` | `XFacade.xAudioSpace` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 506 | `x.badgeCount` | `{ "sessionRef"?: string }` | `venire-social-nshm` | `XFacade.xBadgeCount` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 507 | `x.block` | `{ "targetId": string, "requestId"?: string, "sessionRef"?: string }` | `venire-social-nshm` | `XFacade.xBlock` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 508 | `x.bookmark` | `{ "targetId": string, "requestId"?: string, "sessionRef"?: string }` | `venire-social-nshm` | `XFacade.xBookmark` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 509 | `x.bookmarkTimeline` | `{ "cursor": string \| null, "limit": number, "requestId"?: string, "sessionRef"?: string }` | `venire-social-nshm` | `XFacade.xBookmarkTimeline` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 510 | `x.browser.open` | `Record<string, never>` | `venire-social-nshm` | `XFacade.xBrowserOpen` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 511 | `x.browser.profiles` | `Record<string, never>` | `venire-social-nshm` | `XFacade.xBrowserProfiles` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 512 | `x.cancel` | `{ "requestId": string }` | `venire-social-nshm` | `XFacade.xCancel` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 513 | `x.capabilities` | `{ "sessionRef"?: string }` | `venire-social-nshm` | `XFacade.xCapabilities` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 514 | `x.createList` | `{ "name": string, "description": string, "isPrivate": boolean, "sessionRef"?: string }` | `venire-social-nshm` | `XFacade.xCreateList` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 515 | `x.createPoll` | `{ "cardUri": string, "cardName": string, "postId": string, "choice": number, "sessionRef"?: string }` | `venire-social-nshm` | `XFacade.xCreatePoll` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 516 | `x.deleteList` | `{ "listId": string, "sessionRef"?: string }` | `venire-social-nshm` | `XFacade.xDeleteList` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 517 | `x.deletePost` | `{ "targetId": string, "requestId"?: string, "sessionRef"?: string }` | `venire-social-nshm` | `XFacade.xDeletePost` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 518 | `x.deviceFollowTimeline` | `{ "cursor": string \| null, "limit": number, "requestId"?: string, "sessionRef"?: string }` | `venire-social-nshm` | `XFacade.xDeviceFollowTimeline` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 519 | `x.discoverHashtags` | `{ "limit": number, "sessionRef"?: string }` | `venire-social-nshm` | `XFacade.xDiscoverHashtags` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 520 | `x.discoverUsers` | `{ "limit": number, "sessionRef"?: string } & RpcObject` | `venire-social-nshm` | `XFacade.xDiscoverUsers` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 521 | `x.dmCanSend` | `{ "userId": string, "sessionRef"?: string }` | `venire-social-nshm` | `XFacade.xDmCanSend` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 522 | `x.dmCreateRoom` | `{ "userId": string, "sessionRef"?: string }` | `venire-social-nshm` | `XFacade.xDmCreateRoom` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 523 | `x.dmDeleteMessage` | `{ "messageId": string, "sessionRef"?: string }` | `venire-social-nshm` | `XFacade.xDmDeleteMessage` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 524 | `x.dmLeaveRoom` | `{ "roomId": string, "sessionRef"?: string }` | `venire-social-nshm` | `XFacade.xDmLeaveRoom` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 525 | `x.dmMarkRead` | `{ "roomId": string, "lastReadEventId": string, "sessionRef"?: string }` | `venire-social-nshm` | `XFacade.xDmMarkRead` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 526 | `x.dmMessages` | `{ "roomId": string, "cursor": string \| null, "sessionRef"?: string }` | `venire-social-nshm` | `XFacade.xDmMessages` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 527 | `x.dmRooms` | `{ "cursor": string \| null, "sessionRef"?: string }` | `venire-social-nshm` | `XFacade.xDmRooms` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 528 | `x.dmSend` | `{ "roomId": string, "text": string, "sessionRef"?: string } & RpcObject` | `venire-social-nshm` | `XFacade.xDmSend` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 529 | `x.follow` | `{ "targetId": string, "requestId"?: string, "sessionRef"?: string }` | `venire-social-nshm` | `XFacade.xFollow` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 530 | `x.followers` | `{ "userId": string, "cursor": string \| null, "limit": number, "sessionRef"?: string }` | `venire-social-nshm` | `XFacade.xFollowers` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 531 | `x.following` | `{ "userId": string, "cursor": string \| null, "limit": number, "sessionRef"?: string }` | `venire-social-nshm` | `XFacade.xFollowing` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 532 | `x.followingTimeline` | `{ "cursor": string \| null, "limit": number, "requestId"?: string, "sessionRef"?: string }` | `venire-social-nshm` | `XFacade.xFollowingTimeline` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 533 | `x.homeTimeline` | `{ "cursor": string \| null, "limit": number, "requestId"?: string, "sessionRef"?: string }` | `venire-social-nshm` | `XFacade.xHomeTimeline` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 534 | `x.like` | `{ "targetId": string, "requestId"?: string, "sessionRef"?: string }` | `venire-social-nshm` | `XFacade.xLike` | rpc/contracts.ts:8,12（仅类型测试） | P5 |
| 535 | `x.likedTimeline` | `{ "cursor": string \| null, "limit": number, "requestId"?: string, "sessionRef"?: string } & RpcObject` | `venire-social-nshm` | `XFacade.xLikedTimeline` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 536 | `x.listAddMember` | `{ "listId": string, "userId": string, "sessionRef"?: string }` | `venire-social-nshm` | `XFacade.xListAddMember` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 537 | `x.listInfo` | `{ "listId": string, "sessionRef"?: string }` | `venire-social-nshm` | `XFacade.xListInfo` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 538 | `x.listMembers` | `{ "listId": string, "cursor": string \| null, "limit": number, "sessionRef"?: string }` | `venire-social-nshm` | `XFacade.xListMembers` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 539 | `x.listRemoveMember` | `{ "listId": string, "userId": string, "sessionRef"?: string }` | `venire-social-nshm` | `XFacade.xListRemoveMember` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 540 | `x.listTimeline` | `{ "listId": string, "cursor": string \| null, "limit": number, "requestId"?: string, "sessionRef"?: string }` | `venire-social-nshm` | `XFacade.xListTimeline` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 541 | `x.lists` | `{ "cursor": string \| null, "limit": number, "sessionRef"?: string }` | `venire-social-nshm` | `XFacade.xLists` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 542 | `x.mute` | `{ "targetId": string, "requestId"?: string, "sessionRef"?: string }` | `venire-social-nshm` | `XFacade.xMute` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 543 | `x.notInterested` | `{ "feedbackType": string, "feedbackMetadata": string, "sessionRef"?: string }` | `venire-social-nshm` | `XFacade.xNotInterested` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 544 | `x.notifications` | `{ "tab": string, "mentionsOnly": boolean, "cursor": string \| null, "limit": number, "sessionRef"?: string }` | `venire-social-nshm` | `XFacade.xNotifications` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 545 | `x.pinnableTabs` | `{ "sessionRef"?: string }` | `venire-social-nshm` | `XFacade.xPinnableTabs` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 546 | `x.popularTimeline` | `{ "cursor": string \| null, "limit": number, "requestId"?: string, "sessionRef"?: string }` | `venire-social-nshm` | `XFacade.xPopularTimeline` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 547 | `x.postDetail` | `{ "postId": string, "cursor": string \| null, "requestId"?: string, "sessionRef"?: string } & RpcObject` | `venire-social-nshm` | `XFacade.xPostDetail` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 548 | `x.postQuotes` | `{ "postId": string, "cursor": string \| null, "limit": number, "sessionRef"?: string }` | `venire-social-nshm` | `XFacade.xPostQuotes` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 549 | `x.postRepostedBy` | `{ "postId": string, "cursor": string \| null, "limit": number, "sessionRef"?: string }` | `venire-social-nshm` | `XFacade.xPostRepostedBy` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 550 | `x.publishPost` | `{ "text": string, "sessionRef"?: string } & RpcObject` | `venire-social-nshm` | `XFacade.xPublishPost` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 551 | `x.retweet` | `{ "targetId": string, "requestId"?: string, "sessionRef"?: string }` | `venire-social-nshm` | `XFacade.xRetweet` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 552 | `x.searchPosts` | `{ "query": string, "cursor": string \| null, "limit": number, "requestId"?: string, "sessionRef"?: string } & RpcObject` | `venire-social-nshm` | `XFacade.xSearchPosts` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 553 | `x.searchUsers` | `{ "query": string, "cursor": string \| null, "limit": number, "requestId"?: string, "sessionRef"?: string }` | `venire-social-nshm` | `XFacade.xSearchUsers` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 554 | `x.session.importBrowserJson` | `{ "browserJson": string, "key": string }` | `venire-social-nshm` | `XFacade.xSessionImportBrowserJson` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 555 | `x.session.importFromBrowser` | `{ "browser": string, "key": string } & RpcObject` | `venire-social-nshm` | `XFacade.xSessionImportFromBrowser` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 556 | `x.session.local.delete` | `Record<string, never>` | `venire-social-nshm` | `XFacade.xSessionLocalDelete` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 557 | `x.session.local.mark-checked` | `Record<string, never>` | `venire-social-nshm` | `XFacade.xSessionLocalMarkChecked` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 558 | `x.session.local.read` | `Record<string, never>` | `venire-social-nshm` | `XFacade.xSessionLocalRead` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 559 | `x.session.local.write` | `RpcObject \| { "key": string, "envelope": RpcValue \| null }` | `venire-social-nshm` | `XFacade.xSessionLocalWrite` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 560 | `x.session.pull` | `Record<string, never>` | `venire-social-nshm` | `XFacade.xSessionPull` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 561 | `x.session.push` | `RpcObject` | `venire-social-nshm` | `XFacade.xSessionPush` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 562 | `x.session.removeRemote` | `Record<string, never>` | `venire-social-nshm` | `XFacade.xSessionRemoveRemote` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 563 | `x.session.revoke` | `{ "sessionRef": string }` | `venire-social-nshm` | `XFacade.xSessionRevoke` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 564 | `x.session.sync` | `RpcObject` | `venire-social-nshm` | `XFacade.xSessionSync` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 565 | `x.tagTimeline` | `{ "tag": string, "cursor": string \| null, "limit": number, "requestId"?: string, "sessionRef"?: string }` | `venire-social-nshm` | `XFacade.xTagTimeline` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 566 | `x.unblock` | `{ "targetId": string, "requestId"?: string, "sessionRef"?: string }` | `venire-social-nshm` | `XFacade.xUnblock` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 567 | `x.unbookmark` | `{ "targetId": string, "requestId"?: string, "sessionRef"?: string }` | `venire-social-nshm` | `XFacade.xUnbookmark` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 568 | `x.unfollow` | `{ "targetId": string, "requestId"?: string, "sessionRef"?: string }` | `venire-social-nshm` | `XFacade.xUnfollow` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 569 | `x.unlike` | `{ "targetId": string, "requestId"?: string, "sessionRef"?: string }` | `venire-social-nshm` | `XFacade.xUnlike` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 570 | `x.unmute` | `{ "targetId": string, "requestId"?: string, "sessionRef"?: string }` | `venire-social-nshm` | `XFacade.xUnmute` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 571 | `x.unretweet` | `{ "targetId": string, "requestId"?: string, "sessionRef"?: string }` | `venire-social-nshm` | `XFacade.xUnretweet` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 572 | `x.updateList` | `{ "listId": string, "name": string, "description": string, "isPrivate": boolean, "sessionRef"?: string }` | `venire-social-nshm` | `XFacade.xUpdateList` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 573 | `x.uploadMedia` | `{ "dataBase64": string, "mimeType": string, "sessionRef"?: string } & RpcObject` | `venire-social-nshm` | `XFacade.xUploadMedia` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 574 | `x.userByHandle` | `{ "handle": string, "sessionRef"?: string }` | `venire-social-nshm` | `XFacade.xUserByHandle` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 575 | `x.userById` | `{ "userId": string, "sessionRef"?: string }` | `venire-social-nshm` | `XFacade.xUserById` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |
| 576 | `x.userTimeline` | `{ "userId": string, "cursor": string \| null, "limit": number, "requestId"?: string, "sessionRef"?: string } & RpcObject` | `venire-social-nshm` | `XFacade.xUserTimeline` | 无直接 `catalog.gen.ts` 调用（仅类型表/走 `dispatchRpc`） | P5 |

## 6. 验证命令与结果

| 命令 | 退出码 | 结果 |
| --- | ---: | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Mode: synced`、`Engine: running (pid 47117)`、`IPC: not listening on 127.0.0.1:27654` |
| `find nsh -name '*.gen.ts'` | `0` | 仅剩 2 个：`search.gen.ts`（759 B）、`catalog.gen.ts`（45,439 B） |
| `git grep -n -E 'catalog\.gen\|search\.gen\|parseSmartSearchRoute\|searchMethod' -- 'nsh/' ':!nsh/**/target/**' ':!nsh/**/node_modules/**' ':!*.md'` | `0` | 精确命中全部直接导入点与生成器脚本（见 §1） |
| `python3` 全量解析 `catalog.gen.ts` | `0` | `576` 个唯一方法、`72` 个顶层命名空间全部映射，零漏项 |

## 7. 边界与说明

- 本轮为只读盘点与迁移对照表交付：未修改 `catalog.gen.ts`、`search.gen.ts`、任何业务源码、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts` 或 `vendor/`，未执行 `git commit`。
- 不涉及 UI 渲染变更，无 Flutter vs NSH 截图与 `compare_parity.py` 四联图产物，因此 `NSH-60` 保持非 `VERIFIED` 状态。
- 兼容约束：迁移过程中 `core/*` 保持零 NSH / 零 FRB 依赖（参照 `core/venire_novel_core` 双模式特征开关），旧版 Flutter 继续通过 `*_frb` 复用同一套纯 Core。
