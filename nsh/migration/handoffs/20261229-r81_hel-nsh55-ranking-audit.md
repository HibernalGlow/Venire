---
id: 20261229-r81_hel-nsh55-ranking-audit
from: v29-r81-hel-nsh55-ranking-audit
to: coordinator
task: NSH-55
type: read-only-audit
status: partial
created: 2026-12-29 07:16 PST
---

## 摘要

只读核查 `backlog/tasks/nsh-55 - 本地采集功能-Local-Ranking-完整功能与复杂设置复原.md`（`id: NSH-55`，`status: To Do`，依赖 `NSH-32`，优先级 `high`）当前在 `nsh/` 组件、`core/` 后端与 `nshm` 桥接层的真实覆盖度。全程零源码改动、零 `vendor/` 改动、零共享热点（`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`）改动、未执行 `git commit`，按指令不写 `done_queue.jsonl`。

**核心结论**：纯模型与单元测试层已高度就绪（`34/34 pass`），但 **UI 接线、Crux 领域状态机与 `~/.freya/` 端到端持久化链路仍未打通**，且当前沙箱拦截 `~/.nsh/bin/nsh`，`NSH-55` 维持 **PARTIAL / To Do**。

## 1. 约束与环境核验

- **`nsh/workbench/App.tsx` 行数红线**：实测 `437` 行（满足 `<= 600` 目标与 `<= 1000` 硬上限）。
- **Zeron CLI 连接状态**：`/Users/glow/.local/zeron-cli/zeron status`（exit `0`）
  - `Data dir: /Users/glow/.zeron` / `Mode: synced` / `Engine: running (pid 695)`
  - `IPC: not listening on 127.0.0.1:27654`（待宿主开启 IPC 后再采集实机截图）
- **`nsh` CLI 可用性**：`ls -la /Users/glow/.nsh/bin/nsh` 与 `/Users/glow/.nsh/bin/nsh --version` 均返回 `Operation not permitted`（沙箱拦截 `~/.nsh`，`nsh check --offline` 待宿主复跑）。
- **纯模型单测回归**（本次实时复跑）：
  - 命令：`/opt/homebrew/bin/node --test nsh/packages/venire-ui/src/components/local_ranking/PtiloLocalRankingSettingsModel.test.ts nsh/packages/venire-ui/src/components/local_ranking/PtiloLocalRankingAdvancedSettingsModel.test.ts nsh/packages/venire-ui/src/components/local_ranking/PtiloLocalRankingPresetCrud.test.ts`
  - 退出码：`0`
  - 结果：`tests 34 / suites 0 / pass 34 / fail 0 / skipped 0 / duration_ms 191.728625`

## 2. `nsh/` 组件与模型覆盖度盘点（共 7,942 行含 `App.tsx`）

### 2.1 `nsh/packages/venire-ui/src/components/local_ranking/`（13 文件，核心逻辑层）

| 文件 | 行数 | 覆盖内容 | 接线状态 |
|---|---:|---|---|
| `PtiloLocalRankingSettingsModel.ts` | 425 | `rawJson.collectionConfig` 13 字段默认值/归一化/钳制 + 运行控制状态机 + 退避公式 + `LOCAL_RANKING_RPC` 常量 | 已导出至 `local_ranking/index.ts`，仅被模型/配置弹窗引用 |
| `PtiloLocalRankingSettingsModel.test.ts` | 184 | 5 条单测（13 字段/边界/退避/状态机） | 全通过 |
| `PtiloLocalRankingAdvancedSettingsModel.ts` | 782 | 7 分组高级采集设置（`sourceScope`/`timeWindow`/`rankingWeights`/`dedupAndFilter`/`concurrencyThrottle`/`retryPolicy`/`resultLimits`）+ `toCollectionConfigPatch()` + `toListQueryParams()` | 已导出，未接 `local_ranking.config.set` / `local_ranking.list` |
| `PtiloLocalRankingAdvancedSettingsModel.test.ts` | 636 | 19 条单测（覆盖 7 分组与 17 项 `ADVANCED_BOUNDS`） | 全通过 |
| `PtiloLocalRankingAdvancedSettingsPanel.tsx` | 766 | 7 分组设置面板 UI（复用 `nsh-m3@0.3.3`） | **未接入任何页面或 Showcase** |
| `PtiloLocalRankingPresetCrud.ts` | 646 | 预设 CRUD + 导入/导出 JSON（`ptilo.local_ranking.presets` schema v1）+ 冲突策略 | **未接入任何页面或 `~/.freya/` SQLite** |
| `PtiloLocalRankingPresetCrud.test.ts` | 432 | 10 条单测 | 全通过 |
| `PtiloLocalRankingRunControls.tsx` | 327 | 采集运行控制条 UI | 仅 `LocalRankingShowcase.tsx` 引用 |
| `PtiloLocalRankingToolbar.tsx` | 123 | 排序/周期工具栏 UI | 仅 `LocalRankingShowcase.tsx` 引用 |
| `PtiloLocalRankingGlyph.tsx` | 179 | Canvas 矢量图标 | 内部复用 |
| `PtiloLocalRankingMotion.ts` | 76 | 动效参数 | 内部复用 |
| `PtiloLocalRankingPagination.ts` | 76 | 分页辅助 | 内部复用 |
| `index.ts` | 9 | 模块聚合导出 | 完整导出上述 9 个模块 |

