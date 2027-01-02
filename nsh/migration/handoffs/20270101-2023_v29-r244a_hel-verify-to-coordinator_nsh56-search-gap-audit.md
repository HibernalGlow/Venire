---
id: 20270101-2023_v29-r244a_hel-verify-to-coordinator_nsh56-search-gap-audit
from: v29-r244a-hel-verify
to: coordinator
task: NSH-56
marker: V29-R244A-HEL-VERIFY-NSH56
type: audit
status: open
created: 2027-01-01 20:23
---

## 摘要

只读交接复核与缺口收敛 `V29-R244A-HEL-VERIFY-NSH56`（任务卡 `backlog/tasks/nsh-56 - 搜索功能完整闭环复原-分组-历史-预设-时间线-多站点方言.md`，依赖 `NSH-32`、`NSH-49`）。本轮**未修改任何业务代码**、**未触碰共享热点文件**（`App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`）、**严禁且未执行任何 Cargo/nsh 构建或截图采样**。

- **磁盘实时告警**：`df -h /Users/glow` 实测可用仅 **`2.4Gi`（100% 容量）**，比任务提示中的 `5.1Gi（99%）` 更紧，构建前必须先清理磁盘。
- **核心结论**：`r241c` 已落地框架无关纯 Rust Crux 领域切片 `core/venire_state_core/src/domain/search_workspace.rs`（901 行）及薄桥接 `nsh/workbench/ext/venire-state-nshm/src/search_workspace.rs`（50 行），`StateFacade.searchWorkspace` 类型声明也已生成，但 **TS/TSX 侧目前零调用方**。同时 `searchBackend.ts` 仍有静默吞掉历史写入错误、`buildBooruSearchParams` 忽略 `aiMode`/`usersTier`/`mediaPill`、`search_tokens.ts` 源枚举与 `SOURCE_OPTIONS` 漂移、`reorderSearchPresets` 未接线及 `LocalRankingBoardPane.tsx` 超 1000 行（1156 行）等明确缺口。
- **评级**：**`PARTIAL / AUDIT_COMPLETE`（严禁标 `VERIFIED`）**。

## 1. 环境与只读核验记录

