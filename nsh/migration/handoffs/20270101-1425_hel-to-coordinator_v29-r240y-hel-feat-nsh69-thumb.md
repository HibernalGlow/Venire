# V29-R240Y-HEL-FEAT-NSH69-THUMB — NSH-69 缩略图调度与内存预算引擎多文件闭环交接

- **唯一标记**：`V29-R240Y-HEL-FEAT-NSH69-THUMB`
- **任务卡片**：`backlog/tasks/nsh-69 - Rosier-缩略图调度与内存预算引擎接入-NSH-图库-轻重线程池-可见集重排-96MB-ThumbCache.md`（依赖 `NSH-60` 仍为 `To Do`；另存在同号 `nsh-m3` 升级卡）
- **状态结论**：**`CORE & BENCHMARK GREEN / PARTIAL (NOT VERIFIED FOR FULL UI PARITY)`**
  - 纯 Rust 核心切片（`venire_state_core::domain::thumb_budget`）与 `venire-wulfperl-native::thumb_pool`（含 20,000 条目无界面快速滚动/跳转/反转/缩放/低内存基准）全部通过实测。
  - `WulfperlThumbCacheController.test.ts` 与真机四联截图对照因既有环境阻塞（`build/nsh/nsh-latest/bin/nsh` 为 `0.11.1` 与 `nsh-core 0.12.0` 不匹配；`/Users/glow/.nsh/bin/nsh 0.12.0` 在离线 describe 构建时 `ort-sys` 缺少 `libonnxruntime` / `ORT_LIB_PATH`）未能收尾，按铁律**未标为 `VERIFIED`**。

## 1. 本轮变更文件（多文件闭环，零热点冲突）

1. **新增** `core/venire_state_core/src/domain/thumb_budget.rs`（纯 Rust 框架无关域切片）
   - 遵循 Crux `Event -> State -> Effect -> View` 契约，零 UI / FFI / GPUI / `vendor/` 依赖。
   - 收敛 `DESKTOP_BUDGET_BYTES = 96 MiB`、`LOW_MEMORY_BUDGET_BYTES = 24 MiB`、`DESKTOP_READ_BUDGET_BYTES = 512 MiB`、`LOW_MEMORY_READ_BUDGET_BYTES = 128 MiB`、`MIN_HEAVY_WORKERS = 4`、`LOW_MEMORY_WORKER_CAP = 4`。
   - 覆盖 `SwitchSource`、`SetSide`、`SetLowMemory`、`ReportViewport`（含方向性预取与帧签名去重）、`ReportTelemetry`（拒绝旧 `epoch` 过期遥测）、`RemapDirectory`、`Clear`；提供 `compute_capacity`、`compute_prefetch_counts`、`compute_pressure_bps`。
   - 含 3 个单元测试。
2. **修改** `core/venire_state_core/src/domain/mod.rs`（仅追加 1 行 `pub mod thumb_budget;`；未动 `app.rs` 以避免 `VenireEvent` 判别式冲突）。
3. **修改** `nsh/workbench/ext/venire-wulfperl-native/src/lib.rs`
   - 挂载全局 `THUMB_SCHEDULER: OnceLock<thumb_pool::ThumbScheduler>`。
   - 新增 3 个桥接方法：
     - `thumb_cache_plan_viewport(side, first, last, total, cols, page_rows, dir)`（原子调用 `plan_viewport_frame` + `ThumbScheduler::set_wanted` 并返回预算与 `staleCount`）
     - `thumb_cache_remap_shift(removed_indices, inserted_before, inserted_count)`（调用 `remap` 并推进 `epoch`）
     - `thumb_scheduler_stats()`（返回缓存占用、预算、队列长度、`cancelledBeforeIo`、`handedToHeavy`、`lowMemory`）
   - 同步 `thumb_cache_set_small` → `thumb_scheduler().set_low_memory(small)`，`thumb_cache_clear` → 清空 `wanted`。
   - 原有 11 个方法签名保持 100% 向后兼容。
4. **修改** `nsh/workbench/ext/venire-wulfperl-native/src/thumb_pool/mod.rs`
   - 新增无界面基准测试 `benchmark_20k_rapid_scroll_budget_and_resize`（20,000 条目、121 帧、空闲首屏 + 80 帧下行快滚/跳跃 + 20 帧反向回滚 + 512px→768px 在线缩放 `stale` 保活 + 96 MiB→24 MiB 低内存切换）。
