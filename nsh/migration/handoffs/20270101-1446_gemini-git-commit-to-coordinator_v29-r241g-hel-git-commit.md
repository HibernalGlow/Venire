# V29-R241G-HEL-GIT-COMMIT 分类提交交接记录

- **任务标记**: `[V29-R241G-HEL-GIT-COMMIT]`
- **分支**: `feat/nsh-ui-migration`
- **提交身份**: `HibernalGlow <3090253564@qq.com>`（仓库本地未配置 `user.name`/`user.email`，按历史提交显式传入 `-c`，无任何 Agent/AI 署名）
- **磁盘检查**: `/System/Volumes/Data` 可用 `11Gi`（容量 98%，420Gi/460Gi）
- **Zeron CLI 状态**: `/Users/glow/.local/zeron-cli/zeron status` 返回 `Engine: running (pid 69143)`、`IPC: listening on 127.0.0.1:27654`；调用 `zeron tool call run_command --stdin` 返回 `HTTP 403: bearer token belongs to a different agent process`。

## 已完成原子提交（7 笔）

| 哈希 | 类别与提交说明 | 变更文件与统计 |
| --- | --- | --- |
| `cbbac1cc` | `fix(novel-reader): read theme colors property directly in TOC and search sheets` | `nsh/workbench/src/flutter_parity/venire_novel_reader/chrome_and_overlays.tsx` (+3/-3) |
| `37a18684` | `fix(search-workspace): use signal.set() in collection filter bar quick sort button` | `nsh/packages/venire-ui/src/components/search_workspace/ptilo_collection_filter_bar.tsx` (+4/-4) |
| `27664d91` | `refactor(reader-kit): extract RossiReaderTopBarPanel from RossiReaderTopBar` | `RossiReaderTopBar.tsx` (+3/-208), `RossiReaderTopBarPanel.tsx` (新增 258 行), `rossi_reader_bars_theme_contract.test.ts` (+5), `rossi_reader_posture_gesture.test.ts` (+3/-1) |
| `6abb3a27` | `docs(handoffs): archive R240Z2/R241D/R241E/R241F/R241G handoff records` | 5 份交接文档（20270101-1428/1432/r241e/r241g、20270102-0638，共 +297） |
| `eab30334` | `feat(search-workspace): add pure Rust search_workspace domain slice and nshm bridge` | `core/venire_state_core/src/domain/mod.rs` (+1), `search_workspace.rs` (新增 901 行), `nsh/workbench/ext/venire-state-nshm/src/lib.rs` (+8), `search_workspace.rs` (新增 50 行) |
| `e5078a4d` | `feat(shape-config): add pure Rust shape_config domain slice and TS core adapter` | `core/venire_state_core/src/domain/mod.rs` (+1), `shape_config.rs` (新增 562 行), `nsh/packages/venire-ui/src/components/expressive/shape_core_adapter.ts` (新增 127 行), `ExpressiveShowcase.test.tsx` (+39) |
| `d4ead966` | `fix(showcase): remove deprecated numberOfLines style props in ExpressiveShowcase` | `nsh/workbench/ExpressiveShowcase.tsx` (+2/-2) |

暂存区已清空（`git diff --cached --stat` 为空）。

## 保留未提交项及原因

- **回归/冲突保护（未提交）**:
  - `nsh/workbench/ext/venire-state-nshm/src/rossi.rs`
  - `nsh/workbench/src/rossiDetailLayouts.ts`
  - **原因**: 工作区 `rossi.rs` 在新增 `DetailLayout*` 查询的同时仍删除了 `ResolveSkwirPauseCache`（导入、枚举变体及 match 分支），与 R241F 交接记录告警一致，需合并保留后再提交。
- **并行任务产物（未触碰）**:
  - `nsh/migration/screenshots/group_g_search_real/nsh-m3-icons.shim.ts`
  - `nsh/migration/handoffs/20270101-1435_hel-to-coordinator_v29-r241f-hel-feat-nsh36.md`
  - `nsh/migration/handoffs/20270101-1438_hel-to-coordinator_v29-r241c-hel-feat-nsh54.md`
  - `nsh/migration/handoffs/20270101-1445_group-feed-masonry-parity-to-coordinator_v29-r241f-hel-nsh38.md`
- **断言弱化/临时测试与未审核截图目录（未触碰）**:
  - `nsh/migration/screenshots/r239a_hel_nsh117_rossi_detail/`
  - `nsh/migration/screenshots/group_b_bubbles_real/nsh/ptilo_real_left_rail_framed.png`
  - `nsh/migration/screenshots/group_novel_reader_shell_real/nsh/novel_reader_{dark,light}.png`
  - `nsh/migration/screenshots/group_widget_board/live/compare/r241g-{desktop,mobile}-4panel.png`
  - 其余独立 harness 截图目录（`r240z2_hel_nsh39/`、`nsh123_r240v/`、`r240t_hel_nsh96/`、`r240v_hel_nsh115/`、`r240z2_nsh49/`、`r241c_hel_nsh54_quickreview/`、`r241c_hel_nsh61_bars/`、`r241e_hel_nsh40/`、`r241f_hel_nsh38_feed_masonry/`）
- **严禁触碰的 `vendor/` 子模块**: `vendor/ptilo`（`?`）、`vendor/rossi`（`m`）
- **本地临时文件/目录**: `.workbuddy/`、`.zeron-message-forks-4083173a7066.md`、`venire-rust-target-mode`、`nsh/downloads_shell_*.png`

## 验证实测与阻塞说明

- **已通过**: `bun test nsh/packages/reader-kit/src/rossi/rossi_reader_bars_theme_contract.test.ts nsh/packages/reader-kit/src/rossi/rossi_reader_posture_gesture.test.ts` → 退出码 `0`（`35 pass, 0 fail, 353 expect()`）。
- **未完成（环境阻塞，未伪造 `VERIFIED`）**:
  - `cargo test`（`search_workspace` / `shape_config`）：沙箱重定向 `$HOME` 触发 DNS 失败；显式传 `RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo` 返回 `error: could not create home directory: '/Users/glow/.rustup': File exists (os error 17)`。
  - `nsh test`（`ExpressiveShowcase.test.tsx`）：`/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh` 为 `0.11.1`，报错 `nsh-core requires nsh 0.12.0; this is nsh 0.11.1: update nsh`；`/Users/glow/.nsh/bin/nsh` 返回 `Operation not permitted`。
  - `zeron tool call run_command --stdin`：返回 `HTTP 403: bearer token belongs to a different agent process`。
  - `/Users/glow/.local/paseo-cli/node_modules/.bin/paseo`：返回 `Operation not permitted`。
- **截图/四联图**: 本任务为 Git 分类提交整理，未修改 UI 视觉布局且受上述 `nsh 0.12.0` / `zeron` / `paseo` 阻塞，未重采截图或生成新四联图。
