# V29-R217E-HEL-GIT-COMMIT 回执

- **日期**：2026-12-30
- **任务**：`【V29-R217E-HEL-GIT-COMMIT】分类提交 Git（补位波唯一提交任务）`
- **状态**：`BLOCKED`（**未执行 `git add`、`git commit` 或 `git push`**；工作区与暂存区未改动）
- **当前分支**：`feat/nsh-ui-migration`（远端 `origin`: `https://github.com/HibernalGlow/Venire.git`）
- **边界遵守**：未修改 `git config`、身份或签名配置；未使用 `--author`、`--committer`、`GIT_AUTHOR_*`、`GIT_COMMITTER_*` 或 `git -c user.*` 绕过；未触碰 `vendor/`、`.nsh/`、`nsh/theme.json`、`venire-ui/src/index.ts`、`nsh/migration/ledger/`、`done_queue.jsonl`、`venire_swimlane`、`venire_telegram_ui`。

## 1. 预检结果与阻塞原因

### 目录关联与 Zeron 状态
- 本轮已主动申请并获准关联：`/Users/glow/Base/Code/Freya/Venire`、`/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron`。
- `/Users/glow/.local/zeron-cli/zeron status`（退出码 `0`）：
  - `Data dir: /Users/glow/.zeron`
  - `Edge: https://edge.zeron.sh`
  - `Mode: synced`
  - `Auth: signed in as 3090253564@qq.com (workspace org_01MARYKRPWRNV4Q64YQ4EPJXKH)`
  - `Engine: running (pid 695)`
  - `IPC: not listening on 127.0.0.1:27654`
- `/Users/glow/.local/zeron-cli/zeron tool call run_command --stdin <<< '{"command":"echo zeron_ok"}'`（退出码 `1`）：
  - `Error: could not read ZERON_RUN_FILE (/var/folders/_2/2ps_d1kj7x3b9bsdvxgyr5dw0000gn/T/zeron-mcp-grants-u501/zeron-mcp-grants-695-fe54750e-d87a-4194-8ce0-bf209bc060d9/41b7ab7b-4fb6-4079-8b54-764fda17ce59/run): No such file or directory (os error 2)`

### 预检基线（`git log -3 --format="%h %an <%ae> %ad %s" --date=iso`，退出码 `0`）
- `9f8141c3 HibernalGlow <3090253564@qq.com> 2026-12-30 23:43:13 +0800 docs(nsh): archive R216C-R216F parity suite receipts`
- `0b03a2f1 HibernalGlow <3090253564@qq.com> 2026-12-30 23:43:12 +0800 docs(nsh): archive R216B-R216C cleanup and parity receipts`
- `2140d173 HibernalGlow <3090253564@qq.com> 2026-12-30 23:43:11 +0800 docs(nsh): archive R216 cleanup, i18n, and test receipts`

### Git 身份阻塞（硬红线停手）
- 沙箱 `HOME=/Users/glow/.gemini/users/user1`。
- 仓内 `.git/config` 未配置 `user.name` / `user.email`。
- `HOME=/Users/glow git config --show-origin --get user.name` / `user.email`（退出码 `128`）：`fatal: unable to access '/Users/glow/.gitconfig': Operation not permitted`。
- `git var GIT_AUTHOR_IDENT`（退出码 `128`）：`Author identity unknown` / `fatal: unable to auto-detect email address (got 'glow@glow-air.(none)')`。
- 严格遵守 `AGENTS.md` 第 6 节与 `.agents/skills/venire-dev/references/git-and-submodules.md`：发现身份缺失或不可读时**停下交给用户处理**，不得用 `--author`、`--committer`、`GIT_AUTHOR_*`、`GIT_COMMITTER_*`、`git -c user.*` 或修改 `git config` 补救。

## 2. 当前工作区分类计划（基于最新 `git status`）

**排除项（不暂存、不提交）**：
- `vendor/ptilo`、`vendor/rossi`（子模块，按边界不碰）
- 未跟踪截图产物（视调度决定是否另行归档）：`nsh/migration/screenshots/group_following_light_real/compare/`、`nsh/migration/screenshots/group_settings_shell_real/compare/r217b/`

**按功能模块与机械性变更拆分为 7 笔内聚提交**：

| 序号 | 提交主题 | 显式文件清单 |
| ---: | --- | --- |
| 1 | `chore(taskfile): pin breeze and gpui host targets to internal workspace` | `Taskfile.yml` |
| 2 | `docs(gpui-host): document shared internal workbench cargo target` | `nsh/workbench/hosts/venire-gpui-host/README.md`、`nsh/workbench/hosts/venire-skwir-gpui-host/README.md` |
| 3 | `fix(downloads): replace <Each> with .map() in download studio and bulk manager` | `nsh/packages/reader-kit/src/reader/ptilo_novel_download_studio.tsx`、`nsh/packages/site-shell/src/workspace/ptilo_bulk_download_manager.tsx` |
| 4 | `chore(i18n): add settings reactions, media preview, and board snapshot keys` | `nsh/packages/venire-ui/src/i18n/dict_settings.ts` |
| 5 | `feat(settings): wire live translate example, board snapshot, and video preview` | `nsh/packages/venire-ui/src/components/settings/PtiloSettingsDynamicStages.tsx`、`nsh/packages/venire-ui/src/components/settings/PtiloSettingsDynamicStagesPart2.tsx`、`nsh/packages/venire-ui/src/components/settings/PtiloSettingsDynamicStagesPart3.tsx`、`nsh/packages/venire-ui/src/components/settings/PtiloSettingsDynamicStagesParts.tsx`、`nsh/packages/venire-ui/src/components/settings/SettingsLiveScene.tsx`、`nsh/workbench/src/settingsStageActions.ts`、`nsh/workbench/pages/PtiloSettingsPage.tsx`、`nsh/workbench/pages/ptilo_settings_page_shared.tsx`、`nsh/workbench/pages/ptilo_settings_page_visuals.tsx`、`nsh/workbench/pages/ptilo_settings_page_visuals_parts.tsx` |
| 6 | `test(settings): cover card layers, pinned switches, Shaft order, and stage actions` | `nsh/workbench/WidgetSettings.test.tsx` |
| 7 | `docs(nsh): archive R216-R217 cleanup, i18n, and parity suite receipts` | `nsh/migration/handoffs/20261230-r216_hel-clean-detail-a.md`、`nsh/migration/handoffs/20261230-r216_hel-clean-library.md`、`nsh/migration/handoffs/20261230-r216_hel-clean-settings.md`、`nsh/migration/handoffs/20261230-r216_hel-i18n-consolidation.md`、`nsh/migration/handoffs/20261230-r216_hel-parity-discover-suite.md`、`nsh/migration/handoffs/20261230-r216_hel-parity-following-suite.md`、`nsh/migration/handoffs/20261230-r216_hel-parity-settings-suite.md`、`nsh/migration/handoffs/20261230-r216b_hel-clean-downloads.md`、`nsh/migration/handoffs/20261230-r216b_hel-clean-search.md`、`nsh/migration/handoffs/20261230-r216b_hel-git-commit.md`、`nsh/migration/handoffs/20261230-r216b_hel-parity-me-suite.md` |

> 注：本轮观察到 `handoffs/` 在采样期间仍有并行写入（新增了 `clean-library`、`clean-settings`、`parity-discover-suite` 及更新了 `parity-me-suite`）。提交前请先确认并行任务收口，再逐文件显式暂存。

## 3. 宿主机可执行命令

