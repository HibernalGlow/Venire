# Handoff: V29-R71-NEON-NSH71B-QR-SLICE — Quick Review 与 `ptilo-domain` 零逐帧 RPC 垂直切片改造方案与最小验收测试

- **From**: `r71-neon-nsh71b-qr-slice` (R71 / Neon 架构梳理)
- **To**: `coordinator` / `all`
- **Card**: `NSH-71` 轨道 B（`backlog/tasks/nsh-71 - 三层架构垂直切片-Quick-Review-与-ptilo-domain-经薄-nshm-接入.md`，状态 `To Do`，优先级 `high`，依赖 `NSH-43` / `NSH-44` / `NSH-54` / `NSH-60`；注：R68 审计 `20261229-r68_hel-nsh69-71-audit.md` 建议重编为 `NSH-78` 以消除与轨道 A Rosier 性能卡的 ID 冲突）
- **Mode**: **只读梳理与改造方案设计**（未修改 `App.tsx`、`venire-ptilo-native`、`vendor/`、共享 `theme.json`、`venire-ui/src/index.ts`、`ledger/` 或任何业务源码；未执行 `git commit`）
- **Status**: `DESIGN_READY / NOT_VERIFIED`（仅完成只读代码审计与方案落地文档，因沙箱未挂载 `~/.cargo` / `~/.nsh`，未跑通本地 `cargo test` / `nsh test`，**不得标为 `VERIFIED`**）

---

## 1. 自主验证与环境证据

