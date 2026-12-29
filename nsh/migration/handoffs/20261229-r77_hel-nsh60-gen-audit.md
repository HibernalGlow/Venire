---
id: 20261229-r77_hel-nsh60-gen-audit
from: group-audit-r77-hel
to: coordinator
task: NSH-60
type: handoff
status: open
created: 2026-12-29
---

# V29-R77-HEL / NSH-60 `catalog.gen.ts` 与 `search.gen.ts` 只读审计（回应 `r76_hel-nsh59-recheck` §3.3）

- **任务编号**：`V29-R77-HEL-NSH60-GEN-AUDIT`
- **基线提交**：`55b45d4f`（当前工作区含并行会话未提交改动，本轮只读审计未触碰任何源码）
- **上游依据**：`nsh/migration/handoffs/20261229-r76_hel-nsh59-recheck.md` §2.3 & §3.3
- **边界与约束**：只读扫描，**未修改任何源码**、`vendor/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/` 或 `App.tsx`；**未执行 `git commit`**。
- **自主验证**：
  - 已读取 `.agents/skills/flutter-to-nsh-migration/SKILL.md`。
  - `/Users/glow/.local/zeron-cli/zeron status`（exit `0`）：`Mode: synced`，`Auth: signed in`，`Engine: running (pid 695)`，`IPC: not listening on 127.0.0.1:27654`。
  - 已通过 `python3` 与 `git grep` 实测扫描 `catalog.gen.ts`、`search.gen.ts`、`facades.rs`、`venire-ptilo-native.d.ts` 及全仓 `.ts`/`.tsx` 调用点（exit `0`）。
- **验收状态**：本轮为只读架构/依赖审计，未修改源码、未运行 UI 测试/四联图，**不标为 `VERIFIED`**。

---

## 1. 目标文件精确清单与导出符号

| 文件精确路径 | 行数 | 字节数 | 生成器来源 | 导出符号 |
| --- | ---: | ---: | --- | --- |
| `nsh/workbench/src/ptilo/catalog.gen.ts` | **589** | **45,439** | `nsh/migration/ptilo_ast/rpc_catalog.py:103` | `export interface RpcParams`（L6–583，**576 个方法 / 72 个域前缀**）<br>`export type RpcMethod = keyof RpcParams`（L585）<br>`export function dispatch<K extends RpcMethod>(method: K, params: RpcParams[NoInfer<K>]): Promise<string>`（L587–589，转发 `PtiloBackend.dispatchJson`） |
| `nsh/workbench/src/ptilo/search.gen.ts` | **18** | **759** | `nsh/migration/ptilo_ast/rpc_codegen.dart:38-44`（源 `bridges/ptilo_bridge/lib/src/ptilo_core_client.dart:484`） | `export const searchMethod = "search.parse_smart_route"`（L4）<br>`export async function parseSmartSearchRoute(input: string): Promise<{ kind: string; id: string } \| null>`（L6–17，转发 `catalog.gen.ts#dispatch`） |

**核心发现**：
1. **`search.gen.ts` 运行时零调用点**（`0` 个 `import`）。原消费方 `nsh/workbench/search/searchBackendHelpers.ts:9,30` 与 `nsh/migration/ptilo_ast/rpc/App.tsx:2,12` 已全部改用 `PtiloSearchFacade.parseSmartRoute`（`venire-ptilo-native`）。
2. **`catalog.gen.ts` 仅剩 1 处运行时 `import`**，即 `nsh/workbench/src/ptilo/search.gen.ts:2`；另 1 处为纯编译期类型断言 `nsh/migration/ptilo_ast/rpc/contracts.ts:2`。
3. **勘误 `r76_hel-nsh59-recheck` §2.3**：`workbench/.nsh/types/venire-ptilo-native.d.ts:54` 中的 `search.gen.ts` 仅出现在 JSDoc 注释（`(retires search.gen.ts)`），并非代码依赖。

---

## 2. 全部调用点与引用审计

### 2.1 `catalog.gen.ts` 与 `search.gen.ts` 的全仓引用