| 检查项 | 命令 | 退出码 | 实测结果 |
| --- | --- | ---: | --- |
| 磁盘空间 | `df -h /Users/glow` | `0` | `/dev/disk3s5 460Gi 427Gi 2.4Gi 100% /System/Volumes/Data` |
| Zeron CLI | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Mode: synced`、`Engine: running (pid 69143)`、`IPC: not listening on 127.0.0.1:27654` |
| OpenSpec 路径 | `backlog/docs/specs/`（原 `openspec/` 已迁入并移除） | `0` | 已核对 `backend-contracts.md`（doc-1）、`navigation.md`（doc-7）、`shared-data.md`（doc-12） |
| 既有截图产物 | `ls -lh nsh/migration/screenshots/group_g_search_real/{nsh,compare}/r241c_*` | `0` | 6 个文件均真实存在（桌面/移动暗浅 4 张原图 + 暗色 2 张四联图） |
| Cargo / nsh 构建与截图采样 | 任务明令禁止 + 磁盘仅 `2.4Gi` | 跳过 | 未执行，未伪造任何新实测值 |

## 2. 行数红线实测（`wc -l`）

| 文件 | 行数 | 状态 |
| --- | ---: | --- |
| `core/venire_state_core/src/domain/search_workspace.rs` | `901` | `<= 1000` |
| `nsh/workbench/ext/venire-state-nshm/src/search_workspace.rs` | `50` | `<= 1000` |
| `nsh/workbench/search/searchBackend.ts` | `787` | `<= 1000`（较 `r81` 的 `538` 行明显增长，需收敛） |
| `nsh/workbench/search/searchBackendHelpers.ts` | `392` | `<= 1000` |
| `nsh/workbench/search/searchBackendTypes.ts` | `237` | `<= 1000` |
| `nsh/workbench/search/searchErrorHelpers.ts` | `164` | `<= 1000` |
| `nsh/workbench/search/SearchResultsPane.tsx` | `520` | `<= 1000` |
| `nsh/workbench/Nsh56SearchDialectContract.test.ts` | `441` | `<= 1000` |
| `nsh/workbench/search/LocalRankingBoardPane.tsx` | **`1156`** | **超 1000 行红线，需拆分** |

## 3. 既有交接结论逐项复核（`r81` / `r89` / `r234` / `r237o` / `r241c`）

### 已确认闭合（无需重复派单）

1. **Booru `tags` 数组契约与规范 ID / R18 / 收藏口径**：`searchBackend.ts:144-243` 已导出 `normalizeBooruSourceKey`、`canonicalBooruArtworkId`、`isExternalRatingR18`、`resolveBooruBookmarkCount`、`filterBooruPostsByMinBookmarks`、`mapBooruPost`（复用 `../src/ptiloBackendCodec` 的 `mapLivePost`）与 `buildBooruSearchParams`（传 `tags: string[]`、`sort`、`ratings: ["safe"]`、`range: "day"`）。
2. **历史与预设时间/未读类型契约**：`searchBackendTypes.ts:24-44` 已补齐 `PresetItem.updatedAt`、`PresetItem.unreadCount`、`HistoryItem.updatedAt` 与 `HistoryMutationResult`。
3. **主看板模式切换与基础 CRUD 接线**：`PtiloSearchBoardView.tsx:24-39,111-115,674,914-961` 已接入 `saveSearchPreset`、`deleteSearchPreset`、`markSearchPresetRead`、`fetchSearchAutocomplete`，`PtiloSearchBoardWidgets.tsx:542,798` 已真实根据 `presetGroupMode` / `historyGroupMode` 切换渲染分支，`loadTrendingTags` 已在 `PtiloSearchBoardWidgets.tsx:871` 接入，`customizing` 已传至 `PtiloSearchBoardSections.tsx:639`。
4. **Rust Core + `nshm` 切片与桥接就位**：`core/venire_state_core/src/domain/search_workspace.rs` 实现 8 个 JSON query ops（`normalize_source`、`canonical_id`、`build_booru_request`、`apply_users_tier`、`group_history`、`group_presets`、`timeline_bucket`、`filter_count`）及完整状态机 `SearchWorkspaceState::apply`；`nsh/workbench/ext/venire-state-nshm/src/facade.rs:102-103` 与 `.nsh/types/venire-state-nshm.d.ts:49` 已暴露 `searchWorkspace(requestJson: string): string`。
5. **`Nsh56SearchDialectContract.test.ts` 已去除 `node:*` / `bun:test` 依赖**（`r89` 结论维持有效）。

### 仍未闭合 / 交接偏差核验

1. **【架构缺口】Rust `searchWorkspace` 零 TS/TSX 调用方**：对 `nsh/workbench` 与 `nsh/packages/venire-ui/src` 的 `*.ts`/`*.tsx` 检索显示，除 `.nsh/types/venire-state-nshm.d.ts:49` 声明外，没有任何业务文件调用 `searchWorkspace(...)`；多站点方言归一化、请求构造、分组、时间线分桶、筛选计数仍在 TS 侧平行执行。
2. **【静默吞错】历史写入失败未透传 UI**：`recordHistoryTerm`（`searchBackend.ts:314`）虽已返回 `Promise<HistoryMutationResult>`，但 `executeWorksSearch`（`:380`）、`executeArtistsSearch`（`:558`）、`executeNovelsSearch`（`:609`）仍使用 `void recordHistoryTerm(...)`，违反错误态真实呈现与 OpenSpec `backend-contracts` 不静默失败原则。
3. **【枚举漂移】`search_tokens.ts` 与 `searchBackend.ts` 未完全一致**：`nsh/packages/venire-ui/src/components/search_workspace/search_tokens.ts:47,150` 含 `"all_prisma"`（跨源统一）且已补 `"konachan"`；`searchBackend.ts:128-134` 的 `SOURCE_OPTIONS` 仍无 `"all_prisma"`，也未对接跨源搜索路由。
4. **【筛选缺口】Booru 筛选透传与后过滤边界**：`buildBooruSearchParams`（`searchBackend.ts:207-243`）仍忽略 `aiMode`、`usersTier`、`mediaPill`；`minBookmarks` 仍依赖前端 `executeWorksSearch`（`:490-512`）通过 `evaluateTimelineQuery` 做后过滤，未下沉至 Rust Core 统一处理。
5. **【功能未接线】`reorderSearchPresets` 与 `historyHidden` 持久化**：`PtiloSearchBoardView.tsx` 未引入 `reorderSearchPresets`；`historyHidden`（`:113`）仍是本地内存 `signal(false)`，未按 OpenSpec `shared-data` 持久化到 `~/.freya/`。
6. **【harness 偏差修正】`venire-state-nshm.mock.ts` 并非完全缺失 `widgetBoard`**：实测 `nsh/migration/screenshots/group_g_search_real/venire-state-nshm.mock.ts:11` **已定义** `widgetBoard(input?: string): string`；`r241c` 四联图中出现的红字报错 `Invalid widget board export` 应排查该 mock 返回结构是否与当前 `widget_board` 校验 schema 不匹配，而非从零补方法。
7. **【文件行数超限】**：`nsh/workbench/search/LocalRankingBoardPane.tsx` 达 `1156` 行，超过 `<= 1000` 行约束。
8. **【构建与基线阻塞（延续 `r241c`）】**：
   - `nsh/workbench` 的 `nsh-app-nsh-m3-4aa20876-describe` 链接阶段缺 `libonnxruntime`（`ort-sys` `_OrtGetApiBase`），阻塞 `Nsh56SearchDialectContract.test.ts` 与 `booruCrossSourceContract.test.ts`；
   - `build/nsh/nsh-latest/bin/nsh` 为 `0.11.1`，而 `nsh-core` 要求 `0.12.0`（`/Users/glow/.nsh/bin/nsh`）；
   - 缺少真实 Flutter 浅色搜索基线（桌面/移动）。

## 4. Rust Core / `nshm` 下沉边界

| 能力 | 归属层 | 现状 |
| --- | --- | --- |
| 源归一化、规范 ID、R18/收藏口径、`users入り`、`booru.search`/`popular` 请求构造 | `core/venire_state_core/src/domain/search_workspace.rs` | 已实现，**待 TS 切换调用** |
| 历史/预设分组、站点范围筛选、时间线分桶、筛选激活计数与状态机转移 | `core/venire_state_core/src/domain/search_workspace.rs` | 已实现，**待 TS 切换调用** |
| `searchWorkspace(requestJson)` 薄门面转发 | `nsh/workbench/ext/venire-state-nshm/src/search_workspace.rs` + `facade.rs:102-103` | 已实现，**零调用方** |
| 真实网络/SQLite RPC（历史/预设持久化、补全、热词、本地榜收集） | `ptilo-engine` (`dispatchRpc`) | 已接线，需消除 `void recordHistoryTerm` 静默吞错 |
| 布局、滚动偏移、焦点、临时输入草稿、动画与样式 | `nsh/packages/venire-ui/` + `nsh/workbench/src/PtiloSearchBoard*.tsx` | 保留在 TSX |

## 5. 可直接派发的闭环任务清单（待磁盘清理后按序执行）

- **T1（P0 · 环境与构建前置）**：清理磁盘至安全水位（当前仅 `2.4Gi`），配置 `ORT_LIB_PATH` 或调整 `ort-sys` 链接策略，统一使用 `/Users/glow/.nsh/bin/nsh`（`0.12.0`）重跑 `Nsh56SearchDialectContract.test.ts` 与 `search/booruCrossSourceContract.test.ts`。
- **T2（P0 · Rust Core 唯一真源切换）**：在 `nsh/workbench/search/searchBackend.ts` 与 `searchBackendHelpers.ts` 将 `normalizeBooruSourceKey`、`canonicalBooruArtworkId`、`buildBooruSearchParams`、`applyUsersTier`、历史/预设分组及时间线分桶改为调用 `StateFacade.searchWorkspace(...)`（`facade.rs:102-103`），删除 TS 重复实现并将 `searchBackend.ts` 收敛回简洁适配层。
- **T3（P1 · 错误态与状态闭环）**：消除 `searchBackend.ts:380,558,609` 的 `void recordHistoryTerm(...)`，把 `HistoryMutationResult.error` 透传至 `PtiloSearchBoardView`；将 `historyHidden` 持久化至 `~/.freya/`；在 `PtiloSearchBoardView.tsx` 与 `PtiloSearchBoardSections.tsx` 接入 `reorderSearchPresets`。
- **T4（P1 · 源枚举与筛选口径对齐）**：明确 `"all_prisma"`（`search_tokens.ts:47,150`）在 `SearchSource` / `SOURCE_OPTIONS` 中的映射或显式禁用提示；核对 Booru 下 `aiMode` / `usersTier` / `mediaPill` 的真实支持矩阵并在 UI 给出准确约束/提示。
- **T5（P1 · 截图 harness 校准与基线补齐）**：修复 `nsh/migration/screenshots/group_g_search_real/venire-state-nshm.mock.ts:11` 的 `widgetBoard` 返回结构以消除 `Invalid widget board export` 红字横幅；补齐真实 Flutter 浅色搜索基线后用 `compare_parity.py` 重采桌面/移动暗浅四联图（目标 `Match(<=12) >= 95%`）。
- **T6（P2 · 代码卫生）**：拆分 `nsh/workbench/search/LocalRankingBoardPane.tsx`（当前 `1156` 行）至 `<= 1000` 行。

## 6. 未验证项（诚信披露）

- 本轮受任务「严禁 Cargo/nsh 构建或截图采样」及实时磁盘 `2.4Gi`（100%）双重约束，**未执行**任何 Rust/NSH 单测、类型检查或新截图采集；既有 `r241c` 截图数值（桌面暗色 `MAE 23.82 / Match 43.7%`、移动暗色 `MAE 29.83 / Match 41.2%`）仅作为历史文件核对引用，**不作为本轮实测新值**。
- `NSH-56` 在上述 T1–T5 完成并取得同尺寸同主题四联图与单测全绿前，不得标记 `VERIFIED`。
