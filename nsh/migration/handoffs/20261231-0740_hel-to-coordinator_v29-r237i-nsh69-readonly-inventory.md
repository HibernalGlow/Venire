# V29-R237I-HEL-NSH-69 — NSH-69 无冲突只读盘点与独立交接

- **唯一标记**：`V29-R237I-HEL-NSH-69`
- **任务卡片**：`backlog/tasks/nsh-69 - Rosier-缩略图调度与内存预算引擎接入-NSH-图库-轻重线程池-可见集重排-96MB-ThumbCache.md`
  - **完整标题**：Rosier 缩略图调度与内存预算引擎接入 NSH 图库（轻重线程池 + 可见集重排 + 96MB ThumbCache）
  - **状态 / 优先级**：`To Do` / `high`（标签：`nsh`、`rossi`、`rosier`、`wulfperl`、`gallery`、`performance`、`p0`）
  - **前置依赖**：`NSH-60`（`backlog/tasks/nsh-60 - 最小验证-venire_novel_nshm-验证-NSH-Native-Module-官方桥接规范.md`，当前状态 `To Do`，**未完成**）
  - **同号卡片告警**：`backlog/tasks/` 下存在另一张同为 `id: NSH-69` 的卡片：`nsh-69 - nsh-m3-升级评估与落地-0.3.3-to-0.4.1-及组件映射增量同步.md`（`p1`，依赖 `NSH-36`、`NSH-68`）。建议总控按既有重编号方案消歧。
- **执行模式**：因依赖 `NSH-60` 未完成，本轮严格执行**只读盘点 + 独立交接**，未修改任何源码、配置或共享热点文件。
- **当前状态结论**：`READ-ONLY INVENTORY COMPLETE / NOT VERIFIED`（缺实跑 Rust/NSH 单测、真机截图与 4 联图 `MAE/Match` 证据，禁止标为 `VERIFIED`）。

## 1. 上游 Rosier 参考实现核对（只读）

- **路径**：`vendor/rossi/vendor/rosier`
- **版本提交**：`2026-12-27 09:36:37 +0900 8ff696f (grafted, HEAD, tag: v0.23.0) chore(release): prepare v0.23.0`
- **核心文件**：
  - `src/thumbcache.rs`（21,269 B）
  - `src/thumbpool.rs`（21,492 B）
  - `src/thumb.rs`（90,932 B）
  - `src/ui_browse.rs`（74,488 B）
- **核心机制对照**：
  - `thumbcache.rs`：`BUDGET_BYTES = 96 << 20`（96 MiB）、`SMALL_BUDGET_BYTES = 24 << 20`（24 MiB）、`APART = 1 << 63`；`Ask { tiles, side, epoch, results }` 去重；`evict()` 严格豁免 `visible` 与 `ahead`；`set_side()` 保留屏上旧图进 `stale` 防闪烁；`remap()` 处理增删重排并递增 `epoch`。
  - `thumbpool.rs`：`MIN_HEAVY_WORKERS = 4`、`FEW = 4`、`READ_BUDGET = 512 << 20`（512 MiB）；`heavy_workers(light) = light.max(4)`；轻重双队列 + `rerank` / `place` / `not_waiting`；`IDLE_COLLECT = 2s` 空闲线程 `mi_collect(true)` 回收；硬磁盘 `read_in_turn` 读前取消。
  - **边界**：`vendor/rossi/vendor/rosier` 保持零本地修改；文件增删改、目录所有权与 source identity 仍归 Rossi 文件管理器。

## 2. NSH 现有实现与接线盘点

