# Handoff: [V29-R240V-HEL-FEAT-CRUX-112] NSH-112 Crux 下载队列域闭环与实测核验

- **Task Tag**: `[V29-R240V-HEL-FEAT-CRUX-112]`
- **Card**: `NSH-112`（`backlog/tasks/nsh-112 - Crux-下载队列域-任务调度器-哈希资产库与阅读活跃让路闸门.md`，`ordinal: 112000`，`milestone: m-2`，`dependencies: [NSH-108]`）
- **From**: `hel` → **To**: `coordinator`
- **Status**: **PARTIAL / NOT VERIFIED**（Crux 接线与单测已闭环通过；但 4 联像素对照 `Match(<=12)=60.7% < 95%`，且 `HostOperation::{ScheduleRossiDownload, DeleteRossiDownloadedComic}` 尚未接入 `venire-breeze-ffi` 真实执行器）
- **Paseo Session**: Project `Venire` / Workspace `V29-R240V NSH-112 Crux Download Verify` / Terminal `nsh112-verify`

## 1. 变更文件与闭环内容（逐项修复 `r239q` 已知缺口）

未改动共享热点文件（`App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`）。

1. `nsh/workbench/src/rossiDownloads.ts`
   - 修复 `mirrorDownloadToCrux` 动作映射：`action === "retry"` 改为派发 `retry_task`（原误为 `resume_task`）；`action === "cancel"` 改为派发 `cancel_task`（原误为 `delete_downloaded_comic`）；`action === "delete"` 保持 `delete_downloaded_comic`。
2. `nsh/workbench/src/rossiCruxBridge.ts`
   - 补齐 `RossiDownloadStorageSummary` 及 `RossiDownloadQueueView` 的缺失字段（`yielded_count?`、`cancelled_count?`、`storage_summary?`），消除与 Rust ViewModel 的字段漂移。
   - 新增 `RossiDownloadChapterRef` 并导出 `findDownloadChapterViaCrux(chapters, target, fallbackToFirst = false)`，通过 `runRossiQuery({ op: "find_download_chapter", ... })` 路由至 Crux。
3. `nsh/workbench/src/DownloadWorkspace.tsx`
   - 引入并接入 `findDownloadChapterViaCrux`、`pauseAllRossiDownloads`、`resumeAllRossiDownloads`、`rossiDownloadCruxView`。
   - `open()` 内章节匹配优先走 `findDownloadChapterViaCrux`（仅在 Crux 返回 `null` 时回退 JS `.find(...)`）。
   - 新增 `rossi_download_crux_queue_bar` 状态与控制条（在 `showAutomation() && cruxView()` 时展示），呈现 `active_count`、`queued_count`、`yielded_count`、`paused_count`、`failed_count`、`cancelled_count`、`effective_concurrency`、`reader_active`、`storage_summary` 字节数，并提供 `全部暂停`（`rossi_download_pause_all_btn`）与 `全部恢复`（`rossi_download_resume_all_btn`）按钮。
4. `nsh/workbench/src/rossiCruxBridge.test.ts`
   - 更新第 4 项测试覆盖 `findDownloadChapterViaCrux`、`yielded_count`、`cancelled_count`、`storage_summary` 及完整动作序列 `["pause_task", "retry_task", "cancel_task", "delete_downloaded_comic", "pause_all", "resume_all", "set_task_pinned"]`。
   - 在最后一项源码接线测试中补齐 `DownloadWorkspace.tsx` 对 `findDownloadChapterViaCrux`、`pauseAllRossiDownloads`、`resumeAllRossiDownloads` 的断言。

## 2. 验证命令与实测退出码

- **磁盘余量检查** (`df -h / /Users/glow`): `/System/Volumes/Data` 可用 `25Gi`（已用 `408Gi` / `460Gi`，`95%`）。
- **Zeron 状态** (`/Users/glow/.local/zeron-cli/zeron status`, exit `0`): `Engine: running (pid 69143)`，`IPC: not listening on 127.0.0.1:27654`；已按铁律改用独立 Paseo 终端完成全部 Cargo / NSH 验证。
- **Rust Core 单测**（Paseo 终端，exit `0`）:
  `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --offline --manifest-path core/venire_state_core/Cargo.toml rossi_download -- --nocapture`
  → 全部通过（仅 `src/domain/reader_bindings/tests.rs:5` 存在 1 条无关 warning）。
- **NSHM 门面集成测**（Paseo 终端，exit `0`）:
  `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --offline --manifest-path nsh/workbench/ext/venire-state-nshm/Cargo.toml rossi_domains_and_query_facade_round_trip -- --nocapture`
  → `test tests::rossi_domains_and_query_facade_round_trip ... ok`（`1 passed; 0 failed; finished in 0.01s`）。
- **纯 Rust 框架无关依赖核查**（Paseo 终端，exit `0`）:
  `cargo tree --offline --manifest-path core/venire_state_core/Cargo.toml -e normal --depth 1`
  → 仅依赖 `crux_core v0.20.0`、`serde v1.0.230`、`serde_json v1.0.157`、`thiserror v2.0.21`、`tokio v1.54.1`、`venire_bubbles_core v0.1.0`，零 UI 框架依赖。
- **前端 Crux 桥接单测** (`bun test nsh/workbench/src/rossiCruxBridge.test.ts`, exit `0`):
  → `7 pass, 0 fail, 52 expect() calls [11.37s]`。
- **NSH macOS 离线测试**（Paseo 终端，exit `0`）:
  `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline nsh/migration/screenshots/group_downloads_shell_real/DownloadsShellRealParity.test.tsx`
  → `1 test: 1 passed, 0 failed (2.0s)`。

## 3. 截图对照与 MAE / Match 实测

- **Flutter 桌面暗色原图**: `nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-downloads.png`（`870814` bytes）
- **NSH 桌面暗色截图**: `nsh/migration/screenshots/group_downloads_shell_real/nsh/downloads_shell_dark.png`（`406786` bytes）
- **4 联对照图输出**: `nsh/migration/screenshots/nsh112_r240v/compare/downloads_desktop_dark_4panel.png`（`2395154` bytes）
- **生成命令**（exit `0`）:
  `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-downloads.png nsh/migration/screenshots/group_downloads_shell_real/nsh/downloads_shell_dark.png nsh/migration/screenshots/nsh112_r240v/compare/downloads_desktop_dark_4panel.png "NSH-112 Downloads Desktop Dark Parity (V29-R240V)"`
- **实测指标**: **`MAE=33.22, Match(<=12)=60.7%`**
- **差异说明**: 该基线对比使用的是全窗口真实应用截图（`tab-downloads.png`）与 shell harness 渲染图（`downloads_shell_dark.png`），二者在窗口外壳与内容态上存在结构差异，导致 `Match(<=12)` 为 `60.7%`，未达到 `>= 95%` 验收门限。

## 4. 剩余未完成项（如实记录，不标 VERIFIED）

1. **真实 `HostOperation` 执行器未接线**: `HostOperation::{ScheduleRossiDownload, DeleteRossiDownloadedComic}` 尚未接入 `venire-breeze-ffi` 的真实磁盘执行器，当前实际落盘与删除仍经由 `mutateBookshelf("offline.change", payload)` 执行。
2. **像素一致度未达 95% 门限**: 当前桌面暗色 4 联实测 `MAE=33.22, Match(<=12)=60.7%`，需在同尺寸、同内容态、同外壳的真实运行窗口下重新采样并迭代修复差异，以及补充移动端基线对照后方可标记 `VERIFIED`。