```bash
cd /Users/glow/Base/Code/Freya/Venire

# 核对分支与身份（须为 HibernalGlow <3090253564@qq.com>）
git branch --show-current
git var GIT_AUTHOR_IDENT

# 1. Taskfile
git add Taskfile.yml
git commit -m "chore(taskfile): pin breeze and gpui host targets to internal workspace"
git show --stat -1

# 2. GPUI host READMEs
git add nsh/workbench/hosts/venire-gpui-host/README.md nsh/workbench/hosts/venire-skwir-gpui-host/README.md
git commit -m "docs(gpui-host): document shared internal workbench cargo target"
git show --stat -1

# 3. Downloads <Each> cleanup
git add nsh/packages/reader-kit/src/reader/ptilo_novel_download_studio.tsx nsh/packages/site-shell/src/workspace/ptilo_bulk_download_manager.tsx
git commit -m "fix(downloads): replace <Each> with .map() in download studio and bulk manager"
git show --stat -1

# 4. Settings i18n keys
git add nsh/packages/venire-ui/src/i18n/dict_settings.ts
git commit -m "chore(i18n): add settings reactions, media preview, and board snapshot keys"
git show --stat -1

# 5. Settings live stage actions & video preview
git add \
  nsh/packages/venire-ui/src/components/settings/PtiloSettingsDynamicStages.tsx \
  nsh/packages/venire-ui/src/components/settings/PtiloSettingsDynamicStagesPart2.tsx \
  nsh/packages/venire-ui/src/components/settings/PtiloSettingsDynamicStagesPart3.tsx \
  nsh/packages/venire-ui/src/components/settings/PtiloSettingsDynamicStagesParts.tsx \
  nsh/packages/venire-ui/src/components/settings/SettingsLiveScene.tsx \
  nsh/workbench/src/settingsStageActions.ts \
  nsh/workbench/pages/PtiloSettingsPage.tsx \
  nsh/workbench/pages/ptilo_settings_page_shared.tsx \
  nsh/workbench/pages/ptilo_settings_page_visuals.tsx \
  nsh/workbench/pages/ptilo_settings_page_visuals_parts.tsx
git commit -m "feat(settings): wire live translate example, board snapshot, and video preview"
git show --stat -1

# 6. Settings tests
git add nsh/workbench/WidgetSettings.test.tsx
git commit -m "test(settings): cover card layers, pinned switches, Shaft order, and stage actions"
git show --stat -1

# 7. Receipts
git add \
  nsh/migration/handoffs/20261230-r216_hel-clean-detail-a.md \
  nsh/migration/handoffs/20261230-r216_hel-clean-library.md \
  nsh/migration/handoffs/20261230-r216_hel-clean-settings.md \
  nsh/migration/handoffs/20261230-r216_hel-i18n-consolidation.md \
  nsh/migration/handoffs/20261230-r216_hel-parity-discover-suite.md \
  nsh/migration/handoffs/20261230-r216_hel-parity-following-suite.md \
  nsh/migration/handoffs/20261230-r216_hel-parity-settings-suite.md \
  nsh/migration/handoffs/20261230-r216b_hel-clean-downloads.md \
  nsh/migration/handoffs/20261230-r216b_hel-clean-search.md \
  nsh/migration/handoffs/20261230-r216b_hel-git-commit.md \
  nsh/migration/handoffs/20261230-r216b_hel-parity-me-suite.md
git commit -m "docs(nsh): archive R216-R217 cleanup, i18n, and parity suite receipts"
git show --stat -1

# 推送当前分支（不推 main、不强推）
git push origin feat/nsh-ui-migration
```

## 4. 推送结果

- **未执行**（受 Git 身份无法读取及 Zeron `ZERON_RUN_FILE` 缺失阻塞）。待宿主机执行完成后补填每笔 commit hash 与 `git push` 输出。

---

## R217F-HEL-GIT-COMMIT 追加记录（2026-12-30）

- **任务**：`【V29-R217F-HEL-GIT-COMMIT】分类提交 Git（补位波唯一提交任务）`
- **状态**：`BLOCKED`（**未执行 `git add`、`git commit` 或 `git push`**；工作区与暂存区未改动）
- **当前分支**：`feat/nsh-ui-migration`（跟踪 `origin/feat/nsh-ui-migration`，HEAD `9f8141c35fa07a0fb4ee55d6170f48d10b981bc6`，作者 `HibernalGlow <3090253564@qq.com>`）
- **边界遵守**：未修改 `git config`、身份或签名配置；未使用 `--author`、`--committer`、`GIT_AUTHOR_*`、`GIT_COMMITTER_*` 或 `git -c user.*`；未触碰 `vendor/`、`.nsh/`、`nsh/theme.json`、`venire-ui/src/index.ts`、`nsh/migration/ledger/`、`done_queue.jsonl`、`venire_swimlane`、`venire_telegram_ui`。

### 复检结果与阻塞原因
- `/Users/glow/Base/Code/Freya/Venire`、`/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron` 均已通过 `client:connect_folders` 关联成功。
- `/Users/glow/.local/zeron-cli/zeron status`（退出码 `0`）：`Mode: synced`、`Engine: running (pid 695)`、`IPC: not listening on 127.0.0.1:27654`。
- `/Users/glow/.local/zeron-cli/zeron tool call run_command --stdin <<< '{"command":"echo zeron_ok"}'`（退出码 `1`）：`Error: could not read ZERON_RUN_FILE (/var/folders/_2/2ps_d1kj7x3b9bsdvxgyr5dw0000gn/T/zeron-mcp-grants-u501/zeron-mcp-grants-695-fe54750e-d87a-4194-8ce0-bf209bc060d9/41b7ab7b-4fb6-4079-8b54-764fda17ce59/run): No such file or directory (os error 2)`。
- Git 身份不可读（硬红线停手）：
  - 沙箱 `HOME=/Users/glow/.gemini/users/user1`；`.git/config` 未配置 `user.name` / `user.email`。
  - `HOME=/Users/glow git config --show-origin --get user.name` / `user.email`（退出码 `128`）：`fatal: unable to access '/Users/glow/.gitconfig': Operation not permitted`。
  - `git var GIT_AUTHOR_IDENT`（退出码 `128`）：`Author identity unknown` / `fatal: unable to auto-detect email address (got 'glow@glow-air.(none)')`。

### 相比 R217E 新增/变动的待提交项（并行任务仍在写入）
- **Rust core & nshm widget board 协议下沉**：
  - `core/venire_state_core/src/domain/widget_board.rs`（`merge_document` 改用 `inspect_snapshot` 校验整份文档）
  - `core/venire_state_core/src/lib.rs`（导出 `pub mod widget_protocol;`）
  - `core/venire_state_core/src/widget_protocol.rs`（未跟踪新文件）
  - `nsh/workbench/ext/venire-state-nshm/src/widget_board.rs`（复用 `venire_state_core::widget_protocol::query`）
- **Detail 原语交互修复**：
  - `nsh/packages/venire-ui/src/components/detail/DetailLaneBPrimitives.tsx`（`onPress` → `onClick` + `cursor: "pointer"`，移除 `role="button"`）
- **LiveScene / 截图测试（采样期间仍在新增）**：
  - `nsh/workbench/WidgetLiveScene.test.tsx`（新增桌面滚轮平移与 Ctrl+滚轮缩放测试）
  - `nsh/workbench/WidgetStageCapture.test.tsx`（采样第二次 `git status` 时新出现的未跟踪文件）
- **回执追加**：
  - `nsh/migration/handoffs/20261230-r216_hel-clean-detail-b.md`

### 更新后分类提交建议（待宿主机确认并行任务收口后执行）

| 序号 | 提交主题 | 显式文件清单 |
| ---: | --- | --- |
| 1 | `chore(taskfile): pin breeze and gpui host targets to internal workspace` | `Taskfile.yml` |
| 2 | `docs(gpui-host): document shared internal workbench cargo target` | `nsh/workbench/hosts/venire-gpui-host/README.md`、`nsh/workbench/hosts/venire-skwir-gpui-host/README.md` |
| 3 | `refactor(widget-board): move protocol query into venire_state_core and validate full snapshot` | `core/venire_state_core/src/domain/widget_board.rs`、`core/venire_state_core/src/lib.rs`、`core/venire_state_core/src/widget_protocol.rs`、`nsh/workbench/ext/venire-state-nshm/src/widget_board.rs` |
| 4 | `fix(detail): switch LaneBStatusNotice actions from onPress to onClick` | `nsh/packages/venire-ui/src/components/detail/DetailLaneBPrimitives.tsx` |
| 5 | `fix(downloads): replace <Each> with .map() in download studio and bulk manager` | `nsh/packages/reader-kit/src/reader/ptilo_novel_download_studio.tsx`、`nsh/packages/site-shell/src/workspace/ptilo_bulk_download_manager.tsx` |
| 6 | `chore(i18n): add settings reactions, media preview, and board snapshot keys` | `nsh/packages/venire-ui/src/i18n/dict_settings.ts` |
| 7 | `feat(settings): wire live translate example, board snapshot, and video preview` | `nsh/packages/venire-ui/src/components/settings/PtiloSettingsDynamicStages.tsx`、`nsh/packages/venire-ui/src/components/settings/PtiloSettingsDynamicStagesPart2.tsx`、`nsh/packages/venire-ui/src/components/settings/PtiloSettingsDynamicStagesPart3.tsx`、`nsh/packages/venire-ui/src/components/settings/PtiloSettingsDynamicStagesParts.tsx`、`nsh/packages/venire-ui/src/components/settings/SettingsLiveScene.tsx`、`nsh/workbench/src/settingsStageActions.ts`、`nsh/workbench/pages/PtiloSettingsPage.tsx`、`nsh/workbench/pages/ptilo_settings_page_shared.tsx`、`nsh/workbench/pages/ptilo_settings_page_visuals.tsx`、`nsh/workbench/pages/ptilo_settings_page_visuals_parts.tsx` |
| 8 | `test(settings): cover card layers, pinned switches, Shaft order, stage actions, and wheel zoom` | `nsh/workbench/WidgetSettings.test.tsx`、`nsh/workbench/WidgetLiveScene.test.tsx`（确认收口后再决定是否纳入 `nsh/workbench/WidgetStageCapture.test.tsx`） |
| 9 | `docs(nsh): archive R216-R217 cleanup, i18n, and parity suite receipts` | `nsh/migration/handoffs/20261230-r216_hel-clean-detail-a.md`、`nsh/migration/handoffs/20261230-r216_hel-clean-detail-b.md`、`nsh/migration/handoffs/20261230-r216_hel-clean-library.md`、`nsh/migration/handoffs/20261230-r216_hel-clean-settings.md`、`nsh/migration/handoffs/20261230-r216_hel-i18n-consolidation.md`、`nsh/migration/handoffs/20261230-r216_hel-parity-discover-suite.md`、`nsh/migration/handoffs/20261230-r216_hel-parity-following-suite.md`、`nsh/migration/handoffs/20261230-r216_hel-parity-settings-suite.md`、`nsh/migration/handoffs/20261230-r216b_hel-clean-downloads.md`、`nsh/migration/handoffs/20261230-r216b_hel-clean-search.md`、`nsh/migration/handoffs/20261230-r216b_hel-git-commit.md`、`nsh/migration/handoffs/20261230-r216b_hel-parity-me-suite.md` |

