# Handoff: NSH-49 只读盘点与独立交接（venire_timeline_core + 查询解析与分页游标）

- **任务标记**: `[V29-R238H-HEL-NSH-49]`
- **任务卡**: `NSH-49` — `时间线、搜索与筛选统一走 Rust Core（venire_timeline_core + 查询解析与分页游标）`
- **卡状态（盘点时）**: `To Do`（priority: `medium`，dependencies: `NSH-44`，labels: `rust-first`, `timeline`, `search`, `flutter-compat`, `p2`）
- **角色 / 交接**: `Hel`（只读盘点） → `Neon`（实施与真机/宿主验证）
- **时间**: `2026-12-31T10:15:00+09:00`
- **验证状态**: **NOT VERIFIED**（本轮沙箱阻断 `cargo` / `nsh test` / Zeron IPC，未产出新测试绿灯与四联图截图）
- **改动范围**: 仅新增本独立 handoff 文件；**未修改**任何源码或共享热点文件（`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`nsh/workbench/App.tsx`）。

---

## 1. 盘点核心结论：已有大量 `2026-12-31` 落地代码，无需从零重造

当前仓库中 **Rust Core、`nshm` Facade 与 TS 薄适配器均已存在**（注意早期 `20261229-r82_hel-nsh49-slice1.md` 交接时尚无 `ptiloTimelineClient.ts`）：

| 层级 | 文件路径 | 当前状态 |
| --- | --- | --- |
| Rust Core | `core/venire_timeline_core/` (`edition = "2024"`, 仅 `serde` + `serde_json`，无 Flutter/FRB/UniFFI/UI 依赖) | 已实现 `config.rs`、`calendar.rs`、`bucketer.rs`、`query.rs`、`lib.rs` |
| `nshm` Facade | `nsh/workbench/ext/venire-ptilo-native/src/timeline_facade.rs` | 已暴露 `#[module] pub struct PtiloTimelineFacade`（无独立 `venire-timeline-nshm` crate） |
| TS 适配器 | `nsh/workbench/src/ptiloTimelineClient.ts` | 已接入 `PtiloTimelineFacade`（兼容 camelCase/snake_case）；**仍保留 JS fallback** |
| 页面接入 | `nsh/workbench/pages/ptilo_following_page_shared.tsx`、`ptilo_following_page_views.tsx` | 已调用 `evaluateTimelineQuery`、`buildTimelineSections` |
| 搜索接入 | `nsh/workbench/search/searchBackend.ts` | 已调用 `evaluateTimelineQuery`、`advanceTimelineCursor`、`createInitialTimelineCursor`；智能路由经 `searchBackendHelpers.ts` 调 `PtiloSearchFacade.parseSmartRoute` |
| 探针/桥接测试 | `nsh/workbench/Nsh49TimelineCoreProbe.tsx`、`Nsh49TimelineCoreBridge.test.tsx` | 已存在（本轮因沙箱缺 `cargo` 未能复跑通过） |

---

## 2. Flutter 原版 vs Rust Core vs NSH TS 残留差异

### 2.1 Flutter 原版边界（维持兼容，不改动）
- `flutter/packages/venire_design_system/lib/src/ui/timeline/venire_timeline_config.dart`：
  - 定义 `VenireTimelineAxis`、`VenireTimelineOrder`、`VenireTimelineGranularity`、`VenireTimelineSubGroup`、`VenireTimelineIntraSort`、`VenireTimelineSubGroupLayout`、`VenireTimelinePreset`。
  - 5 个作用域能力预设：`following`、`artistProfile`、`bookmarks`、`search`、`ranking`。
  - `burstGapHours` 默认 `12`，钳位 `1..=720`。
  - `VenireTimelineLabels` 仅负责 UI 侧本地化标题与模板，不含分桶/排序逻辑。
- `flutter/packages/venire_design_system/lib/src/ui/timeline/venire_sliver_timeline.dart`：
  - 纯展示层 `VenireSliverTimeline<T>`，仅持有临时 UI 展开/折叠集合（`_collapsedSections`、`_expandedSubGroups`）、pinned `SliverPersistentHeader` 与 `isChronologicalSource == false` 提示条。
