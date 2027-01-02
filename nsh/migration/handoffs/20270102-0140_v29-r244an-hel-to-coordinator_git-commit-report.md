# [V29-R244AN-HEL-GIT-COMMIT] Venire 工作区分类提交交接报告

- **任务标记**: `[V29-R244AN-HEL-GIT-COMMIT]`
- **From**: `v29-r244an-hel` (Gemini App on `glow-air`)
- **To**: `coordinator`
- **Branch**: `feat/nsh-ui-migration`
- **Author Identity**: `HibernalGlow <3090253564@qq.com>`（严格沿用仓库已有身份，未添加任何 Agent/AI 署名）
- **Date**: `2027-01-02 01:40` (PST)
- **Disk Check (`df -h /System/Volumes/Data`)**: `/dev/disk3s5` 总 `460Gi`，已用 `408Gi`，可用 `21Gi`（96%），未触发 `no space left on device`。
- **Zeron Status**: `/Users/glow/.local/zeron-cli/zeron status` → exit `0`，`Engine: running (pid 82803)`，`IPC: not listening on 127.0.0.1:27654`。

## 1. 分类提交清单（共 5 个内聚提交 + 本交接记录）

| 序号 | 提交哈希 | 类别与提交说明 | 包含文件 | 统计 |
| :--- | :--- | :--- | :--- | :--- |
| 1 | `d7d2d14c` | `feat(state-core): track texture cache hit rate and outer decode cap in ReaderTileBudget` | `core/venire_state_core/src/domain/reader_tile_budget.rs` | 1 file, +65 |
| 2 | `c26d2729` | `perf(venire-reader): use as_chunks_mut for contiguous RB swap in archive_tiles` | `nsh/workbench/ext/venire-reader/src/archive_tiles.rs` | 1 file, +26 / -2 |
| 3 | `a9c6213f` | `fix(gpui-host-cache): enforce nsh CLI version match check in run and extend self-tests` | `nsh/workbench/scripts/nsh_gpui_host_cache.sh`, `nsh/workbench/scripts/test_nsh_gpui_host_cache.sh` | 2 files, +41 / -2（注：`nsh_gpui_host_cache.sh` 权限沿用工作区 `100755 => 100644`） |
| 4 | `a97a9ae1` | `feat(wulfperl-thumb-cache): add viewport frame plan, remap shift, and scheduler stats bridges` | `nsh/workbench/src/wulfperlThumbCache.ts` | 1 file, +171 |
| 5 | `45b9655f` | `docs(nsh-50): archive V29-R244AG gesture/plugin-host handoff and 4-panel parity screenshots` | `nsh/migration/handoffs/20270102-1735_hel-nsh50-to-coordinator_v29-r244ag-gesture-plugin-host.md`, `nsh/migration/screenshots/nsh50_r244ag/parity/desktop_settings_gesture_4panel.png`, `nsh/migration/screenshots/nsh50_r244ag/parity/mobile_settings_gesture_4panel.png` | 3 files, +68（含 2 张四联对照图） |

> 以上 5 个提交逐次核对 `git diff --cached --stat` 后独立提交，未使用 `git add .`，未发生暂存区堆积，也未添加任何 Agent/AI 署名。

## 2. 刻意保留未提交项（遵守边界）

- `m vendor/ptilo`、`m vendor/rossi` — 未授权改动子模块，保持原状不触碰。
- `?? .workbuddy/memory/2027-01-01.md`、`?? .zeron-message-forks-4083173a7066.md` — 本地工具记忆与临时文件。
- `?? nsh/workbench/target`、`?? venire-rust-target-mode` — 构建目标软链 `/Volumes/VenireBuild/workbench-target` 与模式文件。
- `?? nsh/workbench/ext/venire-freya-nshm/Cargo.lock` — 独立生成的 lockfile，沿用 `V29-R244AJ`/`V29-R244AL` 边界留待确认。
- `?? nsh/downloads_shell_{dark,light}{,_template}.png` — 未归属临时截图文件，沿用既有边界保留。
- `?? nsh/migration/benchmarks/r244ak_hel_nsh64/` — 并行任务新增的基准目录（含 `bench_keqing_before.json`、`bench_keqing_after.json`、`compare_results.py`），保持原状不介入。
- `?? nsh/migration/screenshots/group_p0_connected/r244/nsh_connected_mobile.png`、`?? nsh/migration/screenshots/nsh48_r244ah/settings_download_desktop_4panel.png` — 无配套新交接文件的并行截图产物，保持原状。

## 3. 验证与证据说明

- 本任务为纯 Git 分类提交任务（未引入新 UI 或业务逻辑变更，未修改 `App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`）。
- 已归档的 NSH-50（`V29-R244AG`）四联对照图路径及既有实测数据（引自 `20270102-1735_hel-nsh50-to-coordinator_v29-r244ag-gesture-plugin-host.md`，该交接已诚实标注其右侧为 NSH-94 页面而非同页基线，**不得**标为 `VERIFIED`）：
  - `nsh/migration/screenshots/nsh50_r244ag/parity/desktop_settings_gesture_4panel.png`（`MAE=17.65, Match(<=12)=61.7%`）
  - `nsh/migration/screenshots/nsh50_r244ag/parity/mobile_settings_gesture_4panel.png`（`MAE=24.31, Match(<=12)=65.1%`）
- 提交钩子提示 `git-lfs` 未在 `PATH` 中找到（仅 post-commit hook 提示，不影响提交成功，所有提交 exit code 均为 `0`）。
- 边界遵守：未触碰 `vendor/`、系统设置、其他并行任务文件或 Telegram/Quill 会话。

`V29-R244AN-HEL-GIT-COMMIT`
