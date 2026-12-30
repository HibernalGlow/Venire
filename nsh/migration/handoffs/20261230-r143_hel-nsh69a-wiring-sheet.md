# V29-R143-HEL-NSH69A-WIRING-SHEET — `NSH-69A` `ThumbCache` 接线检查表（供 `10:57` 后 `Neon` 执行）

- **来源依据**：
  - `nsh/migration/handoffs/20261230-r138_hel-nsh69a-diffplan.md`（全文）
  - `nsh/migration/handoffs/20261230-r136_hel-nsh69a-cache.md`（前 120 行）
- **目标文件（施工时改动）**：
  - 必核对：`nsh/workbench/ext/venire-wulfperl-native/src/thumb_pool/mod.rs`
  - 必修改：`nsh/workbench/ext/venire-wulfperl-native/src/lib.rs`
- **操作范围**：本次仅只读整理并写入本 handoff；未改任何源码、`App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/` 或 `done_queue.jsonl`。
- **验证说明**：按工具约束未运行 `run_command` / `grep_search`；构建、测试与提交由宿主机 AGY 在 `10:57` 后接管执行。

## 1. 导出签名检查清单

### 1.1 `thumb_pool/mod.rs` 重导出核对项
`lib.rs` 第 11 行已声明 `pub mod thumb_pool;`。接线前确认 `thumb_pool/mod.rs` 已 `pub use cache::{...};` 暴露以下符号：

- **常量**：
  - `pub const BUDGET_BYTES: usize = 96 << 20`（96 MiB，桌面默认）
  - `pub const SMALL_BUDGET_BYTES: usize = 24 << 20`（24 MiB，低内存 / 移动）
  - `pub const WHOLE_FLAG: u32 = 1 << 31`
  - `pub const SMALL_PX: u32 = 160`
  - `pub const SQUARE_PX: u32 = 320`（`new()` 默认 `side`）
  - `pub const MEDIUM_PX: u32 = 512`
  - `pub const LARGE_PX: u32 = 768`
  - `pub const APART_EPOCH: u64 = 1 << 63`
- **辅助函数**：
  - `pub const fn side_px(side: u32) -> u32`（剥离 `WHOLE_FLAG`，最小 `1`）
  - `pub const fn is_whole(side: u32) -> bool`（`(side & WHOLE_FLAG) != 0`）
  - `pub const fn is_apart(epoch: u64) -> bool`（`epoch >= APART_EPOCH`）
- **结构体**：
  - `pub struct Ask { pub tiles: Vec<usize>, pub side: u32, pub epoch: u64, pub results: u64 }`（`#[derive(Clone, Debug, Default, PartialEq, Eq)]`）
  - `pub struct ThumbCache<T>`（`Default` 委托 `Self::new()`；公开字段：`keep: bool`、`small: bool`、`wanted: VecDeque<usize>`、`visible: HashSet<usize>`、`pending: usize`）

### 1.2 `ThumbCache<T>` 核心公开方法签名
- **构造**：`new() -> Self`、`apart() -> Self`
- **查询**：`side(&self) -> u32`、`epoch(&self) -> u64`、`len(&self) -> usize`、`is_empty(&self) -> bool`、`in_use(&self) -> bool`、`get(&self, i: usize) -> Option<&T>`、`failed(&self, i: usize) -> bool`、`is_stale(&self, i: usize) -> bool`、`ahead_len(&self) -> usize`、`needs(&self, i: usize) -> bool`
- **预算估算**：`budget_bytes(&self) -> usize`、`estimated_tile_bytes(&self) -> usize`、`capacity(&self) -> usize`、`estimated_held_bytes(&self) -> usize`
- **帧调度与预取**：`begin_frame(&mut self)`、`saw(&mut self, i: usize)`、`want_ahead(&mut self, i: usize) -> bool`、`ask(&self) -> Ask`、`mark_submitted(&mut self, count: usize)`
- **回填与淘汰**：`take(&mut self, i: usize, side: u32, epoch: u64, image: Option<T>) -> (bool, Option<T>)`、`evict(&mut self) -> Vec<T>`、`finish(&mut self, i: usize, side: u32, epoch: u64, image: Option<T>) -> (bool, Vec<T>)`
- **失效 / 模式切换 / 重映射**：`clear(&mut self) -> Vec<T>`、`set_small(&mut self, small: bool) -> Vec<T>`、`set_side(&mut self, side: u32) -> Vec<T>`、`remap(&mut self, to: impl Fn(usize) -> Option<usize>) -> Vec<T>`

