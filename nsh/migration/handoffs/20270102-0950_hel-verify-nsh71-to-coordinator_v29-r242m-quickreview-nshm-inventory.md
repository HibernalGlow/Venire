# NSH-71 只读架构盘点与独立交接（三层架构垂直切片：Quick Review 与 ptilo-domain 经薄 nshm 接入）

- **Task Tag**: `[V29-R242M-HEL-VERIFY-NSH71]`
- **From**: `hel-verify-nsh71`（glow-air）
- **To**: `coordinator`
- **Date**: 2027-01-02 (local host clock)
- **Git HEAD**: `3f663d3f` (`2027-01-02 09:42:05 +0800`, `docs(handoffs): archive V29-R242I git commit handoff report`)
- **Status**: `INVENTORY_COMPLETE / READ_ONLY_NO_BUILD`（严禁标为 `VERIFIED`；本轮未改代码、未触共享热点文件、未执行 Cargo/nsh 构建）
- **Card Path**: `backlog/tasks/nsh-71 - 三层架构垂直切片-Quick-Review-与-ptilo-domain-经薄-nshm-接入.md`
- **ID Collision Warning**: `backlog/tasks/` 下仍存在**两份** `nsh-71` 卡片，需 `coordinator` 消歧：
  1. `nsh-71 - 三层架构垂直切片-Quick-Review-与-ptilo-domain-经薄-nshm-接入.md`（本卡，`To Do`，`created: 2026-12-29 00:05`，`dependencies: [NSH-43, NSH-44, NSH-54, NSH-60]`）
  2. `nsh-71 - Rosier-架构对标性能验收-20-万索引-2-万图库-60FPS-超大图局部高清缩放.md`（重复 ID 冲突，`To Do`，`created: 2026-12-28 16:20`）

---

## 1. 环境与边界核查

