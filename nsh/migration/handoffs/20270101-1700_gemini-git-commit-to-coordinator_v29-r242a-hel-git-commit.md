# V29-R242A-HEL-GIT-COMMIT 分类提交交接记录

- **任务标记**: `[V29-R242A-HEL-GIT-COMMIT]`
- **分支**: `feat/nsh-ui-migration`
- **提交身份**: `HibernalGlow <3090253564@qq.com>`（仓库本地及全局未配置 `user.name`/`user.email`，按历史提交显式传入 `-c`，零 Agent/AI 署名）
- **磁盘检查**: `/` 可用 `7.9Gi`（62% used），未触发 `no space left on device`。
- **Zeron CLI 状态**: `/Users/glow/.local/zeron-cli/zeron status` → `exit 0`（`Data dir: /Users/glow/.zeron`、`Mode: synced`、`Engine: running (pid 69143)`、`IPC: not listening on 127.0.0.1:27654`）。

## 已完成原子提交（13 笔）

| 哈希 | 类别与提交说明 | 变更范围 |
| --- | --- | --- |
| `96e82048` | `docs(handoffs): archive R241H/R241I/R241J/R241K handoff records` | 11 份交接文档（`1442`..`0730`，+790） |
| `95e29653` | `fix(cards): use white foreground on dark scrim artwork badges` | `PtiloArtworkBadgeRow.tsx` + `backlog/tasks/nsh-3` |
| `5f7eb658` | `fix(detail): use errorContainer and onErrorContainer tokens for blocked tag chips` | `VenireDetailTagChip.tsx` + `detail_tokens.ts` |
| `8e0c4a31` | `fix(local-ranking): match Dart inline sort/period triggers and primary button icon` | `PtiloLocalRankingRunControls.tsx` + `PtiloLocalRankingToolbar.tsx` |
| `d3ab17b9` | `fix(sidebar): let workspace header title shrink cleanly beside chevron` | `VenireSidebarWorkspaceHeader.tsx` |
| `e99ffad6` | `feat(search-board): render preview pane and always show board header` | `PtiloSearchBoardView.tsx` + `PtiloSearchBoardSections.tsx` |
| `363d055b` | `test(search-parity): add widget board export/import and default search board mocks` | `group_g_search_real/*.mock.ts` |
| `d9708d1b` | `test(reader-gpu): update detached spike test assertions and close NSH-10` | `nsh/spikes/reader-gpu/App.test.tsx` + `backlog/tasks/nsh-10` |
| `85919648` | `test(local-ranking-parity): archive R241J dark screenshot and full-page 4-panel comparison` | `group_local_ranking_real/` 2 张 + `group_local_ranking_real_r241j/` |
| `17564628` | `test(feed-cards-parity): archive R241I NSH-3 parity harness and 4-panel screenshots` | `r241i_hel_nsh3_feed_cards/`（37 files） |
| `51771c93` | `test(detail-parity): archive R241I NSH-4 parity harness and 4-panel screenshots` | `r241i_hel_nsh4_detail/`（14 files） |
| `c31e61e5` | `test(sidebar-parity): archive R241I NSH-1 parity harness and 4-panel screenshots` | `v29_r241i_hel_nsh1/`（36 files） |
| `ef3cd2bb` | `test(skwir-parity): archive R241H NSH-32 comparison screenshot` | `compare_r241h_nsh32/wulfperl_appkit_vs_gpui_r241h_4panel.png` |

工作区未提交项由 **63** 降至 **32**，暂存区完全清空（`git diff --cached --stat` 为空）。

## 保留未提交项（32 项，严格保护）

- **回归/冲突保护（严禁直接提交）**：
  - `nsh/workbench/ext/venire-state-nshm/src/rossi.rs`（diff 第 28/36/37/95 行仍删除了 `ResolveSkwirPauseCache` 导入、枚举变体及 match 分支）
  - `nsh/workbench/src/rossiDetailLayouts.ts`（依赖 `DetailLayout*`，需先合并保留 `ResolveSkwirPauseCache` 后再成对提交）
- **断言弱化/待审改动**：
  - `nsh/migration/screenshots/r239a_hel_nsh117_rossi_detail/`（含 `Nsh117RossiDetailParity.test.tsx`、`nsh-m3.shim.tsx` 及新增多态文件）
- **无对应源码改动或更早轮次截图目录（留待核对）**：
  - `nsh/migration/screenshots/group_novel_reader_shell_real/nsh/novel_reader_{dark,light}.png`
  - `nsh/migration/screenshots/rossi_reader_settings_parity/nsh/desktop_sidebar_read.png`
  - `nsh/migration/screenshots/group_widget_board/live/compare/r241g-{desktop,mobile}-4panel.png`
  - `group_customization_systems/r240z2_hel_nsh39/`、`nsh123_r240v/`、`r240t_hel_nsh96/`、`r240v_hel_nsh115/`、`r240z2_nsh49/`、`r241c_hel_nsh54_quickreview/`、`r241e_hel_nsh40/`、`r241f_hel_nsh38_feed_masonry/`
- **严禁触碰的 `vendor/` 子模块**：
  - `vendor/ptilo`（`?`）、`vendor/rossi`（`m`）
- **本地临时/杂项文件**：
  - `.workbuddy/`、`.zeron-message-forks-4083173a7066.md`、`venire-rust-target-mode`、`nsh/downloads_shell_*.png`

## 验证边界说明

- 本轮为 Git 分类提交整理，未修改生产源码、共享热点文件或 `vendor/` 子模块，亦未伪造截图或虚标 `VERIFIED`。
- 所有提交均通过 `git diff --cached --stat` 核对，未执行盲目 `git add .`，暂存区为空。