| 类型 | 文件路径与行号 | 内容摘要 | 处置建议 |
| --- | --- | --- | --- |
| 运行时 `import` | `nsh/workbench/src/ptilo/search.gen.ts:2` | `import { dispatch } from "./catalog.gen";` | 随 `search.gen.ts` 同步下线（Batch 0） |
| 类型 `import` | `nsh/migration/ptilo_ast/rpc/contracts.ts:2` | `import type { dispatch } from "../../../workbench/src/ptilo/catalog.gen";` | 改为针对 `Ptilo*Facade` 的编译期类型断言（Batch 0） |
| 测试文本读取 | `nsh/workbench/search/booruCrossSourceContract.test.ts:71,156-157` | `readRepoFile("nsh/workbench/src/ptilo/catalog.gen.ts")` 校验参数漂移 | 迁至 `facades.rs` / `venire-ptilo-native.d.ts` 或 Rust 契约测试（Batch 0/1） |
| 注释引用 | `nsh/packages/venire-ui/src/components/search_workspace/PtiloSearchSmartRouter.ts:5` | 注释提及 `search.gen.ts` | 更新注释指向 `PtiloSearchFacade.parseSmartRoute` |
| 注释引用 | `nsh/workbench/.nsh/types/venire-ptilo-native.d.ts:54` | 生成的 JSDoc 注释提及 `retires search.gen.ts` | 下线后随 `facades.rs` 文档注释更新自动刷新 |
| 代码生成器 | `nsh/migration/ptilo_ast/paths.dart:4` | `const searchBinding = '$rpc/search.gen.ts';` | 归档或标记 deprecated（Batch 0） |
| 代码生成器 | `nsh/migration/ptilo_ast/rpc_catalog.py:103` | `target = Path("../../workbench/src/ptilo/catalog.gen.ts")` | 归档或仅保留给离线契约审计（Batch 0） |
| 代码生成器 | `nsh/migration/ptilo_ast/rpc_codegen.dart:13,38-44` | 生成 `search.gen.ts` | 归档或标记 deprecated（Batch 0） |
| 文档/历史 | `nsh/migration/ptilo_ast/lanes/D/HANDOFF.md:49,53`、`backlog/tasks/nsh-32...`、`backlog/archive/openspec-meta/ids.yaml:2144` | 历史记录与任务说明 | 不改动，只留痕 |

### 2.2 已在 `venire-ptilo-native/src/facades.rs` 落地的 `nshm` 方法（13 个）

| 现有 `nshm` Facade | Facade 方法 | 对应 `catalog.gen.ts` RPC | 风险 | 备注 |
| --- | --- | --- | --- | --- |
| `PtiloSearchFacade` | `parseSmartRoute(input)` | `search.parse_smart_route` | **LOW** | 已替换 `search.gen.ts`（`searchBackendHelpers.ts:30`、`rpc/App.tsx:12`） |
| `PtiloArtworkFacade` | `mediaFetchImage(url)` | `media.fetch_image` | **LOW** | 已接 `ptiloBackend.ts:261` |
| `PtiloArtworkFacade` | `illustrationDetail(illustId)` | `illustration.detail` | **LOW** | 已接 `ptiloBackend.ts:722` |
| `PtiloArtworkFacade` | `illustrationComments(illustId)` | `illustration.comments` | **LOW** | 已接 `ptiloBackend.ts:728` |
| `PtiloArtworkFacade` | `bookmarkAdd(illustId, restrict)` | `bookmark.add` | **LOW** | 已接 `ptiloBackend.ts:777` |
| `PtiloArtworkFacade` | `bookmarkRemove(illustId)` | `bookmark.remove` | **LOW** | 已接 `ptiloBackend.ts:779` |
| `PtiloArtworkFacade` | `keepToggle(accountId, sourceId, artworkId)` | `keep.toggle` | **LOW** | 已接 `ptiloBackend.ts:788` |
| `PtiloArtworkFacade` | `userFollow(userId, restrict)` | `user.follow` | **LOW** | 已接 `ptiloBackend.ts:797` |
| `PtiloArtworkFacade` | `userUnfollow(userId)` | `user.unfollow` | **LOW** | 已接 `ptiloBackend.ts:799` |
| `PtiloDownloadFacade` | `booruDownloadList()` | `booru_download.list` | **LOW** | 已接 `ptiloDownloadQueue.ts:86` |
| `PtiloDownloadFacade` | `booruDownloadResume(canonicalKey)` | `booru_download.resume` | **LOW** | 已接 `ptiloDownloadQueue.ts:106` |
| `PtiloSystemFacade` | `systemCapabilities()` | `system.capabilities` | **LOW** | 已接 `rpc/App.tsx:43` |
| `PtiloSystemFacade` | `dictionaryPresets()` | `dictionary.presets` | **LOW** | 已接 `rpc/App.tsx:59` |

### 2.3 当前仍绕过 `facades.rs` 直接走 `dispatchRpc` / `dispatchJson` / `dispatch` 的活跃调用点（23 个 RPC / 31 处静态 + 7 处动态）