| # | 检查项 | 命令 | 退出码 | 实测结果 |
| --- | --- | --- | --- | --- |
| 1 | Zeron 连接状态 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Data dir: /Users/glow/.zeron`，`Mode: synced`，`Engine: running (pid 695)`，`IPC: not listening on 127.0.0.1:27654` |
| 2 | `App.tsx` 行数红线 | `wc -l nsh/workbench/App.tsx` | `0` | **436 行**（满足 `<= 600` 目标线与 `<= 1000` 硬上限） |
| 3 | Rust Core 零 UI/FRB 依赖静态核查 | `grep -rnE "nsh-core\|gpui\|flutter_rust_bridge" core/ptilo_rust/crates/ptilo-domain/Cargo.toml core/ptilo_rust/crates/ptilo-engine/Cargo.toml core/venire_state_core/Cargo.toml` | `0`（无匹配，输出 `ZERO_UI_OR_FRB_DEPS`） | 三大 Core 均保持零 `nsh-core` / `gpui` / `flutter_rust_bridge` 依赖 |
| 4 | 现有 `quick_review/` 文件清单 | `ls -la nsh/packages/venire-ui/src/components/quick_review/` | `0` | 共 12 个文件（4 个旧 `*Adapter.tsx` + 8 个重写后的 `ptilo_quick_review_*.tsx/.ts`） |
| 5 | Rust 基线单测离线试跑 | `CARGO_TARGET_DIR=/Volumes/BOX/nsh-target/r71-neon-nsh71b-check cargo test --manifest-path core/venire_state_core/Cargo.toml --offline && ... -p ptilo-domain --offline` | `127` | 沙箱拦截：`cargo: command not found`（本会话沙箱仅关联指定目录，未挂载 `~/.cargo` 与 `~/.nsh`，**标记待宿主复跑**） |

---

## 2. 现状源码审计：三层架构缺口与双重状态真相

### 2.1 既有无框架 Rust Core（已就绪，可直接复用）

1. **`core/ptilo_rust/crates/ptilo-engine/src/quick_review_store.rs`（含 `undo.rs`、`quick_review_history.rs`、`quick_review_import.rs`）**
   - 已实现完整 Per-Account 状态机，暴露 11 个本地方法（`QUICK_REVIEW_STORE_METHODS`）：`page_state`、`history_page`、`start_batch`、`previous_batch`、`next_saved_batch`、`end_batch`、`mark`、`mark_batch_read`、`undo`、`save_viewport`、`save_preferences`。
   - **持久化与 `~/.freya/` 兼容**：直接原位读写 SQLite `ptilo_kv_blob`（主备双命名空间 `quick_review_primary` / `quick_review_backup`），保留所有未知 JSON 字段（如老版 Flutter 的 `useStackMode`、`lastPage`），并从 `ptilo_settings_kv` 回落旧全局设置（`quickReview.source` / `mediaType` / `filterRead` / `openDetailOnTap`）。
   - **核心算法约束**：`MAX_BATCH_HISTORY = 20`、`MAX_UNDO = 200`、页级已读判定（`seenPages` + `includePartialImages` + `ignoreBookmarkRead` + `resetTombstones`）、批次完成增量撤销（`undo::complete` 仅回滚本批 `unread/viewed -> read` 差量，不覆盖无关活动）。
2. **`core/ptilo_rust/crates/ptilo-engine/src/quick_review_sources.rs`**
   - 实现 `quick_review.start` 与 `quick_review.advance`：按配额分页扫描 `following` / `bookmarks` / `history` / `both`（`interleave` 交替合并并保留 `isBookmarked`），基于 `sourceOfferedIds` 去重，并以 `expectedPreferences` / `expectedBatchSeq` / `expectedBatchIndex` 做乐观并发校验。
3. **`core/ptilo_rust/crates/ptilo-domain/src/layout.rs` & `filter.rs`**
   - 仅依赖 `serde` / `serde_json`（零 IO、零 UI、零 FRB）：提供 `pack_widget_slots`、`resolve_widget_board`、`cycle_widget_span`、`move_widget_placement` 及 `LocalRankingSecondaryFilter`、`plan_tag_batch_actions`、`filter_danmaku_items`、`resolve_paged_dedup`。
4. **`core/venire_state_core/`（Crux 0.20，ADR-0028）与 `nsh/workbench/ext/venire-state-nshm/`**
   - 当前已覆盖 5 大跨页面共享域：`AccountSync`、`LibraryGuard`（收藏/留存/屏蔽）、`Download`、`NovelProgress`、`ArtistWorkspace`。
   - `ptilo-engine/src/state_rpc.rs` 已提供 `SqliteHostEffectHandler` 落盘 `ptilo_bookmark_states` / `ptilo_account_keeps` / `ptilo_muted_*`；`venire-state-nshm` 已在 R65 直连 `VenireStateRuntime::buffered()` 并自动生成 `.nsh/types/venire-state-nshm.d.ts`。

### 2.2 当前 NSH TSX 侧问题（`quick_review/` + `PtiloQuickReviewShellPage.tsx`）

1. **严重的双重状态真相（TSX 手搓状态机）**：
   - `nsh/workbench/pages/PtiloQuickReviewShellPage.tsx` 自行维护了 `batchIndex`、`batchHistoryCount`、`activeIndex`、`hasActiveBatch`、`undoStack` 五个前端 `signal`，完全未接入 `ptilo-engine::quick_review_store`，导致：批次历史不落盘、撤销仅回退前端索引而不恢复 Rust `statuses`、`seenPages` 页级过滤与 `MAX_BATCH_HISTORY=20` 均失效。
   - `ptilo_quick_review_stage.tsx`（L180）与 `PtiloQuickReviewStageAdapter.tsx`（L95）又各自维护了一份 `history` signal，导致卡片栈内撤销与页面级撤销状态割裂。
2. **两套 UI 组件并存**：
   - `quick_review/` 下同时存在 4 个旧 `*Adapter.tsx`（仍引用 `downloads/ptilo_download_models` 的 `getDownloadScheme`）和 8 个已迁至 `nsh-m3` + `useVenireExpressiveTheme` 的 `ptilo_quick_review_*.tsx`。垂直切片应直接接入新版 `ptilo_quick_review_page.tsx` / `ptilo_quick_review_stage.tsx` / `ptilo_quick_review_control_dial.tsx`，不再向旧 Adapter 叠加业务逻辑。
3. **缺少薄 `nshm` 适配层**：
   - `nsh/workbench/ext/` 现有 `venire-state-nshm`、`venire-novel-nshm`、`venire-bubbles-nshm`，尚无 Quick Review / `ptilo-domain` 的 `nshm` 模块与自动生成 `.d.ts`。

---

## 3. 三层架构垂直切片改造方案（Rust Core → Thin NSHM → TSX UI）

### 3.1 职责划分：`venire_state_core` vs `ptilo-engine` vs `ptilo-domain`

为严守 ADR-0028 轻量投影红线（禁止把大列表/历史批次数组塞进全局 `VenireViewModel`）且不重复造轮子，三层分工如下：

| 层级 | 所在位置 | 职责边界 | 是否修改现有 Core |
| --- | --- | --- | --- |
| **Layer 1A：跨页共享域** | `core/venire_state_core`（经现有 `venire-state-nshm`） | `AccountSync`（当前活跃 `account_id`）与 `LibraryGuard`（Quick Review 内点击收藏 `SetBookmarked` / 留存 `SetKept` / 屏蔽查询 `is_artwork_muted`）。**首版垂直切片不将 `workIds`/`batchHistory` 塞入 `VenireViewModel`**；若后续需跨 Tab 展示回顾徽标，仅新增轻量 `QuickReviewSummaryView { active_batch_id, reviewed_count, total_count, can_undo }`。 | **零改动**（直接复用 R65 已接线的 `venire-state-nshm`） |
| **Layer 1B：会话状态机与领域算法** | `core/ptilo_rust/crates/ptilo-engine`（`quick_review_store` / `quick_review_sources`） + `core/ptilo_rust/crates/ptilo-domain`（`layout` / `filter`） | 批次生成、页级已读过滤、历史导航（上限 20）、单条与批次增量撤销（上限 200）、视口保存、偏好与 `ptilo_kv_blob` 主备双写；WidgetBoard 打包与作品二次筛选纯函数。 | **保持零 `nsh-core`/`gpui`/`frb` 依赖**；仅按需补 `pub` 导出或进程内句柄封装，不改 SQLite schema 与 Flutter/CMP 兼容路径 |
| **Layer 2：薄 `nshm` 适配层** | 新建 `nsh/workbench/ext/venire-quick-review-nshm/`（**不改 `venire-ptilo-native`**） | 基于 `nsh-core = "0.11.1"` 的 `#[native_module]` + `#[module]`，管理 `SessionId -> QuickReviewSession` 生命周期、路由离散 `Command`、维护单调 `revision: u64` 与增量 `subscribe`，并暴露 `PtiloDomainFacade` 纯函数。由 `nsh check --offline` 自动生成 `.nsh/types/venire-quick-review-nshm.d.ts`。 | 新增独立薄 crate；并在 `nsh/workbench/nsh.json` 注册（合入时由总控统一更新） |
| **Layer 3：TSX UI 与本地交互瞬态** | `nsh/packages/venire-ui/src/components/quick_review/` + `nsh/workbench/pages/PtiloQuickReviewShellPage.tsx` | 渲染、布局、所有 60/120fps 手势拖拽/轮盘展开/弹簧回弹动画；通过单一 `Signal<QuickReviewSnapshot>` 消费 Rust 快照；仅在手势松手确认后触发单次 `Command`。 | 消除 `PtiloQuickReviewShellPage` 与 `stage` 的平行状态机；**不改 `App.tsx`** |

