---
id: 20270101-2024_hel-verify-nsh55-to-coordinator_v29-r244b-nsh55-readonly-verify
from: v29-r244b-hel-verify-nsh55
to: coordinator
task: NSH-55
type: readonly-handoff-verification
status: partial
created: 2027-01-01 20:24 PST
tag: V29-R244B-HEL-VERIFY-NSH55
reviewed_handoff: 20270102-1850_hel-verify-nsh55-to-coordinator_v29-r243f-nsh55-readonly-inventory.md
---

## 摘要

按 `[V29-R244B-HEL-VERIFY-NSH55]` 对 `NSH-55`（本地采集功能 Local Ranking / Local Capture 完整功能与复杂设置复原）执行**只读交接复核与缺口收敛**：对照前序同号交接（`R243F`、`R237O`、`R81`）、`R241J` 实测截图记录、最新 OpenSpec 归档变更与当前 live 源码，逐项核实已确认结论、修正前序盘点遗漏、固化 Rust Core / `nshm` 下沉边界，并给出可直接派发的闭环任务清单。

- **只读与边界遵守**：零源码改动、零共享热点文件改动（未触碰 `App.tsx`、`nsh/theme.json`、`venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`），未触碰用户原生 Telegram 对话或远程浏览器/Quill 会话。
- **磁盘红线（严禁构建与截图采样）**：live `df -h /Users/glow/Base/Code/Freya/Venire` 实测 `/dev/disk3s5`（`/System/Volumes/Data`）：`460Gi` 总量 / `427Gi` 已用 / **`2.2Gi` 可用（`100%` Capacity）**，较 `R243F` 的 `4.8Gi` 进一步恶化；严格遵守指令未执行任何 `cargo`、`nsh build/check/test` 或截图采样。
- **状态**：`PARTIAL`（只读复核完成，**未标 VERIFIED**）。

## 1. 环境与基线实测快照

| 维度 | 实测值 / 源码依据 | 较 `R243F` 变化 |
| --- | --- | --- |
| 本机磁盘 | `/System/Volumes/Data`：`460Gi` / `427Gi` used / **`2.2Gi` avail (`100%`)** | **恶化 -2.6Gi**（原 `4.8Gi` / `99%`） |
| Zeron CLI | `/Users/glow/.local/zeron-cli/zeron status` → `exit 0`：`Engine: running (pid 69143)`，`IPC: not listening on 127.0.0.1:27654` | 一致 |
| `nsh` CLI 版本 | `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh --version` → `nsh 0.11.1 (9b9260c)` | 一致（`nsh-m3` 声明要求 `0.12.0`） |
| `nsh/workbench/App.tsx` | `wc -l` 实测 **`711` 行**（超出 `<= 600` 目标线） | 一致 |
| `vendor/ptilo` HEAD | `ac43ba8b3 feat(ptilo-engine): add cooperative download control and path service` | 一致 |
| 任务卡 | `backlog/tasks/nsh-55 - 本地采集功能-Local-Ranking-完整功能与复杂设置复原.md`（`status: To Do`、`priority: high`、`dependencies: [NSH-32]`） | 一致 |
| 最新 OpenSpec | `backlog/archive/openspec-changes/scope-ptilo-preset-collection/tasks.md`（按站采集、多标签/多站预设 `providerIds`、`sourceId` 透传、跨站同 ID 混合分页 `interleave` 与单站清空隔离；`3.3` 已记录 `ptilo-engine` 32/32、`ptilo_local_ranking_frb_test` 2/2、Flutter 预设套件 30/30 通过） | 已核实原文件 |

## 2. 既有交接（`R243F`）逐项复核结论

### 2.1 已复核确认（Confirmed）

