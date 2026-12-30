# V29-R143-HEL-NSH83-SINK-AUDIT — Top-5 可下沉 Rust Core 纯函数候选审计

- **任务编号**：V29-R143-HEL-NSH83-SINK-AUDIT（只读规划）
- **基线来源**：
  - `nsh/migration/handoffs/20261230-r138_hel-nsh83-contract.md`
  - `nsh/packages/reader-kit/src/rossi/rossi_reader_contract.ts`（第 1–456 行，零 NSH / DOM / FRB 导入）
- **目标 Rust 归属**：`rossi_reader_nshm`（高频几何/预取计算） / Crux `venire_state_core`（`Event -> Model -> Effect -> ViewModel` 状态机与 Reducer）
- **约束核对**：未调用 `run_command` / `grep_search`；未修改 `vendor/`、`App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl`；仅新增本 handoff 文件。

## Top-5 优先下沉候选总览

| 排名 | 函数名 | 优先级 | 建议归属 Crate | 副作用 | 核心价值 |
| --- | --- | --- | --- | --- | --- |
| 1 | `computeVirtualizedViewport` | P0 | `rossi_reader_nshm` | 无（纯函数） | 垂直/长卷阅读高频滚动热路径，$O(N)$ 几何切片下沉收益最高 |
| 2 | `computePrefetchWindow` | P0 | `rossi_reader_nshm` | 无（纯函数） | 对齐 Rossi `PrefetchHub`（前 `8` / 后 `4` 交错调度），消除双端算法漂移 |
| 3 | `selectNextPrefetchBatch` | P0 | `rossi_reader_nshm` | 无（纯函数） | 按 `epoch:pageIndex` 去重并限制并发上限（默认 `3`），与 #2 构成完整调度闭环 |
| 4 | `updateZoomPanIsolated` | P1 | `venire_state_core` | 无（纯函数） | 直接映射 Crux 不可变 Reducer，隔离 `transformRevision` 与 `chromeRevision` |
| 5 | `resolveVisibleSpreadIndices` | P1 | `rossi_reader_nshm` / `venire_state_core` | 无（纯函数） | 单/双页对开与 RTL 排序逻辑紧凑无依赖，适合随页码导航一并收口至核心层 |

---

## 逐项审计明细

### 1. `computeVirtualizedViewport`（P0 · `rossi_reader_nshm`）

- **输入**：
  - `pages: readonly RossiReaderPageMeta[]`（仅读取 `width`、`height`）
  - `scrollY: number`
  - `viewportHeight: number`
  - `options?: RossiVirtualizedViewportOptions`（`overscanPx`、`pageGapPx` 默认 `8`、`estimatedPageHeight` 默认 `720`、`viewportWidth`）
- **输出**：
  - `RossiVirtualizedViewportResult`：`{ startIndex, endIndex, visibleIndices, totalHeight, offsetTopPx, offsetBottomPx, heights }`
  - Rust 建议签名：`pub fn compute_virtualized_viewport(pages: &[PageDimensions], scroll_y: f64, viewport_height: f64, options: &VirtualizedViewportOptions) -> VirtualizedViewportResult`（只传宽高标量数组，避免跨 FFI 序列化完整 `tags`/`caption`/`src` 等冗余字段）。
- **副作用检查**：**无副作用**。函数内仅新建局部数组 `heights`、`tops`、`visibleIndices`；不对 `pages` 或 `options` 做任何原地修改；无 I/O、无 DOM/NSH 引用、无全局可变状态；已对非有限值（`viewportHeight` 回退 `800`、`scrollY` 钳制 `>= 0`）和空数组做防守处理。
- **优先理由**：
  - 长卷/条漫场景下随滚动高频触发，是整个合约中唯一具有 $O(N)$ 循环与多数组分配的计算热路径。
  - 下沉 Rust 后可直接复用轻量 `PageDimensions { width: Option<f64>, height: Option<f64> }`，配合二分查找定位 `startIndex`（当前 TS 为线性扫描），并可在原生层与渲染管线共享同一套零抖动高度估算。

### 2. `computePrefetchWindow`（P0 · `rossi_reader_nshm`）

- **输入**：
  - `currentIndex: number`
  - `totalPages: number`
  - `options?: RossiPrefetchWindowOptions`（`forwardWindow` 默认 `8`、`backwardWindow` 默认 `4`、`epoch` 默认 `0`、`includeCurrent`）
- **输出**：
  - `readonly RossiPrefetchTask[]`，元素为 `{ pageIndex, direction: "current" | "forward" | "backward", distance, priority, epoch }`
  - Rust 建议签名：`pub fn compute_prefetch_window(current_index: isize, total_pages: isize, options: PrefetchWindowOptions) -> Vec<PrefetchTask>`
- **副作用检查**：**无副作用**。仅依赖纯函数 `clampRossiPageIndex` 与常量 `ROSSI_PREFETCH_FORWARD_WINDOW` / `ROSSI_PREFETCH_BACKWARD_WINDOW`；每次返回新数组；无定时器、无网络请求、无全局状态读写。
- **优先理由**：
  - 直接对齐 `vendor/rossi/rust/gpu_present/src/mac_presenter/prefetch.rs` 的 `PrefetchHub` 窗口语义，下沉后可作为唯一事实源（Single Source of Truth），避免 TS 与 Rust 预取优先级错位。
  - 入参全为标量（整数/布尔），跨 FFI/Bridge 序列化成本极低，非常适合作为首批下沉样板函数。