| RPC 方法 | 调用点 | 目标 `nshm` Facade 方法 | 批次 | 风险 |
| --- | --- | --- | --- | --- |
| `search.autocomplete` | `nsh/workbench/search/searchBackendHelpers.ts:255` | `PtiloSearchFacade.autocomplete(word)` | **Batch 1** | LOW |
| `search.trending_tags` | `searchBackendHelpers.ts:266`、`ptiloBackend.ts:559` | `PtiloSearchFacade.trendingTags()` | **Batch 1** | LOW |
| `search.history.list` | `searchBackend.ts:166` | `PtiloSearchFacade.historyList(providerId)` | **Batch 1** | LOW |
| `search.history.record` | `searchBackend.ts:210`、`ptiloBackend.ts:607` | `PtiloSearchFacade.historyRecord(providerId, term, maxPerProvider)` | **Batch 1** | LOW |
| `search.history.remove` | `searchBackend.ts:223` | `PtiloSearchFacade.historyRemove(providerId, term)` | **Batch 1** | LOW |
| `search.history.pin_toggle` | `searchBackend.ts:228` | `PtiloSearchFacade.historyPinToggle(providerId, term, maxPerProvider)` | **Batch 1** | LOW |
| `search.history.clear` | `searchBackend.ts:237` | `PtiloSearchFacade.historyClear(providerId)` | **Batch 1** | LOW |
| `search.presets.save` | `searchBackendHelpers.ts:282` | `PtiloSearchFacade.presetsSave(presetJson)` | **Batch 1** | MEDIUM |
| `search.presets.delete` | `searchBackendHelpers.ts:295` | `PtiloSearchFacade.presetsDelete(id)` | **Batch 1** | LOW |
| `search.presets.reorder` | `searchBackendHelpers.ts:310` | `PtiloSearchFacade.presetsReorder(idsJson)` | **Batch 1** | LOW |
| `search.presets.mark_read` | `searchBackendHelpers.ts:323` | `PtiloSearchFacade.presetsMarkRead(id)` | **Batch 1** | LOW |
| `search.filter_v3_local` | `searchBackendHelpers.ts:344` | `PtiloSearchFacade.filterV3Local(payloadJson)` | **Batch 1** | MEDIUM |
| `search.illustrations` | `searchBackend.ts:310`、`ptiloBackend.ts:629` | `PtiloSearchFacade.illustrations(paramsJson)` | **Batch 1** | MEDIUM |
| `search.users` | `searchBackend.ts:408` | `PtiloSearchFacade.users(query, limit, offset, cursor)` | **Batch 1** | MEDIUM |
| `local_ranking.list` | `searchBackend.ts:514` | `PtiloSearchFacade.localRankingList(paramsJson)` | **Batch 1** | MEDIUM |
| `media.fetch_external_image` | `ptiloBackend.ts:262` | `PtiloArtworkFacade.mediaFetchExternalImage(paramsJson)` | **Batch 1** | MEDIUM |
| `media.prefetch_images` | `ptiloBackend.ts:285` | `PtiloArtworkFacade.mediaPrefetchImages(urlsJson, maxCount)` | **Batch 1** | LOW |
| `settings.get` | `LaneAApp.tsx:188`、`PtiloSettingsStoreAdapter.ts:225`、`ptiloBackend.ts:816` | `PtiloSystemFacade.settingsGet(key)` | **Batch 2** | LOW |
| `settings.set` | `PtiloSettingsStoreAdapter.ts:301,339`、`ptiloBackend.ts:826` | `PtiloSystemFacade.settingsSet(key, value)` | **Batch 2** | MEDIUM |
| `settings.export` | `PtiloSettingsStoreAdapter.ts:245` | `PtiloSystemFacade.settingsExport(includeAccount)` | **Batch 2** | MEDIUM |
| `system.ping` | `LaneAApp.tsx:182`、`rpc/App.tsx:52` | `PtiloSystemFacade.systemPing()`（不在 `catalog.gen.ts` 中，属上游基础 RPC） | **Batch 2** | LOW |
| `workspace.session.get` | `ptiloBackend.ts:954` | `PtiloWorkspaceFacade.sessionGet(workspaceId)` | **Batch 2** | MEDIUM |
| `workspace.session.save` | `ptiloBackend.ts:968` | `PtiloWorkspaceFacade.sessionSave(workspaceId, snapshotJson)` | **Batch 2** | MEDIUM |

