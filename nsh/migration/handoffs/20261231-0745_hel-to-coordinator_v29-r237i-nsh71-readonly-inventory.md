# NSH-71 只读盘点与独立交接（三层架构垂直切片：Quick Review 与 ptilo-domain 经薄 nshm 接入）

- **Task Tag**: `[V29-R237I-HEL-NSH-71]`
- **Date**: 2026-12-31
- **Status**: `INVENTORY_COMPLETE / PENDING_DEPS_AND_HOST_VERIFY`（未标 `VERIFIED`，未改源码，未 `git commit`）
- **Card Path**: `backlog/tasks/nsh-71 - 三层架构垂直切片-Quick-Review-与-ptilo-domain-经薄-nshm-接入.md`
- **ID Collision Warning**: `backlog/tasks/` 下存在**两份** `nsh-71` 卡片：
  1. `nsh-71 - 三层架构垂直切片-Quick-Review-与-ptilo-domain-经薄-nshm-接入.md`（本卡，`To Do`，`priority: high`，`dependencies: [NSH-43, NSH-44, NSH-54, NSH-60]`）
  2. `nsh-71 - Rosier-架构对标性能验收-20-万索引-2-万图库-60FPS-超大图局部高清缩放.md`（重复 ID 冲突，需协调者按 ordinal / 新 ID 消歧）

---

## 1. 依赖状态矩阵

| 依赖卡 | 状态 | 备注 |
|---|---|---|
| `NSH-43` | `Done` | `2026-12-31 08:20` 完成（`@neon-nsh43`，commit `e31a7675f354b726ff824226852436433dc85012`）；`core/venire_bubbles_core` 与 `core/venire_novel_core` 已剥离 FRB，`bindings/venire_*_frb` 独立 |
| `NSH-44` | `Done` | `2026-12-31 08:30` 完成（`@neon-nsh44`，4 项 AC 全 `[x]`）；`venire-state-nshm` 已暴露 `dispatch` / `subscribe` / `get_view_model` / `execute` 及 `image_detail` / `widget_board` |
| `NSH-54` | `To Do` | `2026-12-28 18:35`（AC #1/#2 `[x]`，AC #3 `[ ]`）；参考交接 `20261231-r234_hel-nsh54-quickreview.md`，R234 为 `PARTIAL`（缺宿主机截图与 `cargo`） |
| `NSH-60` | `To Do` | `2026-12-28 18:43`（AC #1–#4 全 `[ ]`） |