### 3.2 薄 `nshm` 适配层契约设计（`venire-quick-review-nshm`）

参照 `nsh/workbench/ext/venire-novel-nshm/src/lib.rs` 与 `venire-state-nshm/src/lib.rs` 的已验证范式：

1. **Crate 依赖（零 FRB / 零 GPUI / 零手写 `.d.ts`）**：
   - `nsh-core = "0.11.1"`、`serde`、`serde_json`、`rusqlite`
   - `ptilo-domain = { path = "../../../../core/ptilo_rust/crates/ptilo-domain" }`
   - `ptilo-engine = { path = "../../../../core/ptilo_rust/crates/ptilo-engine" }`（只调 `quick_review_store::try_dispatch_quick_review_store`、`quick_review_sources` 与 `desktop_storage_ext` 的表初始化，不引入任何 Flutter 绑定）
2. **模块注册**：
   ```rust
   #[native_module("venire-quick-review-nshm")]
   fn native(registry: &mut Registry) {
       registry.module::<QuickReviewFacade>();
       registry.module::<PtiloDomainFacade>();
   }
   ```
3. **`QuickReviewFacade` 5 个核心会话方法（1:1 对齐 NSH-71 AC#2）**：
   - `create_session(account_id: i64, db_path: String) -> String`
     - 打开（或复用）`~/.freya/` 下 Ptilo SQLite 数据库，初始化 `ptilo_kv_blob` / `ptilo_settings_kv`，加载 `quick_review.page_state` 与 `quickReview.controlConfig` / `quickReview.presentation` / `ptiloExtensions.completeBatchAdvances` / `quickReview.autoEnterReview`，分配递增 `session_id: u32`，返回 `{ ok, session_id, revision: 1, snapshot }`。
   - `snapshot(session_id: u32) -> String`
     - 返回当前 `{ ok, revision, snapshot }`（只读投影，不含原始数据库句柄）。
   - `dispatch(session_id: u32, command_json: String) -> String`
     - 同步处理所有本地持久化命令（单次原子事务 + `revision += 1` 仅在 `changed == true` 时递增）：
       - `StartBatch { candidates, source?, track_source?, continue_source?, expected_batch_seq?, expected_batch_index? }`
       - `PreviousBatch`
       - `NextSavedBatch { undo_from_batch_id? }`
       - `EndBatch`
       - `MarkWork { work_id, status: "unread" | "viewed" | "read" | "skipped" }`
       - `CommitCardSwipe { work_id, status, batch_id, current_index }`（**复合命令**：单次跨桥同时完成标记与索引落盘，避免松手触发 2 次 RPC）
       - `MarkBatchRead`
       - `Undo`
       - `SaveViewport { batch_id, scroll_index?, scroll_offset?, current_index? }`
       - `SavePreferences { preferences }`
       - `SaveControlConfig { control_config_json, presentation?, auto_advance?, auto_enter_review? }`（写入 `ptilo_settings_kv`，同时保持 legacy 4 槽键兼容）
     - 返回 `{ ok, changed, revision, snapshot, extra?, error? }`。
   - `subscribe(session_id: u32, since_revision: u32) -> String`
     - 与 `StateFacade.subscribe` 同构：仅当 `current_revision > since_revision` 时返回 `{ revision, changed: true, snapshot }`，否则 `{ revision, changed: false }`，避免无变更重绘。
   - `close(session_id: u32) -> String`
     - 从全局 `SESSIONS: OnceLock<Mutex<HashMap<u32, QuickReviewSession>>>` 移除并关闭 SQLite 连接，返回 `{ ok: true, session_id, closed }`。
   - （异步扩展）`dispatch_async(session_id: u32, command_json: String) -> Promise<String>`：仅用于需要远端分页拉源的 `FetchStart` / `FetchAdvance`（走 `VendorPixivService::quick_review_fetch`），不阻塞 UI 线程。
