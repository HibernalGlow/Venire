# V28-R63-NSH47-BOORU-CROSS-SOURCE：`core/venire_source_core` 与 NSH 搜索/发现侧跨来源适配器映射字段一致性核查与契约单测

- **任务编号**：`V28-R63-NSH47-BOORU-CROSS-SOURCE`
- **关联任务卡**：`NSH-47` — `Prisma / 外部站点业务收敛至 Ptilo Rust（逐步退役 module_prisma Dart 运行时）`
  - 路径：`backlog/tasks/nsh-47 - Prisma-外部站点业务收敛至-Ptilo-Rust-逐步退役-module_prisma-Dart-运行时.md`
  - 状态：`To Do` | 优先级：`high` | 依赖：`[]`
  - 标签：`rust-first`, `prisma`, `ptilo-rust`, `adr-0032`, `flutter-compat`, `p1`
- **前序参考**：`nsh/migration/handoffs/20261228-r56_nsh47-booru-map.md`
- **核查时间**：2026-12-28
- **状态**：`PARTIAL_AUDIT_AND_CONTRACT_TEST_READY`（源码逐项核查 + 可执行 Bun 契约单测 `6 pass / 0 fail` 完成；因沙盒限制未访问 `/Users/glow/.nsh/bin` 与 `/Volumes/BOX/rossi-target`，未运行 `nsh test` / `cargo test`，**未标为 `VERIFIED`**）
- **Git 提交**：按要求未执行 `git commit`

## 1. 核查基线（只读）

- **主仓**：`feat/nsh-ui-migration` HEAD `152f8aac`（`2026-12-28 22:06:30 +0800 docs(nsh): archive R62 NSH-60 retire gen.ts handoff`）
- **子模块 `vendor/ptilo`**：`venire` HEAD `27bc6bf9c`（`2026-12-26 13:16:31 +0800 feat(workspace): 全屏分段、气泡与工作区导航`）— 本轮**未修改 `vendor/`**，**未修改 `App.tsx`**，**未修改共享热点文件**。
- **核查文件清单**：
  - `core/venire_source_core/src/source_driver.rs`（`SourceCapabilities` / `SourceDescriptor` / `SourceQuery` / `SourceFeedPage`）
  - `core/venire_source_core/src/virtual_book.rs`（`VirtualBookKind` / `HistoryPolicy` / `SourcePage` / `SourceChapter` / `VirtualBookDescriptor`）
  - `core/venire_source_core/src/rossi_host.rs`（`DownloadRecord` / `ArchiveReferenceEvent` / `HostHistoryEntry`）
  - `core/venire_source_core/src/ptilo_adapter.rs`（`PtiloNativeSourceDriver`）
  - `vendor/ptilo/rust/crates/ptilo-engine/src/external_sites/mod.rs`（`ExternalSiteEngine` / `ExternalPostItem` / `to_summary_json()` / `ExternalSearchRequest` / `ExternalSearchResponse`）
  - `nsh/workbench/search/searchBackend.ts`（`SOURCE_OPTIONS` / `SOURCE_CONFIG` / `RawBooruPost` / `mapIllust` / `mapBooruPost` / `executeWorksSearch`）
  - `nsh/workbench/src/ptiloBackend.ts`（`LivePtiloArtwork` / `mapBooruPost` / `sourceMap` / `booru.search` & `booru.popular` 调用）
  - `nsh/packages/venire-ui/src/components/search_workspace/search_tokens.ts`（`PtiloSearchSourceId` / `PTILO_SEARCH_SOURCES`）
  - `nsh/packages/site-shell/src/ptilo_bridge_client.ts`（`PtiloBridgeClient`：`runUnifiedSearch` / `runBooruFanoutSearch`）
  - `nsh/workbench/src/ptilo/catalog.gen.ts`（`booru.fanout_search` / `booru.popular` / `booru.search` / `search.unified_merge`）
  - `nsh/packages/site-shell/src/shell/ptilo_active_site_scope.tsx`（`PtiloActiveSiteContextValue` / `matchesPtiloSourceId`）

## 2. 跨来源映射字段差异清单（按严重度排序）