- **排除不暂存**：`vendor/ptilo`、`vendor/rossi` 及未跟踪截图目录 `nsh/migration/screenshots/group_following_light_real/compare/`、`nsh/migration/screenshots/group_settings_shell_real/compare/r217b/`。
- **推送目标**：宿主机执行完成后仅执行 `git push origin feat/nsh-ui-migration`（不推 `main`、不强推）。
- **本轮推送结果**：未执行。

---

## R217H-HEL-GIT-COMMIT 追加记录（2026-12-30）

- **任务**：`【V29-R217H-HEL-GIT-COMMIT】分类提交 Git（补位波唯一提交任务）`
- **状态**：`BLOCKED`（**未执行 `git add`、`git commit` 或 `git push`**；工作区与暂存区未改动）
- **当前分支**：`feat/nsh-ui-migration`（跟踪 `origin/feat/nsh-ui-migration`，HEAD `9f8141c3`，作者 `HibernalGlow <3090253564@qq.com>`）
- **边界遵守**：未修改 `git config`、身份或签名配置；未使用 `--author`、`--committer`、`GIT_AUTHOR_*`、`GIT_COMMITTER_*` 或 `git -c user.*`；未触碰 `vendor/`、`.nsh/`、`nsh/theme.json`、`venire-ui/src/index.ts`、`nsh/migration/ledger/`、`done_queue.jsonl`、`venire_swimlane`、`venire_telegram_ui`。

### 预检结果与阻塞原因
- 目录关联：`/Users/glow/Base/Code/Freya/Venire`、`/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron` 均已获准关联。
- `/Users/glow/.local/zeron-cli/zeron status`（退出码 `0`）：`Data dir: /Users/glow/.zeron`、`Mode: synced`、`Engine: running (pid 695)`、`IPC: not listening on 127.0.0.1:27654`。
- `/Users/glow/.local/zeron-cli/zeron tool call run_command --stdin <<< '{"command":"echo zeron_ok"}'`（退出码 `1`）：`Error: could not read ZERON_RUN_FILE (/var/folders/_2/2ps_d1kj7x3b9bsdvxgyr5dw0000gn/T/zeron-mcp-grants-u501/zeron-mcp-grants-695-fe54750e-d87a-4194-8ce0-bf209bc060d9/41b7ab7b-4fb6-4079-8b54-764fda17ce59/run): No such file or directory (os error 2)`。
- **Git 身份阻塞（硬红线停手）**：
  - 沙箱 `HOME=/Users/glow/.gemini/users/user1`；仓内 `.git/config` 未配置 `user.name` / `user.email`。
  - 默认 `git var GIT_AUTHOR_IDENT`（退出码 `128`）：`Author identity unknown` / `fatal: unable to auto-detect email address (got 'glow@glow-air.(none)')`。
  - `HOME=/Users/glow git var GIT_AUTHOR_IDENT`（退出码 `128`）：`fatal: unable to access '/Users/glow/.gitconfig': Operation not permitted`。
  - 严格按 `AGENTS.md` 第 6 节与 `.agents/skills/venire-dev/references/git-and-submodules.md` 停下交给用户/宿主机处理。

### 本轮基线（`git log -3 --format="%h %an <%ae> %s"`，退出码 `0`）
- `9f8141c3 HibernalGlow <3090253564@qq.com> docs(nsh): archive R216C-R216F parity suite receipts`
- `0b03a2f1 HibernalGlow <3090253564@qq.com> docs(nsh): archive R216B-R216C cleanup and parity receipts`
- `2140d173 HibernalGlow <3090253564@qq.com> docs(nsh): archive R216 cleanup, i18n, and test receipts`

### 相比 R217F 新观测到的工作区变动（并行任务仍在写入）
- `core/venire_state_core/src/domain/mod.rs`、`core/venire_state_core/src/domain/widget_feed.rs`（未跟踪）
- `nsh/workbench/pages/PtiloDiscoverPage.tsx`、`nsh/workbench/pages/ptilo_discover_page_views.tsx`、`nsh/workbench/src/discoverWidgetSources.ts`
- `nsh/workbench/WidgetSettingsHarness.tsx`、`nsh/workbench/Nsh42EdgeCases.test.ts`
- `nsh/migration/handoffs/20261230-r216_hel-nsh42-tests.md`、`nsh/migration/handoffs/20261230-r217f_hel-nsh66-contract.md`（未跟踪）
- 未跟踪截图/测试产物：`nsh/migration/screenshots/group_settings_shell_real/compare/r216_hel_suite_dark_desktop_ref_4panel.png`、`nsh/migration/screenshots/group_widget_board/live/`、`nsh/migration/screenshots/r216_hel_nsh42_tests/Nsh42EdgeCases.test.ts`、`nsh/migration/screenshots/r216_hel_nsh42_tests/Nsh42MobileParity.test.ts`

### 本轮分类提交建议（待宿主机确认并行任务收口后执行）

| 序号 | 提交主题 | 显式文件清单 |
| ---: | --- | --- |
| 1 | `chore(taskfile): pin breeze and gpui host targets to internal workspace` | `Taskfile.yml` |
| 2 | `docs(gpui-host): document shared internal workbench cargo target` | `nsh/workbench/hosts/venire-gpui-host/README.md`、`nsh/workbench/hosts/venire-skwir-gpui-host/README.md` |
| 3 | `refactor(widget-board): move protocol query into venire_state_core and validate full snapshot` | `core/venire_state_core/src/domain/mod.rs`、`core/venire_state_core/src/domain/widget_board.rs`、`core/venire_state_core/src/domain/widget_feed.rs`、`core/venire_state_core/src/lib.rs`、`core/venire_state_core/src/widget_protocol.rs`、`nsh/workbench/ext/venire-state-nshm/src/widget_board.rs` |
| 4 | `fix(detail): switch LaneBStatusNotice actions from onPress to onClick` | `nsh/packages/venire-ui/src/components/detail/DetailLaneBPrimitives.tsx` |
| 5 | `fix(downloads): replace <Each> with .map() in download studio and bulk manager` | `nsh/packages/reader-kit/src/reader/ptilo_novel_download_studio.tsx`、`nsh/packages/site-shell/src/workspace/ptilo_bulk_download_manager.tsx` |
| 6 | `chore(i18n): add settings reactions, media preview, and board snapshot keys` | `nsh/packages/venire-ui/src/i18n/dict_settings.ts` |
| 7 | `feat(settings): wire live translate example, board snapshot, and video preview` | `nsh/packages/venire-ui/src/components/settings/PtiloSettingsDynamicStages.tsx`、`nsh/packages/venire-ui/src/components/settings/PtiloSettingsDynamicStagesPart2.tsx`、`nsh/packages/venire-ui/src/components/settings/PtiloSettingsDynamicStagesPart3.tsx`、`nsh/packages/venire-ui/src/components/settings/PtiloSettingsDynamicStagesParts.tsx`、`nsh/packages/venire-ui/src/components/settings/SettingsLiveScene.tsx`、`nsh/workbench/src/settingsStageActions.ts`、`nsh/workbench/pages/PtiloSettingsPage.tsx`、`nsh/workbench/pages/ptilo_settings_page_shared.tsx`、`nsh/workbench/pages/ptilo_settings_page_visuals.tsx`、`nsh/workbench/pages/ptilo_settings_page_visuals_parts.tsx` |
| 8 | `feat(discover): wire widget feed sources into discover page` | `nsh/workbench/pages/PtiloDiscoverPage.tsx`、`nsh/workbench/pages/ptilo_discover_page_views.tsx`、`nsh/workbench/src/discoverWidgetSources.ts` |
| 9 | `test(nsh): update settings, live scene, and NSH-42 edge case tests` | `nsh/workbench/WidgetSettings.test.tsx`、`nsh/workbench/WidgetSettingsHarness.tsx`、`nsh/workbench/WidgetLiveScene.test.tsx`、`nsh/workbench/Nsh42EdgeCases.test.ts`（确认收口后再决定是否纳入 `nsh/workbench/WidgetStageCapture.test.tsx`） |
| 10 | `docs(nsh): archive R216-R217 cleanup, i18n, contract, and parity suite receipts` | `nsh/migration/handoffs/20261230-r216_hel-clean-detail-a.md`、`nsh/migration/handoffs/20261230-r216_hel-clean-detail-b.md`、`nsh/migration/handoffs/20261230-r216_hel-clean-library.md`、`nsh/migration/handoffs/20261230-r216_hel-clean-settings.md`、`nsh/migration/handoffs/20261230-r216_hel-i18n-consolidation.md`、`nsh/migration/handoffs/20261230-r216_hel-nsh42-tests.md`、`nsh/migration/handoffs/20261230-r216_hel-parity-discover-suite.md`、`nsh/migration/handoffs/20261230-r216_hel-parity-following-suite.md`、`nsh/migration/handoffs/20261230-r216_hel-parity-settings-suite.md`、`nsh/migration/handoffs/20261230-r216b_hel-clean-downloads.md`、`nsh/migration/handoffs/20261230-r216b_hel-clean-search.md`、`nsh/migration/handoffs/20261230-r216b_hel-git-commit.md`、`nsh/migration/handoffs/20261230-r216b_hel-parity-me-suite.md`、`nsh/migration/handoffs/20261230-r217f_hel-nsh66-contract.md` |

