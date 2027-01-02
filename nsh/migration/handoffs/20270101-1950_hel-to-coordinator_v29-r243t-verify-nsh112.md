# Handoff: [V29-R243T-HEL-VERIFY-NSH112] NSH-112 只读静态盘点（Crux 下载队列域）

- **Task Tag**: `[V29-R243T-HEL-VERIFY-NSH112]`
- **Card**: `NSH-112` — Crux 下载队列域：任务调度器、哈希资产库与阅读活跃让路闸门（`backlog/tasks/nsh-112 - Crux-下载队列域-任务调度器-哈希资产库与阅读活跃让路闸门.md`，`ordinal: 112000`，`milestone: m-2`，`dependencies: [NSH-108]`，卡片状态 `Done`，AC #1/#2/#3 均为 `[x]`）
- **From**: `hel` → **To**: `coordinator`
- **Date**: 2027-01-01 19:50 (-08:00)
- **Status**: **PARTIAL / NOT VERIFIED（本轮严格只读静态盘点；本机磁盘可用 `5.8Gi / 99%`，按铁律严禁 Cargo/nsh 构建与截图采样，不得标记 `VERIFIED`）**
- **Repo Anchor**: `vendor/rossi` HEAD = `45507647`（`2027-01-01 21:18:24 +0800`，`chore(rossi): pin ort to rc.12 and enable wulfperl legacy-fm`）
- **Changed Files**: 仅新增本独立交接文件，未修改任何源码、`App.tsx`、共享热点文件、`backlog/` 或 `vendor/`。

## 1. 环境与磁盘门禁实测（只读）