1. **组件文件与行数**：`nsh/packages/venire-ui/src/components/local_ranking/` 实测共 17 个文件、**`5,767` 行**（含 `PtiloLocalRankingAdvancedSettingsModel.ts` 782 行、`AdvancedSettingsPanel.tsx` 766 行、`PresetCrud.ts` 646 行、`SettingsModel.ts` 425 行、`RpcAdapter.ts` 404 行、`RunControls.tsx` 389 行、`Toolbar.tsx` 161 行、`RunControlView.ts` 163 行等），与 `R243F` 完全一致。
2. **四个核心 NSH-55 模块零页面调用方**：`rg` 实测以下模块除自身定义、`local_ranking/index.ts` 与单测/契约测试外，**无任何页面级调用方**：
   - `PtiloLocalRankingRpcAdapter.ts`
   - `PtiloLocalRankingAdvancedSettingsPanel.tsx`
   - `PtiloLocalRankingPresetCrud.ts`
   - `discover/ptilo_local_ranking_config_sheet.tsx`
3. **`core/venire_state_core/` 缺失 `local_ranking` 切片**：`find_by_name *local_ranking*` 返回 `0` 命中；近期提交（`f05aaf14`、`321437ed`、`c4abe1ed`、`891a9f7e`、`9e5a7f9d`、`75ee6e4b`、`f46ec792`）均面向其他领域。
4. **`nsh/workbench/ext/venire-state-nshm/src/` 缺失 `local_ranking` facade**：`rg` 检索 `local_ranking|ranking` 仅命中 `rossi_pages.rs:87` 的无关断言字符串 `"ranking"`。
5. **RPC 契约已声明 8 个方法**：`nsh/workbench/src/ptilo/catalog.gen.ts` L169–176 完整包含 `local_ranking.{clear,collect,config.get,config.set,list,revisions.list,run.control,run.status}`。
6. **Rust `formula` 排序分支缺失**：`vendor/ptilo/flutter/lib/features/discover/ptilo_local_ranking_board.dart:50` 含 `'formula' => 'formula'`，而 `vendor/ptilo/rust/crates/ptilo-engine/src/search_presets_and_ranking/list_query.rs` 检索 `formula` 为 `0` 命中。
7. **既有四联图基线引用一致**（源自 `20270101-1505_group-ranking-to-coordinator_v29-r241j-hel-feat-nsh6.md`，本轮只读引用、未重采）：
   - 组件级 Dark `1200×360`：`MAE=17.30, Match(<=12)=77.6%`（`nsh/migration/screenshots/group_local_ranking_real_r241j/compare/r241j_controls_dark_4panel_v2.png`）
   - 组件级 Light `1200×360`：`MAE=16.75, Match(<=12)=80.0%`（`nsh/migration/screenshots/group_local_ranking_real_r241j/compare/r241j_controls_light_4panel_v2.png`）
   - 真实整页 Dark（画幅不一致 `1920×1209` vs `2240×1504`）：`MAE=55.63, Match(<=12)=38.5%`（`nsh/migration/screenshots/group_local_ranking_real/compare/r241j_fullpage_parity.png`）
   - 历史 R237O 记录纯 Node 单测 `45/45 pass`。

### 2.2 关键修正（`R243F` 盘点遗漏）

- **`R243F` §3.2 误判**：称 `nsh/workbench/` 仅在 `LocalRankingShowcase.tsx`、`Nsh55LocalRankingContract.test.ts` 与 `src/ptilo/catalog.gen.ts` 引用 `local_ranking`，且「无真实接线调用方」。
- **本轮 live `rg` 核实事实**：
  1. **`nsh/workbench/search/LocalRankingBoardPane.tsx`（`1,156` 行）已真实接入主搜索看板** `nsh/workbench/PtiloSearchBoardView.tsx`（L66 import、L648 `<LocalRankingBoardPane ... />`），且自身已实现 `run_controls`、`toolbar`、`preset_picker_panel`、`overflow_menu`、`sort_menu`、`time_menu`、`stats_panel`、`revisions_panel`、`work_metrics_card`、`hero_bento`。
  2. **`nsh/workbench/search/searchBackend.ts`（`787` 行）已调用 6 个 RPC**：
     - L694/712：`local_ranking.list`
     - L722：`local_ranking.collect`
     - L734：`local_ranking.run.control`
     - L745：`local_ranking.run.status`
     - L771：`local_ranking.clear`
     - L781：`local_ranking.revisions.list`
  3. **仍缺 2 个配置持久化 RPC**：`rg` 实测 `nsh/workbench/search/` 下 `local_ranking.config.{get,set}` 为 **`0` 命中**。
  4. **真实代码冗余是「三套并存」而非两套**：
     - 套 1：`nsh/packages/venire-ui/src/components/local_ranking/`（17 文件，5,767 行，含完整设置模型/高级面板/CRUD/RPC 适配器）
     - 套 2：`nsh/packages/venire-ui/src/components/discover/ptilo_local_ranking_{board,config_sheet,run_controls,toolbar}.tsx`（4 文件）
     - 套 3：`nsh/workbench/search/LocalRankingBoardPane.tsx`（1,156 行，仅从 `local_ranking` 复用了 pagination 3 个辅助函数，其余控制条/工具栏/面板为独立实现）