### 2.2 `discover/` 与 `search_workspace/` 配套视图

| 目录/文件 | 行数 | 说明 |
|---|---:|---|
| `discover/ptilo_local_ranking_board.tsx` | 356 | 榜单主体视图 |
| `discover/ptilo_local_ranking_config_sheet.tsx` | 344 | 13 字段配置弹窗（已定义 `onPatchConfig` 回调，**当前零外部调用方**） |
| `discover/ptilo_local_ranking_run_controls.tsx` | 218 | Discover 侧运行控制包装 |
| `discover/ptilo_local_ranking_toolbar.tsx` | 142 | Discover 侧工具栏包装 |
| `discover/ptilo_ranking_and_search_views.tsx` | 231 | 排名与搜索复合视图 |
| `discover/ptilo_shaft_rank_models.ts` | 447 | Shaft Rank 数据模型 |
| `discover/ptilo_shaft_rank_view.tsx` | 198 | Shaft Rank 视图 |
| `discover/ptilo_shaft_rank_cards.tsx` | 155 | Shaft Rank 卡片 |
| `search_workspace/ptilo_local_ranking_preset_gallery.tsx` | 337 | 预设画廊 |
| `search_workspace/ptilo_local_ranking_preset_selector.tsx` | 286 | 预设选择器 |
| `search_workspace/ptilo_local_ranking_preset_strip.tsx` | 130 | 预设条 |

**接线核查（`grep` 实测）**：
- `PtiloLocalRankingAdvancedSettingsPanel`、`PtiloLocalRankingPresetCrud`、`PtiloLocalRankingConfigSheet` 在 `nsh/workbench/pages/`、`nsh/workbench/src/`、`nsh/workbench/App.tsx`、`nsh/workbench/LocalRankingShowcase.tsx` 中 **零调用方**（仅 `catalog.gen.ts` 声明了 RPC 类型，`ptilo_local_ranking_config_sheet.tsx` 自身定义组件）。
- `nsh/workbench/pages/PtiloRecommendPage.tsx` 仅在注释中提及 `ptilo_local_ranking_board.dart`。
- `nsh/workbench/LocalRankingShowcase.tsx` 仅从 `../packages/venire-ui/src/components/local_ranking` 引入组件做展示。

## 3. `core/` 后端与 `nshm` 桥接覆盖度盘点

### 3.1 真源后端：`core/ptilo_rust`（符号链接 `-> ../vendor/ptilo/rust`）

`vendor/ptilo/rust/crates/ptilo-engine/src/search_presets_and_ranking/` 下已有完整 10 个 Rust 模块：
- `collection_runs.rs`（34.6 KB）：`COLLECTION_RUNS_SQL`、`ensure_runs_schema`、`default_collection_config`、`normalize_collection_config`、`load_collection_config`、`save_collection_config`、`begin_run`、`record_page`、`set_status`、`save_checkpoint`、`backoff_ms`、`pause_for_retry`、`try_dispatch_collection_runs`
- `collection_windows.rs`（18.9 KB）：`WINDOW_PAGE_LIMIT = 50`、`KNOWN_TAIL_STOP = 5`、`DateWindow`、`Watermark`、`Checkpoint`、`Mode`、`SeenWork`、`collection_windows`、`split_most_recent_first`、`advance_discovery`
- `list_query.rs`（10.8 KB）：`SortRule`、`parse_sort_rules`、`parse_time_window`、`in_window`、`sort_by_rules`
- `preset_sources.rs`、`sync.rs`、`site_tags.rs`、`favorite_tags.rs`、`external_works.rs`、`sort.rs`、`tests.rs`

### 3.2 Venire 自有 `core/`（非 `vendor/`）

- `core/venire_bubbles_core/src/model.rs`：仅包含枚举项 `LocalRanking`（`"本地热度榜"` / `"按搜索预设持续采集与排序"`）。
- `core/venire_state_core/src/domain/`：当前仅含 `account_sync.rs`、`artist_workspace.rs`、`download.rs`、`library_guard.rs`、`novel_progress.rs`，**尚无 `local_ranking` 领域状态机模块**。
- 其余 `core/*` Rust 源码中 **零 `local_ranking` / `collection_config` / `search_presets` 实现**（完全依赖 `vendor/ptilo/rust`）。

### 3.3 NSH 桥接层（`nsh/workbench/ext/` 与 `catalog.gen.ts`）

- `nsh/workbench/src/ptilo/catalog.gen.ts`（L171-176 附近）已声明 8 个 RPC 契约：
  - `local_ranking.clear`
  - `local_ranking.collect`
  - `local_ranking.config.get`
  - `local_ranking.config.set`
  - `local_ranking.list`
  - `local_ranking.revisions.list`
  - `local_ranking.run.control`
  - `local_ranking.run.status`