4. **`PtiloDomainFacade` 纯函数方法**：
   - `pack_widget_slots(items_json: String, columns: u32) -> String`
   - `resolve_widget_board(saved_json: String, defaults_json: String) -> String`
   - `cycle_widget_span(items_json: String, id: String, allowed_spans_json: String) -> String`
   - `move_widget_placement(items_json: String, id: String, delta: i32) -> String`
   - `filter_works(works_json: String, filter_json: String, ai_tag_assist: bool) -> String`
   - `plan_tag_batch_actions(input_json: String) -> String`
   - `filter_danmaku(items_json: String, filter_spam: bool, filter_empty: bool) -> String`

### 3.3 TSX UI 接入方案（单向快照流，消除双重真相）

1. **在 `nsh/packages/venire-ui/src/components/quick_review/` 新增 `quick_review_session_controller.ts`（纯 TS 控制器，不碰 `venire-ui/src/index.ts` 与 `App.tsx`）**：
   - 定义可注入的 `QuickReviewTransport` 接口（生产默认绑定自动生成的 `QuickReviewFacade`，测试可注入 Spy/Fake Transport 统计跨桥次数）。
   - 内部持有唯一权威信号 `snapshotSig = signal<QuickReviewSnapshot>(initial)` 与 `revisionSig = signal<number>(0)`。
   - 每次 `dispatch(cmd)` 成功后仅当 `res.revision > revisionSig()` 时更新 `snapshotSig.set(res.snapshot)`，所有派生态（`hasActiveBatch`、`currentBatch`、`reviewedCount`、`canUndo`、`canGoPreviousBatch`、`canGoNextSavedBatch`、`controlConfig`、`presentation`）均为只读 getter，杜绝本地平行副本。