### 1.3 `lib.rs` 新增桥接方法签名（建议最小方案 B1，不动现有 7 个方法）
泛型实例化推荐 `T = String`（缓存 `file://` URI 或渲染返回 JSON，纯 `std` 无额外依赖）：

- [ ] `thumb_cache_plan(side: u32, visible: Vec<u32>, ahead: Vec<u32>)`（或 JSON 入参）→ 顺序执行 `set_side(side)` → `begin_frame()` → `saw(i)` → `want_ahead(i)` → `ask()`，返回 `Ask` 快照（`tiles`、`side`、`epoch`、`results`）
- [ ] `thumb_cache_finish(index: u32, side: u32, epoch: u64, uri: Option<String>)` → 调用 `finish(...)`，返回 `used` 与被淘汰 / 释放句柄列表
- [ ] `thumb_cache_set_small(small: bool)` → 切换 96 MiB / 24 MiB 预算并立即触发 `evict()`
- [ ] `thumb_cache_clear()` → 清空缓存、重置 `pending = 0` 并 `epoch.wrapping_add(1)`

## 2. 调用点接线检查清单

- [ ] **`lib.rs` 第 21 行旁（单例声明）**：新增 `static THUMB_CACHE: OnceLock<Mutex<thumb_pool::ThumbCache<String>>>`，补 `use std::sync::Mutex;`（当前 `static FFI: OnceLock<Result<LoadedWulfperlFfi, String>>` 旁）。
- [ ] **`lib.rs` 第 24–30 行（模块与结构体）**：保持 `#[native_module("venire-wulfperl-native")]` 与零字段单元结构体 `pub struct WulfperlBridge;` 不变。
- [ ] **`#[module] impl WulfperlBridge` 现有 7 个方法兼容性**（不得改签名或破坏行为）：
  1. `backend_status()`（同步，第 35–37 行）
  2. `available_roots()`（异步，第 40–42 行）
  3. `list_directory(path, show_hidden)`（异步，第 45–52 行）
  4. `tag_index(root, query, limit)`（异步，第 55–63 行）
  5. `edit_tag(path, tag, add)`（异步，第 66–74 行）
  6. `open_source(path)`（异步，第 77–80 行）
  7. `render_page(path, page_index, max_width)`（异步，第 83–91 行）
- [ ] **可选二阶段：`render_page` 旁路缓存（本次默认延后，如需接入须满足前提）**：
  - 调用 `dispatch_blocking("render_page", &params)` 前查 `get(page_index as usize)` 且 `!is_stale(page_index as usize)`；未命中则异步解码后调用 `finish(page_index as usize, side, epoch, image)` 回填。
  - **跨源串图防线**：`ThumbCache` 索引为单源内 `page_index: usize`；切换 `path` 前必须调用 `clear()` 递增 `epoch`（或后续按 `path` 分槽隔离）。

## 3. 淘汰与失效边界检查清单