- `nsh/workbench/ext/venire-ptilo-native/src/lib.rs` 仅暴露通用 `backend_status()`、`init_android_paths(...)`、`android_path_status()`、`dispatch_json_sync(method, params_json)`（`facades.rs` 无 `local_ranking` 专用 facade）。
- `nsh/workbench/ext/venire-state-nshm/src/lib.rs` 仅暴露通用 `dispatch(event_json)`、`subscribe(since_revision)`、`get_view_model()`。

## 4. 缺失设置项与未闭环缺口清单

1. **端到端 `~/.freya/` 落盘接线缺失（AC #2 核心缺口）**：
   - `PtiloLocalRankingConfigSheet.onPatchConfig`、`PtiloLocalRankingAdvancedSettingsPanel.onSave` 与 `PtiloLocalRankingPresetCrud` 均停留在纯 TS 回调/纯函数层，尚未接到 `local_ranking.config.{get,set}`、`search.presets.{list,save,delete,reorder}` 与 `dispatch_json_sync`。
2. **高级设置扩展字段与 Rust `collectionConfig` 的持久化边界**：
   - `rawJson.collectionConfig` 仅持久化 13 个规范键（`automatic`/`onOpen`/`onStartup`/`onNetworkRestored`/`captureSnapshots`/`unrestrictedTimeRange`/`incrementalMinutes`/`refreshMinutes`/`maxPages`/`maxDetailsPerRun`/`newestMinutes`/`recentMinutes`/`olderMinutes`）。
   - 高级设置面板 7 分组中的扩展项（`sourceScope`、`rankingWeights`、`dedupAndFilter`、`concurrencyThrottle.maxConcurrentPages/requestIntervalMs/loadMoreThrottleMs`、`retryPolicy`、`resultLimits.pageLimit/windowPageLimit`）目前仅通过 `toCollectionConfigPatch()` 投影回 13 键或 `toListQueryParams()` 转为查询参数，**尚无确认过的 `~/.freya/` 独立持久化键映射**（需明确落到 preset `rawJson` 扩展字段还是 `local_ranking.list` 查询参数，防止与旧版 Flutter 冲突）。
3. **运行历史/日志/结果对比 UI 缺失（任务描述 #2）**：
   - `local_ranking.revisions.list` 虽已在 `catalog.gen.ts` 声明，但 `nsh/` 中尚无对应采集历史记录、实时错误日志详情与前后修订结果对比组件。
4. **重复/分散组件待收敛**：
   - `components/local_ranking/` 与 `components/discover/ptilo_local_ranking_*` 并存两套 `RunControls` 与 `Toolbar`，后续需明确单一真源并避免双份维护。
5. **Crux 统一状态机未下沉**：
   - `core/venire_state_core/src/domain/` 缺失 `local_ranking.rs`，运行控制态目前仍在 TSX/TS `PtiloLocalRankingSettingsModel.ts` 镜像维护（对照 `AGENTS.md` Crux 铁律，长期应下沉）。
6. **验证门禁待宿主复跑**：
   - `nsh check --offline`（受沙箱拦截 `~/.nsh/bin/nsh` 影响未跑）。
   - 既有最近一次四联图复测（见 `20261228-r57_nsh55-capture-ui.md`）仍为 Dark `73.0%` / Light `74.0%`，未达 `>= 95%` 门槛，且无新补齐配置弹窗与高级设置面板的实机对比截图。

## 5. 最小执行切片建议（按依赖顺序）

| 切片 | 目标 | 改动边界（不碰热点/不碰 `vendor/`） | 验收标准 |
|---|---|---|---|
| **S1：数据契约桥接层** | 在 `nsh/packages/venire-ui/src/components/local_ranking/` 新增薄适配器，将 `config.{get,set}`、`run.{status,control}`、`list`、`revisions.list`、`search.presets.*` 接到 `dispatch` | 仅 `local_ranking/` 新增适配器 + 单测 | Mock envelope 下读写往返、错误透传、未知字段保留 `rawJsonExtra` 单测全通过 |
| **S2：弹窗与高级面板接线** | 在 `LocalRankingShowcase.tsx` / `PtiloLocalRankingConfigSheet` / `PtiloLocalRankingAdvancedSettingsPanel` 接通 S1 适配器，明确 13 键落盘与查询参数边界 | `local_ranking/` + `discover/ptilo_local_ranking_config_sheet.tsx` + `LocalRankingShowcase.tsx` | 无无落盘占位控件；保存失败可回滚并提示错误 |
| **S3：历史与修订对比最小视图** | 基于 `local_ranking.revisions.list` 补齐采集日志/错误详情/修订对比抽屉（复用 `nsh-m3@0.3.3`） | `local_ranking/` 新增独立子组件 + 单测 | 覆盖空态/错误态/多修订对比 |
| **S4：宿主验证与 Crux 收口** | 宿主非受限终端跑 `nsh check --offline` 与 Zeron IPC 实机四联图（`>= 95%`）；后续再评估将运行状态机迁入 `core/venire_state_core/src/domain/local_ranking.rs` | 宿主环境 / 总控协调 | AC #1/#2/#3 全绿后再标 `VERIFIED` |
