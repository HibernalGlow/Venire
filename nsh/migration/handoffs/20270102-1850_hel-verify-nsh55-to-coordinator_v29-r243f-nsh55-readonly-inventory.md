---
id: 20270102-1850_hel-verify-nsh55-to-coordinator_v29-r243f-nsh55-readonly-inventory
from: v29-r243f-hel-verify-nsh55
to: coordinator
task: NSH-55
type: readonly-static-inventory
status: partial
created: 2027-01-02 18:50
tag: V29-R243F-HEL-VERIFY-NSH55
---

## 摘要

按 `[V29-R243F-HEL-VERIFY-NSH55]` 对 `NSH-55`（本地采集功能 Local Ranking / Local Capture 完整功能与复杂设置复原）执行**纯只读静态盘点**：对照 Flutter 原版源码、最新 OpenSpec 归档变更、既有实测截图、`core/venire_state_core`、`nshm` 桥接层与 `nsh/packages/venire-ui/src/components/local_ranking/` 现状，梳理 Rust Core / `nshm` 下沉边界、功能/UI/接线缺口与可派发任务清单。

- **本轮约束遵守**：零源码改动、零共享热点文件改动（未触碰 `App.tsx`、`nsh/theme.json`、`venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`）、未触碰用户原生 Telegram 对话或远程浏览器/Quill 会话。
- **磁盘红线确认（严禁构建与截图采样）**：`df -h / /Users/glow` 实测 `/System/Volumes/Data` 可用空间 **`4.8Gi`（99% 已用，`460Gi` 总量 / `427Gi` 已用）**，低于 `5Gi` 安全线；按指令未执行任何 `cargo`、`nsh build/check/test` 或截图采样命令。
- **状态**：`PARTIAL`（只读静态盘点完成，**未标 VERIFIED**）。

## 1. 任务卡、OpenSpec 与环境快照

| 维度 | 实测值 / 源码依据 |
| --- | --- |
| 任务卡 | `backlog/tasks/nsh-55 - 本地采集功能-Local-Ranking-完整功能与复杂设置复原.md`（`id: NSH-55`、`status: To Do`、`priority: high`、`dependencies: [NSH-32]`） |
| 最新 OpenSpec | `backlog/docs/specs/` 检索 `local_ranking`/`ranking` 为 `0` 命中；最新相关归档变更：`backlog/archive/openspec-changes/scope-ptilo-preset-collection/tasks.md`（确立按站采集、多标签/多站预设 `providerIds`、`sourceId` 透传、跨站同 ID 混合分页 `interleave` 与单站清空隔离） |
| `vendor/ptilo` HEAD | `ac43ba8b3`（`2027-01-01 21:18:12 +0800 feat(ptilo-engine): add cooperative download control and path service`） |
| `local_ranking` 近期提交 | `8e0c4a31`（内联排序/周期触发器与主按钮图标）、`0035a5db`（拆分 `RunControlView` 并对齐 glyph）、`133a8254`、`c899ef4e`、`a0da41b5` |
| `nsh/workbench/App.tsx` | 实测 **`711` 行**（已超出 `<= 600` 目标线，待总控治理；本轮未修改） |
| Zeron CLI | `Engine: running (pid 69143)` / `IPC: not listening on 127.0.0.1:27654` |
| 本机磁盘 | `/System/Volumes/Data`: `460Gi` 总量 / `427Gi` 已用 / **`4.8Gi` 可用（99%）** |

## 2. Flutter 原版源码盘点（9 文件真源）

`vendor/ptilo/flutter/lib/` 下 `local_ranking` 核心文件：

