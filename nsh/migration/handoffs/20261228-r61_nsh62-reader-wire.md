# 【V28-R61-NSH62-ROSELLE-READER-WIRE】对齐 Roselle GPUI 优化思路：NSH Reader 全链路核查与集成单测

- **日期**：2026-12-28
- **关联任务卡**：`backlog/tasks/nsh-62 - Reader-图片详情页交互接入.md`（`NSH-62`，`priority: high`，`status: To Do`，依赖 `NSH-61`、`NSH-53`）
- **承接前序交接**：
  - `nsh/migration/handoffs/20261228-r51_nsh62-reader-detail.md`
  - `nsh/migration/handoffs/20261228-r53_neon-nsh61-reader-impl.md`
  - `nsh/migration/handoffs/20261228-r56_nsh61-reader-preload.md`
  - `nsh/migration/handoffs/20261228-r58_nsh62-reader-detail-test.md`
  - `nsh/migration/handoffs/20261228-r60_nsh61-rossi-bars.md`
- **结论状态**：`PARTIAL`（全链路源码核查已完成，端到端集成单测与静态接线审计已补齐并实跑 `57/57` 全部通过；因当前沙箱 `/Users/glow/.local/bin/nsh` 报 `Operation not permitted`、`/Users/glow/.cargo/bin/cargo` 不可见，且 Zeron IPC `127.0.0.1:27654` 未监听，未执行 `nsh check --offline` 与真实 Flutter/NSH 四联图对比，**未**标为 `VERIFIED`）
- **边界声明**：仅新增 `nsh/packages/reader-kit/src/rossi/rossi_reader_pipeline_integration.test.ts` 与本 handoff；未修改并行认领的 `RossiReader*.tsx`、`rossi_reader_contract.ts`、`App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`；未执行 `git commit`。

## 1. 全链路核查矩阵（对齐 Roselle GPUI 优化思路）

| 链路环节 | 关键实现 | 核查结论 |
| --- | --- | --- |
| 邻页预加载 & LRU | `rossi_reader_contract.ts` (`computePrefetchWindow` / `selectNextPrefetchBatch`)、`rossi_reader_lru.ts` (`RossiPageLruCache`)、`RossiReaderView.tsx` | `FORWARD=8`、`BACKWARD=4`、在线并发上限 `3`、`pages=16 / rawPages=3 / bytes=1GiB`、`pin` 保护与 `trimMemory(true/false)` 均对齐 Roselle/Rossi `PageCache`；**发现 1 项待收口**：`RossiReaderView.tsx` 中 `requestedKeys` 随 `epoch` 切换未清理，且 `isStalePrefetchResult` 尚未在 View 层接入回包丢弃。 |
| 虚拟化视口 | `rossi_reader_contract.ts` (`computeVirtualizedViewport`)、`RossiReaderSurface.tsx` | 条漫模式仅渲染可见 + `overscanPx` 切片，顶部/底部用占位高度守恒总高；**发现 1 项既有细节（同 r56）**：`width === 0 && height > 0` 时因 `!page.width === true` 走了 `page.height` 而非 `estimatedPageHeight`。 |
| 缩放 / 平移隔离 | `RossiReaderSurface.tsx`、`RossiReaderView.tsx` | `zoom`/`panX`/`panY`/`scrollY` 信号完全收口在 `RossiReaderSurface` 内部，`onTransformChange` 写入 `RossiReaderView` 普通引用 `latestTransform.current`，缩放平移不触发顶栏/底栏重渲染；`clampRossiZoom <= 1.0` 自动复位平移。 |
| 翻页与双页 RTL | `RossiReaderView.tsx`、`rossi_reader_contract.ts` (`resolveVisibleSpreadIndices` / `clampRossiPageIndex`) | 翻页 `goToPage` 已串联边界夹紧、`props.onPageChange?.(clamped)` 与 `dispatchPrefetchFor(clamped)`；双页与 RTL 配对顺序正确。**发现 1 项待收口**：条漫滚动触发 `onVisiblePageChange` 时更新了 `currentPage` 并派发预取，但**漏调 `props.onPageChange?.(idx)`**，宿主阅读进度持久化收不到滚动翻页事件。 |
| 点击图片 → 详情页 → 返回还原 | `RossiReaderSurface.tsx`、`RossiReaderView.tsx`、`PtiloReaderDetailAdapter.tsx`、`reader_detail_adapter_contract.ts` | 点击页面与底栏详情按钮均触发 `onImageTapDetail`，`RossiImageDetailPayload` 与 `ReaderDetailImageItem` + `ReaderViewportSnapshot` 字段 1:1 对齐；桌面复用 `PtiloDetailSidebarModes` 4 形态（`dockedLeft`/`dockedRight`/`floatingCenter`/`fullFloating`），移动全屏接入 `VenireFloatingBackButton` 与 `resolveReaderDetailBackStep` 两段式/直退 Predictive Back，背景 `readerContent` 均不重挂载。**发现 2 项待收口**：(1) `RossiReaderView.openCurrentPageDetail()` 手写字段构造，可复用 `buildReaderDetailImagePayload` 去重；(2) `RossiReaderSurface` 尚无外部受控 `restoredViewport` / `zoom/panX/panY` 回填入口，详情返回与跳页时合约层快照完整，但需宿主把快照回写到 Surface 内部信号。 |