| # | 严重度 | 字段 / 契约域 | `core/venire_source_core` | `ptilo-engine` (`ExternalPostItem` / `catalog.gen.ts`) | NSH 搜索/发现侧现状 | 影响与修复方向 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | **P0** | `booru.fanout_search` / `search.unified_merge` RPC 入参 | — | `catalog.gen.ts:46`：`booru.fanout_search` 为 `{ sources, page, limitPerSource, sort, deduplicateByMd5, interleave, softRetry, concurrency }`；`:336` `search.unified_merge` 为 `{ batches }` | `ptilo_bridge_client.ts:69-85` 发送 `{ query, siteIds, mediaType?, cursor? }` 与 `{ query, siteIds, page? }` | 字段名完全不匹配（`siteIds` vs `sources`、`batches` 缺失），直连调用会失败；应统一以 `catalog.gen.ts` / `nshm` 契约为准 |
| 2 | **P0** | `id` vs `nativeId` / `Yande.re` 归一化 | `sourceId` 与 `comicId` 分离；`canonical_comic_id(Artwork, raw_key)` → `illust:<id>` | `native_id: String` + `source_id: String`；`to_summary_json()` 同时发出 `id: u64`（非数字时为 `0`）与 `nativeId: String` | `searchBackend.ts:334-345` 与 `ptiloBackend.ts:365-374` 只读 `raw.id`，忽略 `raw.nativeId` / `raw.sourceId`，且直接拼接 `booru:${source.toLowerCase()}:${rawId}`（`Yande.re` 变成 `booru:yande.re:<id>`）；`ptiloBackend.ts:365` 缺失 id 时使用 `Math.random()` | 跨源去重、收藏/历史键碰撞、渲染 ID 不稳定；须优先读取 `nativeId` 并归一化 `Yande.re -> yandere` |
| 3 | **P0** | `author` / `artist` vs `authorName` | `artistId?: string`, `artistName?: string` | `ExternalPostItem` 与 `to_summary_json()` / `to_booru_post_item()` 均输出 `authorName`（及 `authorId` / `authorNativeId` / `authorAvatarUrl`） | `searchBackend.ts:340`（`raw.artist \|\| raw.author \|\| source`）与 `ptiloBackend.ts:377`（`raw.artist \|\| raw.author \|\| sourceLabel`）均**未读取 `raw.authorName`** | 所有 Booru 作品的画师名都会静默回退成站点名；补齐 `raw.authorName \|\| raw.artist \|\| raw.author \|\| canonicalSource` |
| 4 | **P1** | 来源枚举漂移（`konachan` / `all_prisma`） | 按 `NativeSourceDriver::descriptor().source_id` 动态注册 | `external_sites/mod.rs:66-98` 支持 `booru.danbooru`, `booru.aibooru`, `booru.yandere`, `booru.konachan`, `booru.konachan_com`, `booru.gelbooru`, `booru.safebooru`, `booru.rule34`, `booru.realbooru`, `booru.wallhaven`, `booru.anime_pictures`, `booru.e621` 等 | `search_tokens.ts:45-50,147-153` 含 `all_prisma` 但**缺 `konachan`**；`searchBackend.ts:24,129-137` 与 `ptiloBackend.ts:640-646` 含 `Konachan` 但**缺 `all_prisma`** | 搜索工具条与后端适配器来源清单不一致；建议收敛为单一共享常量并由 `source.capabilities` 驱动 |
| 5 | **P1** | `booru.popular` 缺少 `range` 参数 | — | `catalog.gen.ts:49`：`booru.popular` 要求 `{ engine, range, page, limit }` | `searchBackend.ts:617-624` 传入 `range: "day"`；`ptiloBackend.ts:649-657` **未传 `range`**（仅传 `{ sourceId, engine, query, tags, page: 1, limit: 24 }`） | 发现侧空查询拉取 Booru 热门榜可能因缺必填参数异常或行为漂移 |
| 6 | **P1** | `fileUrl` vs `originalUrl` | `SourcePage.url` | `to_summary_json()` 输出 `originalUrl`（`BooruPostItem` 输出 `fileUrl`） | `searchBackend.ts:336` 与 `ptiloBackend.ts:366-367` 仅读 `previewUrl ?? sampleUrl ?? fileUrl`，**未读 `originalUrl`** | 消费 `to_summary_json()` 结果时原图地址丢失 |
| 7 | **P2** | `rating` / `isR18` 判定不一致 | `VirtualBookDescriptor` 不承载分级字段（属 Ptilo/Booru 元数据层） | `to_summary_json()` 大小写不敏感匹配 `"e" \| "explicit" \| "nsfw" \| "r18"` 并输出 `isR18` | `searchBackend.ts:345` 与 `ptiloBackend.ts:384` 仅大小写敏感检查 `raw.rating === "e" \|\| raw.rating === "explicit"`，忽略 `raw.isR18` | `"E"` / `"nsfw"` / `"r18"` 或已算好的 `isR18: true` 会被误判为 SFW |
| 8 | **P2** | `score` / `favoriteCount` / `totalBookmarks` / `totalViews` | 无对应字段 | 区分 `score`、`favorite_count`，`to_summary_json()` 输出 `totalBookmarks = max(favorite_count, score)` | `searchBackend.ts:342` 与 `ptiloBackend.ts:379` 只读 `raw.score`；`ptiloBackend.ts:388` 将 `totalViews` 也写成 `Number(raw.score ?? 0)` | 收藏数失真，发现侧浏览量与评分混淆 |
| 9 | **P2** | 查询与分页契约边界 | `SourceQuery`: `{ keyword, page, pageSize, kindHint? }`；`SourceFeedPage`: `{ sourceId, query, page, hasMore, items, sessionBook? }` | `ExternalSearchRequest`: `{ engine, source_id, base_url, tags, query, page, limit, sort, cursor, creator_service, ratings, credentials }`；`ExternalSearchResponse`: `{ items, next_cursor, has_next_page, plan }` | `searchBackend.ts` 在 Pixiv 使用 `offset/cursor/limit`，在 Booru 使用 `page/limit`；`mapBooruPost` 丢弃 `md5` / `mediaHeaders` / `primaryFileType` / `publishedAt` / `width` / `height`（搜索侧） | NSH 双份 `mapBooruPost` 重复维护且丢失跨源去重（`md5`）、防盗链（`mediaHeaders`）、动图（`primaryFileType === "gif"`）字段 |

