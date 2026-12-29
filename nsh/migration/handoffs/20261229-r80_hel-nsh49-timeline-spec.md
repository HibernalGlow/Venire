---
id: 20261229-r80_hel-nsh49-timeline-spec
from: r80-hel-nsh49-timeline-spec
to: coordinator
task: NSH-49
type: handoff
status: open
created: 2026-12-29 07:10
supersedes_context: 20261229-r73_hel-nsh49-timeline.md
---

## 摘要

承接 `20261229-r73_hel-nsh49-timeline.md` 与 `backlog/tasks/nsh-49 - 时间线-搜索与筛选统一走-Rust-Core-venire_timeline_core-与分页游标.md`，完成 `venire_timeline_core` 分页游标（`append_page` / `nextOffset` / `nextPage` / `nextCursor`）与筛选/排序契约在 `nsh/` 中的逐行对齐缺口核查，并产出可直接交由 `Helium` 落地与回归的最小可执行单测与薄适配器清单。本次零源码改动、未执行 `git commit`。

## 一、`venire_timeline_core` 与 `nsh/` 分页游标与筛选对齐缺口矩阵

### 1. RPC 契约与适配器缺口（Core ↔ Engine ↔ NSH）

| 维度 | Rust Core / `ptilo-engine` 现状 | `nsh/` 现状 | 对齐缺口 |
| --- | --- | --- | --- |
| Typed RPC 封装 | `timeline_rpc.rs:14-141` 已分发 `timeline.capabilities` / `get_config` / `set_config` / `build` / `append_page`；持久化键 `browsing.timelineConfigs` | `nsh/workbench/src/ptilo/catalog.gen.ts:466-470` 已声明类型；`ptiloBackend.ts` 无任何 `timeline.*` 封装 | 缺 `nsh/workbench/src/ptiloTimelineClient.ts`（或 `ptiloBackend.ts` 导出薄封装）统一 `dispatchRpc` 与响应解码 |
| `TimelineItemInput` 映射 | `bucketer.rs:17-43` 支持 `id`、`publishedAtMs`、`bookmarkedAtMs`、`ingestedAtMs`、`artistKey`/`Label`/`AvatarUrl`、`sourceKey`/`Label`、`mediaKindKey`/`Label`、`seriesKey`/`Label`、`popularity`；`timeline_rpc.rs:169-189` 兼容 `createDate` / `publishedAt` ISO-8601 | `LivePtiloArtwork`（`ptiloBackend.ts:13-28`）含 `createDate`、`authorId`、`artistName`、`bookmarkCount`、`sourceLabel`，缺 `bookmarkedAtMs`/`ingestedAtMs` | 适配器需把 `LivePtiloArtwork` 规范化为 `TimelineItemInput`；Booru 作品（`mapBooruPost`）`createDate` 为 `""`，必然落入 `UNDATED_BUCKET_KEY` (`"undated"`)，UI 需明确渲染未标记时间桶 |
| 分页游标模型 | `bucketer.rs:190-256` `append_page(existingSections, existingItems, newItems, config, nowMs, tzOffsetSeconds)` 按尾部单调性做快速合并，乱序或 `intraSort != PreserveOrder` 或 `granularity == Burst` 时自动回退全量 `build` | `searchBackend.ts:249-457` 已分别维护 Pixiv `nextOffset` + `nextCursor`、Booru `nextPage`、`local_ranking.list` `nextOffset`；`PtiloSearchBoardView.tsx:115-118` 仅维护扁平结果数组 `workResults` | **缺游标→时间线桥接**：翻页 `append = true` 时未将新页送入 `timeline.append_page`，且 `searchBackend.ts` 未保存与 `existingSections` 对应的 `existingItems`（`TimelineItemInput[]`）快照 |
| 作用域能力归一化 | `config.rs:79-145` 定义 `following` / `artist` / `bookmarks`（含 `library`/`watchLater`）/ `search` / `ranking` 的 `allowedAxes`、`allowedSubGroups`、`defaultPreset` | `PtiloFollowingPage.tsx`、`PtiloLibraryPage.tsx`、`PtiloSearchBoardView.tsx` 均未读取 `timeline.capabilities` / `timeline.get_config` | `artist` 禁用 `subGroup: "artist"` 与 `collapseAfter`；`search`/`ranking` 默认 `TimelinePreset::Off`，NSH 若直接发硬编码参数会与 Rust 归一化结果分叉 |
| 筛选与本地排序热路径 | `catalog.gen.ts` 已暴露 `search.filter_v3_local`、`mirror.filter_library`、`query.filter_local`、`collection.filter`；`searchBackendHelpers.ts:302-328` **已封装 `filterWorksLocalV3`** | `searchBackend.ts:310-313, 355-358` 仍用 JS `.filter()` 做 `minBookmarks` 筛选；`AppWorkspacePages.tsx:114,163,216` 全量拷贝排序/过滤；`PtiloFollowingPage.tsx:180-215` 全量过滤/排序/调用 `groupArtworksByTimeBucket`；`ptilo_library_page_shared.tsx:199-292` 全量本地过滤排序；`PtiloSearchHistoryAdapters.tsx:121,140` 本地时间线分桶 | `filterWorksLocalV3` 已就绪但搜索主路径未接入；各页面仍以 TSX 遍历替代 Rust 分桶/筛选 |

