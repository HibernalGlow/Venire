# V29-R239Q-HEL-VERIFY-NSH-112 Read-Only Verification Handoff

- **From**: `hel`
- **To**: `coordinator`
- **Date**: 2027-01-01 11:22
- **Task**: `NSH-112` — Crux 下载队列域：任务调度器、哈希资产库与阅读活跃让路闸门（只读复核 / 防返工）
- **Card**: `backlog/tasks/nsh-112 - Crux-下载队列域-任务调度器-哈希资产库与阅读活跃让路闸门.md` (`ordinal: 112000`, `milestone: m-2`, `dependencies: [NSH-108]`, card `status: Done`, AC #1/#2/#3 `[x]`)
- **Unique Tag**: `[V29-R239Q-HEL-VERIFY-NSH-112]`
- **Verdict**: **PARTIAL / NOT VERIFIED**（纯 Rust Crux 切片编译、依赖门禁与 5 项单测及 TS 桥接单测全部通过；但存在 `HostOperation` 无真实执行器、`FindDownloadChapter` 与批量/置顶/存储视图无 UI 消费点、`mirrorDownloadToCrux` 动作映射错位及无 GUI 四联图等实质缺口，按规则不得标为 `VERIFIED`）
- **Changed Files**: 仅新增本独立交接文件，未修改任何源码、`App.tsx`、共享热点文件、`backlog/` 或 `vendor/`。

## 1. 可执行验证结果（`glow-air`，零修改只读复核）

| 检查项 / 命令 | 退出码 | 实测结果 |
| --- | --- | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 69143)`，`IPC: not listening on 127.0.0.1:27654` |
| `CARGO_HOME=/Users/glow/.cargo RUSTC=.../stable-.../rustc .../cargo tree --offline --manifest-path core/venire_state_core/Cargo.toml -e normal --depth 1` | `0` | 仅依赖 `crux_core v0.20.0`、`serde`、`serde_json`、`thiserror`、`tokio`、`venire_bubbles_core`（零 UI/FRB/UniFFI/NSH 污染） |
| `CARGO_TARGET_DIR=.../nsh/workbench/target cargo test --offline --manifest-path core/venire_state_core/Cargo.toml rossi_download -- --nocapture` | `0` | **5 passed; 0 failed**（`0.01s`），前轮交接（`20270101-1042`）记录的 `rossi_shelf.rs:1052` / `rossi_plugins.rs:908` 既有编译错误已修复；10 个集成测试二进制均编译并运行无失败 |
| `CARGO_TARGET_DIR=.../nsh/workbench/target cargo test --offline --manifest-path nsh/workbench/ext/venire-state-nshm/Cargo.toml -- --nocapture` | `1` | 全部打印的测试均通过：20 unit tests（含 `rossi_domains_and_query_facade_round_trip ... ok`）、`feed_density_crux` 1/1、`reader_carousel` 1/1、`state_core_roundtrip` 5/5（含 `download_queue_state_roundtrips_lifecycle_events_and_view ... ok`）；尾部非零退出截断，未影响 `rossi_download` 断言 |
| `bun test nsh/workbench/src/rossiCruxBridge.test.ts` | `0` | **5 pass; 0 fail; 24 expect() calls**（`25.94s`） |

已通过的 `rossi_download` 单测（覆盖节流与不变量）：
- `domain::rossi_download::tests::chapter_matcher_and_reader_activity_gate` — ok
- `domain::rossi_download::tests::progress_update_is_atomic_clamped_and_idempotent` — ok
- `domain::rossi_download::tests::pinning_priority_and_concurrency_clamping` — ok
- `domain::rossi_download::tests::lifecycle_bulk_ops_retry_cancel_and_clear_finished` — ok
- `domain::rossi_download::tests::crux_runtime_invariants_throttling_revision_and_effects` — ok

## 2. 真实落地核查

已真实落地：
- `core/venire_state_core/src/domain/rossi_download.rs`：纯同步无 I/O 状态机，包含优先级/置顶抢占、并发钳位（`1..=8`）、阅读活跃让路（`YieldedToReader` 且并发收敛至 `1`）、`find_download_chapter`、`UpdateProgress` 原子性/钳位/去重、`RetryTask`/`CancelTask`/`ClearFinished`、`DownloadStorageSummary`。
- `core/venire_state_core/src/app.rs` & `src/effect.rs`：已接入 `VenireEvent::RossiDownload`、`is_throttlable_progress()`（含 `RossiDownloadEvent::UpdateProgress`）、`HostOperation::{ScheduleRossiDownload, DeleteRossiDownloadedComic}`。
- `nsh/workbench/ext/venire-breeze-ffi/src/rossi_download.rs`：`publish()` 使用临时文件 + `persist_noclobber` + SQLite 事务 + 失败回滚清理写入哈希资产库。
- `nsh/workbench/src/rossiCruxBridge.ts` & `nsh/workbench/src/rossiDownloads.ts`：`openRossiReaderSession`/`closeRossiReaderSession` 联动 `setRossiDownloadReaderActive`；`registerRossiDownloads()`（由 `AppWorkspacePages.tsx:201` 注册）按 `getRossiDownloadQueueView()?.ordered_task_ids` 排序。

## 3. 缺失证据、未接通路径与回退风险（防返工清单）

1. **`HostOperation::{ScheduleRossiDownload, DeleteRossiDownloadedComic}` 无真实宿主执行器**：全仓 `core/` 与 `nsh/` 检索仅出现在 `effect.rs` 定义、`app.rs` 发出与 `rossi_download.rs` 单测中。实际落盘/删除仍由 `rossiDownloads.ts` 通过 `mutateBookshelf("offline.change", payload)` 双写镜像执行，属于回退镜像模式而非 Crux 唯一驱动副作用。
2. **`RossiQuery::FindDownloadChapter` 在 NSH 侧零消费点**：仅在 `nsh/workbench/ext/venire-state-nshm/src/rossi.rs` 暴露，`nsh/workbench/src/`、`nsh/workbench/pages/`、`nsh/packages/venire-ui/src/` 均无调用。
3. **批量/置顶/Crux 队列视图 API 仅被单测调用**：`pauseAllRossiDownloads`、`resumeAllRossiDownloads`、`setRossiDownloadPinned`、`rossiDownloadCruxView` 仅在 `rossiCruxBridge.test.ts` 中被调用；`DownloadWorkspace.tsx` 未接入这些控制或展示 `yielded_count` / `cancelled_count` / `storage_summary`。
4. **TS/Rust ViewModel 契约漂移**：`nsh/workbench/src/rossiCruxBridge.ts:376` 的 `RossiDownloadQueueView` 缺少 Rust 侧 `yielded_count`、`cancelled_count` 与 `storage_summary` 字段。
5. **`mirrorDownloadToCrux` 动作映射错误**（`nsh/workbench/src/rossiDownloads.ts:81-84`）：`action === "retry"` 被映射为 `resume_task`（在 `Failed`/`Cancelled` 状态下会 no-op，应改为 `retry_task`）；`action === "cancel"` 被映射为 `delete_downloaded_comic`（应改为 `cancel_task`）。
6. **卡片路径引用歧义**：`backlog/tasks/nsh-112` 的 `references` 指向 `core/venire_state_core/src/domain/download.rs`，而 AC #1 指向 `core/venire_state_core/src/domain/rossi_download.rs`（二者并存，职责不同）。
7. **无 GUI 截图 / 四联图**：遵守后台纯无界面隔离规则且 `zeron` IPC 未监听，未启动任何 GUI 宿主；原图、四联图（`compare_parity.py`）、MAE 与 `Match(<=12)` 均为 **N/A**。

## 4. 建议后续动作

1. 在宿主执行层为 `HostOperation::{ScheduleRossiDownload, DeleteRossiDownloadedComic}` 接通真实 `venire-breeze-ffi` 执行路径，消除双写回退。
2. 补齐 `rossiCruxBridge.ts` 的 `RossiDownloadQueueView` 缺失字段（`yielded_count`、`cancelled_count`、`storage_summary`），并修复 `mirrorDownloadToCrux` 中 `retry` → `retry_task`、`cancel` → `cancel_task` 的映射。
3. 在 `DownloadWorkspace.tsx` / 章节离线匹配路径真实消费 `FindDownloadChapter`、`pauseAllRossiDownloads`、`resumeAllRossiDownloads`、`setRossiDownloadPinned` 与 `storage_summary`/`yielded_count`。
4. 复查 `venire-state-nshm` 全量 `cargo test` 尾部退出码 `1` 的具体原因（当前 27 个已打印测试均通过）。
