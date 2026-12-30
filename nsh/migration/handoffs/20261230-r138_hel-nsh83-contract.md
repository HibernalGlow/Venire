# V29-R138-HEL-NSH83-CONTRACT — `rossi_reader_contract.ts` 可下沉至 Rust 的纯计算函数清单

- **任务编号**：V29-R138-HEL-NSH83-CONTRACT（极简只读审计）
- **源文件**：`nsh/packages/reader-kit/src/rossi/rossi_reader_contract.ts`（第 160–340 行；当前 `view_file` 返回完整合约逻辑段）
- **目标归属**：`rossi_reader_nshm` / Crux `venire_state_core`（`Event -> Model -> Effect -> ViewModel`）
- **约束核对**：未修改 `vendor/`、`App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl`；仅新增本 handoff 文件。

## 总体结论

`rossi_reader_contract.ts` 声明了零 NSH / DOM / FRB 依赖，当前仍留在 TS 层的 **13 个导出函数**全部属于无副作用的纯计算函数，均可 1:1 下沉至 Rust（`rossi_reader_nshm` 或 `venire_state_core`）。

## 纯计算函数清单

### 1. 基础边界归一化（Scalar Normalization）

| 函数名 | 签名摘要 | 计算职责 | 下沉优先级 / 建议归属 |
| --- | --- | --- | --- |
| `clampRossiPageIndex` | `(index, totalPages) -> number` | 处理非有限值与边界，将页码钳制到 `[0, floor(totalPages)-1]` | P0 · `rossi_reader_nshm` / `venire_state_core` |
| `clampRossiZoom` | `(zoom, min=0.5, max=8.0) -> number` | 按两位小数四舍五入并钳制缩放比例 | P0 · `rossi_reader_nshm` |
| `normalizeRossiRotationDeg` | `(deg) -> number` | 取整并归一化旋转角度至 `[0, 360)`（消除 `-0`） | P0 · `rossi_reader_nshm` |

### 2. 响应式布局断点计算（Chrome Layout Resolvers）

| 函数名 | 签名摘要 | 计算职责 | 下沉优先级 / 建议归属 |
| --- | --- | --- | --- |
| `resolveRossiTopBarLayout` | `(availableWidth, hasExternalActions=false) -> RossiTopBarLayoutSpec` | 根据 `paneWidth`（`availableWidth + 16`）与外部动作开关计算 `isMobile`、`usesSpaciousSplitRow`、`isSingleRow`、`rowCount` | P2 · 可留在 TS UI 适配层或随视图模型下沉至 `venire_state_core` |
| `resolveRossiBottomBarMaxWidth` | `(viewportWidth) -> number` | `< 600` 取 `w - 20`；`>= 600` 线性插值 `580 + (w - 600) * 0.45` 并钳制于 `[580, 880]` | P2 · 可与 `resolveRossiBottomBarLayout` 一并下沉 |
| `resolveRossiBottomBarLayout` | `(viewportWidth, hasExternalActions=false) -> RossiBottomBarLayoutSpec` | 计算底栏 `maxWidth`、`buttonSize`（`40/44/48`）、`fusedStripHeight`（`84/92`）、`isCompact`、`moveSettingsToMoreMenu` | P2 · `venire_state_core` ViewModel |

### 3. 预取调度与代际校验（Prefetch Scheduler）

| 函数名 | 签名摘要 | 计算职责 | 下沉优先级 / 建议归属 |
| --- | --- | --- | --- |
| `computePrefetchWindow` | `(currentIndex, totalPages, options?) -> RossiPrefetchTask[]` | 按前 `8` / 后 `4` 窗口生成交错优先级预取任务队列（含可选当前页 `priority: 0` 与 `epoch`） | P0 · `rossi_reader_nshm`（对齐 Rossi `PrefetchHub`） |
| `selectNextPrefetchBatch` | `(tasks, requestedKeys, maxConcurrency=3) -> RossiPrefetchTask[]` | 按 `epoch:pageIndex` 去重并按并发上限（默认 `3`）截取下一批待请求任务 | P0 · `rossi_reader_nshm` |
| `isStalePrefetchResult` | `(resultEpoch, currentEpoch) -> boolean` | 校验异步预取结果代际是否过期 | P1 · `rossi_reader_nshm` / `venire_state_core` |

### 4. 虚拟视口与跨页索引规划（Viewport & Spread Planning）

| 函数名 | 签名摘要 | 计算职责 | 下沉优先级 / 建议归属 |
| --- | --- | --- | --- |
| `computeVirtualizedViewport` | `(pages, scrollY, viewportHeight, options?) -> RossiVirtualizedViewportResult` | 基于页面宽高比/预估高度（默认 `720`）与间距（默认 `8`）及 `overscanPx` 计算可见区间 `startIndex/endIndex`、`visibleIndices`、`totalHeight`、`offsetTopPx/offsetBottomPx` 与逐页 `heights` | P0 · `rossi_reader_nshm`（高频滚动路径，长卷漫画场景收益最高） |
| `resolveVisibleSpreadIndices` | `(currentIndex, totalPages, doublePage, rtl) -> number[]` | 计算单页/双页对开索引并支持 RTL 反转 | P1 · `rossi_reader_nshm` / `venire_state_core` |

### 5. 缩放平移状态隔离与详情载荷组装（Isolated State & Payload）

| 函数名 | 签名摘要 | 计算职责 | 下沉优先级 / 建议归属 |
| --- | --- | --- | --- |
| `updateZoomPanIsolated` | `(state, patch) -> RossiReaderIsolatedState` | 不可变更新 `transform`（复用 `clampRossiZoom` / `normalizeRossiRotationDeg`），仅递增 `transformRevision` 保持 `chromeRevision` 不变 | P1 · `venire_state_core`（Reducer） |
| `buildReaderDetailImagePayload` | `(page, pageIndex, totalPages, transform?) -> RossiImageDetailPayload` | 汇总页面元数据与归一化 `viewport` 快照，标题回退为 `第 ${clampedIdx + 1} 页`（下沉时需将默认标题文案移至 UI/i18n 层） | P2 · 数据结构组装可下沉，本地化默认标题保留在 TS/i18n |

## 下沉边界备注

- **优先下沉（P0）**：`computeVirtualizedViewport`、`computePrefetchWindow`、`selectNextPrefetchBatch`、`clampRossiPageIndex`、`clampRossiZoom`、`normalizeRossiRotationDeg`。
- **次优下沉（P1）**：`resolveVisibleSpreadIndices`、`isStalePrefetchResult`、`updateZoomPanIsolated`（直接映射 Crux `Model` 更新）。
- **低优/注意 i18n（P2）**：`resolveRossiTopBarLayout`、`resolveRossiBottomBarMaxWidth`、`resolveRossiBottomBarLayout`、`buildReaderDetailImagePayload`（注意 `buildReaderDetailImagePayload` 内含中文回退标题 `第 N 页`，下沉 Rust 时只返回 `Option<String>`，避免在核心层硬编码文案）。