| 检查项 | 实测结果 | 退出码 / 状态 |
|---|---|---|
| 磁盘空间 (`df -h /`) | `/dev/disk3s1s1`: `460Gi` 总量，`13Gi` 已用，`4.3Gi` 可用（`75%`） | `0` — 严格遵守「严禁 Cargo/nsh 构建」 |
| Zeron CLI (`/Users/glow/.local/zeron-cli/zeron status`) | `Mode: synced`, `Engine: running (pid 69143)`, `IPC: not listening on 127.0.0.1:27654` | `0` — 仅检查状态，未读取私密配置 |
| `nsh/workbench/App.tsx` 行数 | **`711` 行**（相对 R237I 的 `555` 行已回涨，**超过 AGENTS.md `<= 600` 行红线**） | 需 `coordinator` 派单瘦身 |
| 共享热点文件改动 | 无（未改 `nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`App.tsx`、`vendor/`） | 合规 |
| 构建 / 截图核验 | 本轮为**只读架构盘点**且磁盘仅 `4.3Gi`，未执行 Cargo 构建、`nsh test`、截图采样与四联图生成 | 未验证项已如实列出，不可标 `VERIFIED` |

---

## 2. 依赖任务卡状态矩阵

| 依赖卡 | 状态 | 备注 |
|---|---|---|
| `NSH-43` | `Done` | `2026-12-31 08:20`（`@neon-nsh43`，commit `e31a7675f354b726ff824226852436433dc85012`）；`core/venire_bubbles_core` 与 `core/venire_novel_core` 已彻底剥离 FRB，独立 `bindings/*_frb` 与 `nsh/workbench/ext/*-nshm` 复用纯 Core |
| `NSH-44` | `Done` | `2026-12-31 08:30`（`@neon-nsh44`，AC #1–#4 全 `[x]`）；`venire-state-nshm` 已落地嵌入式同进程 Crux 运行时，并升级至 `nsh-core = "0.12.0"` |
| `NSH-54` | `To Do` | AC #1/#2 `[x]`，AC #3 `[ ]`（待宿主机运行 `nsh check --offline` 与单测） |
| `NSH-60` | `To Do` | AC #1–#4 全 `[ ]`（`venire_novel_nshm` 官方桥接规范 PoC 尚未合入验收） |

---

## 3. 现有 Domain Core 切片盘点

### 3.1 纯领域 Core（依赖纯度实测）

`grep -nE "nsh-core|gpui|flutter_rust_bridge" core/ptilo_rust/crates/ptilo-engine/Cargo.toml core/ptilo_rust/crates/ptilo-domain/Cargo.toml` → **CLEAN（0 命中）**。

| 模块 / Crate | 路径 | 大小 / 关键文件 | 当前能力覆盖 |
|---|---|---|---|
| `ptilo-domain` | `core/ptilo_rust/crates/ptilo-domain/src/`（软链至 `vendor/ptilo/rust`） | `Cargo.toml` 仅依赖 `serde` / `serde_json`；含 `downloads.rs`、`filter.rs` (12.6KB)、`layout.rs` (8.0KB)、`library.rs`、`models.rs`、`path_planner.rs`、`stats.rs`、`lib.rs` | `layout.rs`（WidgetBoard 布局打包/尺寸排序）、`filter.rs`（筛选/去重/批处理计划）均已纯 Rust 化，零前端框架依赖 |
| `ptilo-engine`（Quick Review Store） | `core/ptilo_rust/crates/ptilo-engine/src/quick_review_store.rs` (+ `quick_review_store/{quick_review_history,quick_review_import,undo,undo_tests}.rs`) | 主文件 `31,537` bytes，零 `nsh-core`/`gpui`/`frb` | 批次状态持久化、历史、撤销（`undo.rs` + `undo_tests.rs`）、导入与偏好存储 |
| `ptilo-engine`（Quick Review Sources） | `core/ptilo_rust/crates/ptilo-engine/src/quick_review_sources.rs` | `12,344` bytes，零 `nsh-core`/`gpui`/`frb` | `quick_review.start` / `quick_review.advance` 数据源拉取 |
| `venire_state_core` | `core/venire_state_core/` | `src/domain/` 已含 `widget_board.rs`、`search_workspace.rs`、`reactions*.rs`、`system_material.rs`、`titlebar_gesture.rs`、`motion_config.rs`、`ugoira_player.rs`、`skwir_*.rs`、`rossi_*.rs` 等 | **缺口**：`src/domain/` 尚无 `quick_review` 切片；目前仅有契约测试 `tests/quick_review_zero_rpc_contract_tests.rs` |

---

## 4. 薄 `nshm` Facade 契约盘点

`nsh/workbench/ext/` 现存 11 个扩展：`venire-breeze-ffi`, `venire-breeze-native`, `venire-bubbles-nshm`, `venire-novel-nshm`, `venire-ptilo-native`, `venire-quill-native`, `venire-reader`, `venire-skwir-native`, `venire-state-nshm`, `venire-wulfperl-ffi`, `venire-wulfperl-native`。

**关键变更（相对 R237I）**：`venire-state-nshm` 与 `venire-ptilo-native` 均已升级至 **`nsh-core = "0.12.0"`**。

| Facade / Crate | 关键契约与能力 | 局限 / 对 NSH-71 的影响 |
|---|---|---|
| `venire-state-nshm` (`src/lib.rs`, `src/contracts.rs`, `src/widget_board.rs`) | 纯 `nsh-core = "0.12.0"` + `venire_state_core`（零 FRB/UniFFI/QuickJS）。暴露 `StateFacade`：`dispatch(event_json)`、`subscribe(since_revision: u32)`、`subscribe_delta(cursor: String)`（新增 generation epoch 防 reset 误判）、`get_domain(key: String)`（新增单域投影）、`get_view_model()`、`async execute(command_json)`、`widget_board(request_json)`、`search_workspace`、`settings_core`、`reactions`、`image_detail`、`detail_gesture*`、`titlebar_gesture*`、`scroll_chrome*`、`rossi_pages`、`rossi_query` | 已具备薄 Facade 与轻量增量订阅（`subscribe_delta` + `get_domain`）范式；`widget_board.rs` 直接调 `venire_state_core::widget_protocol::query(&runtime, raw)`，**但尚未暴露任何 `quick_review` 或 `ptilo_domain` 接口** |
| `venire-ptilo-native` (`src/lib.rs`, `src/facades.rs`, `src/rpc_cache.rs`, `src/download_center.rs`, `src/translation.rs`) | `nsh-core = "0.12.0"` + `venire_source_core` + `venire_timeline_core` + `venire_state_core` + `venire-breeze-native` | 仍通过 JSON-RPC 动态派发 `quick_review.*`；`ptiloQuickReviewClient.ts` 经 `dispatchRpc` 和 `import("venire-ptilo-native").PtiloArtworkFacade.illustrationDetail` 绕行，**未达到 NSH-71 要求的「禁止新增手写 JSON-RPC、类型化 `create_session / snapshot / dispatch / subscribe / close`」目标** |
| **缺失** | 无独立 `venire-quick-review-nshm` 或 `ptilo-domain-nshm` crate | 需决策：在 `venire-state-nshm` 下新增 `quick_review` 子模块 + 独立 `ptilo-domain-nshm`，或独立建立 `venire-quick-review-nshm` |

---

## 5. TSX 层现状与残留业务状态审计

### 5.1 文件规模与红线核查（`total = 8,008` 行 + `models_and_geometry` `1,340` 行）

| 层级 | 文件 | 行数 | `signal(` 数 | 现状判断 |
|---|---|---:|---:|---|
| Shell 入口 | `nsh/workbench/App.tsx` | **711** | — | **超标（> 600 行）** |
| 页面层 | `nsh/workbench/pages/PtiloQuickReviewShellPage.tsx` | **971** | **10** | 接近 1000 行上限；集中了大批业务编排、RPC 调用、错误重试与设置持久化 |
| 页面拆件 | `nsh/workbench/pages/ptilo_quick_review_shell_parts.tsx` | **715** | 0 | 纯视图拆件为主 |
| TS RPC 客户端 | `nsh/workbench/src/ptiloQuickReviewClient.ts` | **287** | 0 | 包装 13 个 `quick_review.*` JSON-RPC 方法（`load/save/start/advance/previous_batch/next_saved_batch/mark_batch_read/end_batch/undo/save_preferences/reset/mark/mark_seen/save_viewport`）+ `resolveQuickReviewBatchWorks`（批 6 并发调 `PtiloArtworkFacade.illustrationDetail`） |
| **残留 TS 状态机** | `nsh/workbench/src/flutter_parity/venire_quick_review/models_and_geometry.ts` | **741** | — | **核心残留业务状态**：内置完整 `QuickReviewController`（`_batchHistory`, `_batchHistoryIndex`, `_undoStack`, `_accountId`, `_batchSeq`, `statuses`, `seenPages`, `ignoreBookmarkRead`）与 `QuickReviewBatchSnapshot` / `QuickReviewPreferences` 序列化与本地恢复逻辑 |
| UI 组件层 | `nsh/packages/venire-ui/src/components/quick_review/PtiloQuickReviewPageAdapter.tsx` | 543 | 7 | 含本地状态信号，未接 `venire-state-nshm` |
| UI 组件层 | `.../ptilo_quick_review_control_dial.tsx` | **890** | 1 | 相对 R237I（725 行）涨至 890 行，逼近 1000 行 |
| UI 组件层 | `.../PtiloStackReviewPlaygroundAdapter.tsx` | 298 | 4 | Playground 状态 |
| UI 组件层 | `.../ptilo_stack_review_playground_pane.tsx` | 273 | 4 | Playground 面板 |
| UI 组件层 | `.../ptilo_quick_review_page.tsx` | 413 | 3 | 页面局部信号 |
| UI 组件层 | `.../ptilo_scoped_quick_review.tsx` | 131 | 1 | 作用域局部信号 |
| UI 组件层 | 其余 6 个文件（`ChromeAdapter`, `StageAdapter`, `chrome`, `models`, `page_actions`, `stage`） | 2,778 | 0 | 无 `signal(` |

### 5.2 关键架构缺口（双真源问题）

1. **TSX 层零 `venire-state-nshm` 接入**：`grep` 检查 `PtiloQuickReviewShellPage.tsx`、`ptilo_quick_review_shell_parts.tsx`、`ptiloQuickReviewClient.ts` 及 `packages/venire-ui/src/components/quick_review/` 对 `venire-state-nshm` / `StateFacade` 的引用为 **0 命中**。
2. **双份状态真相并行**：`PtiloQuickReviewShellPage.tsx` 同时维护了 `QuickReviewController`（TS 内存状态机，`ctrlVersion` 手动触发重渲染）、`batchWorks` / `activeIndex` / `userEndedBatch` / `lastPersistError` 等本地 signal，以及 `ptiloQuickReviewClient.ts` 后端 RPC 同步（`backendReady()` 为真时走 RPC 再 `ctrl.restoreFromJson(...)` 灌回 TS 状态机，为假时在 TS 本地直接执行 `ctrl.startBatch/completeBatch/undoLast`）。
3. **跨桥与逐帧边界风险**：`handleTapWork` / `handleSkipWork` / `handleAdvanceIndex` 在页面层直接触发 RPC（`markQuickReviewSeenPageRpc`、`markQuickReviewWorkStatusRpc`、`saveQuickReviewViewportRpc`），缺乏由 Rust Core 统一管理的节流、revision 单调校验与松手单次提交边界。
4. **已知纯 UI 瞬态（应保留在 TSX，勿下沉 Rust）**：`pageWidth`、`showDensityPopover`、`showOptionsPanel`、`endBatchConfirmOpen`、拖拽偏移、轮盘阻尼/旋转动画、hover/press 态。

---

## 6. 下沉 / 接入任务清单与依赖（供后续实施轮拆单）

| 序号 | 任务项 | 建议归属层 | 依赖 | 验收标准 |
|---:|---|---|---|---|
| **T1** | 消歧 `nsh-71` 双份卡片 ID；将 `App.tsx` 从 711 行拆回 `<= 600` 行 | `coordinator` | 无 | 唯一卡 ID，符合 `AGENTS.md` |
| **T2** | 收口 `NSH-54`（AC #3）与 `NSH-60`（官方 `nshm` 桥接规范 ADR） | 各自认领组 | `NSH-43` / `NSH-44` | 宿主机磁盘恢复后跑通 `nsh check/test` 并定稿 `.d.ts` 生成规范 |
| **T3** | 在 `core/venire_state_core/src/domain/` 新增 `quick_review` 领域切片（复用 `ptilo-engine::quick_review_store` 语义：批次、已读、跳过、撤销栈、视口与偏好），保持零前端依赖 | `core/venire_state_core` | T2 | `cargo test -p venire_state_core` + 复用/扩展 `quick_review_zero_rpc_contract_tests.rs` |
| **T4** | 暴露薄 `nshm` 适配契约：`create_session / snapshot / dispatch(Command) / subscribe_delta / close`，并将 `ptilo-domain` 的 `layout.rs` / `filter.rs` 纯函数薄封装暴露（零手写 JSON-RPC / `*.gen.ts`） | `nsh/workbench/ext/venire-state-nshm`（或独立 `venire-quick-review-nshm`） | T3 | NSH 自动生成 `.d.ts`，`cargo test` 通过 |
| **T5** | 退场 `models_and_geometry.ts` 中的 `QuickReviewController` 业务状态机与 `ptiloQuickReviewClient.ts` 的直连 JSON-RPC 拼装；将 `PtiloQuickReviewShellPage.tsx` 收口为「订阅 `Revisioned<Snapshot>` + 松手/确认单次 `dispatch`」，仅保留 UI 瞬态（弹层开关、动画、尺寸） | `nsh/workbench/pages/` & `packages/venire-ui/src/components/quick_review/` | T4 | `grep` 验证 `quick_review/` 零业务双真源、零逐帧 RPC；单文件 `<= 1000` 行 |
| **T6** | 宿主机磁盘恢复后完成端到端验证：Rust 单测、`nsh test --target macos --offline`、同尺寸同主题真实 Flutter vs NSH 桌面与移动端截图及 `compare_parity.py` 四联图（MAE / Match `<= 12`） | 验证组（宿主机） | T5 + 磁盘清理 | 四联图与日志齐全后方可标记 `VERIFIED` |

---

## 7. 未验证项与阻塞说明

1. **磁盘容量红线**：当前 `/` 仅剩 `4.3Gi`，本轮严格未执行任何 Cargo 或 `nsh` 构建。
2. **上游依赖未完成**：`NSH-54`、`NSH-60` 仍为 `To Do`，且 `nsh-71` 存在双份卡片 ID 冲突。
3. **无实时截图与四联图**：本轮为只读盘点且无构建产物，未采集新截图、未生成四联图、无实测 MAE / Match(`<=12`)。
4. **未触碰任何源码、共享热点文件或 Telegram/Quill 会话**。

---

**任务标记**: `[V29-R242M-HEL-VERIFY-NSH71]`
**交接文件**: `nsh/migration/handoffs/20270102-0950_hel-verify-nsh71-to-coordinator_v29-r242m-quickreview-nshm-inventory.md`