因 `NSH-54` 与 `NSH-60` 尚未完成，本轮严格执行**只读盘点 + 独立交接**，未改动任何源码或共享热点文件（`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`nsh/workbench/App.tsx`、`vendor/`）。

---

## 2. 三层架构文件与函数映射

### 2.1 Rust Core 层（`core/` 与 `vendor/ptilo/rust/`）

> 注：`core/ptilo_rust` 为指向 `../vendor/ptilo/rust` 的符号链接。

| 模块 | 文件路径 | 依赖纯度 | 关键导出 / 契约 |
|---|---|---|---|
| `ptilo-domain` | `vendor/ptilo/rust/crates/ptilo-domain/Cargo.toml` | 纯 Rust（仅 `serde` / `serde_json`，零 `nsh-core` / `gpui` / `flutter_rust_bridge`） | `src/`: `downloads.rs`, `filter.rs`, `layout.rs`, `lib.rs`, `library.rs`, `models.rs`, `path_planner.rs`, `stats.rs` |
| `ptilo-domain::layout` | `vendor/ptilo/rust/crates/ptilo-domain/src/layout.rs` | 纯 Rust | `WidgetPlacementInput`, `WidgetSlotRect`, `WidgetPackResult`, `pack_widget_slots(items, columns)`, `resolve_widget_board(saved, defaults)`, `cycle_widget_span(items, id, allowed_spans)`, `move_widget_placement(items, id, delta)` |
| `ptilo-domain::filter` | `vendor/ptilo/rust/crates/ptilo-domain/src/filter.rs` | 纯 Rust | `LocalRankingSecondaryFilter`（`active_count`, `is_active`, `matches`, `filter_works`）, `has_ai_tag`, `extract_users_iri_bucket`, `accepts_date_range`, `TagBatchPlanInput`, `TagBatchPlan`, `normalize_tag_name`, `plan_tag_batch_actions`, `DanmakuFilterItem`, `DanmakuClassifiedItem`, `is_danmaku_spam`, `filter_danmaku_items`, `resolve_paged_dedup` |
| `ptilo-engine`（Quick Review Store） | `vendor/ptilo/rust/crates/ptilo-engine/src/quick_review_store.rs`（及 `quick_review_history.rs`、`quick_review_import.rs`） | `rlib` / `cdylib`；零 `nsh-core` / `gpui` / `flutter_rust_bridge` | `QUICK_REVIEW_STORE_METHODS`: `quick_review.page_state`, `quick_review.history_page`, `quick_review.start_batch`, `quick_review.previous_batch`, `quick_review.next_saved_batch`, `quick_review.end_batch`, `quick_review.mark`, `quick_review.mark_batch_read`, `quick_review.undo`, `quick_review.save_viewport`, `quick_review.save_preferences`。入口：`try_dispatch_quick_review_store(conn, method, params, now_ms)`, `apply_legacy_preferences(conn, state)`, `import_read_marks`。持久化：SQLite `ptilo_kv_blob`（`quick_review_primary` / `quick_review_backup`，按 `accountId` 区分；`MAX_BATCH_HISTORY = 20`, `MAX_UNDO = 200`, `STATES = &["unread", "viewed", "read", "skipped"]`） |
| `ptilo-engine`（Quick Review Sources） | `vendor/ptilo/rust/crates/ptilo-engine/src/quick_review_sources.rs` | 同上 | `QUICK_REVIEW_SOURCE_METHODS`: `quick_review.start`, `quick_review.advance`；入口 `VendorPixivService::quick_review_fetch(method, params)`（兼容层另见 `src/ptilo_compat_sync/quick_review.rs`） |
| `venire_state_core` 契约测试 | `core/venire_state_core/tests/quick_review_zero_rpc_contract_tests.rs` | 纯 Rust 测试（26005 bytes） | 已验证零逐帧 RPC 不变量：`AccountSync` + `LibraryGuard`、幂等性、`progress_throttle` 旁路、`HydrateAccountLibrary`、轻量 `Revisioned<VenireViewModel>`（不含 `workIds` / `batchHistory` / `dragOffsetY` / `hover` / `scroll`） |

### 2.2 薄 `nshm` 适配层（`nsh/workbench/ext/`）

现存目录：`venire-breeze-ffi`, `venire-breeze-native`, `venire-bubbles-nshm`, `venire-novel-nshm`, `venire-ptilo-native`, `venire-quill-native`, `venire-reader`, `venire-skwir-native`, `venire-state-nshm`, `venire-wulfperl-ffi`, `venire-wulfperl-native`。

- **缺失**：尚无独立的 `venire-quick-review-nshm` 或 `ptilo-domain-nshm` crate。
- **现有可复用/参照**：
  - `venire-state-nshm`（`nsh-core = "0.11.1"`, `venire_state_core`）：暴露 `StateFacade`（`dispatch(event_json)`, `subscribe(since_revision: u32)`, `get_view_model()`, `async execute(command_json)`, `image_detail(request_json)`, `widget_board(request_json)`）。其中 `widget_board.rs` 直接调用 `venire_state_core::widget_protocol::query(&runtime, raw)`。
  - `venire-ptilo-native`（`nsh-core = "0.11.1"`, `venire_source_core`, `libc`）：经 `dlopen`/`dlsym` 动态加载 `libptilo_uniffi.dylib`（`ptilo_vendor_pixiv_dispatch_json` / `ptilo_uniffi_c_dispatch_json`），暴露 `PtiloBackend`（`backend_status`, `init_android_paths`, `android_path_status`, `dispatch_json`, `dispatch_json_sync`）及 `facades::*`、`prisma_facade`。
  - `venire-novel-nshm`（`nsh-core = "0.11.1"`, `venire_novel_core`, `default-features = false`）：纯 Core 薄 `nshm` crate 参考模板。

### 2.3 NSH TSX UI 层（`nsh/packages/venire-ui/src/components/quick_review/`）

- `nsh/workbench/App.tsx`：`555` 行（符合 `<= 600` 行约束）。
- Quick Review 组件总计 `5680` 行，单文件均 `<= 1000` 行：

| 文件 | 行数 |
|---|---:|
| `PtiloQuickReviewChromeAdapter.tsx` | 507 |
| `PtiloQuickReviewPageAdapter.tsx` | 535 |
| `PtiloQuickReviewStageAdapter.tsx` | 471 |
| `PtiloStackReviewPlaygroundAdapter.tsx` | 299 |
| `ptilo_quick_review_chrome.tsx` | 418 |
| `ptilo_quick_review_control_dial.tsx` | 725 |
| `ptilo_quick_review_models.ts` | 690 |
| `ptilo_quick_review_page.tsx` | 413 |
| `ptilo_quick_review_page_actions.tsx` | 181 |
| `ptilo_quick_review_stage.tsx` | 482 |
| `ptilo_scoped_quick_review.tsx` | 131 |
| `ptilo_stack_review_playground_pane.tsx` | 273 |

- **接线缺口**：对 `nsh/packages/venire-ui/src/components/quick_review/` 检索 `venire-state-nshm`、`venire-ptilo-native`、`dispatch_json` 均为 **0 命中**，TSX UI 层尚未接入薄 `nshm` Snapshot / Command。

---

## 3. 零逐帧 RPC 边界规范（落地清单）

1. **UI 线程本地瞬态（禁止跨桥）**：拖拽偏移（`dragOffsetY`）、轮盘旋转/阻尼弹簧、hover/press 反馈、滚动位置插值全部留在 TSX / UI 渲染线程本地状态。
2. **薄 `nshm` 唯一提交边界**：建议按 `venire-novel-nshm` 模板新增/收口薄适配（避免重型逻辑下沉到 TSX），对外仅暴露会话级接口（`create_session` / `snapshot` / `dispatch(Command)` / `subscribe` / `close`），或在手势释放/按钮确认时单次提交 `quick_review.mark`、`quick_review.undo`、`quick_review.save_viewport`、`quick_review.save_preferences` 等低频 `Command`。
3. **轻量 `Snapshot`**：ViewModel 订阅保持 `Revisioned<VenireViewModel>` 形态，不包含 `workIds` 全量列表、`batchHistory` 全量历史或逐帧交互字段。
4. **纯领域复用**：排布与过滤计算优先直接调用 `ptilo-domain`（`layout.rs` / `filter.rs`），不经 FRB 或 UniFFI 绕行。

---

## 4. 本轮可执行验证记录

| 命令 / 检查 | 退出码 | 结果 |
|---|---:|---|
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Mode: synced`, `Engine: running (pid 695)`, `IPC: not listening on 127.0.0.1:27654`（未翻阅/输出私密配置） |
| `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline QuickReviewDial.test.tsx`（cwd: `nsh/migration/screenshots/group_nsh54_quickreview_r213f`） | `0` | `12 tests: 12 passed, 0 failed (235ms)` |
| `wc -l nsh/workbench/App.tsx nsh/packages/venire-ui/src/components/quick_review/*` | `0` | `App.tsx` 555 行；`quick_review/*` 共 5680 行，全部单文件 `<= 1000` |
| `grep` (`venire-state-nshm` / `venire-ptilo-native` / `dispatch_json`) in `quick_review/` | `0` | 均为 0 命中 |
| 工具链检查（`which cargo rustc uv python3`） | `0` | 找到 `python3` 与 `nsh`（87965952 bytes）；**`cargo`、`rustc`、`uv` 不在当前沙盒 PATH** |
| 基线与对比图检查 | `0` | Flutter 基线已存在：`nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-quickReview.png`（1105445 bytes）、`mobile/tab-quickReview.png`（725291 bytes）；`group_quick_review_shell_real/compare/` 已有 6 张壳层四联图；`group_quick_review_real/compare/` **为空** |