- **排除不暂存**：`vendor/ptilo`、`vendor/rossi` 及未跟踪截图/临时目录 `nsh/migration/screenshots/group_following_light_real/compare/`、`nsh/migration/screenshots/group_settings_shell_real/compare/r216_hel_suite_dark_desktop_ref_4panel.png`、`nsh/migration/screenshots/group_settings_shell_real/compare/r217b/`、`nsh/migration/screenshots/group_widget_board/live/`、`nsh/migration/screenshots/r216_hel_nsh42_tests/Nsh42EdgeCases.test.ts`、`nsh/migration/screenshots/r216_hel_nsh42_tests/Nsh42MobileParity.test.ts`。
- **推送目标**：宿主机确认提交身份为 `HibernalGlow <3090253564@qq.com>` 后，逐笔提交并核对 `git show --stat -1`，最后仅执行 `git push origin feat/nsh-ui-migration`（不推 `main`、不强推）。
- **本轮提交与推送结果**：未执行。

---

## R217G-HEL-GIT-COMMIT 追加记录（2026-12-30）

- **任务**：`【V29-R217G-HEL-GIT-COMMIT】分类提交 Git（补位波唯一提交任务）`
- **状态**：`BLOCKED`（**未执行 `git add`、`git commit` 或 `git push`**；工作区与暂存区未改动）
- **当前分支**：`feat/nsh-ui-migration`（远端 `origin`: `https://github.com/HibernalGlow/Venire.git`，HEAD `9f8141c3`，作者 `HibernalGlow <3090253564@qq.com>`）
- **边界遵守**：未修改 `git config`、身份或签名配置；未使用 `--author`、`--committer`、`GIT_AUTHOR_*`、`GIT_COMMITTER_*` 或 `git -c user.*`；未触碰 `vendor/`、`.nsh/`、`nsh/theme.json`、`venire-ui/src/index.ts`、`nsh/migration/ledger/`、`done_queue.jsonl`、`venire_swimlane`、`venire_telegram_ui`。

### 预检结果与阻塞原因
- **目录关联**：已主动通过 `client:connect_folders` 申请并获准关联 `/Users/glow/Base/Code/Freya/Venire`、`/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron`（均返回 `NEWLY_CONNECTED`）。
- **Zeron 状态**：`/Users/glow/.local/zeron-cli/zeron status`（退出码 `0`）：`Data dir: /Users/glow/.zeron`、`Edge: https://edge.zeron.sh`、`Mode: synced`、`Auth: signed in as 3090253564@qq.com (workspace org_01MARYKRPWRNV4Q64YQ4EPJXKH)`、`Engine: running (pid 695)`、`IPC: not listening on 127.0.0.1:27654`。
- **Zeron `run_command`**：退出码 `1`，`Error: could not read ZERON_RUN_FILE (/var/folders/_2/2ps_d1kj7x3b9bsdvxgyr5dw0000gn/T/zeron-mcp-grants-u501/zeron-mcp-grants-695-fe54750e-d87a-4194-8ce0-bf209bc060d9/41b7ab7b-4fb6-4079-8b54-764fda17ce59/run): No such file or directory (os error 2)`。
- **Git 身份阻塞（硬红线停手）**：
  - 沙箱 `HOME=/Users/glow/.gemini/users/user1`；仓内 `.git/config` 未配置 `user.name` / `user.email`。
  - 默认 `git var GIT_AUTHOR_IDENT`（退出码 `128`）：`Author identity unknown` / `fatal: unable to auto-detect email address (got 'glow@glow-air.(none)')`。
  - `HOME=/Users/glow git var GIT_AUTHOR_IDENT`（退出码 `128`）：`fatal: unable to access '/Users/glow/.gitconfig': Operation not permitted`（沙箱禁止读取 `/Users/glow`）。
  - 严格遵守 `AGENTS.md` 第 6 节及 `.agents/skills/venire-dev/references/git-and-submodules.md` 停手，未通过任何环境变量、`git -c user.*` 或配置修改绕过。

### 本轮核对基线（`git log -3`，退出码 `0`）
- `9f8141c3 HibernalGlow <3090253564@qq.com> docs(nsh): archive R216C-R216F parity suite receipts`
- `0b03a2f1 HibernalGlow <3090253564@qq.com> docs(nsh): archive R216B-R216C cleanup and parity receipts`
- `2140d173 HibernalGlow <3090253564@qq.com> docs(nsh): archive R216 cleanup, i18n, and test receipts`

### 差异统计与分类提交计划（与 R217H 观测工作区一致，共 39 个已跟踪修改文件 + 13 个未跟踪项）
- **排除不暂存**：`vendor/ptilo`、`vendor/rossi` 及未跟踪截图/测试产物目录（`nsh/migration/screenshots/group_following_light_real/compare/`、`nsh/migration/screenshots/group_settings_shell_real/compare/r216_hel_suite_dark_desktop_ref_4panel.png`、`nsh/migration/screenshots/group_settings_shell_real/compare/r217b/`、`nsh/migration/screenshots/group_widget_board/live/`、`nsh/migration/screenshots/r216_hel_nsh42_tests/Nsh42EdgeCases.test.ts`、`nsh/migration/screenshots/r216_hel_nsh42_tests/Nsh42MobileParity.test.ts`）。
- **分类提交建议（待宿主机确认并行任务收口且使用 `HibernalGlow <3090253564@qq.com>` 身份逐笔提交后推送 `origin feat/nsh-ui-migration`）**：
  1. `chore(taskfile): pin breeze and gpui host targets to internal workspace` — `Taskfile.yml`
  2. `docs(gpui-host): document shared internal workbench cargo target` — `nsh/workbench/hosts/venire-gpui-host/README.md`、`nsh/workbench/hosts/venire-skwir-gpui-host/README.md`
  3. `refactor(widget-board): move protocol query into venire_state_core and validate full snapshot` — `core/venire_state_core/src/domain/mod.rs`、`core/venire_state_core/src/domain/widget_board.rs`、`core/venire_state_core/src/domain/widget_feed.rs`、`core/venire_state_core/src/lib.rs`、`core/venire_state_core/src/widget_protocol.rs`、`nsh/workbench/ext/venire-state-nshm/src/widget_board.rs`
  4. `fix(detail): switch LaneBStatusNotice actions from onPress to onClick` — `nsh/packages/venire-ui/src/components/detail/DetailLaneBPrimitives.tsx`
  5. `fix(downloads): replace <Each> with .map() in download studio and bulk manager` — `nsh/packages/reader-kit/src/reader/ptilo_novel_download_studio.tsx`、`nsh/packages/site-shell/src/workspace/ptilo_bulk_download_manager.tsx`
  6. `chore(i18n): add settings reactions, media preview, and board snapshot keys` — `nsh/packages/venire-ui/src/i18n/dict_settings.ts`
  7. `feat(settings): wire live translate example, board snapshot, and video preview` — `nsh/packages/venire-ui/src/components/settings/PtiloSettingsDynamicStages.tsx`、`nsh/packages/venire-ui/src/components/settings/PtiloSettingsDynamicStagesPart2.tsx`、`nsh/packages/venire-ui/src/components/settings/PtiloSettingsDynamicStagesPart3.tsx`、`nsh/packages/venire-ui/src/components/settings/PtiloSettingsDynamicStagesParts.tsx`、`nsh/packages/venire-ui/src/components/settings/SettingsLiveScene.tsx`、`nsh/workbench/src/settingsStageActions.ts`、`nsh/workbench/pages/PtiloSettingsPage.tsx`、`nsh/workbench/pages/ptilo_settings_page_shared.tsx`、`nsh/workbench/pages/ptilo_settings_page_visuals.tsx`、`nsh/workbench/pages/ptilo_settings_page_visuals_parts.tsx`
  8. `feat(discover): wire widget feed sources into discover page` — `nsh/workbench/pages/PtiloDiscoverPage.tsx`、`nsh/workbench/pages/ptilo_discover_page_views.tsx`、`nsh/workbench/src/discoverWidgetSources.ts`
  9. `test(nsh): update settings, live scene, and NSH-42 edge case tests` — `nsh/workbench/WidgetSettings.test.tsx`、`nsh/workbench/WidgetSettingsHarness.tsx`、`nsh/workbench/WidgetLiveScene.test.tsx`、`nsh/workbench/Nsh42EdgeCases.test.ts`（确认收口后再决定是否纳入 `nsh/workbench/WidgetStageCapture.test.tsx`）
  10. `docs(nsh): archive R216-R217 cleanup, i18n, contract, and parity suite receipts` — `nsh/migration/handoffs/20261230-r216_hel-clean-detail-a.md`、`nsh/migration/handoffs/20261230-r216_hel-clean-detail-b.md`、`nsh/migration/handoffs/20261230-r216_hel-clean-library.md`、`nsh/migration/handoffs/20261230-r216_hel-clean-settings.md`、`nsh/migration/handoffs/20261230-r216_hel-i18n-consolidation.md`、`nsh/migration/handoffs/20261230-r216_hel-nsh42-tests.md`、`nsh/migration/handoffs/20261230-r216_hel-parity-discover-suite.md`、`nsh/migration/handoffs/20261230-r216_hel-parity-following-suite.md`、`nsh/migration/handoffs/20261230-r216_hel-parity-settings-suite.md`、`nsh/migration/handoffs/20261230-r216b_hel-clean-downloads.md`、`nsh/migration/handoffs/20261230-r216b_hel-clean-search.md`、`nsh/migration/handoffs/20261230-r216b_hel-git-commit.md`、`nsh/migration/handoffs/20261230-r216b_hel-parity-me-suite.md`、`nsh/migration/handoffs/20261230-r217f_hel-nsh66-contract.md`