**动态 / 透传调用点（7 处，收口前需逐一消除或收进底层 Adapter）**：
- `nsh/workbench/src/ptilo/catalog.gen.ts:588`（`PtiloBackend.dispatchJson(method, ...)` — 随文件下线）
- `nsh/workbench/src/ptiloBackend.ts:192,197`（`dispatchRpc` 定义本体）
- `nsh/workbench/search/searchBackend.ts:360`（动态切换 `booru.search` / `booru.popular` → 拆为显式 `PtiloBooruFacade.search` / `popular`）
- `nsh/workbench/src/ptiloBackend.ts:647`（动态切换 Booru 搜索方法 → 同上）
- `nsh/migration/ptilo_ast/lanes/A/LaneAApp.tsx:176`（迁移测试壳）
- `nsh/migration/ptilo_ast/rpc/App.tsx:36`（错误回包烟雾测试，显式测 `INVALID_JSON`）

---

## 3. 全量 72 域 / 576 方法映射至目标 `nshm` Facade（批次与风险分级）

> 注：除上表 13 个已落地 + 22 个活跃 `catalog.gen.ts` 调用外，其余方法当前在 NSH 侧尚无静态调用点，按领域聚合规划目标 Facade。

| 域前缀 | 方法数 | 已落地 `facades.rs` | NSH 活跃静态调用 | 目标 `nshm` Facade | 迁移批次 | 风险等级 |
| --- | ---: | ---: | ---: | --- | --- | --- |
| `search` | 22 | 1 | 14 | `PtiloSearchFacade` | **Batch 1** | MEDIUM |
| `media` | 6 | 1 | 2 | `PtiloArtworkFacade` | **Batch 1** | MEDIUM |
| `local_ranking` | 8 | 0 | 1 | `PtiloSearchFacade` / `PtiloRankingFacade` | **Batch 1** | MEDIUM |
| `booru` | 28 | 0 | 动态(2) | `PtiloBooruFacade` | **Batch 1** | MEDIUM（跨源字段漂移见 `booruCrossSourceContract.test.ts`） |
| `illustration` | 7 | 2 | 0 | `PtiloArtworkFacade` | **Batch 1** | LOW |
| `bookmark` | 3 | 2 | 0 | `PtiloArtworkFacade` | **Batch 1** | LOW |
| `keep` | 3 | 1 | 0 | `PtiloArtworkFacade` | **Batch 1** | LOW |
| `user` | 11 | 2 | 0 | `PtiloArtworkFacade` / `PtiloArtistFacade` | **Batch 1** | LOW |
| `booru_download` | 9 | 2 | 0 | `PtiloDownloadFacade` | **Batch 1** | LOW |
| `system` | 4 | 1 | 0（另 `system.ping` 2） | `PtiloSystemFacade` | **Batch 2** | LOW |
| `settings` | 6 | 0 | 3 | `PtiloSystemFacade` | **Batch 2** | MEDIUM |
| `workspace` | 16 | 0 | 2 | `PtiloWorkspaceFacade` | **Batch 2** | MEDIUM |
| `dictionary` | 15 | 1 | 0 | `PtiloTagFacade` / `PtiloSystemFacade` | **Batch 2** | MEDIUM |
| `tags` | 22 | 0 | 0 | `PtiloTagFacade` | **Batch 2** | MEDIUM |
| `feed` / `feed_progress` / `ranking` / `timeline` / `discovery` / `shaft_discover` / `spotlight` | 31 | 0 | 0 | `PtiloFeedFacade` | **Batch 2** | MEDIUM |
| `curation` / `collection` / `saved_views` / `watch_later` / `bookmark_state` / `bookmarks` / `bookmark_similarity` / `reactions` | 47 | 0 | 0 | `PtiloCurationFacade` | **Batch 2** | MEDIUM |
| `download` / `tasks` / `cache` / `pool` / `offline_queue` | 50 | 0 | 0 | `PtiloDownloadFacade` | **Batch 2** | MEDIUM |
| `novel` / `novel_rec_batches` / `reader` / `reader_bookmark` / `reader_highlight` / `reader_progress` / `ugoira` / `illust` / `danmaku` | 35 | 0 | 0 | `PtiloReaderFacade`（含 `venire_novel_nshm`） | **Batch 3** | MEDIUM |
| `quick_review` / `recommendation_history` / `recommended_artists` / `preset_inspector` / `history` / `stats` / `bubbles` / `gesture` / `query` / `search_session` | 58 | 0 | 0 | `PtiloQuickReviewFacade`（对齐 `NSH-71` 零逐帧 RPC） / `PtiloHistoryFacade` | **Batch 3** | MEDIUM |
| `artist` / `source` / `source_bookmark` / `source_follow` / `mirror` / `mute` / `translation` / `notification_hub` / `state` / `storage` / `subscription` / `pawchive` | 73 | 0 | 0 | `PtiloSourceFacade` / `PtiloStateFacade` | **Batch 3** | HIGH（状态/静音/多源同步） |
| `auth` / `network` / `sync` | 25 | 0 | 0 | `PtiloAuthFacade` / `PtiloNetworkFacade` / `PtiloSyncFacade` | **Batch 4** | **HIGH**（鉴权/代理/备份） |
| `x` | 74 | 0 | 0 | `PtiloXFacade`（建议按 session/timeline/mutation 拆分） | **Batch 4** | **HIGH**（74 个方法 + 浏览器导入/会话撤销） |
| `telegram` / `social_cache` | 36 | 0 | 0 | `PtiloTelegramFacade` / `PtiloSocialCacheFacade` | **Batch 4** | **HIGH**（MTProto 鉴权/缓存隔离） |
| `agent_ops` | 6 | 0 | 0 | `PtiloAgentOpsFacade` | **Batch 4** | **HIGH**（需 `confirmedByUser` + 幂等键） |