### 2. 分页游标边界风险（需单测锁定）

1. **三路游标混用**：Pixiv 搜索/画师/小说走 `offset + cursor`，Booru 走 `page`（无 `cursor`），本地排行走 `offset + totalCount`；适配器必须按 `sourceMethod` 隔离分页状态，避免切换图源或 `append` 时复用旧游标。
2. **乱序与热度重排回退**：`bucketer.rs:205-221` 规定仅当 `intraSort === "preserveOrder"` 且 `granularity !== "burst"` 且新页时间戳单调不回溯时走增量 `append_page`；若翻页时选了 `popularityDesc` 或 Booru 返回乱序时间戳，调用方必须完整传入 `existingItems`（不得传空数组 `[]`），否则回退 rebuild 会丢失前序页。
3. **跨日时区偏移**：`bucketer.rs:479` 与 `timeline_rpc.rs:88-93` 接收 `tzOffsetSeconds`（默认 `0`）；而 `ptilo_following_page_shared.tsx:297` 用 `Date.parse(anchor)`、`PtiloSearchHistoryAdapters.tsx:129` 用本地 `new Date()`。NSH 必须显式传入 `-new Date().getTimezoneOffset() * 60`（并在测试中固定 `nowMs` 与 `tzOffsetSeconds`）。
4. **重复项去重**：`TimelineBucketer::append_page` **不按 `id` 去重**（直接 `tail.item_ids.extend(...)`）；游标重叠翻页时，必须在适配器合并 `newItems` 前做 `id` 去重。

## 二、最小可执行 Helium 适配器清单

后续进入实现波次时，严格按以下最小文件集合推进（**不改 `App.tsx`、不改 `vendor/`、不碰共享热点 `theme.json`/`venire-ui/src/index.ts`/`ledger/`**）：

1. **新增薄适配器** `nsh/workbench/src/ptiloTimelineClient.ts`（建议 `<= 260` 行）：
   - 导出类型：`TimelineAxis`、`TimelineOrder`、`TimelineGranularity`、`TimelineSubGroup`、`TimelineIntraSort`、`TimelinePreset`、`TimelineConfig`、`TimelineScopeCapabilities`、`TimelineItemInput`、`TimelineBucketKind`、`TimelineSubGroupBucket`、`TimelineSection`。
   - 导出 RPC 封装（复用 `dispatchRpc`）：
     - `fetchTimelineCapabilities(destination)` → `timeline.capabilities`
     - `getTimelineConfig(destination?)` → `timeline.get_config`
     - `setTimelineConfig(destination, config)` → `timeline.set_config`
     - `buildTimelineSections({ destination, items, config?, nowMs?, tzOffsetSeconds? })` → `timeline.build`
     - `appendTimelinePage({ destination, existingSections, existingItems, newItems, config?, nowMs?, tzOffsetSeconds? })` → `timeline.append_page`
   - 导出纯映射与游标辅助：
     - `toTimelineItemInput(artwork: LivePtiloArtwork): TimelineItemInput`（映射 `artistKey`/`artistLabel`/`sourceKey`/`popularity`/`createDate`）
     - `dedupeIncomingTimelineItems(existingItems, newItems)`（基于 `id` 过滤重叠游标条目，保障 `append_page` 幂等）
     - `localTzOffsetSeconds(): number`（`-new Date().getTimezoneOffset() * 60`）
2. **接入搜索分页状态**（`nsh/workbench/search/searchBackend.ts`）：
   - 最小增量：在 `executeWorksSearch` 保持现有 `nextOffset`/`nextPage`/`nextCursor` 输出不变的前提下，提供 `timelineAppend` 辅助调用路径，并在 Pixiv `minBookmarks` 过滤前优先复用既有 `filterWorksLocalV3`。
3. **接入关注页时间线**（`nsh/workbench/pages/PtiloFollowingPage.tsx` & `ptilo_following_page_shared.tsx`）：
   - 用 `buildTimelineSections` / `appendTimelinePage` 替代 `groupArtworksByTimeBucket` 热路径；保留 `ptilo_following_page_shared.tsx` 原函数导出做向后兼容过渡，直至 `NSH-49` 验收关闭。

## 三、最小可执行 Helium 单测清单

以下单测全部可独立运行，不依赖 live 网络，覆盖游标、时区、筛选归一化与乱序回退：

