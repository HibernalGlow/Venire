# V29-R241J-HEL-GIT-COMMIT 分类提交交接记录

- **任务标记**: `[V29-R241J-HEL-GIT-COMMIT]`
- **分支**: `feat/nsh-ui-migration`
- **提交身份**: `HibernalGlow <3090253564@qq.com>`（仓库本地及沙箱全局未配置 `user.name`/`user.email`，按历史提交显式传入 `-c`，无任何 Agent/AI 署名）
- **磁盘检查**: `/System/Volumes/Data` 可用 `10Gi`（容量 98%，420Gi/460Gi）
- **Zeron CLI 状态**: `/Users/glow/.local/zeron-cli/zeron status` 返回 `Engine: running (pid 69143)`、`IPC: listening on 127.0.0.1:27654`；调用 `zeron tool call run_command --stdin` 返回 `HTTP 403: bearer token belongs to a different agent process`。

## 已完成原子提交（4 笔）

| 哈希 | 类别与提交说明 | 变更文件与统计 |
| --- | --- | --- |
| `f5a3cb72` | `feat(freya-nshm): expose download root registration, health update, and existing model registration` | `nsh/workbench/ext/venire-freya-nshm/src/lib.rs` (+230/-5) |
| `4bb5252b` | `docs(handoffs): archive R241B/R241C/R241F/R241G handoff records` | 6 份交接文档（`1412`/`1430`/`1435`/`1438`/`1445`/`1446`，共 +393） |
| `acad3e9e` | `test(search-parity): update R241C search suite tests, icon shim, and screenshots` | `group_g_search_real/` 下 `SearchSuiteDesktop.test.tsx`、`SearchSuiteMobile.test.tsx`、`nsh-m3-icons.shim.ts`、`nsh/r241c_search_*.png`、`compare/r241c_search_*_4panel.png`（9 files, +27/-16） |
| `b3cde86a` | `test(topcustom-shim): export REMOVE icon in group_p0_topcustom shim` | `nsh/migration/screenshots/group_p0_topcustom/nsh-m3-icons.shim.ts` (+1) |

暂存区已清空（`git diff --cached --stat` 为空）。

## 保留未提交项及原因

- **回归/冲突保护（未提交）**:
  - `nsh/workbench/ext/venire-state-nshm/src/rossi.rs`
  - `nsh/workbench/src/rossiDetailLayouts.ts`
  - **原因**: `rossi.rs` 在新增 `DetailLayout*` 查询时仍删除了 `ResolveSkwirPauseCache`（导入、枚举变体及 match 分支），与 R241F/R241G 告警一致；`rossiDetailLayouts.ts` 依赖 `DetailLayout*`，需合并保留 `ResolveSkwirPauseCache` 后再成对提交。
- **并行任务进行中产物（未触碰）**:
  - `nsh/migration/handoffs/20270101-1450_group-b-to-coordinator_v29-r241h-hel-feat-nsh11.md`
  - `nsh/migration/screenshots/group_b_bubbles_real/`（`nsh/ptilo_real_left_rail_framed.png`、`nsh/real_bubbles_popover_dark.png`、`compare/r241h_*_4panel.png`）
  - `nsh/migration/screenshots/group_p0_topcustom/`（`App.tsx`、`nsh-m3.shim.tsx`、`TopCustomR8.test.tsx`、`compare/topcustom_*_r7/r8_4panel.png`、`nsh/topcustom_*_r7/r8.png`）
- **断言弱化/未审核截图与独立 harness 目录（未触碰）**:
  - `nsh/migration/screenshots/r239a_hel_nsh117_rossi_detail/`（修改后的 `Nsh117RossiDetailParity.test.tsx` 删除了切换/重置交互断言）
  - `nsh/migration/screenshots/group_novel_reader_shell_real/nsh/novel_reader_{dark,light}.png`
  - `nsh/migration/screenshots/rossi_reader_settings_parity/nsh/desktop_sidebar_read.png`
  - `nsh/migration/screenshots/group_widget_board/live/compare/r241g-{desktop,mobile}-4panel.png`
  - 独立 harness 截图目录：`group_customization_systems/r240z2_hel_nsh39/`、`nsh123_r240v/`、`r240t_hel_nsh96/`、`r240v_hel_nsh115/`、`r240z2_nsh49/`、`r241c_hel_nsh54_quickreview/`、`r241c_hel_nsh61_bars/`、`r241e_hel_nsh40/`、`r241f_hel_nsh38_feed_masonry/`
- **严禁触碰的 `vendor/` 子模块**: `vendor/ptilo`（`?`）、`vendor/rossi`（`m`）
- **本地临时文件/目录**: `.workbuddy/`、`.zeron-message-forks-4083173a7066.md`、`venire-rust-target-mode`、`nsh/downloads_shell_*.png`

## 验证实测与阻塞说明

- **未完成（环境阻塞，未伪造 `VERIFIED`）**:
  - `cargo test --offline -p venire-freya-nshm --manifest-path /Users/glow/Base/Code/Freya/Venire/nsh/workbench/Cargo.toml`（显式传 `CARGO_TARGET_DIR`、`RUSTUP_HOME=/Users/glow/.rustup`、`CARGO_HOME=/Users/glow/.cargo`）：返回 `error: could not create home directory: '/Users/glow/.rustup': File exists (os error 17)`。
  - `zeron tool call run_command --stdin`：返回 `Error: HTTP 403: bearer token belongs to a different agent process`。
  - `/Users/glow/.local/paseo-cli/node_modules/.bin/paseo --host 127.0.0.1:6767 workspace list --json`：返回 `/bin/sh: /Users/glow/.local/paseo-cli/node_modules/.bin/paseo: Operation not permitted`。
- **截图/四联图**: 本任务为 Git 分类提交整理，未修改 UI 视觉布局；`acad3e9e` 仅归档 R241C 既有截图产物，未重采新截图或虚标 `VERIFIED`。
