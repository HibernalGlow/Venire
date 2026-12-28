# [V28-R56-NSH61-READER-PRELOAD-TEST] `reader-kit` 虚拟化视口窗口、邻页预加载与 LRU 淘汰调度单元测试（对标 Roselle/Rossi GPUI 策略）

- **日期**：2026-12-28
- **任务卡**：`backlog/tasks/nsh-61 - Roselle-Rossi-Reader-移植-优化写法与Rossi顶栏底栏UI.md`
  - **卡名 / ID**：`NSH-61`（`priority: high`，`status: To Do`，`labels: [nsh, rossi, roselle, reader, performance, p0]`）
  - **前置依赖**：`NSH-60`
- **承接前序交接**：
  - `nsh/migration/handoffs/20261228-r51_nsh61-roselle-reader.md`
  - `nsh/migration/handoffs/20261228-r53_neon-nsh61-reader-impl.md`
- **交接方**：`worker (r56)` → `coordinator`
- **结论状态**：`PARTIAL`（纯 TS `RossiPageLruCache` 调度参考模型与 `27/27` 单元测试已全部通过；因 Zeron IPC `127.0.0.1:27654` 未监听、且缺少真实 Rossi Reader 页面 `flutter_latest` 基准截图与 `nsh check --offline` 实测，**未执行四联图采集，不得标为 `VERIFIED`**）
- **约束核对**：
  - 未修改 `App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`。
  - 未改动 `rossi_reader_contract.ts` 与并行在改的 `RossiReader*.tsx` 组件。
  - 未执行 `git commit`。
  - 未内嵌 GPUI；零 NSH/DOM/FRB 依赖。

---

## 1. 新增与更新文件清单

| 文件 | 行数 | 职责 |
|---|---:|---|
| `nsh/packages/reader-kit/src/rossi/rossi_reader_lru.ts` | 321 | 纯 TS 调度模型，1:1 对标 `vendor/rossi/rust/gpu_present/src/mac_presenter/cache.rs`：`pages=16`、`rawPages=3`、`bytes=1 GiB`、`pinned` 保护与 `overBudgetBytes` 上报、`rawPages` 降级保留 `preRenderedRawBytes`、原图异步 `insert()` 不覆盖超分轨/`sourceSize`/`palette`、只读 `paletteFor` 不扰动 LRU、`trimMemory(warning|critical)`（warning 压至 `4` 页并释放已有预渲染帧的原图像素，critical 仅留 `pinned`）、`evictEnhancedOutsideKeepSet`、`clearPreRendered`、`inFlight` 追踪 |
| `nsh/packages/reader-kit/src/rossi/rossi_reader_preload_lru.test.ts` | 352 | 覆盖虚拟化视口窗口（500 页变高条漫顶/中/底切片与 `totalHeight` 守恒、负/NaN `scrollY` 钳制与缺省宽高回退、0 overscan 与单页）、邻页预取窗口（`FORWARD=8` / `BACKWARD=4` 交错优先级、`includeCurrent`、`MAX_ONLINE_CONCURRENCY=3` 去重与跨 `epoch` 隔离、边界钳制）、`RossiPageLruCache` 全量淘汰策略、以及快速滚动联动模拟（14 个用例） |
| `nsh/packages/reader-kit/src/rossi/index.ts` | 6 | 仅追加 `export * from "./rossi_reader_lru";` |

**总行数**：679 行（单文件均 `<= 352` 行，远低于 `1000` 行上限）。

---

## 2. 发现的既有契约细节（未改动源码）

- 在 `nsh/packages/reader-kit/src/rossi/rossi_reader_contract.ts` 的 `computeVirtualizedViewport` 中：
  - 当页面元数据为 `{ id: "p2", width: 0, height: 1200 }` 时，因分支条件为 `else if (page.height && page.height > 0 && !page.width)`，JS 中 `!0 === true`，因此会使用 `page.height`（`1200`）而非回退到 `estimatedPageHeight`（`720`）。
  - 本轮按最小范围原则不修改 `rossi_reader_contract.ts`，已在 `rossi_reader_preload_lru.test.ts` 中按实测契约断言并加注说明；后续如需将 `width <= 0` 统一回退到 `estimatedPageHeight`，可由总控一并收敛。

---

## 3. 验证命令与实测结果

| 检查项 | 执行命令 | 退出码 | 结果摘要 |
|---|---|---:|---|
| Zeron CLI 状态 | `/Users/glow/.local/zeron-cli/zeron status; echo "EXIT=$?"` | `0` | `Mode: synced`，`Engine: running (pid 47117)`，`IPC: not listening on 127.0.0.1:27654` |
| 单元测试（新增 + 既有回归） | `/opt/homebrew/bin/bun test nsh/packages/reader-kit/src/rossi/rossi_reader_preload_lru.test.ts nsh/packages/reader-kit/src/rossi/rossi_reader_contract.test.ts` | `0` | **`27 pass, 0 fail, 164 expect() calls`**（`37.92s`） |
| 行数与静态规范检查 | `wc -l nsh/packages/reader-kit/src/rossi/rossi_reader_lru.ts nsh/packages/reader-kit/src/rossi/rossi_reader_preload_lru.test.ts nsh/packages/reader-kit/src/rossi/index.ts && grep -rnE "numberOfLines\|<svg\|#[0-9a-fA-F]{6}" nsh/packages/reader-kit/src/rossi/rossi_reader_lru.ts` | `0` | `321 / 352 / 6` 行，`CLEAN_NO_MATCH` |
| `git status`（本轮范围） | `git status --short -- nsh/packages/reader-kit/src/rossi/` | `0` | 仅新增 `rossi_reader_lru.ts`、`rossi_reader_preload_lru.test.ts` 并更新 `index.ts`（另有并行任务既有未提交修改 `RossiReader{TopBar,BottomBar,Surface}.tsx`，本轮未触碰） |

**四联图与视觉 Parity**：
- 原图 / 四联图路径：无（本任务为纯逻辑/调度单元测试，且仓库缺少真实 Rossi Reader 页面 `flutter_latest` 基准截图与活跃 Zeron IPC）。
- `MAE` / `Match(<=12)`：未产生（`N/A`）。

---

## 4. 阻塞项与剩余步骤

1. **恢复 Zeron IPC / `nsh` CLI 后补跑**：
   - 在 `nsh/workbench/` 下执行 `nsh check --offline` 及 `nsh test`（覆盖 `RossiReader.test.tsx`）。
2. **Rust `nshm` 对接（依赖 `NSH-60`）**：
   - 将 `RossiPageLruCache` 策略与 `vendor/rossi/rust/gpu_present/src/mac_presenter/{cache,prefetch}.rs` 对接进 `rossi_reader_nshm`，状态机并入 Crux `venire_state_core`。
3. **真实 Rossi Reader 基准截图与四联图验收**：
   - 采集真实 Flutter 桌面/移动端 Rossi Reader 基准图，经 `nsh/migration/tools/compare_parity.py` 验证 `Match(<=12) >= 95%` 后方可标记 `VERIFIED`。