## 2. 新增集成单测文件

- `nsh/packages/reader-kit/src/rossi/rossi_reader_pipeline_integration.test.ts`（6 个用例，覆盖全链路与静态接线审计）：
  1. 翻页 + 邻页预取（`FORWARD=8` / `BACKWARD=4` / 并发 `3`）+ `RossiPageLruCache`（`pin`、`markInFlight`、`clearInFlight`、`trimMemory(true)`）+ `epoch` 切换丢弃过期预取结果。
  2. 双页 RTL 配对（`[5, 4]`）+ 隔离缩放/平移（`chromeRevision` 恒定、`transformRevision` 递增）+ 点击图片构造 `RossiImageDetailPayload` + 桌面 4 形态切换/详情独立缩放/收藏 + 两段式 `collapseBeforeClose` Predictive Back 精确还原视口。
  3. 120 页条漫虚拟化视口切片 + 点击中间页进入移动全屏详情 + 跳页（`jumpReaderDetailToPage` 边界夹紧并保留缩放平移）+ 移动 Predictive Back 直退还原 + 已关闭态 `yield_to_reader`。
  4. 静态源码接线审计：`RossiReaderView.tsx`、`RossiReaderSurface.tsx`、`PtiloReaderDetailAdapter.tsx` 关键接线点存在，且均零 `numberOfLines`、零内联 `<svg`。

## 3. 实跑命令与结果

| 检查项 | 命令 | 退出码 | 结果 |
| --- | --- | ---: | --- |
| Zeron CLI 状态 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Mode: synced`，`Engine: running (pid 47117)`，`IPC: not listening on 127.0.0.1:27654` |
| 工具链探测 | `which nsh bun cargo python3; /Users/glow/.local/bin/nsh --version; /Users/glow/.cargo/bin/cargo --version` | `0` | `nsh`: `Operation not permitted`；`cargo`: `No such file or directory`；`bun`: `1.4.5` 可用 |
| 全量 Reader 集成与契约单测 | `/opt/homebrew/bin/bun test nsh/packages/reader-kit/src/rossi/rossi_reader_pipeline_integration.test.ts nsh/packages/reader-kit/src/rossi/rossi_reader_detail_contract.test.ts nsh/packages/reader-kit/src/rossi/rossi_reader_preload_lru.test.ts nsh/packages/reader-kit/src/rossi/rossi_reader_contract.test.ts nsh/packages/reader-kit/src/rossi/rossi_reader_bars_theme_contract.test.ts` | `0` | **`57 pass, 0 fail, 453 expect() calls`**（5 个测试文件，`31.28s`） |

**四联图与视觉 Parity**：
- 原图 / 四联图路径：无（缺少真实 Rossi Reader 页面 `flutter_latest` 基准截图，且 Zeron IPC `127.0.0.1:27654` 未监听）。
- `MAE` / `Match(<=12)`：未产生（`N/A`）。

## 4. 阻塞项与建议后续步骤

1. **宿主机补跑 `nsh check` 与 TSX 组件测试**（恢复 `nsh` / `cargo` 权限后）：
   ```bash
   export CARGO_TARGET_DIR=/Volumes/BOX/rossi-target
   cd nsh/workbench && nsh check --offline
   nsh test nsh/packages/reader-kit/src/rossi/RossiReader.test.tsx
   nsh test nsh/packages/venire-ui/src/components/detail/PtiloReaderDetailAdapter.test.tsx
   ```
2. **建议总控安排最小源码收口**（不覆盖并行工作，按需单开小卡）：
   - `RossiReaderView.tsx`：`onVisiblePageChange` 补调 `props.onPageChange?.(idx)`；`epoch` 变化时清理 `requestedKeys` 并用 `isStalePrefetchResult` 过滤回调；`openCurrentPageDetail()` 改用 `buildReaderDetailImagePayload`。
   - `RossiReaderSurface.tsx`：补充可选 `restoreTransform` / `restoreRequestId` 回填机制，确保详情返回与跳页时 `zoom`/`panX`/`panY` 真实写回内部信号。
   - `rossi_reader_contract.ts`：`computeVirtualizedViewport` 修正 `page.width <= 0` 回退至 `estimatedPageHeight`。
3. **四联图验收门禁**：接入独立 Reader-Detail harness 采集桌面 4 形态与移动全屏原图，运行 `nsh/migration/tools/compare_parity.py` 确认 `Match(<=12) >= 95%` 后方可标为 `VERIFIED`。
