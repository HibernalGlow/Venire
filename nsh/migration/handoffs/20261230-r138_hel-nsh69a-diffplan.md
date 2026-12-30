# V29-R138-HEL-NSH69A-DIFFPLAN — `NSH-69A` `ThumbCache` 接线最小改动点

- **只读依据**：
  - `nsh/workbench/ext/venire-wulfperl-native/src/lib.rs`（第 1–140 行）
  - `nsh/migration/handoffs/20261230-r136_hel-nsh69a-cache.md`
- **操作范围**：仅只读分析与写入本 handoff 文件；未修改任何源码、`App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/` 或 `done_queue.jsonl`。
- **验证说明**：按工具约束未执行 `run_command`；构建、测试与提交由宿主机 AGY 兜底执行。

## 1. `lib.rs`（1–140 行）现状摘要

- 第 11 行已声明 `pub mod thumb_pool;`，但当前 `lib.rs` 尚未引用或暴露 `ThumbCache`。
- 第 21 行使用 `static FFI: OnceLock<Result<LoadedWulfperlFfi, String>>` 维护预编译 `libvenire_wulfperl_ffi.dylib` 单例。
- 第 24–26 行注册 `#[native_module("venire-wulfperl-native")]` 并挂载 `WulfperlBridge`。
- `pub struct WulfperlBridge;`（第 30 行）为零字段单元结构体，现有 7 个公开方法均直接透传至 `dispatch_blocking(...)`：
  1. `backend_status()`（同步，第 35–37 行）
  2. `available_roots()`（异步，第 40–42 行）
  3. `list_directory(path, show_hidden)`（异步，第 45–52 行）
  4. `tag_index(root, query, limit)`（异步，第 55–63 行）
  5. `edit_tag(path, tag, add)`（异步，第 66–74 行）
  6. `open_source(path)`（异步，第 77–80 行）
  7. `render_page(path, page_index, max_width)`（异步，第 83–91 行）
- `render_page` 经 `run_blocking` 调 `dispatch_blocking("render_page", &params)`，返回本地 `file://` URI 及尺寸 JSON。

## 2. `r136` `ThumbCache<T>` 可复用核心接口

- **预算与档位常量**：`BUDGET_BYTES` (96 MiB)、`SMALL_BUDGET_BYTES` (24 MiB)、`WHOLE_FLAG` (`1 << 31`)、`SMALL_PX` (160)、`SQUARE_PX` (320)、`MEDIUM_PX` (512)、`LARGE_PX` (768)、`APART_EPOCH` (`1 << 63`)。
- **泛型句柄 `T`**：纯 `std` Rust，零 UI / FFI / `vendor/` 依赖，可直接使用 `T = String` 缓存 `file://` URI 或渲染返回 JSON。
- **关键方法**：
  - 构造：`new()`、`apart()`
  - 帧调度与预取：`begin_frame()`、`saw(i)`、`want_ahead(i)`、`ask()`、`mark_submitted(count)`
  - 回填与淘汰：`take(i, side, epoch, image)`、`evict()`、`finish(i, side, epoch, image)`
  - 失效与模式切换：`clear()`、`set_small(small)`、`set_side(side)`（保留 `visible` 旧图为 `stale` 防闪烁）、`remap(to)`
  - 查询：`get(i)`、`needs(i)`、`is_stale(i)`、`failed(i)`、`side()`、`epoch()`、`capacity()`

## 3. `NSH-69A` `ThumbCache` 接线最小改动点

### 改动点 A：`lib.rs` 增加受锁保护的缓存单例（最小侵入，不动 `WulfperlBridge` 结构体）
- 在 `static FFI: OnceLock<...>`（第 21 行）旁新增 `static THUMB_CACHE: OnceLock<Mutex<thumb_pool::ThumbCache<String>>>`（需补 `use std::sync::Mutex;`；若按多源/多目录隔离，可后续演进为按 `path` 区分或在切换源时调用 `clear()`）。
- 保持 `pub struct WulfperlBridge;` 零字段及 `#[native_module("venire-wulfperl-native")]` 注册逻辑不变。

### 改动点 B：`#[module] impl WulfperlBridge` 接线方案（按侵入度二选一或渐进组合）
1. **最小独立桥接方法（推荐先行接线，不动现有 7 个方法行为）**：
   - `thumb_cache_plan(side: u32, visible: Vec<u32>, ahead: Vec<u32>)`（或 JSON 入参）：依次执行 `set_side(side)` → `begin_frame()` → `saw(i)` → `want_ahead(i)` → `ask()`，返回 `Ask` 快照（`tiles`、`side`、`epoch`、`results`）供 worker/上层去重调度。
   - `thumb_cache_finish(index: u32, side: u32, epoch: u64, uri: Option<String>)`：调用 `finish(...)` 回填结果并执行 96 MiB / 24 MiB 预算淘汰，返回 `used` 与需释放的句柄列表。
   - `thumb_cache_set_small(small: bool)` / `thumb_cache_clear()`：切换低内存预算或在目录切换时递增 `epoch` 清空旧缓存。
2. **`render_page` 旁路缓存接线（后续可选，不改 JS 调用签名）**：
   - 在 `render_page(path, page_index, max_width)` 内：调用 `dispatch_blocking("render_page", &params)` 前先查 `get(page_index as usize)` 且 `!is_stale(page_index as usize)`；未命中则异步解码并通过 `finish(page_index as usize, side, epoch, image)` 写入缓存。
   - **前提注意**：当前 `render_page` 带 `path` 参数，而 `ThumbCache` 索引为 `usize`（单源内 `page_index`）。接入 `render_page` 旁路缓存前必须确保切换 `path` 时调用 `clear()` 递增 `epoch`，防止跨源串图。

### 改动点 C：核对 `thumb_pool/mod.rs` 重导出（施工前确认项）
- `lib.rs` 第 11 行已有 `pub mod thumb_pool;`，实际接线前由宿主机 AGY 确认 `thumb_pool/mod.rs` 已 `pub use cache::{...};` 暴露 `ThumbCache` 及相关常量/类型。

## 4. `AGENTS.md` 与约束核对

| 约束项 | 本次状态 |
| --- | --- |
| `App.tsx`（448 行 `<= 600`） | 未修改 |
| `vendor/` | 未修改 |
| 共享热点 `theme.json` / `venire-ui/src/index.ts` / `ledger/` | 未修改 |
| `done_queue.jsonl` | 未写入 |
| 禁用 `run_command` | 严格遵守，仅使用文件工具 |
| 本次唯一写入路径 | `nsh/migration/handoffs/20261230-r138_hel-nsh69a-diffplan.md` |

## 5. 交由宿主机 AGY 执行的后续步骤

1. 核对 `nsh/workbench/ext/venire-wulfperl-native/src/thumb_pool/mod.rs` 导出项。
2. 按上述改动点 A + B1 落地最小接线代码，保持现有 7 个 `WulfperlBridge` 方法签名兼容。
3. 运行对应 Rust / NSH 测试与检查（`cargo test` / `nsh test` / `nsh check`）并提交。