1. `features/discover/ptilo_local_ranking_board.dart`（22,913 B）— 榜单主体、跨站同 ID `ValueKey`、综合模式来源角标、排序规则解析（含 `'formula'` 分支，Rust 侧尚无对应分支）。
2. `features/discover/ptilo_local_ranking_config_sheet.dart`（10,047 B）— 13 键 `rawJson.collectionConfig` 弹窗（触发开关 4 + 范围/快照开关 2 + 频率/上限步进参数 7：`incrementalMinutes` 15..10080、`refreshMinutes` 15..43200、`maxPages` 1..200、`maxDetailsPerRun` 1..220、`newestMinutes` 1..43200、`recentMinutes` 1..43200、`olderMinutes` 1..43200），通过 `VenireAdaptiveSheet` 即时读写 `local_ranking.config.{get,set}`。
3. `features/discover/ptilo_local_ranking_run_controls.dart`（14,849 B）— 运行控制条（`preset_strip` + 多站 `PtiloSiteMenu` 含综合模式 + 主操作 `pause`/`resume`/`refresh`/`start` + 更多菜单含 `backfill` / `settings` / `cancel` / `editPreset` / `saveCurrent` / `all_presets` / `stats` / `CSV/JSON export` / `revisions` / `clear` + 状态文案 + 线性进度条 + 错误提示）。
4. `features/discover/ptilo_local_ranking_toolbar.dart`（10,100 B）— 可编辑 `VenireSearchField` 关键词输入、内联排序触发器（接入 `PtiloMultiPrioritySortEditor`）、内联时间周期触发器（接入 `showPtiloExpressiveDateTimeRangeDialog`）、`PtiloCollectionFilterButton`、非内联维度 `PtiloCollectionActiveFilterChips`、重置按钮。
5. `features/search/ptilo_local_ranking_preset_strip.dart`（3,499 B）— 预设条（filled bookmark 图标）。
6. `features/search/ptilo_local_ranking_preset_gallery.dart`（19,004 B）— 预设画廊（`PtiloPresetCoverThumb` / `PtiloPresetSiteMetaRow`）。
7. `features/search/ptilo_local_ranking_preset_selector.dart`（18,426 B）— 预设选择器（新建/筛选/快捷菜单）。
8. `workspace/ptilo_workspace_local_ranking_run_actions.dart`（10,524 B）— 运行控制动作调度。
9. `workspace/ptilo_workspace_local_ranking_pages.dart`（5,015 B）— 页面级状态与切站路由。

## 3. NSH 现状盘点

### 3.1 `nsh/packages/venire-ui/src/components/local_ranking/`（17 文件，5,767 行）

| 文件 | 行数 | 当前职责 | 状态 |
| --- | ---: | --- | --- |
| `PtiloLocalRankingSettingsModel.ts` / `.test.ts` | 425 / 184 | 13 键默认值/归一化/钳制 + 运行控制状态机 + 退避 + `LOCAL_RANKING_RPC` | 纯 TS，待下沉 Crux |
| `PtiloLocalRankingAdvancedSettingsModel.ts` / `.test.ts` | 782 / 636 | 7 分组高级设置（`sourceScope` / `timeWindow` / `rankingWeights` / `dedupAndFilter` / `concurrencyThrottle` / `retryPolicy` / `resultLimits`）+ `toCollectionConfigPatch()` / `toListQueryParams()` | 纯 TS，扩展字段落盘映射未定 |
| `PtiloLocalRankingAdvancedSettingsPanel.tsx` | 766 | 7 分组设置面板 UI（`nsh-m3@0.3.3`） | **零页面调用方** |
| `PtiloLocalRankingPresetCrud.ts` / `.test.ts` | 646 / 432 | 预设 CRUD + JSON 导入导出（`ptilo.local_ranking.presets` v1）+ 冲突策略 | **零页面调用方** |
| `PtiloLocalRankingRpcAdapter.ts` / `.test.ts` | 404 / 266 | 薄 RPC 适配器（已修复 `revisions.list` 的 `data.items` 与 `list` 的 `data.totalCount` 契约） | **仅单测引用，未接 UI** |
| `PtiloLocalRankingRunControlView.ts` / `.test.ts` | 163 / 159 | 运行控制派生视图状态机（`pause`/`resume`/`refresh`/`start`、重试隐藏进度条、覆盖文案） | 已接 `RunControls.tsx` |
| `PtiloLocalRankingRunControls.tsx` | 389 | 运行控制条 UI（`8e0c4a31` 已补主按钮前导图标） | 仅 `LocalRankingShowcase.tsx` 引用 |
| `PtiloLocalRankingToolbar.tsx` | 161 | 工具栏 UI（`8e0c4a31` 已改内联 sort/period 触发器） | 仅 `LocalRankingShowcase.tsx` 引用 |
| `PtiloLocalRankingGlyph.tsx` | 190 | Canvas 矢量图标 | 内部复用 |
| `PtiloLocalRankingMotion.ts` | 77 | 动效参数 | 内部复用 |
| `PtiloLocalRankingPagination.ts` | 76 | 分页辅助 | 内部复用 |
| `index.ts` | 11 | 聚合导出 | 完整导出 |