### A. Rust Core 与 Engine（待宿主复跑，`CARGO_TARGET_DIR=/Volumes/BOX/rossi-target`）
1. `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test --manifest-path core/venire_timeline_core/Cargo.toml`
   - 已有 6 个单测覆盖：`presets_round_trip_and_scope_normalization`、`iso8601_and_timezone_day_boundary`、`smart_relative_and_undated_buckets`、`burst_clustering_and_popularity_sort`、`incremental_append_page_merges_tail_artist_subgroup_and_handles_out_of_order`、`scope_configs_persist_and_clamp_per_destination`。
2. `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test --manifest-path vendor/ptilo/rust/Cargo.toml -p ptilo-engine timeline_rpc`
   - 已有 2 个单测覆盖：`set_and_get_config_persists_in_sqlite_and_normalizes_artist_scope`、`build_and_append_page_via_rpc_parse_iso8601_and_merge_tail`。

### B. NSH 契约与适配器单测（新增 `nsh/workbench/src/ptiloTimelineClient.test.ts`）
1. `toTimelineItemInput_maps_pixiv_and_undated_booru_fields`：断言有 `createDate` 的 Pixiv 作品与空日期 Booru 作品字段对齐（`artistKey` / `sourceKey` / `popularity`）。
2. `dedupeIncomingTimelineItems_prevents_overlap_cursor_duplicates`：断言分页游标重叠时 `newItems` 中重复 `id` 被剔除，避免 `append_page` 产生重复 `itemIds`。
3. `timeline_rpc_adapter_forwards_nowMs_and_tzOffsetSeconds`：mock `dispatchRpc`，断言 `buildTimelineSections` / `appendTimelinePage` 透传 `destination`、`config`、`nowMs`、`tzOffsetSeconds` 且 `existingItems` 非空（防乱序回退丢数据）。
4. `artist_scope_normalization_propagates_server_clamped_config`：mock `timeline.set_config` 返回 `subGroup: "none"`、`collapseAfter: null`，断言适配器原样返回服务端归一化配置而非保留前端脏值。
5. `search_cursor_isolation_across_pixiv_booru_local_ranking`：断言 `append=true` 翻页时 Pixiv 使用 `nextOffset`/`nextCursor`、Booru 使用 `nextPage`、本地排行使用 `nextOffset`，互不污染。

### C. 既有回归与红线检查
1. 行数红线：`nsh/workbench/App.tsx <= 600` 行（本轮实测 **437 行**），新增 `ptiloTimelineClient.ts <= 260` 行。
2. 零改动边界：`vendor/`、`flutter/packages/venire_search/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/` 均保持 untouched。

## 四、自主验证实测记录

- **已读规范与任务卡**：
  - `.agents/skills/flutter-to-nsh-migration/SKILL.md`（已读）
  - `AGENTS.md`（已读）
  - `nsh/migration/handoffs/20261229-r73_hel-nsh49-timeline.md`（已承接）
  - `backlog/tasks/nsh-49 - 时间线-搜索与筛选统一走-Rust-Core-venire_timeline_core-与分页游标.md`（已读）
- **命令与退出码**：
  - `/Users/glow/.local/zeron-cli/zeron status` → `exit_code: 0`（`Data dir: /Users/glow/.zeron`、`Mode: synced`、`Engine: running (pid 695)`、`IPC: not listening on 127.0.0.1:27654`）
  - `wc -l /Users/glow/Base/Code/Freya/Venire/nsh/workbench/App.tsx /Users/glow/Base/Code/Freya/Venire/nsh/workbench/src/App.tsx` → `exit_code: 0`（`437` / `43` 行，合规）
  - `ls -la /Users/glow/.nsh /Users/glow/.cargo/bin/cargo /Users/glow/.rustup` → `exit_code: 0`（stdout 确认沙箱拦截：`/Users/glow/.nsh: Operation not permitted`、`/Users/glow/.rustup: Operation not permitted`、`/Users/glow/.cargo/bin/cargo: No such file or directory`）
- **状态结论**：`SPEC_COMPLETE / TESTS_PENDING_HOST`（因沙箱拦截 `~/.nsh` 与 `~/.rustup`，Rust 单测与 NSH 运行态测试待宿主复跑，不得标 `VERIFIED`）。

## 涉及改动文件

- `nsh/migration/handoffs/20261229-r80_hel-nsh49-timeline-spec.md`（新建本规范清单；源码零改动、未执行 `git commit`）

## 需要对方处理的事项 / 共享文件变更单

- [ ] 宿主环境复跑上述 2 条 `cargo test` 命令（使用外置盘 `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target`）。
- [ ] 后续 Helium 实施任务按本清单新增 `nsh/workbench/src/ptiloTimelineClient.ts` 与 `ptiloTimelineClient.test.ts`，再分步替换 `PtiloFollowingPage.tsx`、`PtiloSearchBoardView.tsx`、`PtiloLibraryPage.tsx` 及 `AppWorkspacePages.tsx` 中的 TSX 过滤/排序/分桶热路径。
