# [V29-R244AF-HEL-GIT-COMMIT] Venire 工作区分类提交交接报告

- **任务标记**: `[V29-R244AF-HEL-GIT-COMMIT]`
- **From**: `v29-r244af-hel` (Gemini App on `glow-air`)
- **To**: `coordinator`
- **Branch**: `feat/nsh-ui-migration`
- **Author Identity**: `HibernalGlow <3090253564@qq.com>`（严格沿用仓库已有身份，未添加任何 Agent/AI 署名）
- **Date**: `2027-01-02 00:58`
- **Disk Check (`df -h`)**: `/dev/disk3s5` 总 `460Gi`，已用 `408Gi`，可用 `20Gi`（96%），未触发 `no space left on device`。
- **Zeron Status**: `/Users/glow/.local/zeron-cli/zeron status` → exit `0`，`Engine: running (pid 69143)`，`IPC: listening on 127.0.0.1:27654`。

## 1. 分类提交清单（共 6 个内聚业务提交 + 本交接记录）

| 序号 | 提交哈希 | 类别与提交说明 | 包含文件 | 统计 |
| :--- | :--- | :--- | :--- | :--- |
| 1 | `56f3791f` | `feat(state-core): add widget_bento layout engine and protocol ops` | `core/venire_state_core/src/domain/mod.rs`, `core/venire_state_core/src/domain/widget_bento.rs`, `core/venire_state_core/src/widget_protocol.rs`, `core/venire_state_core/tests/widget_board.rs` | 4 files, +607 |
| 2 | `5eeb5521` | `feat(settings-core): add time-decayed activity scoring and activity_top op` | `core/venire_state_core/src/domain/settings_activity.rs`, `nsh/workbench/ext/venire-state-nshm/src/settings_core.rs` | 2 files, +302 / -14 |
| 3 | `5c20d7ab` | `feat(sync): align canonical provider mapping and cookie/secretvalue privacy filters` | `core/venire_sync_core/src/privacy.rs`, `nsh/workbench/src/ptiloSyncClient.ts`, `nsh/workbench/src/syncCompatHelpers.ts`, `nsh/workbench/Nsh58PtiloSyncClient.test.ts` | 4 files, +319 / -37 |
| 4 | `561487fa` | `fix(translation-ui): fix dark-theme style reactivity, scroll overflow, and mobile clipping` | `nsh/packages/venire-ui/src/components/detail/translation/ptilo_detail_translation_credentials.tsx`, `nsh/packages/venire-ui/src/components/detail/translation/ptilo_detail_translation_settings.tsx`, `nsh/packages/venire-ui/src/components/detail/translation/ptilo_translation_route_editor.tsx` | 3 files, +68 / -68 |
| 5 | `c16fe2dc` | `test(nsh-57): update translation parity shim and capture desktop/mobile 4-panel screenshots` | `nsh/migration/screenshots/r237q_hel_nsh57_translation/nsh-m3.shim.tsx`, `nsh/migration/screenshots/r237q_hel_nsh57_translation/nsh/` (3 PNG), `nsh/migration/screenshots/r237q_hel_nsh57_translation/compare/` (2 PNG) | 6 files, +35 / -15 |
| 6 | `c17bcefa` | `docs(handoffs): archive V29-R244AA NSH-57 and V29-R244AC NSH-58 handoffs` | `nsh/migration/handoffs/20270102-0045_v29-r244ac-hel-to-coordinator_nsh58-sync-compat-impl.md`, `nsh/migration/handoffs/20270102-r244aa_hel-imp-nsh57-translation.md` | 2 files, +104 |

## 2. 刻意保留未提交项（遵守边界）

- `m vendor/ptilo`、`m vendor/rossi`（未授权改动子模块，保持原状）
- `?? .workbuddy/`、`?? .zeron-message-forks-4083173a7066.md`（本地工具临时文件）
- `?? nsh/workbench/target`、`?? venire-rust-target-mode`（构建目标软链/模式文件）
- `?? nsh/downloads_shell_{dark,light}{,_template}.png`（未归属的临时截图文件，待对应任务确认后处理）

## 3. 验证与证据说明

- 本任务为纯 Git 分类提交任务（未引入新 UI 或业务逻辑变更）。每次提交前均逐次核对 `git diff --cached --stat`，未使用 `git add .`，未发生暂存区堆积。
- 已归档的 NSH-57 四联对照图路径（来自既有已核验回执 `20270102-r244aa_hel-imp-nsh57-translation.md`）：
  - `nsh/migration/screenshots/r237q_hel_nsh57_translation/compare/desktop_settings.png`
  - `nsh/migration/screenshots/r237q_hel_nsh57_translation/compare/mobile_settings.png`
- NSH-57/NSH-58 的实测单测与截图结果详见各自独立交接文件，本轮未重跑构建以免在 `20Gi` 可用磁盘上产生冗余产物。
- 边界遵守：未触碰 `App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、系统设置或 Telegram/Quill 会话。