### 3. `selectNextPrefetchBatch`（P0 · `rossi_reader_nshm`）

- **输入**：
  - `tasks: readonly RossiPrefetchTask[]`
  - `requestedKeys: ReadonlySet<string>`（键格式为 `${epoch}:${pageIndex}`）
  - `maxConcurrency: number = 3`（默认 `ROSSI_PREFETCH_MAX_ONLINE_CONCURRENCY`）
- **输出**：
  - `readonly RossiPrefetchTask[]`（长度不超过 `max(0, floor(maxConcurrency))`）
  - Rust 建议签名：`pub fn select_next_prefetch_batch(tasks: &[PrefetchTask], requested: &HashSet<(i64, usize)>, max_concurrency: usize) -> Vec<PrefetchTask>`
- **副作用检查**：**无副作用**。对 `requestedKeys` 仅做只读 `has` 查询，不修改入参集合或 `tasks`；返回新数组 `batch`。
- **优先理由**：
  - 与 `computePrefetchWindow` 紧耦合，一并下沉后可在 Rust 内部直接维护已请求键集合 `(epoch, page_index)`（避免字符串拼接 `${epoch}:${pageIndex}` 带来的分配开销），形成完整的「规划 -> 去重 -> 限流」预取调度器。
  - 可顺带将同属代际校验的 1 行纯函数 `isStalePrefetchResult(resultEpoch, currentEpoch)` 合并进同一模块。

### 4. `updateZoomPanIsolated`（P1 · `venire_state_core`）

- **输入**：
  - `state: RossiReaderIsolatedState`（含 `pageIndex`、`totalPages`、`epoch`、`transform`、`chromeRevision`、`transformRevision`）
  - `patch: Partial<RossiZoomPanTransform>`（可选 `zoom`、`panX`、`panY`、`rotationDeg`）
- **输出**：
  - `RossiReaderIsolatedState`（新对象，仅递增 `transformRevision`，保持 `chromeRevision` 不变）
  - Rust 建议签名：`pub fn update_zoom_pan_isolated(state: &ReaderIsolatedState, patch: ZoomPanPatch) -> ReaderIsolatedState`
- **副作用检查**：**无副作用**。通过对象展开返回新快照，绝不原地修改 `state` 或 `patch`；依赖纯函数 `clampRossiZoom`、`normalizeRossiRotationDeg`，并对 `panX` / `panY` 做 `Number.isFinite` 防护。
- **优先理由**：
  - 语义与 Crux `venire_state_core` 的不可变 `Model` Reducer 完全同构，下沉后可由 Rust 严格保证「手势缩放/平移期间绝不递增 `chromeRevision`」的不变量，防止工具栏无谓重绘。
  - 需注意浮点一致性：`clampRossiZoom` 使用 `Math.round(zoom * 100) / 100`，Rust 侧应明确使用 `(zoom * 100.0).round() / 100.0` 并对 `NaN`/`Inf` 返回默认 `1.0`。

### 5. `resolveVisibleSpreadIndices`（P1 · `rossi_reader_nshm` / `venire_state_core`）

- **输入**：
  - `currentIndex: number`
  - `totalPages: number`
  - `doublePage: boolean`
  - `rtl: boolean`
- **输出**：
  - `readonly number[]`（空数组、`[current]`、`[pairStart, pairStart+1]` 或 RTL 反转后的 `[pairStart+1, pairStart]`）
  - Rust 建议签名：`pub fn resolve_visible_spread_indices(current_index: isize, total_pages: isize, double_page: bool, rtl: bool) -> Vec<usize>`
- **副作用检查**：**无副作用**。仅依赖纯函数 `clampRossiPageIndex`；RTL 分支使用 `[...indices].reverse()` 返回新数组，无原地变更；无外部依赖。
- **优先理由**：
  - 全标量入参、最多 2 个元素的输出，逻辑边界清晰（空文档、单页、偶/奇页对开、尾页落单、RTL 反转），便于用 `cargo test` 实现 100% 分支覆盖。
  - 与 `computePrefetchWindow` 共享 `clampRossiPageIndex`，在双页对开模式下作为渲染索引与预取锚点的统一来源，避免 UI 与内核页码认知不一致。

---

## 伴生叶节点依赖（建议同批迁移）

上述 Top-5 候选共同依赖以下 **3 个 P0 标量归一化纯函数**，建议作为 `rossi_reader_nshm` 的基础工具模块一并下沉（不占 Top-5 主名额）：

- `clampRossiPageIndex(index, totalPages) -> number`（#2、#5 依赖）
- `clampRossiZoom(zoom, min=0.5, max=8.0) -> number`（#4 依赖）
- `normalizeRossiRotationDeg(deg) -> number`（#4 依赖；Rust 需用 `.rem_euclid(360)` 消除负数与 `-0.0`）

## 暂缓下沉项说明

- `resolveRossiTopBarLayout` / `resolveRossiBottomBarMaxWidth` / `resolveRossiBottomBarLayout`：属于响应式 UI 断点适配，当前留在 TS 视图层迭代成本更低（P2）。
- `buildReaderDetailImagePayload`：含中文硬编码回退文案 ``第 ${clampedIdx + 1} 页``，下沉 Rust 时仅应返回 `Option<String>`，将本地化默认标题留在 TS/i18n 层（P2）。