- `flutter/packages/venire_search/`（共 6 个 Dart 文件：`lib/venire_search.dart`、`lib/src/venire_search_host.dart`、`lib/src/scaffold/{scaffold,scaffold_search,scaffold_actions}.dart`、`test/venire_search_test.dart`）：
  - 必须维持 API 兼容，不在 NSH-49 改动范围内。

### 2.2 NSH TS 侧残留逻辑与漂移点（供 Neon 收口）
1. **`nsh/workbench/src/ptiloTimelineClient.ts` JS fallback 漂移**：
   - 仍保留 `fallbackEvaluateQuery`、`fallbackMergePage`、`fallbackAdvanceCursor`（供 `--target test-driver` VM / mock shim 使用）。
   - `fallbackEvaluateQuery` 返回 `sections: []`，且 `buildTimelineSections` 在无原生模块时返回 `[]`、`appendTimelinePageSections` 返回 `existingSections`。在宿主真机应走 Rust，不应依赖 TS fallback 维持分桶正确性。
2. **`nsh/workbench/pages/ptilo_following_page_shared.tsx`**：
   - `groupArtworksByTimeBucket`（lines 296–365）在 `sections.length === 0` 时保留了一段基于 `Date.parse` 的 TS 兜底分桶逻辑（`today` / `yesterday` / `thisWeek` / `earlier`），且锚点固定用 UTC `T12:00:00Z` + `tz_offset_seconds = 0`。需确认与本地时区对齐策略。
   - `extractFollowingActiveArtists` 与 `filterAndSortFollowingItems`、`groupFollowingByArtist` 每次调用都重新 `items.map(mapLiveArtworkToTimelineQueryItem)` 并跨桥 JSON 序列化整批列表。
3. **`nsh/workbench/search/searchBackend.ts`**：
   - `executeWorksSearch`（Pixiv / Booru）在拿到 `rawItems` / `rawPosts` 后将结果映射到 `TimelineQueryItem[]` 并调 `evaluateTimelineQuery` + `advanceTimelineCursor`。
   - **未下沉至 `venire_timeline_core` 的逻辑**：
     - `executeArtistsSearch`（lines 456–494）与 `executeNovelsSearch`（lines 496–556）仍直接用 `const hasMore = Boolean(nextCursor) || raw.length >= limit;` 手算分页游标。
     - `executeLocalRankingSearch`（lines 558–596）直接用 `offset + rawItems.length < totalCount` 手算分页，未走 `TimelinePaginationCursor`。
     - `applyUsersTier`（`searchBackendHelpers.ts:138–143`）、`parseMinBookmarks`（`:145–148`）、`normalizeCursor`（`:150–154`）、`buildBooruSearchParams` 中的 `tags = rawQuery.split(/\s+/)` 仍在 TS 侧。
     - `searchBackendHelpers.ts` 内的 `createSearchRequestGuard` / `runLatestSearchTask`（单调序列号防乱序覆盖）目前在 TS 侧维护，而 `TimelinePaginationCursor.generation` 已存在于 Rust Core。
4. **`core/venire_timeline_core/src/query.rs`**：
   - `query_text` 当前仅为简单子串匹配（`title` / `artist_label` / `tags`），尚未承接 `users入り`、排除词、精确/模糊模式或 `tag:` 语法解析。

---

## 3. 应完整下沉至 `venire_timeline_core` 的状态机与不变量