| 层级 | 文件路径 | 行数 | 当前状态 |
| --- | --- | ---: | --- |
| 纯 Rust PoC 导出 | `nsh/workbench/ext/venire-wulfperl-native/src/thumb_pool/mod.rs` | 112 | 已导出 `cache` / `scheduler` 全部公共符号，含 1 个端到端集成测试 `end_to_end_scroll_budget_rerank_and_cancel_pipeline` |
| 纯 Rust 缓存 | `nsh/workbench/ext/venire-wulfperl-native/src/thumb_pool/cache.rs` | 572 | 已实现 `ThumbCache<T>`（零外部依赖，仅 `std`），含 6 个单元测试 |
| 纯 Rust 调度器 | `nsh/workbench/ext/venire-wulfperl-native/src/thumb_pool/scheduler.rs` | 556 | 已实现 `ThumbScheduler`、`plan_viewport_frame`、`ReadBudgetGate`，含 6 个单元测试 |
| `nshm` 桥接层 | `nsh/workbench/ext/venire-wulfperl-native/src/lib.rs` | 369 | 仅挂载 `THUMB_CACHE: OnceLock<Mutex<ThumbCache<String>>>`，暴露 4 个同步方法：`thumb_cache_plan`、`thumb_cache_finish`、`thumb_cache_set_small`、`thumb_cache_clear`；原有 7 个方法未改 |
| TS 桥接封装 | `nsh/workbench/src/wulfperlThumbCache.ts` | 233 | 封装 `isThumbCacheBridgeAvailable`、`planThumbCacheFrame`、`finishThumbCacheEntry`、`setThumbCacheSmall`、`clearThumbCache`（可选桥接兼容降级） |
| TS 控制器 | `nsh/workbench/src/wulfperlThumbCacheController.ts` | 216 | 实现 `createWulfperlThumbCacheController`（`sourceKey` 切换自动 `clear`、`finishTile` 丢弃过期 source/epoch、相同帧签名去重、`setLowMemory` 幂等） |
| TS 辅助层 | `nsh/workbench/src/wulfperlTabViewHelpers.ts` | — | 已定义 `computeWulfperlThumbPrefetchWindow` 与 `planWulfperlVisibleThumbnails`（默认 `DEFAULT_AHEAD_COUNT = 12`、`DEFAULT_BEHIND_COUNT = 4`） |
| 控制器单测 | `nsh/workbench/WulfperlThumbCacheController.test.ts` | 319 | 6 个 `nsh/test` 内存 mock 用例 |
| 壳层红线 | `nsh/workbench/App.tsx` | 555 | 符合 `<= 600` 行目标，未修改 |

### 关键缺口（NSH-60 完成后需补齐）
1. **UI 未真正接线**：在 `nsh/workbench/src/WulfperlSkwirTabView.tsx`、`nsh/workbench/src/wulfperlTabView*` 与 `nsh/workbench/pages/` 中检索 `planWulfperlVisibleThumbnails`、`createWulfperlThumbCacheController`、`thumbCache`、`render_page`，除 `wulfperlTabViewHelpers.ts` 自身导出与定义外，**暂无页面/视图层真实调用点**。
2. **调度器未过桥接**：`ThumbScheduler`、`plan_viewport_frame`（方向性 2 屏下 / 1 屏上预取）与 `ReadBudgetGate` 仅存在于纯 Rust `thumb_pool/scheduler.rs`，尚未接入 `WulfperlBridge`（`lib.rs`）。
3. **缺少 `remap` 与 `render_page` 旁路缓存**：`lib.rs` 未暴露 `thumb_cache_remap`；`render_page` 尚未按 `(sourceKey, page_index, side, epoch)` 读写 `THUMB_CACHE`。
4. **空闲内存回收与真实后台 Worker**：`thumb_pool/scheduler.rs` 当前为无线程队列状态机与 `ReadBudgetGate` 原语，尚未启动真实 `light`/`heavy` 后台工作线程与空闲 `mi_collect` 回收。

## 3. 接口边界与关键参数

| 参数 / 常量 | 值 | 所在模块 | 说明 |
| --- | --- | --- | --- |
| `BUDGET_BYTES` | `96 << 20` (96 MiB) | `thumb_pool/cache.rs` | 桌面默认缩略图内存预算 |
| `SMALL_BUDGET_BYTES` | `24 << 20` (24 MiB) | `thumb_pool/cache.rs` | 省内存 / 移动端预算 |
| `SMALL_PX` / `SQUARE_PX` / `MEDIUM_PX` / `LARGE_PX` | `160` / `320` / `512` / `768` | `thumb_pool/cache.rs` | 标准边长档位（`new()` 默认 `320`） |
| `WHOLE_FLAG` | `1 << 31` | `thumb_pool/cache.rs` | 保持宽高比模式标志（按 `px*px*8` 估算） |
| `SQUARE_FLOOR` / `WHOLE_FLOOR` | `96` / `48` | `thumb_pool/cache.rs` | 正常预算最小保留数（`small=true` 时取 `1/4` 即 `24` / `12`） |
| `APART_EPOCH` | `1 << 63` | `thumb_pool/cache.rs` | 辅助缓存池 epoch 起始值 |
| `MIN_HEAVY_WORKERS` / `FEW_WORKERS` | `4` / `4` | `thumb_pool/scheduler.rs` | 重池最小并发数 / 低内存模式单池并发上限 |
| `READ_BUDGET_BYTES` / `SMALL_READ_BUDGET_BYTES` | `512 << 20` / `128 << 20` | `thumb_pool/scheduler.rs` | 整文件并发读闸门预算（桌面 512 MiB / 移动 128 MiB） |
| `resolveWulfperlThumbSide` | 列表 `96`；紧凑网格 `184`；桌面网格 `256` | `wulfperlTabViewHelpers.ts` | 前端布局到缓存边长映射 |

