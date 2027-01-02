# V29-R244BB-HEL-IMP-NSH69 — Rosier 缩略图双队列调度桥接与 `ReadBudgetGate` 非阻塞接入交接

- **唯一标记**：`V29-R244BB-HEL-IMP-NSH69`
- **任务卡片**：`backlog/tasks/nsh-69 - Rosier-缩略图调度与内存预算引擎接入-NSH-图库-轻重线程池-可见集重排-96MB-ThumbCache.md`（依赖 `NSH-60`；另存在同号 `nsh-m3` 升级卡）
- **状态结论**：**`CODE LANDED / NOT VERIFIED`**（受共享 `nsh/workbench/target` Cargo 构建锁与 `nsh 0.11.1` vs `nsh-core 0.12.0` 版本不匹配阻塞，按铁律未标 `VERIFIED`，未伪造截图或 `MAE/Match`）
- **时间**：`2027-01-02`
- **写域确认**：仅改动 NSH-69 所属的 `core/venire_state_core/src/domain/thumb_budget.rs`、`nsh/workbench/ext/venire-wulfperl-native/src/{lib.rs,thumb_pool/scheduler.rs}`、`nsh/workbench/src/wulfperlThumbCache{,Controller}.ts`、`nsh/workbench/WulfperlThumbCacheController.test.ts` 并新增本交接文件；未修改 `App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`vendor/`、`flutter/`、`backlog/`，未执行 `git commit`，未强杀并行 Cargo 进程，未触碰 Telegram / 远程浏览器 / Quill。

## 1. 本轮实际代码与单测改动（6 个文件）

1. **`core/venire_state_core/src/domain/thumb_budget.rs`**
   - 新增纯 Rust 汇总函数 `summarize_job_classes(entries: &[(&str, u64)]) -> (u32, u32)`（复用 `classify_thumb_job` 返回 `(light_count, heavy_count)`）。
   - 新增单测 `summarize_job_classes_counts_light_and_heavy_entries`。
2. **`nsh/workbench/ext/venire-wulfperl-native/src/thumb_pool/scheduler.rs`**
   - 为 `ReadBudgetGate` 新增 `budget_bytes(&self) -> u64` 与非阻塞 `try_enter(&self, bytes: u64) -> Option<ReadPermit<'_>>`（保留 `held == 0` 时允许单文件超预算的防饿死语义）。
   - 新增单测 `read_budget_gate_try_enter_enforces_non_blocking_limit`。
3. **`nsh/workbench/ext/venire-wulfperl-native/src/lib.rs`**
   - 新增静态 `READ_BUDGET_GATE`（默认 `READ_BUDGET_BYTES = 512 MiB`）与 `format_job_json(...)`。
   - `thumb_scheduler_stats()` 补充输出 `readBudgetHeldBytes`、`readBudgetLimitBytes`。
   - 新增 5 个 `WulfperlBridge` 薄桥接方法将轻重双队列与 I/O 前取消暴露给 NSH：
     - `thumb_scheduler_next_light(worker_idx)`
     - `thumb_scheduler_next_heavy(worker_idx)`
     - `thumb_scheduler_handoff_heavy(index, side, epoch, byte_size)`
     - `thumb_scheduler_confirm_io(index, side, epoch)`
     - `thumb_scheduler_finish_job(index, side, epoch)`
   - 新增单测 `scheduler_bridge_dequeues_handoffs_and_cancels_offscreen_jobs`。
4. **`nsh/workbench/src/wulfperlThumbCache.ts`**
   - 新增 `ThumbJobClass`、`ThumbJobSnapshot`，`ThumbSchedulerStatsSnapshot` 增加可选 `readBudgetHeldBytes?`、`readBudgetLimitBytes?`。
   - 新增类型化安全降级封装：`nextLightThumbJob`、`nextHeavyThumbJob`、`handoffThumbJobToHeavy`、`confirmThumbJobBeforeIo`、`finishThumbJob`。
5. **`nsh/workbench/src/wulfperlThumbCacheController.ts`**（当前工作区 `+70` 行未提交改动）
   - 扩展 `WulfperlThumbCacheAdapter` / `DEFAULT_ADAPTER` / `WulfperlThumbCacheController`：`nextLightJob`、`nextHeavyJob`、`handoffToHeavy`、`confirmBeforeIo`、`finishJob`（`handoffToHeavy` 与 `confirmBeforeIo` 均带 `activeEpoch` 过期拦截）。
6. **`nsh/workbench/WulfperlThumbCacheController.test.ts`**
   - 新增单测 `delegates dual-queue scheduler steps and guards stale confirmBeforeIo`。

注：本轮后半程 `git status` 显示其余 5 个文件已被并行工作流同步，当前仅 `nsh/workbench/src/wulfperlThumbCacheController.ts` 保留 `+70` 行本地改动。

## 2. 实测验证结果与阻塞证据

| 检查项 | 命令 / 终端 | 退出码 / 状态 | 实测输出 |
|---|---|---|---|
| 磁盘空间 | `df -h / /System/Volumes/Data` | `0` | 初始 `2.1Gi` 可用（`100%`）；最新 `4.7Gi` 可用（`99%`）；未删除任何缓存或 target 目录 |
| Zeron 状态 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 82803)`, `IPC: listening on 127.0.0.1:27654`；`zeron tool call run_command --stdin` 返回 `neither ZERON_RUN_FILE nor ZERON_MCP_URL is set` |
| 沙盒 Cargo 测试 | `client:run_command` | `1` | `error: could not create home directory: '/Users/glow/.rustup': File exists (os error 17)` |
| Paseo Cargo 测试 | 工作区 `wks_2f20385791fbe2f2` (`NSH-69 V29-R244BB Thumb Scheduler`) / 终端 `trm_6cfd1cb1ab074b4b` (`nsh69-r244bb`)：`CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --offline`（`thumb_budget`、`venire-wulfperl-native`） | **被锁阻塞** | `Blocking waiting for file lock on build directory`（共享 `nsh/workbench/target` 被并行构建持锁，未强杀） |
| `nsh test` 单测 | `./build/nsh/nsh-latest/bin/nsh test --target macos --offline nsh/workbench/WulfperlThumbCacheController.test.ts` | `0`（命令含 `\|\| true`，实际失败） | `error nsh-m3: Cargo.toml: nsh-core requires nsh 0.12.0; this is nsh 0.11.1: update nsh` |
| 截图与四联图 | `compare_parity.py` | **未采样** | 受构建锁与 `nsh 0.11.1` vs `0.12.0` 阻塞，本轮无新原图/四联图/`MAE`/`Match(<=12)` |

## 3. 解锁后待执行步骤

1. 待 `nsh/workbench/target` 文件锁释放后，在 Paseo 终端 `trm_6cfd1cb1ab074b4b` 完成两条 `cargo test --offline`（`core/venire_state_core --lib thumb_budget` 与 `nsh/workbench/ext/venire-wulfperl-native`）。
2. 将 `build/nsh/nsh-latest/bin/nsh` 升级对齐至 `0.12.0` 后，执行 `nsh test --target macos --offline nsh/workbench/WulfperlThumbCacheController.test.ts`（10 个用例）。
3. 随后将 `wulfperlThumbCacheController` 接入虚拟化图库 `<List>` 可见窗口事件并采集真实 Flutter/NSH 四联图记录 `MAE / Match(<=12)`。