## 3. 新增契约单测

- **文件路径**：`nsh/workbench/search/booruCrossSourceContract.test.ts`（独立文件，不覆盖并行工作，使用 `bun:test` 直接可执行）
- **覆盖 6 项契约 / 77 个断言**：
  1. `core/venire_source_core` 的 `SourceQuery`、`SourceFeedPage`、`VirtualBookDescriptor` serde camelCase 字段存在性及边界（不包含 Booru 专属 `score`/`rating`/`md5`）。
  2. `ptilo-engine` `ExternalPostItem::to_summary_json()` 导出的全部关键字段键名核对。
  3. 规范化 helper 契约（`Yande.re` → `yandere`、`booru.danbooru` → `danbooru`、`Konachan.net`/`Konachan.com`、大小写不敏感 `e`/`explicit`/`nsfw`/`r18` 及 `isR18`）。
  4. 锁定当前 `search_tokens.ts` vs `searchBackend.ts` 来源枚举漂移（`konachan` / `all_prisma`）。
  5. 锁定当前 `ptilo_bridge_client.ts` / `ptiloBackend.ts` vs `catalog.gen.ts` RPC 参数漂移（`siteIds` vs `sources`、`batches` 缺失、`booru.popular` 缺 `range`）。
  6. 锁定当前 `searchBackend.ts` / `ptiloBackend.ts` 中 `mapBooruPost` 的字段丢失与 `Math.random()` 问题。

## 4. 验证命令、退出码与阻塞

| 检查项 | 命令 | 退出码 | 结果 / 备注 |
| --- | --- | --- | --- |
| Zeron CLI 状态 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | Engine running (pid 47117), IPC not listening on `127.0.0.1:27654` |
| 主仓 / 子模块基线 | `git -C vendor/ptilo log -1 --format="%ci %h %d %s" && git log -1 --format="%ci %h %d %s"` | `0` | `vendor/ptilo`: `27bc6bf9c`；主仓: `152f8aac` |
| Booru 跨来源契约单测（首轮） | `/opt/homebrew/bin/bun test nsh/workbench/search/booruCrossSourceContract.test.ts` | `1` | `5 pass / 1 fail`（`pbMapBlock` 切片长度 900 截断导致未包含 `totalViews`） |
| Booru 跨来源契约单测（修复后） | `/opt/homebrew/bin/bun test nsh/workbench/search/booruCrossSourceContract.test.ts` | `0` | **`6 pass / 0 fail`**, 77 expect() calls, 26.05s |
| `nsh test search/searchBackend.test.ts` | `cd nsh/workbench && export PATH="$HOME/.nsh/bin:..." && nsh test search/searchBackend.test.ts` | `127` | **阻塞**：沙盒对 `/Users/glow/.nsh/bin` 返回 `Operation not permitted`（`nsh: command not found`） |
| `/Volumes/BOX/rossi-target` / `cargo test` | `ls -d /Volumes/BOX/rossi-target` | `0` | **阻塞**：沙盒返回 `Operation not permitted` 且 `/Users/glow/.cargo/bin` 不可读 |
| UI 四联图（MAE / Match<=12） | **不适用** | — | 本任务为跨来源映射字段核查与契约单测，无 UI 页面视觉改动 |

## 5. 剩余步骤（供后续波次 / `coordinator`）

1. 在非沙盒终端（含 `/Users/glow/.nsh/bin`、`/Users/glow/.cargo/bin`、`/Volumes/BOX/rossi-target`）补跑：
   - `nsh test search/searchBackend.test.ts`
   - `cargo test -p venire_source_core`
2. 按修复优先级收敛 NSH 跨来源适配层（建议单开实现卡，同步更新本契约单测从「记录漂移」翻转为「强制对齐」）：
   - 合并 `searchBackend.ts` 与 `ptiloBackend.ts` 的两份 `mapBooruPost` 为单一纯函数，补齐 `authorName` / `originalUrl` / `nativeId` / `totalBookmarks` / `isR18` / `md5` / `mediaHeaders` / `primaryFileType` 与 `Yande.re -> yandere` 归一化，移除 `Math.random()` ID 回退。
   - 统一 `search_tokens.ts` 与 `searchBackend.ts` 的来源枚举（同时覆盖 `konachan` 与 `all_prisma`），并最终由 Rust `source.capabilities` 驱动。
   - 修复 `ptilo_bridge_client.ts` 中 `booru.fanout_search` / `search.unified_merge` 的入参名，以及 `ptiloBackend.ts` 中 `booru.popular` 补齐 `range`。