5. **修改** `nsh/workbench/src/wulfperlThumbCache.ts`
   - 新增 `ThumbScrollDir`、`ThumbViewportPlanSnapshot`、`ThumbCacheRemapResult`、`ThumbSchedulerStatsSnapshot` 类型及可选安全降级封装 `isThumbSchedulerBridgeAvailable`、`planThumbViewportFrame`、`remapThumbCacheShift`、`getThumbSchedulerStats`。
6. **修改** `nsh/workbench/src/wulfperlThumbCacheController.ts`
   - 扩展 `WulfperlThumbCacheAdapter` 可选字段（`planViewport?`、`remapShift?`、`getStats?`），新增控制器方法 `planViewport`（含 legacy 4 方法回退与签名去重）、`remapShift`、`getStats`。
7. **修改** `nsh/workbench/WulfperlThumbCacheController.test.ts`
   - 新增 2 个用例覆盖 `planViewport` 方向性预取/去重/回退与 `remapShift`/`getStats` 委托及去重失效（合计 8 个用例）。

## 2. 实测验证命令、退出码与基准数据

执行通道：Zeron CLI `zeron tool call run_command` 返回 `HTTP 403: bearer token belongs to a different agent process`，已按无逃避铁律在新建专用 **Paseo** 工作区 `NSH-69 Thumb Scheduler & 96MB Budget` / 终端 `nsh69-verify` 完成实跑：

| 命令 | 退出码 | 实测结果 |
| --- | ---: | --- |
| `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path nsh/workbench/ext/venire-wulfperl-native/Cargo.toml thumb_pool -- --nocapture` | `0` | `running 14 tests` → **`14 passed; 0 failed; 0 ignored; finished in 0.07s`** |
| `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path core/venire_state_core/Cargo.toml --lib thumb_budget` | `0` | `running 3 tests` → **`3 passed; 0 failed; 0 ignored; finished in 0.00s`** |
| `cd nsh/workbench && CARGO_TARGET_DIR=... /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline WulfperlThumbCacheController.test.ts` | `1` | 阻塞：`error nsh-m3: Cargo.toml: nsh-core requires nsh 0.12.0; this is nsh 0.11.1: update nsh` |
| `cd nsh/workbench && CARGO_TARGET_DIR=... /Users/glow/.nsh/bin/nsh test --target macos --offline WulfperlThumbCacheController.test.ts` | `1` | 阻塞：`nsh-app-nsh-m3-4aa20876-describe` 链接失败（`ort-sys` 未配置 `libonnxruntime` / `ORT_LIB_PATH`，离线环境无法下载二进制，属既有工作区依赖阻塞） |

### 无界面 20,000 条目基准实测（原样输出）

```text
NSH69_BENCH total_items=20000 frames=121 elapsed_ms=24.903 us_per_frame=205.8 peak_mib=96.00 budget_mib=96.00 low_mem_peak_mib=23.83 low_mem_budget_mib=24.00 submitted=10800 evictions=2355 cancelled_before_io=0 handed_to_heavy=859 resize_stale_retained=16
```

- 桌面峰值内存：`96.00 MiB <= 96.00 MiB`（严格受控）
- 低内存峰值：`23.83 MiB <= 24.00 MiB`（严格受控）
- 单帧规划+调度+淘汰均值：`205.8 µs/frame`（121 帧总耗时 `24.903 ms`）
- 重池分流：`handed_to_heavy = 859`
- 缩放防闪烁：`resize_stale_retained = 16`（屏上已缓存 16 张旧图 100% 保留为 `stale`）

## 3. 未验证项与后续阻塞路径

- **`nsh test` 控制器单测未通过**：需总控/环境侧对齐 `build/nsh/nsh-latest/bin/nsh` 至 `0.12.0` 并为 `ort-sys` 提供本地 `libonnxruntime`（或 `ORT_LIB_PATH`）后重跑 `WulfperlThumbCacheController.test.ts`（8 项用例）。
- **真机 Flutter/NSH 截图与 `compare_parity.py` 四联图未采样**：本任务属无界面调度/缓存引擎闭环且 `nsh 0.12.0` describe 链接阻塞；待环境解锁后用独立 harness 采集桌面与移动端截图并记录 `MAE / Match(<=12)`。
- **边界核查**：未修改 `App.tsx`、`vendor/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`；未操作 Telegram / 远程浏览器 / Quill；未执行 `git commit`。
- **交接路径**：`nsh/migration/handoffs/20270101-1425_hel-to-coordinator_v29-r240y-hel-feat-nsh69-thumb.md`