### 3.2 `nsh/workbench/` 实际接线核查（`rg` 实测）

- **`PtiloLocalRanking*` 与 `local_ranking.*` 仅出现在**：
  - `nsh/workbench/LocalRankingShowcase.tsx`（仅展示 `RunControls` 与 `Toolbar`）
  - `nsh/workbench/Nsh55LocalRankingContract.test.ts`（静态契约校验 8 个方法）
  - `nsh/workbench/src/ptilo/catalog.gen.ts`（L169–176 声明 8 个 RPC 契约）
- **`nsh/workbench/App.tsx`、`nsh/workbench/pages/`、`nsh/workbench/src/`（除 `catalog.gen.ts`）均无真实接线调用方**。

### 3.3 已有截图与四联图基线（只读引用，本轮未重采）

- 最新组件级隔离实采（R241J，`20270101-1505_group-ranking-to-coordinator_v29-r241j-hel-feat-nsh6.md`）：
  - Dark `1200×360`：`MAE=17.30, Match(<=12)=77.6%`（`nsh/migration/screenshots/group_local_ranking_real_r241j/compare/r241j_controls_dark_4panel_v2.png`）
  - Light `1200×360`：`MAE=16.75, Match(<=12)=80.0%`（`nsh/migration/screenshots/group_local_ranking_real_r241j/compare/r241j_controls_light_4panel_v2.png`）
- 真实整页对照（`group_local_ranking_real/` vs `flutter_latest/ptilo/desktop/search-local.png`）：
  - `MAE=55.63, Match(<=12)=38.5%`（画幅不一致：`1920×1209` vs `2240×1504`）
- 既有真实应用基线已存在：`nsh/migration/screenshots/flutter_latest/ptilo/{desktop,mobile}/{discover-ranking,search-local}.png`。

## 4. Rust Core / `nshm` 下沉边界与缺口

| 层级 | 现状 | 应下沉/补齐边界 |
| --- | --- | --- |
| `vendor/ptilo/rust/crates/ptilo-engine/src/search_presets_and_ranking/` | 已有完整 10 模块（`collection_runs.rs`、`collection_windows.rs`、`list_query.rs`、`preset_sources.rs` 等）；`list_query.rs` 尚无 Flutter `formula` 排序分支 | 保持为 `~/.freya/` SQLite 与采集执行真源；后续按需补齐 `formula` 排序规则 |
| `core/venire_state_core/src/domain/` | **缺失 `local_ranking.rs`**（目前仅 60+ 其他领域切片，无 `local_ranking`） | 新增独立 Crux 切片 `domain/local_ranking.rs`（`Event → Model → Effect → ViewModel`、`revision` 单调递增）：承接运行状态机（`IDLE`/`QUEUED`/`DISCOVERING`/`UPDATING`/`PAUSED`/`FAILED`/`PARTIAL`）、退避重试计算、多站/综合模式切换守卫、13 键配置归一化与草稿脏态回滚、筛选/排序规则链与分页游标 |
| `nsh/workbench/ext/venire-state-nshm/src/lib.rs` | 仅暴露通用 `dispatch`/`subscribe`/`subscribe_delta`/`get_domain`/`get_view_model`/`execute` 及 `search_workspace`/`settings_core`/`reactions` 等专用入口，**无 `local_ranking` 专用 facade** | 在 `venire-state-nshm` 增加 `pub fn local_ranking(request_json: String) -> String` 薄透传，避免把业务逻辑留在 TSX/TS |
| `nsh/workbench/src/ptilo/catalog.gen.ts` | L169–176 已声明 8 个 `local_ranking.*` 方法 | 无需重复声明；与 `PtiloLocalRankingRpcAdapter.ts` 保持 1:1 |
| `nsh/packages/venire-ui/src/components/local_ranking/` | 纯 TS 层承载了状态机、归一化、CRUD、退避逻辑，且与 `discover/ptilo_local_ranking_*` 存在双套 `RunControls`/`Toolbar` | 收敛至单一组件真源；TSX 仅保留布局、绘制、动画、滚动偏移、焦点与临时输入 |

## 5. 关键缺口汇总

