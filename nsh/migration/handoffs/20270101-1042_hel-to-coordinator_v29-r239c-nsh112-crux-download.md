# V29-R239C-HEL-NSH-112 Handoff

- **From**: `hel`
- **To**: `coordinator`
- **Date**: 2027-01-01 10:42
- **Task**: `NSH-112` — Crux 下载队列域：任务调度器、哈希资产库与阅读活跃让路闸门 (`ordinal: 112000`, `dependencies: [NSH-108]`, `status: Done` on card)
- **Unique Tag**: `[V29-R239C-HEL-NSH-112]`
- **Verdict**: **PARTIAL / NOT VERIFIED**（`venire-state-nshm` 薄适配层测试与 `cargo tree` 零污染门禁通过；`venire_state_core` 的 `rossi_download` 域 lib 编译通过，但 `lib test` 被其他并行切片 2 处既有测试编译错误阻塞；无 GUI 截图/四联图，按规则不宣称 `VERIFIED`）

## 1. 任务卡与现有切片核对

- 任务卡：`backlog/tasks/nsh-112 - Crux-下载队列域-任务调度器-哈希资产库与阅读活跃让路闸门.md`
  - 原有 AC #1 / #2 / #3 均已 `[x]` 且主干已有 `core/venire_state_core/src/domain/rossi_download.rs`、`app.rs` 路由及 `HostOperation::{ScheduleRossiDownload,DeleteRossiDownloadedComic}`。
- 发现并修复的真实缺口与不变量问题：
  1. `UpdateProgress` 原实现在 `task_id` 不存在时仍会写入 `self.bytes_per_sec`（破坏错误原子性），且未对 `completed_pages > total_pages` 钳位、未对重复进度去重（返回 `false` 保持 `revision` 不变）。
  2. 缺少任务卡描述的 `SetTaskPriority`、`RetryTask`、`CancelTask`、`ClearFinished` 与 `RossiDownloadPhase::Cancelled`，且 `RossiDownloadView` 未单独暴露 `yielded_count` 与 `cancelled_count`。
  3. 原单元测试仅 1 个基础用例，缺少优先级/置顶抢占、并发钳位、批量操作、进度原子性、错误不增 `revision`、`is_throttlable_progress` 与 `HostOperation` 副作用断言。
  4. `nsh/workbench/ext/venire-state-nshm/src/rossi.rs` 薄适配层尚未透传只读 `FindDownloadChapter` 查询。

## 2. 本轮变更文件（未触碰任何共享热点文件）

- `core/venire_state_core/src/domain/rossi_download.rs`
  - 保留原有公共 API 与 `queued_count` 语义完全向后兼容。
  - 新增 `RossiDownloadPhase::Cancelled`、`RossiDownloadEvent::{SetTaskPriority, RetryTask, CancelTask, ClearFinished}`、`RossiDownloadView::{yielded_count, cancelled_count}`（均带 `#[serde(default)]`）。
  - 修复 `UpdateProgress` 缺失任务不泄漏 `bytes_per_sec`、按 `total_pages` 钳位、重复值 no-op（不推进 `revision`）。
  - 补齐 `PauseTask` / `ResumeTask` / `CompleteTask` 状态幂等性及 5 个同步无 I/O 单元测试（覆盖章节多键匹配、阅读让路往返、置顶/优先级抢占与并发钳位、批量生命周期、进度原子性、Crux `VenireStateRuntime` 节流与 `HostOperation` 路由）。
- `nsh/workbench/ext/venire-state-nshm/src/rossi.rs`
  - 新增只读 `RossiQuery::FindDownloadChapter`，薄委托至 `venire_state_core::domain::rossi_download::find_download_chapter`。
- 未修改 `nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/` 及任何并行任务切片。

## 3. 执行命令与结果

| 命令 | 退出码 | 结果 |
| --- | --- | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 69143)`，`IPC: not listening on 127.0.0.1:27654` |
| `cargo tree --offline --manifest-path core/venire_state_core/Cargo.toml -e normal --depth 1` | `0` | 仅依赖 `crux_core 0.20.0`、`serde`、`serde_json`、`thiserror`、`tokio`、`venire_bubbles_core`（零 UI/FRB/UniFFI/NSH） |
| `CARGO_TARGET_DIR=.../nsh/workbench/target cargo test --offline --manifest-path nsh/workbench/ext/venire-state-nshm/Cargo.toml rossi_domains_and_query_facade_round_trip -- --nocapture` | `0` | **通过**：`1 passed; 0 failed`（`0.01s`），同时验证 `venire_state_core` 库编译通过 |
| `CARGO_TARGET_DIR=.../nsh/workbench/target cargo test --offline --manifest-path core/venire_state_core/Cargo.toml rossi_download -- --nocapture` | `101` | `venire_state_core` (lib test) 编译失败，报错位于 **非本任务切片**：`src/domain/rossi_shelf.rs:1052`（E0609: 缺 `.data`）与 `src/domain/rossi_plugins.rs:908`（E0596: `cmd_noop` 需 `mut`）；`rossi_download.rs` 本身无编译错误 |

## 4. 截图与四联图状态

- NSH-112 为纯 Rust Crux 状态核心域任务卡，且当前环境遵守后台纯无界面规则（未启动任何 GUI 宿主，zeron IPC 未监听）。
- 原图 / 四联图（`compare_parity.py`）：**未产出（N/A）**；MAE / `Match(<=12)`：**N/A**。

## 5. 剩余阻塞与建议

1. 请由对应切片修复 `core/venire_state_core` 的 2 处既有 `lib test` 编译错误：
   - `core/venire_state_core/src/domain/rossi_shelf.rs:1052`：`app.view(&model).rossi_shelf` -> `app.view(&model).data.rossi_shelf`
   - `core/venire_state_core/src/domain/rossi_plugins.rs:908`：`let cmd_noop` -> `let mut cmd_noop`
2. 修复后重跑：
   ```bash
   CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
     cargo test --offline --manifest-path core/venire_state_core/Cargo.toml rossi_download -- --nocapture
   ```
   确认 5 个新增/完善的单测全部通过。