2. **改造 `ptilo_quick_review_stage.tsx`**：
   - **移除真实模式下的本地 `history` signal**：撤销按钮的 `disabled` 状态直接绑定 `props.canUndo`（来自 Rust `undoStack.length > 0`），点击调用 `props.onUndo?.()`，不再各自维护第二套撤销栈。
   - **保留并强化本地瞬态信号**：`phase`（`collapsed` / `dragging` / `expanded` / `settlingReturn`）、`dragOffsetY`、`dragProgress`、`settleTarget`、`springVelocity` 全部 100% 留在组件本地 `signal`，只在 `onDragEnd` 落定且判定为 `switchNext` 时回调一次 `props.onCommitCardAdvance(currentWorkId, nextIndex)`。
3. **改造 `ptilo_quick_review_control_dial.tsx`**：
   - 轮盘长按计时（`longPressDelayMs`）、展开进度、手指划过的 `hoveredPetalIndex`、弹簧动画全部留在 TSX 本地；仅在松手且命中有效非 `none` 扇叶时调用一次 `props.onDispatchAction(action)`。
   - `Customizer` 滑块/按钮调整参数时，先更新本地草稿 `draftConfig` 做 60fps 实时预览；松手/点击「保存」时才触发一次 `SaveControlConfig` 命令落盘。
4. **改造 `nsh/workbench/pages/PtiloQuickReviewShellPage.tsx`（壳层瘦身）**：
   - 删除手搓的 `batchIndex` / `batchHistoryCount` / `activeIndex` / `hasActiveBatch` / `undoStack` signals，改为挂接 `QuickReviewSessionController`；收藏/留存回调透传至 `venire-state-nshm` 的 `StateFacade.dispatch(LibraryGuardEvent)`。
   - `App.tsx` 保持 **436 行零改动**。

---

## 4. 严格交互性能边界：零逐帧 RPC 规范

| 交互场景 | 高频过程态（100% TSX UI 线程，**0 次跨桥**） | 离散确认点（仅此时触发跨桥，**每次 `<= 1` 次 RPC**） | 违禁反模式（严禁出现） |
| --- | --- | --- | --- |
| **卡片栈下滑切卡 / 深拉展开** | `pointerDown` → 每帧 `dragY`、`rotation`、`scale`、`DragThresholdIndicatorPill` 进度条与 `target` 切换、松手未达阈值的弹簧回弹 | 松手且 `target === "switchNext"` 时发 **1 次** `CommitCardSwipe { workId, status: "viewed", batchId, currentIndex }`；若 `target === "expandStack"` 或 `returnToCollapsed`，**0 次 RPC** | 禁止在 `onPointerMove` / `requestAnimationFrame` 中调用 `save_viewport` 或 `dispatch` |
| **Control Dial 轮盘拖拽** | 长按触发计时、扇叶径向展开动画、手指在 1..8 扇叶间滑动切换高亮 `hoveredIndex`、取消松手收起 | 手指松开落在可用扇叶上时发 **1 次**对应动作（如 `MarkBatchRead` / `PreviousBatch` / `EndBatch`）；拖回中心取消为 **0 次 RPC** | 禁止将 `hoveredPetalIndex` 或展开角度同步给 Rust |
| **瀑布流 / 信息流滚动** | 连续滚动期间的 `scrollIndex` / `scrollOffset` 全部由 NSH 原生 `Scroll` 维护 | 仅在 `onScrollEnd`（debounce `>= 500ms`）或组件卸载 `onCleanup` 时发 **1 次** `SaveViewport` | 禁止在 `onScroll` 每帧回调中直接 `dispatch("save_viewport")` |
| **轮盘自定义器调参** | 拖动半径/按键尺寸/延迟微调时的 `qr-dial-preview` 实时渲染 | 松手或点击「保存」时发 **1 次** `SaveControlConfig` | 禁止每次 `+4`/`-4` 连续拖动帧都写 SQLite |