1. **端到端 `~/.freya/` 读写接线缺失（AC #2 核心阻断）**：`PtiloLocalRankingRpcAdapter.ts`、`PtiloLocalRankingAdvancedSettingsPanel.tsx`、`PtiloLocalRankingPresetCrud.ts` 与 `discover/ptilo_local_ranking_config_sheet.tsx` 均无页面级调用方；高级设置 7 分组中除 13 规范键外的扩展项尚未定义不冲突的持久化键映射。
2. **Crux 状态机未下沉**：运行控制态与配置归一化仍停留在 TS `PtiloLocalRankingSettingsModel.ts` / `RunControlView.ts`，未迁入 `core/venire_state_core/src/domain/local_ranking.rs`。
3. **`RunControls` 与 `Toolbar` 交互缺口（对照 Dart 源码）**：
   - 关键词搜索框仍为只读文本胶囊（原版为可编辑 `VenireSearchField`）。
   - 排序/时间周期仍为简化触发器，未接通 `PtiloMultiPrioritySortEditor` 弹窗与 `showPtiloExpressiveDateTimeRangeDialog` 日期范围选择器。
   - 缺少非内联维度 `PtiloCollectionActiveFilterChips` 行。
   - 缺少 `RunControls` 更多菜单对应的统计弹窗（`stats`）、CSV/JSON 剪贴板导出、回填（`backfill`）、修订历史与对比抽屉（`revisions.list`）。
4. **已知视觉差距（来自 R241J）**：垂直行距偏下 `6–8px`；`Chip variant="filter"` 选中态默认渲染勾选而非漏斗图标；`nsh 0.11.1` 与 `nsh-m3` 声明的 `nsh 0.12.0` 存在版本差。
5. **代码组织冗余**：`components/local_ranking/` 与 `components/discover/ptilo_local_ranking_*` 并存两套实现，需收敛避免漂移。

## 6. 可派发任务清单（按依赖顺序）

| 编号 | 切片名称 | 主要改动边界 | 验收门禁（磁盘恢复 `>5Gi` 后执行） |
| --- | --- | --- | --- |
| **T1** | **Crux `local_ranking` 领域切片与 `nshm` 入口** | `core/venire_state_core/src/domain/local_ranking.rs` + `nsh/workbench/ext/venire-state-nshm/src/lib.rs` | `cargo test -p venire_state_core` 覆盖状态机/退避/13 键归一化/多站守卫/revision 单调递增 |
| **T2** | **持久化契约收敛与 RPC 接线** | `PtiloLocalRankingRpcAdapter.ts` + `discover/ptilo_local_ranking_config_sheet.tsx` + `PtiloLocalRankingAdvancedSettingsPanel.tsx` + `PtiloLocalRankingPresetCrud.ts` | 真实 `~/.freya/` SQLite 读写往返 + 未知字段 `rawJsonExtra` 保留 + 保存失败回滚提示 |
| **T3** | **Toolbar / RunControls 复杂交互补齐** | `PtiloLocalRankingToolbar.tsx` + `PtiloLocalRankingRunControls.tsx`（收敛 `discover/` 重复副本） | 可编辑搜索、多优先级排序弹窗、自定义日期范围、筛选 Chips、回填、统计、CSV/JSON 导出、停止/续跑全接通 |
| **T4** | **修订历史、错误详情与对比抽屉** | `local_ranking/` 新增独立子组件 + 单测 | 覆盖空态/错误态/多修订列表与前后差异对比 |
| **T5** | **视觉像素对齐与双端实采收口** | `local_ranking/` + `nsh/migration/screenshots/` 隔离目录 | 解决行距 `6–8px` 与漏斗图标；桌面 `1920×1209` / 移动 `585×1209` + Widget 2× DPR 四联图 `Match(<=12) >= 95%`；对齐 `nsh 0.12.0` 后跑通 `nsh check/test --offline` |

## 7. 未验证项与阻塞说明

- 因本机可用磁盘仅 **`4.8Gi`（<5Gi）** 且本轮任务指令明确为**只读静态盘点、严禁 Cargo/nsh 构建或截图采样**，以下验证项本轮**未执行**（已如实标注，未伪造结果）：
  - `cargo test` / `nsh check --offline` / `nsh test --target macos --offline`
  - 新一轮 Flutter/NSH 实机截图采集与 `compare_parity.py` 重跑（Zeron IPC 当前亦未监听 `127.0.0.1:27654`）
  - 既有 R241J 实测数据仍低于 `>=95%`（Widget Dark `77.6%` / Light `80.0%`，整页 `38.5%`），故 `NSH-55` 维持 **`PARTIAL` / `To Do`**。