### 阻塞项（不可标 `VERIFIED` 原因）
1. 上游依赖 `NSH-54`、`NSH-60` 未完成；`nsh-71` 卡片 ID 存在双份冲突。
2. 沙盒 PATH 缺少 `cargo`、`rustc`、`uv`，无法运行 Rust 契约测试与 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py`。
3. 参照 R234 同宿主机记录，macOS 实时截图 harness 在无 WindowServer 连接环境会触发 `com.apple.hiservices-xpcservice` 错误，且 `nsh/workbench/` 内运行 `nsh test` 会因 `.nsh` 报 `os error 17`。
4. 尚无真实页面级 NSH 截图与桌面/移动端四联图 MAE / Match(`<=12`)。

---

## 5. 宿主机剩余验收步骤（待 `NSH-54` / `NSH-60` 完成后执行）

1. **消歧卡片 ID**：协调者为 `nsh-71` 冲突卡片之一分配新 ID 或明确 ordinal。
2. **Rust Core 与零逐帧契约测试**（宿主机含 `cargo`/`rustc`）：
   ```bash
   CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
     cargo test -p venire_state_core --test quick_review_zero_rpc_contract_tests
   CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
     cargo test -p ptilo-domain
   ```
3. **NSH 薄适配接线后复测**：确认 `quick_review/` 经薄 `nshm` 接入（无逐帧 RPC），并运行：
   ```bash
   CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
     /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline QuickReviewParity.test.tsx
   ```
4. **桌面 & 移动同尺寸同主题同状态截图与四联图对比**：
   ```bash
   uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py \
     nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-quickReview.png \
     <nsh_desktop_png> \
     nsh/migration/screenshots/group_quick_review_real/compare/4panel_nsh71_desktop.png \
     "NSH-71 Quick Review Desktop"

   uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py \
     nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-quickReview.png \
     <nsh_mobile_png> \
     nsh/migration/screenshots/group_quick_review_real/compare/4panel_nsh71_mobile.png \
     "NSH-71 Quick Review Mobile"
   ```
5. 回收真实 MAE 与 Match(`<=12`)、检查 `App.tsx <= 600` 与 `nsh-m3 0.3.3` 复用后，方可评估将 `NSH-71` 推进至 `VERIFIED`。