---

## 5. 最小验收测试矩阵（对齐 NSH-71 AC#1 ~ AC#4）

### 5.1 Gate 1 — 零反向依赖与架构红线（静态门禁，对应 AC#1）

- `cargo tree --manifest-path core/ptilo_rust/Cargo.toml -p ptilo-domain -p ptilo-engine | grep -E "nsh-core|gpui|flutter_rust_bridge"` → 必须无匹配（退出码 `1`）。
- `cargo tree --manifest-path core/venire_state_core/Cargo.toml | grep -E "nsh-core|gpui|flutter_rust_bridge"` → 必须无匹配。
- `wc -l nsh/workbench/App.tsx` `<= 600`；`git status --short vendor/` 为空。

### 5.2 Gate 2 — Rust 核心与薄 `nshm` 单元/集成测试（对应 AC#2, AC#4）

在复用既有单测（`core/venire_state_core` 14 项、`ptilo-domain` `layout`/`filter` 单测、`ptilo-engine` `quick_review_store` + `undo_tests` + `quick_review_sources`）基础上，于 `nsh/workbench/ext/venire-quick-review-nshm/tests/qr_session_roundtrip.rs` 落地 **6 个最小验收用例**：

1. **`session_lifecycle_and_subscribe_revision`**：`create_session` → `snapshot` → `subscribe(rev)` 返回 `changed: false` → `dispatch(StartBatch)` 后 `revision` 严格递增且 `subscribe(old_rev)` 返回新快照 → `close` 后再次访问返回 `invalid_session`。
2. **`batch_switch_history_and_end_batch`**：连续 `StartBatch` 3 批 → `PreviousBatch` 回退 → `NextSavedBatch` 前进 → `EndBatch` 退出当前批次且历史保留。
3. **`mark_and_undo_single_and_batch_delta`**：单条 `MarkWork("skipped")` 后 `Undo` 恢复 `unread`；`MarkBatchRead` 后 `Undo` 仅回滚本批增量，保留人工 `skipped` 与无关作品状态。
4. **`freya_sqlite_compat_and_unknown_fields_roundtrip`**：在临时目录构造与 `~/.freya/` 同构的 SQLite（含老版 Flutter 字段 `useStackMode: true`、`lastPage: null` 及 legacy `quickReview.*` 设置），执行 `CommitCardSwipe` + `SaveControlConfig`，`close` 后重开新会话验证数据完整持久化且未知字段零丢失。
5. **`stale_optimistic_concurrency_no_revision_bump`**：传入过期 `expectedBatchSeq` 调用 `StartBatch`，断言 `changed == false` 且 `revision` 不递增。
6. **`ptilo_domain_layout_and_filter_facade`**：经 `PtiloDomainFacade` 调用 `pack_widget_slots`、`resolve_widget_board`、`filter_works`、`plan_tag_batch_actions`，断言结果与直调 `ptilo-domain` 逐字段一致。

### 5.3 Gate 3 — NSH TSX 集成测试与零逐帧 RPC 硬断言（对应 AC#3, AC#4）

新增 `nsh/workbench/QuickReviewNshmSlice.test.tsx`，注入可计数的 `QuickReviewTransport` Spy（及真 `QuickReviewFacade` 冒烟用例），覆盖 **5 个最小验收用例**：

