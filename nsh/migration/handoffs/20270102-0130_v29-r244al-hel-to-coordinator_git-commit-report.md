# [V29-R244AL-HEL-GIT-COMMIT] Venire 工作区分类提交交接报告

- **任务标记**: `[V29-R244AL-HEL-GIT-COMMIT]`
- **From**: `v29-r244al-hel` (Gemini App on `glow-air`)
- **To**: `coordinator`
- **Branch**: `feat/nsh-ui-migration`
- **Author Identity**: `HibernalGlow <3090253564@qq.com>`（严格沿用仓库已有身份，未添加任何 Agent/AI 署名）
- **Date**: `2027-01-02 01:30` (PST)
- **Disk Check (`df -h /System/Volumes/Data`)**: `/dev/disk3s5` 总 `460Gi`，已用 `412Gi`，可用 `16Gi`（97%），未触发 `no space left on device`。
- **Zeron Status**: `/Users/glow/.local/zeron-cli/zeron status` → exit `0`，`Engine: running (pid 69143)`，`IPC: not listening on 127.0.0.1:27654`。

## 1. 分类提交清单（共 5 个内聚提交 + 本交接记录）

| 序号 | 提交哈希 | 类别与提交说明 | 包含文件 | 统计 |
| :--- | :--- | :--- | :--- | :--- |
| 1 | `f5ab7268` | `feat(state-core): add StepFrame effect variant to RossiVideoPage` | `core/venire_state_core/src/domain/rossi_video_page.rs` | 1 file, +1 |
| 2 | `d629049b` | `feat(timeline-core): delegate rolling 7-day search timeline bucketing to Rust Core` | `core/venire_timeline_core/src/lib.rs`, `core/venire_timeline_core/src/search_timeline.rs`, `nsh/workbench/ext/venire-ptilo-native/src/timeline_facade.rs`, `nsh/workbench/src/ptiloTimelineClient.ts`, `nsh/packages/venire-ui/src/components/search_workspace/PtiloSearchHistoryAdapters.tsx`, `nsh/workbench/Nsh49TimelineCoreProbe.tsx`, `nsh/workbench/Nsh49TimelineCoreBridge.test.tsx` | 7 files, +320 / -4 |
| 3 | `9eef3771` | `feat(gesture): add NSH-50 gesture facade and pure sampling recorder pad` | `nsh/workbench/ext/venire-ptilo-native/src/gesture_facade.rs`, `nsh/workbench/ext/venire-ptilo-native/src/lib.rs`, `nsh/packages/venire-ui/src/components/gesture/VenireGestureRecorderPad.tsx`, `nsh/workbench/Nsh50GestureContract.test.ts` | 4 files, +467 |
| 4 | `3405ecb3` | `fix(freya-nshm): pass layout ref to capability probe and clamp battery threshold` | `nsh/workbench/ext/venire-freya-nshm/src/lib.rs`, `nsh/workbench/ext/venire-freya-nshm/src/platform_services.rs` | 2 files, +4 / -3 |
| 5 | `71220298` | `docs(nsh-62): archive V29-R244AC reader-detail handoff and 4-panel parity screenshots` | `nsh/migration/handoffs/20270102-0045_hel-nsh62-to-coordinator_v29-r244ac-reader-detail.md`, `nsh/migration/screenshots/r238e_hel_nsh62_reader_detail/compare/desktop_{dockedLeft,dockedRight,floatingCenter,fullFloating}_4panel.png`, `nsh/migration/screenshots/r238e_hel_nsh62_reader_detail/compare/mobile_fullscreen_4panel.png` | 6 files, +70（含 5 张四联对照图） |

> 注：以上 5 个提交覆盖本轮全部 20 个可归属的已改动与新增业务/测试/交接/四联图文件。提交前逐次核对 `git diff --cached --stat`，未使用 `git add .`，未发生暂存区堆积。

## 2. 刻意保留未提交项（遵守边界）

- `m vendor/ptilo`（`rust/crates/ptilo-engine/src/x_rpc.rs` 与临时测试文件）、`m vendor/rossi`（`Cargo.lock` 与历史 ICE 日志）— 未授权改动子模块，保持原状。
- `?? .workbuddy/`、`?? .zeron-message-forks-4083173a7066.md` — 本地工具记忆与 0 字节临时文件。
- `?? nsh/workbench/target`、`?? venire-rust-target-mode` — 构建目标软链 `/Volumes/VenireBuild/workbench-target` 与模式文件。
- `?? nsh/workbench/ext/venire-freya-nshm/Cargo.lock` — 独立生成的 lockfile，沿用 `V29-R244AJ` 边界留待对应任务确认。
- `?? nsh/downloads_shell_{dark,light}{,_template}.png` — 未归属临时截图文件，沿用 `V29-R244AH`/`V29-R244AJ` 边界。
- `?? nsh/migration/benchmarks/r244ak_hel_nsh64/` — 本轮提交期间由并行任务新增的基准目录，保持原状不介入。

## 3. 验证与证据说明

- 本任务为纯 Git 分类提交任务（未引入新 UI 或业务逻辑变更，未修改共享热点文件 `App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`）。
- 已归档的 NSH-62（`V29-R244AC`）四联对照图路径及既有实测数据（引自 `20270102-0045_hel-nsh62-to-coordinator_v29-r244ac-reader-detail.md`）：
  - `nsh/migration/screenshots/r238e_hel_nsh62_reader_detail/compare/desktop_dockedRight_4panel.png`（`MAE=26.54, Match(<=12)=55.7%`）
  - `nsh/migration/screenshots/r238e_hel_nsh62_reader_detail/compare/desktop_dockedLeft_4panel.png`（`MAE=34.77, Match(<=12)=25.1%`）
  - `nsh/migration/screenshots/r238e_hel_nsh62_reader_detail/compare/desktop_floatingCenter_4panel.png`（`MAE=27.10, Match(<=12)=33.6%`）
  - `nsh/migration/screenshots/r238e_hel_nsh62_reader_detail/compare/desktop_fullFloating_4panel.png`（`MAE=48.93, Match(<=12)=38.7%`）
  - `nsh/migration/screenshots/r238e_hel_nsh62_reader_detail/compare/mobile_fullscreen_4panel.png`（`MAE=21.92, Match(<=12)=50.5%`）
- 本轮未重跑 Rust 构建或 `nsh test`：除纯提交任务无需冗余构建外，当前 `df -h` 显示可用空间仅 `16Gi`（97%），且 NSH-62 在原回执中保持 `PARTIAL`（待修复并行文件 `src/domain/bubbles/tests.rs:436:9` 的 `E0515` 及补齐同态真实画作基准）。
- 边界遵守：未触碰 `vendor/`、系统设置、其他并行任务文件或 Telegram/Quill 会话。

`V29-R244AL-HEL-GIT-COMMIT`