- **本轮提交与推送结果**：未执行。

---

## R217J-HEL-GIT-COMMIT 追加记录（2026-12-30）

- **任务**：`【V29-R217J-HEL-GIT-COMMIT】分类提交 Git（补位波唯一提交任务）`
- **状态**：`BLOCKED`（**未执行 `git add`、`git commit` 或 `git push`**；工作区、暂存区与 `git config` 均未改动）
- **当前分支**：`feat/nsh-ui-migration`（远端 `origin`: `https://github.com/HibernalGlow/Venire.git`，HEAD `9f8141c3`，作者 `HibernalGlow <3090253564@qq.com>`）
- **边界遵守**：未修改 `git config`、身份或签名配置；未使用 `--author`、`--committer`、`GIT_AUTHOR_*`、`GIT_COMMITTER_*` 或 `git -c user.*`；未触碰 `vendor/`、`.nsh/`、`nsh/theme.json`、`venire-ui/src/index.ts`、`nsh/migration/ledger/`、`done_queue.jsonl`、`venire_swimlane`、`venire_telegram_ui`。

### 预检结果与阻塞原因
- **目录关联**：已主动通过 `client:connect_folders` 申请并获准关联 `/Users/glow/Base/Code/Freya/Venire`、`/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron`（均返回 `NEWLY_CONNECTED`）。
- **Zeron 状态**：`/Users/glow/.local/zeron-cli/zeron status`（退出码 `0`）：`Data dir: /Users/glow/.zeron`、`Edge: https://edge.zeron.sh`、`Mode: synced`、`Auth: signed in as 3090253564@qq.com (workspace org_01MARYKRPWRNV4Q64YQ4EPJXKH)`、`Engine: running (pid 695)`、`IPC: not listening on 127.0.0.1:27654`。
- **Zeron `run_command`**：退出码 `1`，`Error: could not read ZERON_RUN_FILE (/var/folders/_2/2ps_d1kj7x3b9bsdvxgyr5dw0000gn/T/zeron-mcp-grants-u501/zeron-mcp-grants-695-fe54750e-d87a-4194-8ce0-bf209bc060d9/41b7ab7b-4fb6-4079-8b54-764fda17ce59/run): No such file or directory (os error 2)`。
- **Git 身份阻塞（硬红线停手）**：
  - 沙箱 `HOME=/Users/glow/.gemini/users/user1`；仓内 `.git/config` 未配置 `user.name` / `user.email`。
  - 默认 `git var GIT_AUTHOR_IDENT`（退出码 `128`）：`Author identity unknown` / `fatal: unable to auto-detect email address (got 'glow@glow-air.(none)')`。
  - `HOME=/Users/glow git var GIT_AUTHOR_IDENT`（退出码 `128`）：`fatal: unable to access '/Users/glow/.gitconfig': Operation not permitted`。
  - `git config --file /Users/glow/.gitconfig --list` 同样报 `Operation not permitted`。
  - 按 `AGENTS.md` 第 6 节及 `.agents/skills/venire-dev/references/git-and-submodules.md` 硬红线停手，不自行补救或绕过。

### 本轮核对基线（`git log -3 --oneline`，退出码 `0`）
- `9f8141c3 docs(nsh): archive R216C-R216F parity suite receipts`
- `0b03a2f1 docs(nsh): archive R216B-R216C cleanup and parity receipts`
- `2140d173 docs(nsh): archive R216 cleanup, i18n, and test receipts`

### 差异统计与工作区现状
- 已跟踪修改（含 `vendor/rossi` 子模块与 `vendor/ptilo` 脏工作树）：共 39 个文件，`1745 insertions(+), 1049 deletions(-)`，与 R217G/R217H 观测一致。
- 暂存区为空（`git diff --cached --stat` 无输出）。
- **排除不暂存**：`vendor/ptilo`、`vendor/rossi` 及未跟踪截图/临时目录（`nsh/migration/screenshots/group_following_light_real/compare/`、`nsh/migration/screenshots/group_settings_shell_real/compare/r216_hel_suite_dark_desktop_ref_4panel.png`、`nsh/migration/screenshots/group_settings_shell_real/compare/r217b/`、`nsh/migration/screenshots/group_widget_board/live/`、`nsh/migration/screenshots/r216_hel_nsh42_tests/Nsh42EdgeCases.test.ts`、`nsh/migration/screenshots/r216_hel_nsh42_tests/Nsh42MobileParity.test.ts`）。
- **分类提交建议**：沿用 R217H/R217G 的 10 笔内聚拆分计划（待宿主机确认并行任务收口后，使用已有 `HibernalGlow <3090253564@qq.com>` 身份逐笔显式 `git add`、核对 `git show --stat -1` 后仅执行 `git push origin feat/nsh-ui-migration`，不推 `main`、不强推）。
- **本轮提交与推送结果**：未执行（无新 commit hash）。

---

## R217K-HEL-GIT-COMMIT 追加记录（2026-12-30）

- **任务**：`【V29-R217K-HEL-GIT-COMMIT】分类提交 Git（补位波唯一提交任务）`
- **状态**：`BLOCKED`（**未执行 `git add`、`git commit` 或 `git push`**；工作区、暂存区与 `git config` 均未改动）
- **当前分支**：`feat/nsh-ui-migration`（跟踪 `origin/feat/nsh-ui-migration`，远端 `https://github.com/HibernalGlow/Venire.git`，HEAD `9f8141c3`，作者 `HibernalGlow <3090253564@qq.com>`）
- **边界遵守**：未修改 `git config`、身份或签名配置；未使用 `--author`、`--committer`、`GIT_AUTHOR_*`、`GIT_COMMITTER_*` 或 `git -c user.*`；未触碰 `vendor/`、`.nsh/`、`nsh/theme.json`、`venire-ui/src/index.ts`、`nsh/migration/ledger/`、`done_queue.jsonl`、`venire_swimlane`、`venire_telegram_ui`。

### 预检结果与阻塞原因
- **目录关联**：已主动通过 `client:connect_folders` 申请并获准关联 `/Users/glow/Base/Code/Freya/Venire`、`/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron`（均返回 `NEWLY_CONNECTED`）。
- **Zeron 状态**：`/Users/glow/.local/zeron-cli/zeron status`（退出码 `0`）：`Data dir: /Users/glow/.zeron`、`Edge: https://edge.zeron.sh`、`Mode: synced`、`Auth: signed in as 3090253564@qq.com (workspace org_01MARYKRPWRNV4Q64YQ4EPJXKH)`、`Engine: running (pid 695)`、`IPC: not listening on 127.0.0.1:27654`。
- **Zeron `run_command`**：`Error: could not read ZERON_RUN_FILE (/var/folders/_2/2ps_d1kj7x3b9bsdvxgyr5dw0000gn/T/zeron-mcp-grants-u501/zeron-mcp-grants-695-fe54750e-d87a-4194-8ce0-bf209bc060d9/41b7ab7b-4fb6-4079-8b54-764fda17ce59/run): No such file or directory (os error 2)`。
- **Git 身份阻塞（硬红线停手）**：
  - 沙箱 `HOME=/Users/glow/.gemini/users/user1`；仓内 `.git/config` 未配置 `user.name` / `user.email`。
  - 默认 `git var GIT_AUTHOR_IDENT`（退出码 `128`）：`Author identity unknown` / `fatal: unable to auto-detect email address (got 'glow@glow-air.(none)')`。
  - `HOME=/Users/glow git var GIT_AUTHOR_IDENT`（退出码 `128`）：`fatal: unable to access '/Users/glow/.gitconfig': Operation not permitted`。
  - 严格按 `AGENTS.md` 第 6 节与 `.agents/skills/venire-dev/references/git-and-submodules.md` 硬红线停手，未自行补救或绕过。