| 检查项 / 命令 | 退出码 | 实测结果 |
| --- | --- | --- |
| `df -h / /Users/glow/Base/Code/Freya/Venire` | `0` | `/`：`13Gi` used / `5.8Gi` avail（`69%`）；`/System/Volumes/Data`：**`427Gi` used / `460Gi` size / `5.8Gi` avail（`99%`）** — 触发磁盘告警，本轮严禁 Cargo/nsh 构建及新截图采样 |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 69143)`，`IPC: not listening on 127.0.0.1:27654` |
| `rg` 关键符号引用检索 | `0` | 确认 `ScheduleRossiDownload` / `DeleteRossiDownloadedComic` / `FindDownloadChapter` / `setRossiDownloadReaderActive` 全仓实时接线状态 |
| `wc -l vendor/rossi/lib/service/download/*.dart ...` | `0` | Flutter 原版 Rossi 下载服务共 `33` 个 Dart 文件、`8594` 行 |

## 2. 最新 OpenSpec 与任务卡契约核对

- `backlog/docs/specs/backend-contracts.md`（`doc-1`）：划定能力优先路由至 Rust 后端，**失败后禁止静默回退重放写入**；当前 NSH 侧 `rossiDownloads.ts:104-112` 的 `mirrorDownloadToCrux` + `mutateBookshelf("offline.change", payload)` 仍属双写镜像回退，尚未收敛为 Crux 唯一驱动副作用。
- `backlog/docs/specs/shared-data.md`（`doc-12`）：共享模型与下载数据统一存放于 `.freya` 的 `shared_downloads` 共享区，与项目私有数据分离；`core/freya_download_core/src/` 已提供 `roots`、`index`、`nomedia`、`migration`、`fs_ops` 共享存储原语，但 `rossi_download.rs` 的 `HostOperation` 尚未与其统一打通。
- `backlog/tasks/nsh-112` 引用路径歧义：`references` 列为 `core/venire_state_core/src/domain/download.rs`，而 AC #1 指向 `core/venire_state_core/src/domain/rossi_download.rs`。实际仓库中 **3 套下载域切片并存**（职责不同，尚未收敛统一边界）：
  1. `core/venire_state_core/src/domain/download.rs`（通用队列 `DownloadQueueState` / `DownloadEvent`，无并发钳位、无阅读让路、无置顶/优先级）
  2. `core/venire_state_core/src/domain/download/center.rs`（跨源只读投影分页 `Query`/`project`/`command_targets`，保护 `rossi_owned` 记录不被 `clearCompleted` 误删）
  3. `core/venire_state_core/src/domain/rossi_download.rs`（Rossi Crux 切片：调度器、优先级/置顶、阅读活跃让路、章节多键匹配、存储摘要）

## 3. Flutter 原版 vs Rust Core / nshm / NSH TSX 逐项盘点矩阵

| 子能力 | Flutter 原版依据（行数） | Rust Core / FFI / nshm 现状 | NSH TSX 消费现状 | 结论 / 缺口 |
| --- | --- | --- | --- | --- |
| 队列调度与状态机 | `download_queue_manager.dart` (1339)、`comic_download_task.dart` (1357)、`download_task_scheduler.dart` (39)、`download_task_order.dart` (68)、`download_task_pin_store.dart` (29)、`download_queue_bulk_task_ops.dart` (59)、`download_queue_priority_task_ops.dart` (59) | `core/venire_state_core/src/domain/rossi_download.rs` 已实现 `Queued/Running/Paused/YieldedToReader/Completed/Failed/Cancelled`、并发钳位 `1..=8`、置顶+优先级抢占、批量 `PauseAll/ResumeAll`、`RetryTask/CancelTask/ClearFinished` | `DownloadWorkspace.tsx` 已接入 `rossi_download_crux_queue_bar`、`pauseAllRossiDownloads`、`resumeAllRossiDownloads`；`rossiDownloads.ts` 按 `ordered_task_ids` 排序 | **部分已闭环**：`setRossiDownloadPinned` 与 `SetTaskPriority` 尚未在 `DownloadWorkspace.tsx` 暴露 UI 入口；`download_task_scheduler.dart` 的重复任务 key 去重策略在 Crux 以 `task_id` 主键覆盖实现，需核对同章重复入队语义 |
| 实时速率平滑器 | `download_speed_meter.dart` (40)：5s 滑动窗口、起步最小跨度 `0.25s`、超时归零衰减 | `rossi_download.rs` 仅存储宿主传入的瞬时 `bytes_per_sec: u64`，无滑动窗口采样/衰减状态 | `DownloadWorkspace.tsx:355` 队列条未展示 `bytes_per_sec` | **缺口（低/中）**：若需跨端一致速率平滑，需下沉 5s 滑动窗口或由宿主执行器统一采样后节流上报 |
| 静默重试与限流识别 | `download_retry.dart` (60)：默认静默重试 3 次、`isRateLimitedError`（429/509/503/cloudflare）、`shouldRetryUntilSuccess` | `rossi_download.rs` 仅递增 `retry_count: u8`，无自动重试上限/退避/限流识别策略 | 无对应 Crux 控制入口 | **缺口（中）**：重试策略与 429/509/503 识别尚未下沉 Rust 调度器或执行器 |
| 阅读活跃让路闸门 | `reader_activity_gate.dart` (113)：引用计数 `_activeReaderCount`、阅读期并发降为 1、**滚动期 `isScrolling` 短暂让步（`yieldIfScrolling`, `maxWait=280ms`）**、唤醒等待器（`timeout=250ms`） | `rossi_download.rs` 仅有单一布尔 `reader_active: bool`（无多阅读器引用计数，无 `is_scrolling` 短期让步状态） | `rossiCruxBridge.ts:471/489` 在 `openRossiReaderSession`/`closeRossiReaderSession` 联动 `setRossiDownloadReaderActive(true/false)` | **缺口（中）**：多阅读器嵌套打开/关闭时会提前把 `reader_active` 置为 `false`；缺少 `isScrolling` 细粒度让步与 280ms 防饿死超时 |
| 章节多键匹配器 | `download_chapter_matcher.dart` (47) | `rossi_download.rs:42` `find_download_chapter` 已精确移植；`nsh/workbench/ext/venire-state-nshm/src/rossi.rs:104/325` 已透传 `RossiQuery::FindDownloadChapter` | `DownloadWorkspace.tsx:194-199` 已调用 `findDownloadChapterViaCrux`（Crux 返回 `null` 时回退 JS `.find`） | **已接通（小瑕疵）**：`DownloadWorkspace.tsx:195` 将 `request_id` 填成与 `id` 相同的 `item.chapterId`，未透传真实的独立 `requestId`，削弱了多键匹配价值 |
| 哈希资产库与安全删除 | `download_asset_store.dart` (1066)、`download_storage_layout.dart` (131)、`download_storage_summary.dart` (55)、`download_delete_service.dart` (127)、`download_metadata_writer.dart` (154)、`rossi_shared_download_site_bridge.dart` (162) | `nsh/workbench/ext/venire-breeze-ffi/src/rossi_download.rs` 已实现 `publish()`（临时文件 + `persist_noclobber` + SQLite 事务 + 失败回滚清理）；`core/freya_download_core/src/` 已含共享根、索引、`.nomedia` 与迁移模块；`core/venire_state_core/src/effect.rs:110/116` 已定义 `HostOperation::{ScheduleRossiDownload, DeleteRossiDownloadedComic}` | `rossiDownloads.ts:72-112`：`mirrorDownloadToCrux` 已修复 `retry→retry_task`、`cancel→cancel_task`，但**实际执行仍走 `mutateBookshelf("offline.change", payload)`** | **核心缺口（P0）**：`rg` 确认 `ScheduleRossiDownload` 与 `DeleteRossiDownloadedComic` **仅在 `effect.rs` 定义、`app/rossi_download.rs` 发出、`rossi_download.rs` 单测断言中出现，全仓零宿主执行器消费**；哈希资产删除、存储汇总自动回填 `UpdateStorageSummary` 尚未由 Crux Effect 唯一驱动 |
| 节流与 ViewModel 契约 | N/A（Crux 架构铁律） | `app.rs:69-73` 已将 `RossiDownloadEvent::UpdateProgress` 纳入 `is_throttlable_progress()`，`runtime.rs:396` 写入 `throttlable_context`；`stateContracts/outputs.d.ts` 已包含 `yielded_count`、`cancelled_count`、`storage_summary` | `rossiCruxBridge.ts:517-518` 通过 `LegacyOptional` 兼容旧宿主快照；`DownloadWorkspace.tsx:355` 已渲染 `yielded_count`/`cancelled_count`/`storage_summary` | **已闭环**（注意：需确保 `App.tsx` / 运行时宿主在真正高频上报 `UpdateProgress` 时消费 `throttlable_context`） |
| 真实界面截图与像素对照 | 现有桌面/移动基线：`nsh/migration/screenshots/flutter_latest/ptilo/{desktop,mobile}/tab-downloads.png`、`downloads-1..4.png`、`downloads-editor.png`、`settings-download.png`（均 Dec 27） | 已有历史 4 联对照图：`nsh/migration/screenshots/nsh112_r240v/compare/downloads_desktop_dark_4panel.png`（`2.3M`，Jan 2 05:38） | 前轮 `20270101-1335_hel-to-coordinator_v29-r240v-feat-crux-112.md` 实测 `MAE=33.22, Match(<=12)=60.7% < 95%`（因全窗口真实应用图 vs shell harness 外壳/内容态不一致） | **未达标（阻塞：本轮磁盘 `5.8Gi/99%` 严禁重建与重新采样）** |

## 4. `r239q` → `r240v` 修复复核（确认当前源码真实状态）

以下前轮指出的缺口**已在当前源码中真实修复**（已逐行核验，非仅信交接）：
1. `mirrorDownloadToCrux`（`nsh/workbench/src/rossiDownloads.ts:83-86`）：`retry` → `retry_task`、`cancel` → `cancel_task`、`delete` → `delete_downloaded_comic`。
2. `RossiDownloadQueueView`（`nsh/workbench/src/rossiCruxBridge.ts:517-518`）：已补齐 `yielded_count`、`cancelled_count`、`storage_summary` 可选兼容字段。
3. `findDownloadChapterViaCrux` / `pauseAllRossiDownloads` / `resumeAllRossiDownloads`（`nsh/workbench/src/DownloadWorkspace.tsx:44-45, 194, 361, 376`）：已真实接入 UI 与离线章节打开流程。

## 5. 可派发任务清单（按优先级排序，供 coordinator 拆派）

| 建议任务 | 归属边界 | 具体改造点（源码依据） | 验收要点 |
| --- | --- | --- | --- |
| **T1（P0）接入真实 `HostOperation` 执行器并消除双写** | `nsh/workbench/ext/` + `nsh/workbench/src/rossiDownloads.ts` | 为 `HostOperation::{ScheduleRossiDownload, DeleteRossiDownloadedComic}`（`core/venire_state_core/src/effect.rs:110/116`）接入 `venire-breeze-ffi/src/rossi_download.rs` 与 `freya_download_core` 共享根执行器；在删除/完成时主动派发 `UpdateStorageSummary`；移除 `changeRossiDownload` 中的 `mutateBookshelf("offline.change")` 平行写入路径 | 满足 `doc-1` Rust 优先无静默回退；`rg` 可见执行器分支；端到端单测验证落盘/删除/存储汇总刷新 |
| **T2（P1）阅读活跃让路闸门补齐引用计数与滚动短期让步** | `core/venire_state_core/src/domain/rossi_download.rs` + `rossiCruxBridge.ts` | 将布尔 `reader_active` 升级为 `active_reader_count: u32`（兼容 `SetReaderActive`）并新增滚动状态字段，对齐 `vendor/rossi/lib/service/download/reader_activity_gate.dart`（280ms `yieldIfScrolling` 防饿死上限） | 多阅读器嵌套开闭不提前解除让路；单测覆盖并发 1 与恢复 |
| **T3（P1）补齐章节真实 `requestId` 透传与队列控制 UI** | `nsh/workbench/src/DownloadWorkspace.tsx` | 第 195 行 `findDownloadChapterViaCrux` 透传真实 `requestId`（而非重复传 `chapterId`）；视 UX 决定是否在列表项接入 `setRossiDownloadPinned` 与 `SetTaskPriority`，并在 `rossi_download_crux_queue_bar` 显示 `bytes_per_sec`（当 `> 0`） | 离线章节按独立 `requestId` 匹配；无平行 JS 排序状态 |
| **T4（P2）下载重试策略与速率平滑下沉评估** | `core/venire_state_core/src/domain/rossi_download.rs` 或执行器 | 对齐 `download_retry.dart`（3 次静默重试、`429/509/503/cloudflare` 识别）与 `download_speed_meter.dart`（5s 滑动窗口、0.25s 下限）；更新 `backlog/tasks/nsh-112` `references` 明确区分 `download.rs` / `download/center.rs` / `rossi_download.rs` | 单测覆盖限流错误与窗口衰减；无重复状态切片 |
| **T5（P0 释放磁盘后）同尺寸同状态 4 联截图复验** | 独立验证轮次（需先清理磁盘脱离 99% 告警） | 对照 `flutter_latest/ptilo/{desktop,mobile}/tab-downloads.png` 在同尺寸、同主题、同外壳、同内容态下重采桌面与移动端 NSH 截图，并用 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py` 复算 MAE 与 `Match(<=12)` | `Match(<=12) >= 95%` 且覆盖桌面+移动两端后，方可由 `coordinator` 更新为 `VERIFIED` |

## 6. 明确阻塞与未验证项（严禁标 VERIFIED）

1. **磁盘容量阻塞（99%，剩余 `5.8Gi`）**：严格遵守任务约束，本轮未运行任何 `cargo test`、`nsh test`、构建或新截图采样；前轮单测结果与 `nsh112_r240v` 四联图（`MAE=33.22, Match(<=12)=60.7%`）仅作历史记录参考，未在本轮重新执行。
2. **`zeron` IPC 未监听**：`127.0.0.1:27654` 未监听（Engine running pid `69143`）。
3. **本轮未产出新原图 / 新四联图**：MAE / `Match(<=12)` 本轮实测为 **N/A（禁止采样）**。