## 3. Rust Core / `nshm` 下沉边界

| 层级 | 现状 | 目标边界 |
| --- | --- | --- |
| `vendor/ptilo/rust/crates/ptilo-engine/src/search_presets_and_ranking/` | 完整 10 模块实现 SQLite 持久化与采集调度；仅 `list_query.rs` 缺 `formula` 排序分支 | 保持 `~/.freya/` 与采集执行真源；后续最小补齐 `formula` 排序规则 |
| `core/venire_state_core/src/domain/` | **缺失 `local_ranking.rs`** | 新增独立 Crux 切片（`Event → Model → Effect → ViewModel`、`revision` 单调递增）：承接运行状态机、退避重试、多站/综合模式切换守卫、13 键配置归一化与草稿脏态回滚、筛选/排序链与分页游标 |
| `nsh/workbench/ext/venire-state-nshm/src/` | 无 `local_ranking` facade（注：当前工作区 `facade.rs`/`host.rs`/`reactions.rs`/`rossi_pages.rs`/`widget_board.rs` 已有并行改动，须避开冲突） | 新增薄透传入口 `local_ranking(request_json)`，供 TS/TSX 单向订阅 ViewModel |
| `nsh/workbench/src/ptilo/catalog.gen.ts` | L169–176 已声明 8 个 `local_ranking.*` 契约 | 复用现有契约，不重复声明 |
| `nsh/workbench/search/searchBackend.ts` | 已接 6 个 `local_ranking.*` 方法，缺 `config.get`/`config.set` | 与 `PtiloLocalRankingRpcAdapter.ts` 收敛为单一适配层，避免双轨 RPC 封装 |
| `nsh/packages/venire-ui/src/components/local_ranking/` | 承载纯 TS 状态机、归一化、CRUD 与退避逻辑，且与 `discover/`、`search/LocalRankingBoardPane.tsx` 形成三套并存 | 收敛为单一 UI 组件库真源；TSX 仅保留绘制、布局、动画、滚动偏移、焦点与临时输入 |

## 4. 剩余缺口收敛清单

1. **配置持久化端到端断点（AC #2 核心阻断）**：`local_ranking.config.{get,set}` 未在 `searchBackend.ts` 或任何页面调用；`PtiloLocalRankingConfigSheet`、`PtiloLocalRankingAdvancedSettingsPanel`、`PtiloLocalRankingPresetCrud` 均无页面级入口；高级设置 7 分组中除 13 规范键外的扩展项尚未确定不与旧版 Flutter 冲突的 `~/.freya/` 落盘键映射。
2. **三套 UI 实现漂移风险**：`search/LocalRankingBoardPane.tsx`（已接主看板）、`components/local_ranking/`（有最新修复与单测）、`components/discover/ptilo_local_ranking_*`（旧副本）需统一收敛。
3. **Crux 下沉缺口**：`domain/local_ranking.rs` 与 `nshm` 薄 facade 缺失；运行态与配置归一化仍停留在 TS。
4. **交互与功能缺口（对照 Dart 源码）**：
   - `components/local_ranking/PtiloLocalRankingToolbar.tsx`：搜索框仍为只读胶囊，未接通 `PtiloMultiPrioritySortEditor`、`showPtiloExpressiveDateTimeRangeDialog` 与 `PtiloCollectionActiveFilterChips`。
   - `vendor/ptilo/rust/.../list_query.rs`：缺 `'formula'` 排序分支。
   - 多站/综合模式 `providerIds`、`sourceId` 透传、跨站同 ID `interleave` 与单站清空隔离（来自 OpenSpec `scope-ptilo-preset-collection`）需在 NSH 侧核对端到端一致性。