### 本轮核对基线（`git log -3 --stat`，退出码 `0`）
- `9f8141c3 HibernalGlow <3090253564@qq.com> docs(nsh): archive R216C-R216F parity suite receipts`
- `0b03a2f1 HibernalGlow <3090253564@qq.com> docs(nsh): archive R216B-R216C cleanup and parity receipts`
- `2140d173 HibernalGlow <3090253564@qq.com> docs(nsh): archive R216 cleanup, i18n, and test receipts`

### 工作区现状与相比 R217J 新增变动
- `git status --short` 共 **62** 行；暂存区为空（`git diff --cached --stat` 无输出）；`git diff --stat` 为 `47 files changed, 2038 insertions(+), 1169 deletions(-)`（含 `vendor/rossi`）。
- 相比 R217H/R217J 新观测到的已修改/未跟踪文件（并行任务仍在写入）：
  - `nsh/workbench/DiscoverShowcase.tsx`（未跟踪）
  - `nsh/workbench/DiscoverShowcase.test.tsx`
  - `nsh/workbench/pages/ptilo_discover_page_helpers.tsx`、`nsh/workbench/pages/ptilo_discover_page_shared.tsx`
  - `nsh/workbench/pages/PtiloLibraryPage.tsx`、`nsh/workbench/pages/ptilo_library_page_fixtures.tsx`、`nsh/workbench/pages/ptilo_library_page_sections.tsx`、`nsh/workbench/pages/ptilo_library_page_sections_parts.tsx`、`nsh/workbench/pages/ptilo_library_page_views.tsx`

### 本轮更新后的分类提交计划（待宿主机确认并行任务收口后执行）

| 序号 | 提交主题 | 显式文件清单 |
| ---: | --- | --- |
| 1 | `chore(taskfile): pin breeze and gpui host targets to internal workspace` | `Taskfile.yml` |
| 2 | `docs(gpui-host): document shared internal workbench cargo target` | `nsh/workbench/hosts/venire-gpui-host/README.md`、`nsh/workbench/hosts/venire-skwir-gpui-host/README.md` |
| 3 | `refactor(widget-board): move protocol query into venire_state_core and validate full snapshot` | `core/venire_state_core/src/domain/mod.rs`、`core/venire_state_core/src/domain/widget_board.rs`、`core/venire_state_core/src/domain/widget_feed.rs`、`core/venire_state_core/src/lib.rs`、`core/venire_state_core/src/widget_protocol.rs`、`nsh/workbench/ext/venire-state-nshm/src/widget_board.rs` |
| 4 | `fix(detail): switch LaneBStatusNotice actions from onPress to onClick` | `nsh/packages/venire-ui/src/components/detail/DetailLaneBPrimitives.tsx` |
| 5 | `fix(downloads): replace <Each> with .map() in download studio and bulk manager` | `nsh/packages/reader-kit/src/reader/ptilo_novel_download_studio.tsx`、`nsh/packages/site-shell/src/workspace/ptilo_bulk_download_manager.tsx` |
| 6 | `chore(i18n): add settings reactions, media preview, and board snapshot keys` | `nsh/packages/venire-ui/src/i18n/dict_settings.ts` |
| 7 | `feat(settings): wire live translate example, board snapshot, and video preview` | `nsh/packages/venire-ui/src/components/settings/PtiloSettingsDynamicStages.tsx`、`nsh/packages/venire-ui/src/components/settings/PtiloSettingsDynamicStagesPart2.tsx`、`nsh/packages/venire-ui/src/components/settings/PtiloSettingsDynamicStagesPart3.tsx`、`nsh/packages/venire-ui/src/components/settings/PtiloSettingsDynamicStagesParts.tsx`、`nsh/packages/venire-ui/src/components/settings/SettingsLiveScene.tsx`、`nsh/workbench/src/settingsStageActions.ts`、`nsh/workbench/pages/PtiloSettingsPage.tsx`、`nsh/workbench/pages/ptilo_settings_page_shared.tsx`、`nsh/workbench/pages/ptilo_settings_page_visuals.tsx`、`nsh/workbench/pages/ptilo_settings_page_visuals_parts.tsx` |
| 8 | `feat(discover): wire widget feed sources and showcase into discover page` | `nsh/workbench/pages/PtiloDiscoverPage.tsx`、`nsh/workbench/pages/ptilo_discover_page_helpers.tsx`、`nsh/workbench/pages/ptilo_discover_page_shared.tsx`、`nsh/workbench/pages/ptilo_discover_page_views.tsx`、`nsh/workbench/src/discoverWidgetSources.ts`、`nsh/workbench/DiscoverShowcase.tsx` |
| 9 | `refactor(library): update library page sections and fixtures` | `nsh/workbench/pages/PtiloLibraryPage.tsx`、`nsh/workbench/pages/ptilo_library_page_fixtures.tsx`、`nsh/workbench/pages/ptilo_library_page_sections.tsx`、`nsh/workbench/pages/ptilo_library_page_sections_parts.tsx`、`nsh/workbench/pages/ptilo_library_page_views.tsx` |
| 10 | `test(nsh): update discover, settings, live scene, and NSH-42 edge case tests` | `nsh/workbench/DiscoverShowcase.test.tsx`、`nsh/workbench/WidgetSettings.test.tsx`、`nsh/workbench/WidgetSettingsHarness.tsx`、`nsh/workbench/WidgetLiveScene.test.tsx`、`nsh/workbench/Nsh42EdgeCases.test.ts`（确认收口后再决定是否纳入 `nsh/workbench/WidgetStageCapture.test.tsx`） |
| 11 | `docs(nsh): archive R216-R217 cleanup, i18n, contract, and parity suite receipts` | `nsh/migration/handoffs/20261230-r216_hel-clean-detail-a.md`、`nsh/migration/handoffs/20261230-r216_hel-clean-detail-b.md`、`nsh/migration/handoffs/20261230-r216_hel-clean-library.md`、`nsh/migration/handoffs/20261230-r216_hel-clean-settings.md`、`nsh/migration/handoffs/20261230-r216_hel-i18n-consolidation.md`、`nsh/migration/handoffs/20261230-r216_hel-nsh42-tests.md`、`nsh/migration/handoffs/20261230-r216_hel-parity-discover-suite.md`、`nsh/migration/handoffs/20261230-r216_hel-parity-following-suite.md`、`nsh/migration/handoffs/20261230-r216_hel-parity-settings-suite.md`、`nsh/migration/handoffs/20261230-r216b_hel-clean-downloads.md`、`nsh/migration/handoffs/20261230-r216b_hel-clean-search.md`、`nsh/migration/handoffs/20261230-r216b_hel-git-commit.md`、`nsh/migration/handoffs/20261230-r216b_hel-parity-me-suite.md`、`nsh/migration/handoffs/20261230-r217f_hel-nsh66-contract.md` |

- **排除不暂存**：`vendor/ptilo`、`vendor/rossi` 及未跟踪截图/临时目录（`nsh/migration/screenshots/group_following_light_real/compare/`、`nsh/migration/screenshots/group_settings_shell_real/compare/r216_hel_suite_dark_desktop_ref_4panel.png`、`nsh/migration/screenshots/group_settings_shell_real/compare/r217b/`、`nsh/migration/screenshots/group_widget_board/live/`、`nsh/migration/screenshots/r216_hel_nsh42_tests/Nsh42EdgeCases.test.ts`、`nsh/migration/screenshots/r216_hel_nsh42_tests/Nsh42MobileParity.test.ts`）。
- **本轮提交与推送结果**：未执行（无新 commit hash）。
- **剩余步骤**：请在宿主机终端（可读取 `/Users/glow/.gitconfig`，确保身份为 `HibernalGlow <3090253564@qq.com>`）确认并行任务收口后，按上述 11 笔显式 `git add` 提交、逐笔核对 `git show --stat -1`，并执行 `git push origin feat/nsh-ui-migration`（不推 `main`、不强推）。

---

## R217L-HEL-GIT-COMMIT 追加记录（2026-12-30）