### 3.1 分页与请求代际状态机（`TimelinePaginationCursor`）
- **状态维度**：`source_kind`（`"pixiv"` / `"booru"` / `"local_ranking"` 等）、`offset: Option<u64>`、`page: Option<u32>`、`opaque_cursor: Option<String>`、`has_more: bool`、`loaded_count: u64`、`generation: u64`。
- **不变量**：
  1. `initial(source_kind)`：booru 系使用 `page = Some(1), offset = None`；Pixiv / offset 系使用 `offset = Some(0), page = None`。
  2. `reset()`：切换关键词、排序、筛选条件或数据源时，`generation = generation.saturating_add(1)`，同时重置游标与 `loaded_count = 0`。
  3. **过期响应丢弃不变量**：仅当响应携带的 `response_generation == current.generation` 时才允许 `merge_page`；过期响应或过期错误必须静默丢弃（与 TS `SearchRequestGuard` 语义对齐）。
  4. **统一 `has_more` 判定**：作品（Pixiv / Booru）、画师、小说、本地榜统一走 `TimelinePaginationCursor::advance`，禁止在 TS 侧手写 `raw.length >= limit` 或 `offset + len < totalCount`。
  5. **去重计数语义**：`merge_page` 必须按 `id` 对 `existing_items + new_items` 去重，分别输出 `added_ids` 与 `duplicate_count`；`incoming_count == 0` 时以 `added_ids.len()` 补全，`raw_count == None` 时以 `Some(new_items.len())` 补全。

### 3.2 过滤、排序与分桶不变量
1. **作用域能力钳位（`TimelineScopeCapabilities::normalize_for`）**：
   - `following` / `artist` / `bookmarks|library|watchLater` / `search` / `ranking`（未知回退 `search`）。
   - `sub_group == None` 时强制重置 `sub_group_layout = InheritFeed` 且 `collapse_after = None`。
   - `burst_gap_hours` 强制钳位 `1..=720`。
2. **`active_artists` 计算时机不变量**：
   - 必须在 `media_lens` 过滤后、**单画师过滤（`artist_key`）之前**计算，确保选中单个画师后画师头像栏不会塌缩为空。
3. **稳定排序与空时间戳位置**：
   - `PreserveOrder` / `Newest` / `Oldest` / `PopularityDesc` 一律带原始下标 `idx` 稳定破平。
   - `None` 时间戳在升序与降序下均排在最后，`UNDATED_BUCKET_KEY = "undated"` 桶始终排在末尾。
4. **`TimelineBucketer::append_page` 快路径边界**（已核实 `core/venire_timeline_core/src/bucketer.rs:181–278`）：
   - 先对 `new_items` 按 `existing_items` 与 `existing_sections` 中已出现的 `id` 去重。
   - 仅当 `intra_sort == PreserveOrder` && `granularity != Burst` && `is_monotonic_continuation(...)` 为真时才走尾桶合并（并同步 `merge_sub_groups`）；其余情况（乱序插入、Burst 聚簇、非 `PreserveOrder` 桶内重排）**必须**退回 `Self::build(&combined, ...)` 全量重建以保证桶序与子组一致。
5. **UI 状态边界**：
   - 折叠/展开集合（`_collapsedSections`、`_expandedSubGroups`）与视觉过渡动画留在 TSX / Flutter Widget 临时 UI 状态中，**不下沉**至 Rust Core。

---

## 4. `nshm` Facade 接口草案（基于现有 `PtiloTimelineFacade` 增量扩展）

建议**保持** `PtiloTimelineFacade` 归属 `nsh/workbench/ext/venire-ptilo-native/src/timeline_facade.rs`（避免无谓拆分新 crate 增加构建热点），统一返回 `{"ok":true,"data":...}` / `{"ok":false,"error":{"code":...,"message":...}}` 信封。

### 4.1 已存在接口（维持兼容）
- 同步：`evaluate_query(request_json)`、`merge_page(request_json)`、`advance_cursor(cursor_json, advance_json)`、`build_sections(items_json, config_json, now_ms, tz_offset_seconds)`、`append_page_sections(existing_sections_json, existing_items_json, new_items_json, config_json, now_ms, tz_offset_seconds)`、`scope_capabilities(scope)`、`normalize_config(scope, config_json)`
- 异步（转发 `ptilo-engine`）：`get_config(scope)` → `timeline.get_config`、`set_config(scope, config_json)` → `timeline.set_config`