5. **已知视觉差距（来自 R241J）**：垂直行距偏下 `6–8px`、`Chip variant="filter"` 选中态默认勾选而非漏斗图标、整页画幅不匹配（`1920×1209` vs `2240×1504`）、`nsh 0.11.1` vs `nsh-m3` 要求 `nsh 0.12.0`。

## 5. 可直接派发的闭环任务清单（按依赖顺序）

| 编号 | 切片 | 改动边界（避开当前脏文件） | 验收门禁（磁盘恢复 `>5Gi` 后执行） |
| --- | --- | --- | --- |
| **T1** | **Crux `local_ranking` 领域切片与 `nshm` facade** | 新增 `core/venire_state_core/src/domain/local_ranking.rs` + 待 `nshm` 并行改动落盘后补薄透传 | `cargo test -p venire_state_core` 覆盖状态机/退避/13 键归一化/多站守卫/revision 单调递增 |
| **T2** | **`config.{get,set}` 接线与 RPC 层收敛** | `search/searchBackend.ts` 补齐 `local_ranking.config.{get,set}` 或收敛复用 `PtiloLocalRankingRpcAdapter.ts`；确认高级设置扩展字段 `rawJsonExtra` 映射 | 真实 `~/.freya/` SQLite 读写往返、未知字段保留、保存失败回滚单测全通过 |
| **T3** | **配置弹窗 / 高级面板 / 预设 CRUD 接入主看板** | `search/LocalRankingBoardPane.tsx` 接入 `PtiloLocalRankingConfigSheet`、`PtiloLocalRankingAdvancedSettingsPanel`、`PtiloLocalRankingPresetCrud`（替代孤立零调用方状态） | 主看板可打开设置/预设编辑并真实落盘，无占位控件 |
| **T4** | **三套实现收敛与 `Toolbar`/`RunControls` 交互补齐** | 以 `components/local_ranking/` 为单一 UI 真源，逐步下沉/对齐 `LocalRankingBoardPane.tsx` 与 `discover/ptilo_local_ranking_*`；补齐可编辑搜索、多优先级排序弹窗、日期范围选择器、筛选 Chips | 与 Dart 原版 9 文件功能对齐；多站 `providerIds` 与单站清空验证通过 |
| **T5** | **Rust `formula` 排序规则对齐** | `vendor/ptilo/rust/crates/ptilo-engine/src/search_presets_and_ranking/list_query.rs`（需协调 submodule 改动权限） | `cargo test -p ptilo-engine -- search_presets_and_ranking local_ranking` 通过 |
| **T6** | **像素对齐、版本升级与双端实采收口** | `local_ranking/` + 独立 `nsh/migration/screenshots/` 目录 | 修复 `6–8px` 行距与漏斗图标；升级 `nsh 0.12.0` 后跑通 `nsh check/test --offline`；同尺寸双端四联图 `Match(<=12) >= 95%` |

## 6. 未验证项与阻塞说明

- **本轮未执行**（因磁盘仅剩 **`2.2Gi / 100%`** 且任务明确要求只读盘点、严禁构建与截图采样）：
  - `cargo test`、`nsh check --offline`、`nsh test --target macos --offline`
  - 新一轮 Flutter/NSH 真实截图采集与 `compare_parity.py`（Zeron IPC 当前亦未监听 `127.0.0.1:27654`）
  - `LocalRankingBoardPane.tsx` 的实时交互与 `~/.freya/` 端到端写入验证
- 既有实测对照仍低于 `>= 95%` 门禁（Widget Dark `77.6%` / Light `80.0%`，整页 `38.5%`），故 **`NSH-55` 维持 `PARTIAL` / `To Do`**，未标 `VERIFIED`。