1. **`zero_per_frame_rpc_card_drag_cancel`**：模拟卡片栈 `pointerDown` + **60 次** `pointerMove`（未达切卡阈值）+ `pointerUp` 回弹 → 断言 `transport.dispatchCalls === 0`，同时 UI `DragThresholdIndicatorPill` 进度与状态正确刷新。
2. **`zero_per_frame_rpc_card_drag_commit`**：模拟 `pointerDown` + **60 次** `pointerMove`（超过切卡阈值）+ `pointerUp` → 断言移动期间 `dispatchCalls === 0`，松手后 `dispatchCalls === 1`（单次 `CommitCardSwipe`），且 UI `currentIndex` / `reviewedCount` 由返回的 Rust 快照驱动。
3. **`zero_per_frame_rpc_control_dial_drag`**：模拟轮盘长按展开 + **30 次**跨扇叶滑动 + 取消松手 → `dispatchCalls === 0`；再次展开滑动至 `complete_batch` 松手 → `dispatchCalls === 1`。
4. **`batch_switch_undo_and_dial_persistence_e2e`**：验证 `StartBatch` → `MarkWork` → `Undo` → `PreviousBatch` → 修改轮盘配置并保存 → 重建会话后从同一临时 `~/.freya/` SQLite 恢复全部状态。
5. **`existing_quick_review_regression`**：回归既有 `QuickReviewDial.test.tsx` 与 `PtiloQuickReviewDeadButtons.test.tsx` 全绿。

---

## 6. 待宿主复跑的验证命令清单（供下一轮实施/总控验收）

当前会话因沙箱未挂载 `~/.cargo` / `~/.nsh` 无法直接运行 `cargo` / `nsh`，实施完成或宿主复核时按以下顺序执行（遵循外部 SSD `CARGO_TARGET_DIR` 与 `COPYFILE_DISABLE=1` 规则）：

```bash
export COPYFILE_DISABLE=1
export CARGO_HOME=/Users/glow/.cargo RUSTUP_HOME=/Users/glow/.rustup
export PATH="/Users/glow/.local/bin:/Users/glow/.nsh/bin:/Users/glow/.rustup/toolchains/nightly-aarch64-apple-darwin/bin:/Users/glow/.cargo/bin:$PATH"

# 1. 基线 Rust Core 零依赖与单测验证
CARGO_TARGET_DIR=/Volumes/BOX/nsh-target/nsh71b cargo test --manifest-path core/venire_state_core/Cargo.toml --offline
CARGO_TARGET_DIR=/Volumes/BOX/nsh-target/nsh71b cargo test --manifest-path core/ptilo_rust/Cargo.toml -p ptilo-domain --offline
CARGO_TARGET_DIR=/Volumes/BOX/nsh-target/nsh71b cargo test --manifest-path core/ptilo_rust/Cargo.toml -p ptilo-engine quick_review --offline

# 2. 薄 nshm crate 落地后单测与 .d.ts 自动生成校验
CARGO_TARGET_DIR=/Volumes/BOX/nsh-target/nsh71b cargo test --manifest-path nsh/workbench/ext/venire-quick-review-nshm/Cargo.toml --offline
cd nsh/workbench && CARGO_TARGET_DIR=/Volumes/BOX/nsh-target/nsh71b nsh check --offline

# 3. TSX 零逐帧 RPC 与回归测试
cd nsh/workbench && CARGO_TARGET_DIR=/Volumes/BOX/nsh-target/nsh71b nsh test --offline QuickReviewNshmSlice.test.tsx QuickReviewDial.test.tsx PtiloQuickReviewDeadButtons.test.tsx
```

---

## 7. AGENTS.md 红线核对

- 未修改 `nsh/workbench/App.tsx`（保持 `436 <= 600` 行）。
- 未修改 `nsh/workbench/ext/venire-ptilo-native/`、`vendor/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`。
- 未执行 `git commit`。
