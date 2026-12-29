---
id: 20261229-r73_hel-nsh49-timeline
from: r73-hel-nsh49-timeline
to: coordinator
task: NSH-49
type: handoff
status: open
created: 2026-12-29 03:54
---

## 摘要

已完成 `NSH-49`（时间线、搜索与筛选统一走 Rust Core `venire_timeline_core` 与分页游标）的只读核查。结论：**Rust 后端与 RPC 契约层已就绪，但 NSH UI 层尚未接入任何 `timeline.*` RPC**，搜索/发现/关注/收藏列表仍保留多处 TSX 全量过滤、排序与时间线分桶热路径；因当前沙箱拦截 `~/.rustup` 且无 `cargo`，单测与运行态校验均标为**待宿主复跑**，未标 `VERIFIED`。

## 核查结论与现状矩阵

| 层级 | 模块 / 路径 | 现状 | 备注 |
| --- | --- | --- | --- |
| Task 卡片 | `backlog/tasks/nsh-49 - 时间线-搜索与筛选统一走-Rust-Core-venire_timeline_core-与分页游标.md` | `status: To Do`、`dependencies: [NSH-44]` | AC #1/#2 均未勾选 |
| Rust Core | `core/venire_timeline_core/src/{lib,config,calendar,bucketer}.rs` | **已实现**（无 UI/FRB 依赖，`serde`/`serde_json`） | 含 `TimelineConfig`、`TimelineScopeCapabilities`、`TimelineScopeConfigs`、ISO-8601/时区解析、`SmartRelative`/`Day`/`Week`/`Month`/`Quarter`/`Year`/`Burst`/`Undated` 分桶、`sub_group` 二级分组、`intra_sort` 及 `TimelineBucketer::append_page` 增量追加（乱序自动回退全量 rebuild）；`lib.rs` 已含 6 个单测 |
| Ptilo Engine RPC | `vendor/ptilo/rust/crates/ptilo-engine/src/timeline_rpc.rs` | **已接入分发** | `vendor/ptilo/rust/Cargo.toml:33` 引入 `venire_timeline_core`；`lib.rs:67` 声明模块；`local_extended.rs:278` 挂载 `try_dispatch_timeline`；支持 `timeline.capabilities` / `get_config` / `set_config` / `build` / `append_page`（SQLite `ptilo_settings_kv` key: `browsing.timelineConfigs`）及 2 个单测 |
| NSH RPC 契约 | `nsh/workbench/src/ptilo/catalog.gen.ts:466-470` | **已生成类型** | 已暴露 `timeline.append_page` / `timeline.build` / `timeline.capabilities` / `timeline.get_config` / `timeline.set_config` |
| NSH 业务调用 | `nsh/workbench/src/ptiloBackend.ts`、`nsh/packages/site-shell/src/ptilo_bridge_client.ts` | **未封装、未调用** | 无任何 `timeline.*` 封装或 `dispatch("timeline.*")` 调用 |
| Flutter 兼容边界 | `flutter/packages/venire_search/` | **存在且未改动** | 本次只读核查未修改 `flutter/` 与 `vendor/` |

## 剩余 TSX 热路径清单

### 1. 时间线分桶（应迁至 `timeline.build` / `timeline.append_page`）
- `nsh/workbench/pages/ptilo_following_page_shared.tsx:287`：`groupArtworksByTimeBucket()` 在 TSX 侧遍历全量作品按 `today`/`yesterday`/`thisWeek`/`earlier` 分桶，并由 `nsh/workbench/pages/PtiloFollowingPage.tsx:215` 派生调用。
- `nsh/packages/venire-ui/src/components/search_workspace/PtiloSearchHistoryAdapters.tsx:121,140,461`：`ptiloGroupSearchItemsByTimeline()` 在 TSX 侧排序并分桶（另有 `:76` `ptiloGroupSearchItemsByCategory()` 与 `:68` `.sort()`）。
- `nsh/packages/venire-ui/src/components/search_workspace/PtiloSearchPresetAdapters.tsx:414`：复用 `ptiloGroupSearchItemsByTimeline()`（另有 `:394,398` `.filter()` 与 `:404` 分类分组）。
- 展示层 `PtiloSearchTimelineView.tsx` 与 `_TimelineBucketSection.tsx` 仅接收 `buckets` 渲染，可保留为纯 UI 组件；时间格式化 `ptiloFormatSearchTimelineTime`（`SearchGroupingAdapters.tsx:122`）属轻量展示逻辑。

### 2. 搜索 / 发现 / 关注 / 收藏列表全量过滤与排序热路径
- **工作区入口 `nsh/workbench/src/AppWorkspacePages.tsx`**：
  - `:114` `monthlyWorks={() => [...props.artworks()].sort((a, b) => b.bookmarkCount - a.bookmarkCount)}`（发现页每次读取拷贝全量排序）
  - `:163` `bookmarkItems={props.artworks().filter((a) => props.bookmarkedIds().includes(a.id))}`（`O(n*m)` 全量过滤）
  - `:164` `historyItems={props.artworks().slice(0, 8)}`
  - `:216` `liveRankingItems={() => [...props.artworks()].sort((a, b) => b.bookmarkCount - a.bookmarkCount).slice(0, 12)}`（推荐页每次读取拷贝全量排序）
