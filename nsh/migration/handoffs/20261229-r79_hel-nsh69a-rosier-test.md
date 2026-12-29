# 20261229-r79_hel-nsh69a-rosier-test — NSH-69 轨道 A：Rosier 缩略图调度 / 96MB 预算引擎导出核查与 Rust 单测覆盖清单

- **任务 ID**：`V29-R79-HEL-NSH69A-ROSIER-TEST`（Helium · `--neon-limited`）
- **承接文档**：`nsh/migration/handoffs/20261229-r74_neon-nsh69a-crate.md`
- **关联任务**：`backlog/tasks/nsh-69 - Rosier-缩略图调度与内存预算引擎接入-NSH-图库-轻重线程池-可见集重排-96MB-ThumbCache.md`
- **状态**：`NO_TS_MODULE_FOUND` / `RUST_AUDIT_COMPLETE`（**未创建** `nsh/workbench/RosierThumbBudget.test.ts`，因 `core/` 与 `nsh/` 均无对应的 TS/TSX 导出模块；按任务要求输出完整真实导出核查与 Rust 单测覆盖清单）
- **约束合规**：
  - 未执行 `git commit`
  - 未修改 `vendor/`（`vendor/ptilo` `?`、`vendor/rossi` `m` 为既有状态，本任务零改动）
  - 未触碰共享热点：`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`nsh/workbench/App.tsx`（实测 `437` 行 `<= 600`）
  - 无需写 `done_queue.jsonl`

---

## 1. 只读导出核查结果（`core/` 与 `nsh/`）

| 检查范围 | 扫描结果 | 结论 |
|---|---|---|
| `core/`（全部 crate） | 未检出 `*rosier*` / `*thumb*` 目录或 `ThumbCache`、`ThumbScheduler`、`thumb_pool`、`BUDGET_BYTES`、`SMALL_BUDGET_BYTES`、`plan_viewport_frame`、`ReadBudgetGate` 符号 | 尚未下沉到 `core/` |
| `nsh/workbench/ext/venire-wulfperl-ffi/src/lib.rs` | `dispatch_internal` 仅处理 7 个命令：`status`、`available_roots`、`list_directory`、`tag_index`、`edit_tag`、`open_source`、`render_page` | 尚未暴露任何 `thumb_*` FFI 命令 |
| `nsh/workbench/ext/venire-wulfperl-native/src/lib.rs` | `WulfperlBridge` 仅向 NSH/TS 暴露 `backend_status`、`available_roots`、`list_directory`、`tag_index`、`edit_tag`、`open_source`、`render_page`；仅在 Rust 侧新增 `pub mod thumb_pool;` | **无 TSX/TS 桥接导出**；仅纯 Rust 模块导出 |
| `nsh/workbench/src/wulfperlBackend.ts` | 仅封装上述 7 个 Wulfperl/Skwir 桥接调用及 `formatBytes` | 无 `ThumbCache` / `ThumbScheduler` / 96MB 预算 TS 导出 |
| `nsh/packages/`（含 `reader-kit/src/rossi/`） | 无 `*thumb*` / `*rosier*` TS/TSX 模块（`reader-kit/src/rossi/` 为阅读器主图裁剪 `rossi_tile_crop_planner.ts` 与翻页 LRU `rossi_reader_lru.ts`，非网格缩略图 96MB 调度引擎） | **无 TS 模块** |

### 当前唯一真实导出（纯 `std` Rust）

位于 `nsh/workbench/ext/venire-wulfperl-native/src/thumb_pool/mod.rs`：

- **来自 `cache.rs`（`572` 行）**：
  - 常量：`BUDGET_BYTES` (`96 << 20`)、`SMALL_BUDGET_BYTES` (`24 << 20`)、`WHOLE_FLAG` (`1 << 31`)、`SMALL_PX` (`160`)、`SQUARE_PX` (`320`)、`MEDIUM_PX` (`512`)、`LARGE_PX` (`768`)、`APART_EPOCH` (`1 << 63`)
  - 纯函数：`side_px(u32)`、`is_whole(u32)`、`is_apart(u64)`
  - 类型与方法：`Ask`、`ThumbCache<T>`（`new`、`apart`、`side`、`epoch`、`len`、`is_empty`、`in_use`、`get`、`failed`、`is_stale`、`ahead_len`、`needs`、`budget_bytes`、`estimated_tile_bytes`、`capacity`、`estimated_held_bytes`、`begin_frame`、`saw`、`want_ahead`、`clear`、`set_small`、`set_side`、`remap`、`ask`、`mark_submitted`、`take`、`evict`、`finish`）
- **来自 `scheduler.rs`（`556` 行）**：
  - 常量：`MIN_HEAVY_WORKERS` (`4`)、`FEW_WORKERS` (`4`)、`READ_BUDGET_BYTES` (`512 << 20`)、`SMALL_READ_BUDGET_BYTES` (`128 << 20`)
  - 纯函数：`heavy_workers(usize)`、`plan_viewport_frame(&mut ThumbCache<T>, Viewport) -> Ask`
  - 类型与方法：`ScrollDir`、`Viewport`、`JobKey`、`JobClass`、`ThumbJob`、`SchedulerStats`、`ThumbScheduler`（`new`、`set_low_memory`、`worker_allowed`、`set_wanted`、`dequeue_light`、`dequeue_heavy`、`handoff_to_heavy`、`confirm_wanted_before_io`、`finish`、`stats`）、`ReadBudgetGate` / `ReadPermit`（`new`、`held_bytes`、`enter`）

---

## 2. Rust 单测覆盖清单（共 13 项，均已存在于 `thumb_pool/`）

### `thumb_pool::cache::tests`（6 项）

| # | 测试名 | 覆盖行为与断言点 |
|---:|---|---|
| 1 | `capacity_matches_96mb_and_24mb_budget_formulas` | `96 MiB` / `24 MiB` 预算；`320px` 方格（245 / 61）、`512px` 方格（96）、`768px` 方格（floor 96）、`768px | WHOLE_FLAG`（floor 48 / 低内存 floor 12） |
| 2 | `eviction_enforces_96mb_budget_while_sparing_visible_and_ahead` | 超 `96 MiB` 预算按 FIFO 淘汰（`[6, 7, 8, 9]`），严格保护 `visible`（0）与 `ahead`（1..=5），`estimated_held_bytes() <= BUDGET_BYTES` |
| 3 | `want_ahead_caps_prefetch_to_prevent_thrashing` | `960px`（floor 96）多帧（16 帧）迭代收敛，`ask.tiles` 为空、`total_decoded <= cap`、可见项 0..12 全命中 |
| 4 | `set_side_keeps_visible_as_stale_and_drops_offscreen` | `320px -> 512px` 缩放保留可见项为 `stale`、释放离屏项、拒绝旧 `epoch` 回调、新 `epoch` 到达后替换并返回旧句柄 |
| 5 | `remap_preserves_surviving_tiles_and_rejects_old_epoch_results` | 插入/删除重映射后保留存活项与 `failed` 标记，丢弃被删项与重映射前旧 `epoch` 回调 |
| 6 | `ask_dedup_changes_when_immediately_evicted_result_arrives` | 刚到达即被淘汰的项因 `results` 计数递增导致前后 `Ask` 不相等，防止去重吞掉重试 |

### `thumb_pool::scheduler::tests`（6 项）

| # | 测试名 | 覆盖行为与断言点 |
|---:|---|---|
| 7 | `idle_viewport_prioritizes_first_screen_before_prefetch` | `ScrollDir::Idle` 首屏未齐时零预取；首屏齐后按 `2*page↓` 然后 `1*page↑`（近邻优先）预取 |
| 8 | `directional_scroll_prefetches_only_in_travel_direction` | `ScrollDir::Down` 仅向后预取 `14..30`；`ScrollDir::Up` 仅向前逆序预取 `(0..10).rev()` |
| 9 | `heavy_queue_reranks_on_pagedown_and_places_late_visible_first` | PageDown 重排剪枝离屏 heavy（1）、保留 lookahead（2）且不重复进 light；后到可见项（7、8）通过 `place` 插队至 `[7, 8, 2]` |
| 10 | `pre_io_cancellation_skips_offscreen_work_and_clears_running` | `confirm_wanted_before_io` 拦截离屏任务（10）、清理 `running`、递增 `cancelled_before_io` |
| 11 | `low_memory_mode_caps_active_workers_to_few` | `low_memory = true` 时 `worker_idx >= FEW_WORKERS (4)` 被拦截；关闭后恢复；`heavy_workers(2) == 4`、`heavy_workers(8) == 8` |
| 12 | `read_budget_gate_bounds_concurrent_file_bytes` | 6 线程各请求 `100 MiB`，在 `256 MiB` 门控下峰值严格位于 `[200 MiB, 256 MiB]`，结束后归零 |

### `thumb_pool::tests`（1 项端到端）

| # | 测试名 | 覆盖行为与断言点 |
|---:|---|---|
| 13 | `end_to_end_scroll_budget_rerank_and_cancel_pipeline` | 串联 `plan_viewport_frame` + `set_wanted` + heavy handoff + 快滚跳页 + `confirm_wanted_before_io` 取消 + `96 MiB` 淘汰 + `768px` 缩放 `stale` 保留 |

---

## 3. 待补充单测缺口（供 Wave 2 / Wave 3 补齐）

以下行为在当前 13 项单测中尚未显式断言，建议在 `core/` 下沉或接入 `WulfperlBridge` / TS 适配层时补齐：

1. **`cache::apart()` 与 `is_apart(epoch)`**：验证辅助缓存 `epoch >= APART_EPOCH` 与主网格 `epoch` 隔离、且不互相误接回调。
2. **`side_px(0)` / `side_px(WHOLE_FLAG)` 零值保护**：验证至少返回 `1`，`estimated_tile_bytes()` 不除零。
3. **`ThumbCache::take()` 失败项（`None`）在 `stale` 上的覆盖**：验证缩放时 `stale` 可见项解码失败后移除旧句柄、标记 `failed` 且 `want_ahead` 不再占用预取槽位。
4. **`ThumbCache::set_small(true)` 的即时淘汰**：验证切换至 `24 MiB` 档位时立即驱逐超额离屏项且保留 `visible`/`ahead`。
5. **`ThumbCache::clear()` / `in_use()` / `mark_submitted()` / `pending` 计数边界**：验证重复 `clear()` 幂等递增 `epoch` 且 `pending` 归零不发生下溢。
6. **`plan_viewport_frame()` 边界视口**：`vp.total == 0`、`vp.first > vp.last`、`vp.first >= vp.total`、`vp.cols == 0`、`vp.page_rows == 0`。
7. **`ReadBudgetGate` 超大单文件防饿死路径**：当 `held == 0` 且 `bytes > budget`（如 `600 MiB > 512 MiB`）时仍允许放行并正确在 `Drop` 时归零。
8. **TS 侧单测 `nsh/workbench/RosierThumbBudget.test.ts`**：待 Wave 2 在 `venire-wulfperl-ffi` 与 `WulfperlBridge` 暴露 `thumb_*` 命令并在 `nsh/workbench/src/wulfperlBackend.ts` 新增 TS 封装后，再创建真实的 `RosierThumbBudget.test.ts`。

---

## 4. 自主验证结果与沙箱限制

| 检查项 | 命令 | 退出码 | 实测结果 |
|---|---|---:|---|
| Zeron 连接状态 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Data dir: /Users/glow/.zeron`、`Mode: synced`、`Engine: running (pid 695)`、`IPC: not listening on 127.0.0.1:27654` |
| `core/` 与 `nsh/` 导出检索 | `find core nsh ... \| xargs grep -lE 'ThumbCache\|...'` | `0` | 仅命中 `nsh/workbench/ext/venire-wulfperl-native/src/lib.rs` |
| `venire-wulfperl-ffi` 命令核查 | `grep -nE ... nsh/workbench/ext/venire-wulfperl-ffi/src/lib.rs` | `0` | 仅 7 个既有命令，无 `thumb_*` |
| `App.tsx` 行数 | `wc -l nsh/workbench/App.tsx` | `0` | `437` 行（`<= 600`） |
| `cargo test` 复跑 | `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target/venire-wulfperl-native-poc cargo test --manifest-path nsh/workbench/ext/venire-wulfperl-native/Cargo.toml thumb_pool -- --nocapture` | `127` | 沙箱未暴露 `cargo` 且拦截 `/Users/glow/.cargo/bin`（`Operation not permitted`）；**待宿主复跑**（上游 R74 已实测 `13 passed; 0 failed`） |
| 热点与 `vendor/` 状态 | `git status --short -- vendor/ nsh/theme.json nsh/packages/venire-ui/src/index.ts nsh/migration/ledger/ nsh/workbench/App.tsx nsh/workbench/ext/venire-wulfperl-native/` | `0` | 共享热点与 `vendor/` 零改动；`lib.rs`（`M`）与 `src/thumb_pool/`（`??`）为 R74 既有变更 |

### 待宿主复跑命令
```bash
CARGO_TARGET_DIR=/Volumes/BOX/rossi-target/venire-wulfperl-native-poc \
  cargo test --manifest-path nsh/workbench/ext/venire-wulfperl-native/Cargo.toml thumb_pool -- --nocapture
```