### 既有 `nshm` 桥接契约（`WulfperlBridge`，`lib.rs`）
- `thumb_cache_plan(side: u32, visible: Vec<u32>, ahead: Vec<u32>) -> String`（返回 `{tiles, side, epoch, results, capacity, dropped}`）
- `thumb_cache_finish(index: u32, side: u32, epoch: u64, uri: Option<String>) -> String`（返回 `{used, evicted}`）
- `thumb_cache_set_small(small: bool) -> String`（返回 `{small, capacity, evicted}`）
- `thumb_cache_clear() -> String`（返回 `{epoch, dropped}`）
- **Rust Crate 依赖**：`nsh/workbench/ext/venire-wulfperl-native/Cargo.toml` 仅依赖 `libc = "0.2"` 与 `nsh-core = "0.11.1"`，零 GPUI、零 FRB 依赖。

## 4. 本轮实际执行命令与阻塞记录

| 命令 | 退出码 | 结果 / 阻塞原因 |
| --- | ---: | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 695)`，但 `IPC: not listening on 127.0.0.1:27654`，无法通过 Zeron MCP/IPC 发起远程 `run_command` |
| `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path nsh/workbench/ext/venire-wulfperl-native/Cargo.toml thumb_pool` | `127` | 沙盒 `/bin/sh` 找不到 `cargo` |
| 显式 `RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo /Users/glow/.cargo/bin/cargo test ...` | `127` | 沙盒访问 `/Users/glow/.cargo/bin` 返回 `Operation not permitted` |
| `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline WulfperlThumbCacheController.test.ts` | `1` | `error run cargo metadata: No such file or directory (os error 2)`（同上，`nsh` 无法调用受限的 `cargo`） |
| 真实 Flutter/NSH 截图与 `compare_parity.py` 四联图 | 未执行 | 本任务为无冲突只读盘点（依赖 `NSH-60` 未完成且当前沙盒无法运行 `cargo`/`nsh` 与 Zeron IPC）；未生成原图与四联图，无 `MAE/Match` 实测值 |

## 5. `NSH-60` 完成后的验收步骤

1. 在具备 `cargo` + `nsh` 的宿主机（或已开启 IPC 的 Zeron 环境）执行：
   ```bash
   CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
     cargo test --manifest-path nsh/workbench/ext/venire-wulfperl-native/Cargo.toml thumb_pool
   CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
     /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline WulfperlThumbCacheController.test.ts
   ```
   确认 `cache.rs` 6 项、`scheduler.rs` 6 项、`mod.rs` 1 项与 `WulfperlThumbCacheController.test.ts` 6 项全绿。
2. 按 `NSH-60` 确立的 `nshm` 规范将 `ThumbScheduler`、`plan_viewport_frame`、`ReadBudgetGate`、`remap` 接入 `WulfperlBridge` 或独立 `rosier_backend` `nshm` 模块，并在真实后台 `light`/`heavy` 线程池中接入磁盘缓存与大文件读闸门。
3. 在 NSH `<List>` 虚拟化图库（含 `WulfperlSkwirTabView` / 图库页面）接线 `createWulfperlThumbCacheController` 与 `planWulfperlVisibleThumbnails`，验证：
   - 滚动无新行出现时不触发额外 JS 规划；
   - 翻页后离屏任务在磁盘 I/O 前即时取消且不回传；
   - 切换 `sourceKey` 自动 `clear()` 不出现跨源串图；
   - 切换 tile 尺寸时屏上旧图 `stale` 原地保留无白屏闪烁。
4. 用独立 harness 在桌面与移动端同尺寸同主题同状态采集 Flutter 与 NSH 截图，执行：
   ```bash
   uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py <flutter.png> <nsh.png> <out_4panel.png> "<title>"
   ```
   补齐 20,000+ 条目快速滚动内存预算验收与四联图 `MAE / Match(<=12)` 后，方可标为 `VERIFIED`。

## 6. 约束与文件改动核对

- `nsh/workbench/App.tsx`：未修改（当前 555 行 `<= 600`）
- `vendor/`（含 `vendor/rossi/vendor/rosier`）：未修改
- 共享热点文件（`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`）：未修改
- 系统设置 / 应用重启 / 新标签页：均未操作
- **本轮唯一新增交接文件**：`nsh/migration/handoffs/20261231-0740_hel-to-coordinator_v29-r237i-nsh69-readonly-inventory.md`