### 4.2 建议 Neon 增量补充接口（草案）
```rust
// 1. 搜索查询语法解析（替换 TS 侧 applyUsersTier / parseMinBookmarks / tag 分词）
fn parse_search_query(raw_query: String, source_kind: String, input_mode: String) -> String;
// 返回 data: { normalizedQuery, tokens, excludedTokens, usersTier, minPopularity, exactMatch, smartRoute? }

// 2. 带代际校验的增量合并（拒绝 stale response，直接返回 stale: true）
fn merge_page_guarded(request_json: String, expected_generation: u64) -> String;
// request_json 携带 cursor / existingItems / newItems / filter / sort / config / responseGeneration
// 若 responseGeneration != expectedGeneration，返回 { ok: true, data: { stale: true, generation: expectedGeneration } }

// 3. 通用分页游标推进（供 artists / novels / local_ranking 复用，支持 total_count）
// 扩展现有 TimelineCursorAdvanceInput，新增可选字段:
//   total_count: Option<u64>
//   response_generation: Option<u64>
```

---

## 5. 执行记录、命令退出码与阻塞说明

| 检查项 | 命令 | 退出码 | 结果 / 具体报错 |
| --- | --- | --- | --- |
| Zeron 状态 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 695)`，但 `IPC: not listening on 127.0.0.1:27654` |
| Zeron 环境变量 | `env \| grep -iE '^ZERON_'` | `0` | 未设置任何 `ZERON_*` 变量 |
| Cargo 工具链探测 | `ls -la /Users/glow/.cargo/bin/cargo /Users/glow/.nsh/bin/nsh`；`which cargo rustc uv python3` | `0` | `/Users/glow/.cargo/bin/cargo: No such file or directory`；`/Users/glow/.nsh/bin/nsh: Operation not permitted`；`which` 仅返回托管 `python3` |
| Rust 单测（先期尝试） | `cargo test --manifest-path core/venire_timeline_core/Cargo.toml`（显式 `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`） | `127` | `/bin/sh: cargo: command not found` |
| NSH 桥接测试（先期尝试） | `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh49TimelineCoreBridge.test.tsx` | `1` | `error run cargo metadata: No such file or directory (os error 2)` |
| 截图与四联图 | `compare_parity.py` | 未执行 | 受上述沙箱阻断，无新 Flutter/NSH 原图与四联图产出（无 MAE / Match(<=12)） |

> 注：受限于当前沙箱隔离（`~/.cargo/bin/cargo` 不可见、`~/.nsh/bin/nsh` 报 `Operation not permitted`、Zeron IPC 未监听 `127.0.0.1:27654`），本轮**无法**在当前容器内完成真机测试、截图采集与四联图对比，因此严格标记为 **NOT VERIFIED**。

---

## 6. Neon 落地与宿主验证清单（建议步骤）

1. 在宿主终端（非沙箱，具备 `cargo` / `nsh`）跑通基线测试：
   ```bash
   CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
     cargo test --manifest-path core/venire_timeline_core/Cargo.toml
   /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test \
     --target macos --offline Nsh49TimelineCoreBridge.test.tsx
   ```
2. 按 §4.2 补齐 `parse_search_query`、`merge_page_guarded` 以及 `TimelineCursorAdvanceInput.total_count`。
3. 将 `searchBackend.ts` 的 `executeArtistsSearch`、`executeNovelsSearch`、`executeLocalRankingSearch` 统一接入 `advanceTimelineCursor`；清理 `ptilo_following_page_shared.tsx` 的 UTC 硬编码与 TS 兜底分桶；明确 `ptiloTimelineClient.ts` JS fallback 仅限 `--target test-driver` VM 测试使用。
4. 采集同尺寸/同主题/同状态/同时间的 Flutter 与 NSH 截图（桌面 + 移动），用 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py <flutter_png> <nsh_png> <out_png> <title>` 生成四联图并记录 MAE 与 `Match(<=12)`，确认全部通过后再标记 `VERIFIED`。