- **任务**：`【V29-R217L-HEL-GIT-COMMIT】分类提交 Git（补位波唯一提交任务）`
- **状态**：`BLOCKED`（**未执行 `git add`、`git commit` 或 `git push`**；工作区、暂存区与 `git config` 均未改动）
- **当前分支**：`feat/nsh-ui-migration`（跟踪 `origin/feat/nsh-ui-migration`，远端 `https://github.com/HibernalGlow/Venire.git`，HEAD `9f8141c3`，作者 `HibernalGlow <3090253564@qq.com>`）
- **边界遵守**：未修改 `git config`、身份或签名配置；未使用 `--author`、`--committer`、`GIT_AUTHOR_*`、`GIT_COMMITTER_*` 或 `git -c user.*`；未触碰 `vendor/`、`.nsh/`、`nsh/theme.json`、`venire-ui/src/index.ts`、`nsh/migration/ledger/`、`done_queue.jsonl`、`venire_swimlane`、`venire_telegram_ui`。

### 预检结果与阻塞原因
- **目录关联**：已主动通过 `client:connect_folders` 申请并获准关联 `/Users/glow/Base/Code/Freya/Venire`、`/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron`（均返回 `NEWLY_CONNECTED`）。
- **Zeron 状态**：`/Users/glow/.local/zeron-cli/zeron status`（退出码 `0`）：`Data dir: /Users/glow/.zeron`、`Edge: https://edge.zeron.sh`、`Mode: synced`、`Auth: signed in as 3090253564@qq.com (workspace org_01MARYKRPWRNV4Q64YQ4EPJXKH)`、`Engine: running (pid 695)`、`IPC: not listening on 127.0.0.1:27654`。
- **Zeron `run_command`**：退出码 `1`，`Error: could not read ZERON_RUN_FILE (/var/folders/_2/2ps_d1kj7x3b9bsdvxgyr5dw0000gn/T/zeron-mcp-grants-u501/zeron-mcp-grants-695-fe54750e-d87a-4194-8ce0-bf209bc060d9/41b7ab7b-4fb6-4079-8b54-764fda17ce59/run): No such file or directory (os error 2)`。
- **Git 身份阻塞（硬红线停手）**：
  - 沙箱 `HOME=/Users/glow/.gemini/users/user1`；仓内 `.git/config` 未配置 `user.name` / `user.email`。
  - 默认 `git var GIT_AUTHOR_IDENT`（退出码 `128`）：`Author identity unknown` / `fatal: unable to auto-detect email address (got 'glow@glow-air.(none)')`。
  - `HOME=/Users/glow git config user.name` / `user.email`（退出码 `128`）：`fatal: unable to access '/Users/glow/.gitconfig': Operation not permitted`。
  - 严格按 `AGENTS.md` 第 6 节与 `.agents/skills/venire-dev/references/git-and-submodules.md` 硬红线停手，未自行补救或绕过。

### 本轮核对基线（`git log -3 --format="%h %an <%ae> %s"`，退出码 `0`）
- `9f8141c3 HibernalGlow <3090253564@qq.com> docs(nsh): archive R216C-R216F parity suite receipts`
- `0b03a2f1 HibernalGlow <3090253564@qq.com> docs(nsh): archive R216B-R216C cleanup and parity receipts`
- `2140d173 HibernalGlow <3090253564@qq.com> docs(nsh): archive R216 cleanup, i18n, and test receipts`

### 工作区现状与相比 R217K 新增变动
- 暂存区为空（`git diff --cached --stat` 无输出）；`git diff --shortstat` 为 `56 files changed, 2850 insertions(+), 1570 deletions(-)`（含 `vendor/rossi`）。
- 相比 R217K 新观测到的已修改/未跟踪文件（并行任务仍在持续写入，严禁在未收口时打包提交）：
  - `backlog/tasks/nsh-37 - 小组件系统-VenireWidgetBoard-与-Settings-Bento-引擎移植.md`
  - `nsh/packages/venire-ui/src/components/detail/ptilo_detail_download_feedback.tsx`
  - `nsh/packages/venire-ui/src/i18n/dict_core.ts`、`nsh/packages/venire-ui/src/i18n/dict_ingest.ts`
  - `nsh/workbench/pages/ptilo_me_page_board.tsx`、`nsh/workbench/pages/ptilo_me_page_sections.tsx`、`nsh/workbench/pages/ptilo_me_page_sections_parts.tsx`
  - `nsh/workbench/pages/ptilo_quick_review_shell_parts.tsx`
  - `nsh/migration/screenshots/group_settings_shell_real/compare/r217j/`、`nsh/migration/screenshots/group_settings_shell_real/compare/r217k_hel_suite_dark_desktop_ref_4panel.png`

### 本轮更新后的分类提交计划（待宿主机确认并行任务收口后执行）

| 序号 | 提交主题 | 显式文件清单 |
| ---: | --- | --- |
| 1 | `chore(taskfile): pin breeze and gpui host targets to internal workspace` | `Taskfile.yml` |
| 2 | `docs(gpui-host): document shared internal workbench cargo target` | `nsh/workbench/hosts/venire-gpui-host/README.md`、`nsh/workbench/hosts/venire-skwir-gpui-host/README.md` |
| 3 | `refactor(widget-board): move protocol query into venire_state_core and validate full snapshot` | `core/venire_state_core/src/domain/mod.rs`、`core/venire_state_core/src/domain/widget_board.rs`、`core/venire_state_core/src/domain/widget_feed.rs`、`core/venire_state_core/src/lib.rs`、`core/venire_state_core/src/widget_protocol.rs`、`nsh/workbench/ext/venire-state-nshm/src/widget_board.rs` |
| 4 | `fix(detail): update LaneBStatusNotice actions and download feedback` | `nsh/packages/venire-ui/src/components/detail/DetailLaneBPrimitives.tsx`、`nsh/packages/venire-ui/src/components/detail/ptilo_detail_download_feedback.tsx` |
| 5 | `fix(downloads): replace <Each> with .map() in download studio and bulk manager` | `nsh/packages/reader-kit/src/reader/ptilo_novel_download_studio.tsx`、`nsh/packages/site-shell/src/workspace/ptilo_bulk_download_manager.tsx` |
| 6 | `chore(i18n): add core, ingest, and settings dictionary keys` | `nsh/packages/venire-ui/src/i18n/dict_core.ts`、`nsh/packages/venire-ui/src/i18n/dict_ingest.ts`、`nsh/packages/venire-ui/src/i18n/dict_settings.ts` |
| 7 | `feat(settings): wire live translate example, board snapshot, and video preview` | `nsh/packages/venire-ui/src/components/settings/PtiloSettingsDynamicStages.tsx`、`nsh/packages/venire-ui/src/components/settings/PtiloSettingsDynamicStagesPart2.tsx`、`nsh/packages/venire-ui/src/components/settings/PtiloSettingsDynamicStagesPart3.tsx`、`nsh/packages/venire-ui/src/components/settings/PtiloSettingsDynamicStagesParts.tsx`、`nsh/packages/venire-ui/src/components/settings/SettingsLiveScene.tsx`、`nsh/workbench/src/settingsStageActions.ts`、`nsh/workbench/pages/PtiloSettingsPage.tsx`、`nsh/workbench/pages/ptilo_settings_page_shared.tsx`、`nsh/workbench/pages/ptilo_settings_page_visuals.tsx`、`nsh/workbench/pages/ptilo_settings_page_visuals_parts.tsx` |
| 8 | `feat(discover): wire widget feed sources and showcase into discover page` | `nsh/workbench/pages/PtiloDiscoverPage.tsx`、`nsh/workbench/pages/ptilo_discover_page_helpers.tsx`、`nsh/workbench/pages/ptilo_discover_page_shared.tsx`、`nsh/workbench/pages/ptilo_discover_page_views.tsx`、`nsh/workbench/src/discoverWidgetSources.ts`、`nsh/workbench/DiscoverShowcase.tsx` |
| 9 | `refactor(library): update library page sections and fixtures` | `nsh/workbench/pages/PtiloLibraryPage.tsx`、`nsh/workbench/pages/ptilo_library_page_fixtures.tsx`、`nsh/workbench/pages/ptilo_library_page_sections.tsx`、`nsh/workbench/pages/ptilo_library_page_sections_parts.tsx`、`nsh/workbench/pages/ptilo_library_page_views.tsx` |
| 10 | `refactor(me-quick-review): update me page board/sections and quick review shell parts` | `nsh/workbench/pages/ptilo_me_page_board.tsx`、`nsh/workbench/pages/ptilo_me_page_sections.tsx`、`nsh/workbench/pages/ptilo_me_page_sections_parts.tsx`、`nsh/workbench/pages/ptilo_quick_review_shell_parts.tsx` |
| 11 | `test(nsh): update discover, settings, live scene, and NSH-42 edge case tests` | `nsh/workbench/DiscoverShowcase.test.tsx`、`nsh/workbench/WidgetSettings.test.tsx`、`nsh/workbench/WidgetSettingsHarness.tsx`、`nsh/workbench/WidgetLiveScene.test.tsx`、`nsh/workbench/Nsh42EdgeCases.test.ts`（确认收口后再决定是否纳入 `nsh/workbench/WidgetStageCapture.test.tsx`） |
| 12 | `docs(nsh): update NSH-37 task card and archive R216-R217 receipts` | `backlog/tasks/nsh-37 - 小组件系统-VenireWidgetBoard-与-Settings-Bento-引擎移植.md`、`nsh/migration/handoffs/20261230-r216_hel-clean-detail-a.md`、`nsh/migration/handoffs/20261230-r216_hel-clean-detail-b.md`、`nsh/migration/handoffs/20261230-r216_hel-clean-library.md`、`nsh/migration/handoffs/20261230-r216_hel-clean-settings.md`、`nsh/migration/handoffs/20261230-r216_hel-i18n-consolidation.md`、`nsh/migration/handoffs/20261230-r216_hel-nsh42-tests.md`、`nsh/migration/handoffs/20261230-r216_hel-parity-discover-suite.md`、`nsh/migration/handoffs/20261230-r216_hel-parity-following-suite.md`、`nsh/migration/handoffs/20261230-r216_hel-parity-settings-suite.md`、`nsh/migration/handoffs/20261230-r216b_hel-clean-downloads.md`、`nsh/migration/handoffs/20261230-r216b_hel-clean-search.md`、`nsh/migration/handoffs/20261230-r216b_hel-git-commit.md`、`nsh/migration/handoffs/20261230-r216b_hel-parity-me-suite.md`、`nsh/migration/handoffs/20261230-r217f_hel-nsh66-contract.md` |