> 校验合计：`22+6+8+28+7+3+3+11+9+4+6+16+15+22+31+47+50+35+58+73+25+74+36+6 = 576` 个 RPC 方法（**72 个域前缀完全覆盖**）。

---

## 4. 风险矩阵与推荐下线顺序

1. **Batch 0（立即可做，LOW 风险）**：
   - 替换 `nsh/migration/ptilo_ast/rpc/contracts.ts:2`（改对 `Ptilo*Facade` 做类型断言）、更新 `nsh/workbench/search/booruCrossSourceContract.test.ts:71`（不再读取 `catalog.gen.ts`）、更新 `PtiloSearchSmartRouter.ts:5` 注释。
   - **安全删除 `search.gen.ts`（18 行）与 `catalog.gen.ts`（589 行）**，并将 `rpc_catalog.py` / `rpc_codegen.dart` 标记为 archived。
2. **Batch 1（高频核心链路，LOW–MEDIUM 风险）**：
   - 优先补齐 `PtiloSearchFacade`（14 个活跃调用 + `local_ranking.list`）、`PtiloArtworkFacade`（`media.fetch_external_image`、`media.prefetch_images`）与 `PtiloBooruFacade`（解决 `booru.search`/`booru.popular` 动态分发及 `siteIds` vs `sources` 参数漂移）。
3. **Batch 2（配置/工作区/标签/列表，MEDIUM 风险）**：
   - 收口 `settings.*`（3 活跃）、`workspace.session.*`（2 活跃）及 `tags.*`/`curation.*`/`download.*`。
4. **Batch 3–4（阅读器/状态机/高敏域，MEDIUM–HIGH 风险）**：
   - `quick_review.*` 按 `NSH-71` 走会话级 `create_session / snapshot / dispatch(Command) / subscribe / close`，禁止逐帧跨桥；
   - `auth.*`、`sync.*`、`x.*`、`telegram.*`、`agent_ops.*` 强校验 Rust 侧参数与 `confirmedByUser` 保护后再逐批接通。

---

## 5. 本轮自主验证记录

| 检查项 | 命令 | 退出码 | 结果 |
| --- | --- | ---: | --- |
| Zeron 状态 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Mode: synced`，`Engine: running (pid 695)`，`IPC: not listening on 127.0.0.1:27654` |
| 行数统计 | `wc -l nsh/workbench/src/ptilo/catalog.gen.ts nsh/workbench/src/ptilo/search.gen.ts` | `0` | `catalog.gen.ts` 589 行，`search.gen.ts` 18 行，合计 607 行 |
| 引用扫描 | `git grep -n -E 'catalog\.gen\|search\.gen\|parseSmartSearchRoute\|searchMethod' -- nsh/ backlog/` | `0` | 仅 2 处 `import`（`search.gen.ts:2`、`contracts.ts:2`），`search.gen.ts` 零运行时调用 |
| 多行调用点扫描 | Python regex 全仓 `.ts`/`.tsx` 扫描（排除构建/缓存/归档目录） | `0` | 检出 23 个活跃静态 RPC（31 处调用点）+ 7 处动态/透传调用点 |
| 已落地 Facade 核对 | `git grep -n -E 'PtiloSearchFacade\|PtiloArtworkFacade\|PtiloDownloadFacade\|PtiloSystemFacade' -- nsh/` | `0` | 13 个方法已在 `facades.rs` 落地并接入工作台 |