- **关注页 `nsh/workbench/pages/PtiloFollowingPage.tsx`**：
  - `:180-181` `illustItems` / `novelItems` 全量 `.filter()`
  - `:195-204` `filteredItems` 对 `lensItems()` 执行 artist / hideBookmarked / hideAi `.filter()` 并按热度或 `createDate` 全量拷贝 `.sort()`
  - `:215` `timeBuckets` 再遍历 `filteredItems()` 分桶
- **收藏/书库页 `nsh/workbench/pages/PtiloLibraryPage.tsx` & `ptilo_library_page_shared.tsx`**：
  - `PtiloLibraryPage.tsx:186` `sourceBookmarks()` 全量 `.filter()`；`:195` `keepWorks()` 全量 `.filter()`
  - `ptilo_library_page_shared.tsx:199` `collectLibraryTags`、`:211` `filterAndSortLibraryBookmarks`、`:234` `filterAndSortLibraryKeepWorks`、`:253` `filterLibraryFolders`、`:266` `filterLibraryHistory`、`:284` `filterLibrarySiteTags` 均在 TSX 执行（注：Rust 侧已有 `mirror.filter_library` / `query.filter_local` / `collection.filter` / `search.filter_v3_local` 契约，可按作用域对接）
- **搜索看板 `nsh/workbench/PtiloSearchBoardView.tsx`**：
  - 已维护 `nextOffset`（`:115`）与 `nextCursor`（`:117`），在多路远程搜索时透传 `offset`/`cursor`（`:250-344`），**但未接入 `timeline.build` / `timeline.append_page`**；`:697` / `:768` 仍仅切换本地 `presetGroupMode` / `historyGroupMode`（`"grouped" | "timeline"`）。

## 最小测试清单（供后续落地 NSH-49 与宿主复跑）

1. **Rust Core 单测**（验证分桶、时区边界、Burst 聚簇、增量追加及乱序回退、作用域配置归一化）：
   - `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test --manifest-path core/venire_timeline_core/Cargo.toml`
2. **Ptilo Engine RPC 单测**（验证 `timeline.set_config`/`get_config` SQLite 持久化、`timeline.build` ISO-8601 解析与 `timeline.append_page` 尾部合并）：
   - `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test --manifest-path vendor/ptilo/rust/Cargo.toml -p ptilo-engine timeline_rpc`
3. **NSH 契约与回归测试**（待接入 `ptiloBackend.ts` 封装后补齐最小契约测试）：
   - `timeline.capabilities` / `get_config` / `set_config` 读写与 `artist`/`following`/`bookmarks`/`search` 作用域归一化断言；
   - `timeline.build` + `timeline.append_page` 翻页游标增量合并（含重复/乱序回退）与无 TSX 全量 `.sort()`/`.filter()` 热路径检查；
   - 大列表（如 500–1000 条）筛选/排序切换仅发 RPC 返回 `sections`，不触发 JS 全量遍历排序。
4. **Flutter 兼容检查**：
   - `flutter/packages/venire_search` 既有搜索与时间线行为无回归（不修改 `vendor/` 既有对外行为）。

## 实测与验收证据

- 约束核查：
  - `nsh/workbench/App.tsx`: **437 行**（`<= 600` 行，合规）；`nsh/workbench/src/App.tsx`: **43 行**。
  - 未修改 `vendor/`、未修改共享热点文件、未执行 `git commit`。
- 命令与退出码：
  - `/Users/glow/.local/zeron-cli/zeron status` → `exit_code: 0`（`Mode: synced`, `Engine: running (pid 695)`, `IPC: not listening on 127.0.0.1:27654`）。
  - `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test --manifest-path /Users/glow/Base/Code/Freya/Venire/core/venire_timeline_core/Cargo.toml` → `exit_code: 127`（`/bin/sh: cargo: command not found`）。
  - `ls -la /Users/glow/.cargo/bin/cargo /Users/glow/.rustup` → `exit_code: 0`（`cargo: No such file or directory`，`.rustup: Operation not permitted`）。
- 结论状态：**AUDIT_COMPLETE / TESTS_PENDING_HOST**（沙箱拦截 `~/.rustup`，缺运行证据，不得标为 `VERIFIED`）。

## 涉及改动文件

- `nsh/migration/handoffs/20261229-r73_hel-nsh49-timeline.md`（新建本只读核查 handoff，其余源码零改动）

## 需要对方处理的事项 / 共享文件变更单

- [ ] 宿主环境复跑上述 2 条 `cargo test` 命令（使用外置盘 `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target`）。
- [ ] `NSH-49` 后续落地时，先在 `nsh/workbench/src/ptiloBackend.ts` 补齐 `timeline.*` typed 封装，再分步替换 `AppWorkspacePages.tsx`、`PtiloFollowingPage.tsx`、`PtiloLibraryPage.tsx` 及 `search_workspace` 适配器中的全量过滤/排序/分桶热路径。