- **排除不暂存**：`vendor/ptilo`、`vendor/rossi` 及未跟踪截图/临时目录（`nsh/migration/screenshots/group_following_light_real/compare/`、`nsh/migration/screenshots/group_settings_shell_real/compare/r216_hel_suite_dark_desktop_ref_4panel.png`、`nsh/migration/screenshots/group_settings_shell_real/compare/r217b/`、`nsh/migration/screenshots/group_settings_shell_real/compare/r217j/`、`nsh/migration/screenshots/group_settings_shell_real/compare/r217k_hel_suite_dark_desktop_ref_4panel.png`、`nsh/migration/screenshots/group_widget_board/live/`、`nsh/migration/screenshots/r216_hel_nsh42_tests/Nsh42EdgeCases.test.ts`、`nsh/migration/screenshots/r216_hel_nsh42_tests/Nsh42MobileParity.test.ts`）。
- **本轮提交与推送结果**：未执行（无新 commit hash）。
- **剩余步骤**：请在宿主机终端（可读取 `/Users/glow/.gitconfig`，确保身份为 `HibernalGlow <3090253564@qq.com>`）确认并行任务收口后，按上述 12 笔显式 `git add` 提交、逐笔核对 `git show --stat -1`，并执行 `git push origin feat/nsh-ui-migration`（不推 `main`、不强推）。

---

## R218-HEL-GIT-COMMIT 追加记录（2026-12-31）

- **任务**：`【V29-R218-HEL-GIT-COMMIT】分类提交 Git（补位波唯一提交任务）`
- **状态**：`BLOCKED`（**未执行 `git add`、`git commit` 或 `git push`**；工作区、暂存区与 `git config` 均未改动）
- **当前分支**：`feat/nsh-ui-migration`（跟踪 `origin/feat/nsh-ui-migration`，远端 `https://github.com/HibernalGlow/Venire.git`，HEAD `9f8141c3`，作者 `HibernalGlow <3090253564@qq.com>`）
- **边界遵守**：未修改 `git config`、身份或签名配置；未使用 `--author`、`--committer`、`GIT_AUTHOR_*`、`GIT_COMMITTER_*` 或 `git -c user.*`；未触碰 `vendor/`、`.nsh/`、`nsh/theme.json`、`venire-ui/src/index.ts`、`nsh/migration/ledger/`、`done_queue.jsonl`、`venire_swimlane`、`venire_telegram_ui`。

### 预检结果与阻塞原因
- **目录关联**：已逐个通过 `client:connect_folders` 申请并获准关联 `/Users/glow/Base/Code/Freya/Venire`、`/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron`（均返回 `NEWLY_CONNECTED`）。
- **Zeron 状态**：`/Users/glow/.local/zeron-cli/zeron status`（退出码 `0`）：`Data dir: /Users/glow/.zeron`、`Edge: https://edge.zeron.sh`、`Mode: synced`、`Auth: signed in as 3090253564@qq.com (workspace org_01MARYKRPWRNV4Q64YQ4EPJXKH)`、`Engine: running (pid 695)`、`IPC: not listening on 127.0.0.1:27654`。
- **Zeron `run_command`**：`/Users/glow/.local/zeron-cli/zeron tool call run_command --stdin <<< '{"command":"echo zeron_ok"}'`（退出码 `1`）：`Error: neither ZERON_RUN_FILE nor ZERON_MCP_URL is set — run this from a Zeron agent session (or use \`zeron mcp list\` to manage configured servers)`。
- **Git 身份阻塞（硬红线停手）**：
  - 沙箱 `HOME=/Users/glow/.gemini/users/user1`；仓内 `.git/config` 未配置 `user.name` / `user.email`。
  - `ls -la /Users/glow/.gitconfig` 返回 `Operation not permitted`。
  - `git var GIT_AUTHOR_IDENT`（退出码 `128`）：`Author identity unknown` / `fatal: unable to auto-detect email address (got 'glow@glow-air.(none)')`。
  - 按 `AGENTS.md` 第 6 节及 `.agents/skills/venire-dev/references/git-and-submodules.md` 硬红线停手，不自行补救或绕过。

### 本轮核对基线（`git log -3 --format="%h %an <%ae> %s"`，退出码 `0`）
- `9f8141c3 HibernalGlow <3090253564@qq.com> docs(nsh): archive R216C-R216F parity suite receipts`
- `0b03a2f1 HibernalGlow <3090253564@qq.com> docs(nsh): archive R216B-R216C cleanup and parity receipts`
- `2140d173 HibernalGlow <3090253564@qq.com> docs(nsh): archive R216 cleanup, i18n, and test receipts`

### 工作区现状与相比 R217L 新增变动
- `git status --short` 共 **80** 行；暂存区为空（`git diff --cached --stat` 无输出）；`git diff --shortstat` 为 `60 files changed, 3138 insertions(+), 1686 deletions(-)`（含 `vendor/rossi`）。
- 相比 R217L 新观测到的已修改/未跟踪文件（并行任务仍在写入）：
  - `core/venire_state_core/src/domain/widget_settings.rs`
  - `nsh/packages/venire-ui/src/components/widget_board/VenireWidgetBoard.tsx`、`nsh/packages/venire-ui/src/components/widget_board/VenireWidgetCardShell.tsx`
  - `nsh/workbench/WidgetStageCapture.tsx`（未跟踪）
  - `nsh/workbench/src/WidgetSettingsFixture.tsx`（未跟踪）
  - `nsh/workbench/src/cards_settings_closure_contract.test.ts`（未跟踪）
  - `nsh/workbench/src/waterfall_custom_ui_contract.test.ts`

### 分类提交与推送结果
- **已提交笔数**：0 笔（无新 commit hash）
- **推送结果**：未执行（不推 `main`、不强推）
- **排除不暂存**：`vendor/ptilo`、`vendor/rossi` 及未跟踪截图/临时目录（`nsh/migration/screenshots/group_following_light_real/compare/`、`nsh/migration/screenshots/group_settings_shell_real/compare/r216_hel_suite_dark_desktop_ref_4panel.png`、`nsh/migration/screenshots/group_settings_shell_real/compare/r217b/`、`nsh/migration/screenshots/group_settings_shell_real/compare/r217j/`、`nsh/migration/screenshots/group_settings_shell_real/compare/r217k_hel_suite_dark_desktop_ref_4panel.png`、`nsh/migration/screenshots/group_widget_board/live/`、`nsh/migration/screenshots/r216_hel_nsh42_tests/Nsh42EdgeCases.test.ts`、`nsh/migration/screenshots/r216_hel_nsh42_tests/Nsh42MobileParity.test.ts`）。
- **剩余步骤**：请在宿主机终端（可读取 `/Users/glow/.gitconfig`、`HibernalGlow <3090253564@qq.com>`）或在启用 `ZERON_RUN_FILE`/`ZERON_MCP_URL` 的 Zeron agent 会话中，确认并行任务收口后，按模块逐文件显式 `git add`（将 R218 新观测到的 `widget_settings.rs`/`VenireWidgetBoard.tsx`/`VenireWidgetCardShell.tsx` 并入对应 `widget-board` 提交，`WidgetStageCapture.tsx`/`WidgetSettingsFixture.tsx`/`cards_settings_closure_contract.test.ts`/`waterfall_custom_ui_contract.test.ts` 并入测试/截图夹具提交）、逐笔核对 `git show --stat -1`，并执行 `git push origin feat/nsh-ui-migration`。