- [ ] **预算上限**：默认 `BUDGET_BYTES = 96 MiB`；`small = true` 时切为 `SMALL_BUDGET_BYTES = 24 MiB`。
- [ ] **单张估算**：方形按 `px * px * 4`（BGRA8）；`WHOLE_FLAG` 置位按 `px * px * 8`（2x）；最小为 `1`（均用 `saturating_mul`）。
- [ ] **容量下限（Floor）**：正常模式 `SQUARE_FLOOR = 96`、`WHOLE_FLOOR = 48`；`small = true` 时取 `floor / 4`（即方形 `24`、whole `12`）。`capacity() = max(budget / estimated_tile_bytes, active_floor)`。
- [ ] **FIFO 豁免规则**：`evict()` 按 `order` 队头最旧优先淘汰，直至 `images.len() <= capacity()`；**严格豁免 `visible` 与 `ahead`**（遇到时压回 `order` 队尾）。
- [ ] **预取防抖动上限**：`want_ahead(i)` 在 `visible.len() + ahead.len() >= capacity()` 时必须返回 `false`；`failed` tile 不占预取槽位。
- [ ] **缩放防闪烁 (`set_side`)**：`side` 无变化直接返回空 `Vec`；有变化时调用 `make_anew()`，保留 `visible` 旧图进 `stale`/`order`/`images`，释放其余屏外项并递增 `epoch`。
- [ ] **陈旧结果拒收 (`take`)**：`epoch` 或 `side` 不匹配，或已有非 `stale` 缓存时，返回 `(false, None)`；解码失败传 `None` 会加入 `failed` 并移除旧图。
- [ ] **`Ask` 去重单调计数**：`take()` 接受结果时递增 `results`；即使结果到达即被淘汰，下一帧 `Ask` 因 `results` 变化仍不会误判相等而漏调度。
- [ ] **重映射与清理 (`remap` / `clear`)**：`remap` 与 `clear` 均需清 `wanted`、归零 `pending` 并执行 `epoch.wrapping_add(1)`；`remap` 额外清空 `visible`/`ahead` 并返回映射为 `None` 的句柄。
- [ ] **低内存切换 (`set_small`)**：值无变化直接返回空 `Vec`；有变化时立即调用 `evict()` 返回被淘汰的屏外句柄。
- [ ] **独立辅助池**：与主网格共享 worker pool 的辅助缓存须用 `ThumbCache::apart()`（`epoch >= APART_EPOCH`），避免 epoch 冲突。

## 4. 测试与验收项（`10:57` 后由 `Neon` / 宿主机 AGY 执行）

### 4.1 `thumb_pool/cache.rs` 既有 6 个单元测试（应全绿）
- [ ] `capacity_matches_96mb_and_24mb_budget_formulas`
- [ ] `eviction_enforces_96mb_budget_while_sparing_visible_and_ahead`
- [ ] `want_ahead_caps_prefetch_to_prevent_thrashing`
- [ ] `set_side_keeps_visible_as_stale_and_drops_offscreen`
- [ ] `remap_preserves_surviving_tiles_and_rejects_old_epoch_results`
- [ ] `ask_dedup_changes_when_immediately_evicted_result_arrives`

### 4.2 接线增量验收项
- [ ] `thumb_pool/mod.rs` 导出检查通过，`lib.rs` 引用 `thumb_pool::ThumbCache<String>` 无可见性错误。
- [ ] `WulfperlBridge` 原有 7 个方法签名与返回结构零回归。
- [ ] `thumb_cache_plan` → `thumb_cache_finish` → `thumb_cache_set_small` → `thumb_cache_clear` 最小闭环可正常去重、回填、淘汰与递增 `epoch`。
- [ ] 若接入 `render_page` 旁路缓存，补验切换 `path` 时调用 `clear()` 不出现跨源串图。
- [ ] 宿主机执行 `cargo test` / `nsh test` / `nsh check` 全绿后再提交。

## 5. `AGENTS.md` 与约束核对

| 约束项 | 本次状态 |
| --- | --- |
| `App.tsx`（448 行 `<= 600`） | 未修改 |
| `vendor/` | 未修改 |
| 共享热点 `theme.json` / `venire-ui/src/index.ts` / `ledger/` | 未修改 |
| `done_queue.jsonl` | 未写入 |
| 禁用 `run_command` / 避免 `grep_search` | 严格遵守，仅使用 `view_file` / `write_to_file` |
| 本次唯一写入路径 | `nsh/migration/handoffs/20261230-r143_hel-nsh69a-wiring-sheet.md` |
