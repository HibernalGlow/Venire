# V29-R229-HEL-GIT-COMMIT 回执

- **日期**：2026-12-31
- **任务**：`[V29-R229-HEL-GIT-COMMIT]` 执行 R229 分类 Git 提交与待提交批次整理（每波 1 路专门提交任务）
- **状态**：`NOOP`（**0 笔提交，0 次推送**；连续第 3 轮因 Zeron IPC 未监听 `127.0.0.1:27654` 且本地沙箱无法读取 `/Users/glow/.gitconfig` 而阻塞。严格守红线：不改 `git config`、不用 `--author` / `GIT_AUTHOR_*` / `-c user.*` 绕过、不加 Agent/AI 署名、不盲目 `git add .`）
- **当前分支 / 基线 HEAD**：`feat/nsh-ui-migration` / `d49b5afcdaeeed1ae2994fdb2dfa57f222092211`（`docs(nsh): archive R223 and NSH-89 handoff receipts`）
- **统一构建目标**：`CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`（本轮未触发 Cargo 构建）
- **暂存区状态**：空（`git diff --cached --name-status` 无输出）
- **工作区规模**：49 个已跟踪修改文件（`+1787 / -314`）+ 15 个未跟踪条目（不含本回执）+ 2 个红线子模块标记（`? vendor/ptilo`、`? vendor/rossi`）

## 1. 环境复核与精确阻塞证据

| 检查项 | 命令 / 工具 | 退出码 | 结果 / 精确错误 |
| --- | --- | --- | --- |
| 关联目录 | `client:connect_folders` | — | 已获准连接 `/Users/glow/Base/Code/Freya/Venire`、`/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron`（`NEWLY_CONNECTED`） |
| Zeron CLI 状态 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Data dir: /Users/glow/.zeron`；`Edge: https://edge.zeron.sh`；`Mode: synced`；`Auth: signed in as 3090253564@qq.com (workspace org_01MARYKRPWRNV4Q64YQ4EPJXKH)`；`Engine: running (pid 695)`；**`IPC: not listening on 127.0.0.1:27654`** |
| Zeron MCP `whoami` / `list_devices` | `custom_local_mcp__zeron:whoami` / `list_devices`（已通过 `expand_tools` 展开） | MCP error | `Error: no Zeron engine reachable at ws://127.0.0.1:27654 (transport: ws://127.0.0.1:27654 rejected the IPC token (401 Unauthorized)) — is Zeron running?`（同通道 `custom_local_mcp__zeron:run_command` 不可达） |
| 沙箱 `HOME` | `echo "HOME=$HOME"` | `0` | `/Users/glow/.gemini/users/user1` |
| Git 全局配置读取 | `HOME=/Users/glow git config user.name` | `128` | `fatal: unable to access '/Users/glow/.gitconfig': Operation not permitted` |
| Git 默认身份校验 | `git var GIT_AUTHOR_IDENT` | `128` | `Author identity unknown`（`fatal: unable to auto-detect email address (got 'glow@glow-air.(none)')`） |
| Git 本地配置 | `git config --local --list` | `0` | 无本地 `user.name` / `user.email` |

**阻塞路径总结**：
1. `/Users/glow/.gitconfig`（沙箱 `Operation not permitted`）
2. `127.0.0.1:27654`（`zeron` engine pid 695 运行中，但 CLI 报告 `IPC: not listening on 127.0.0.1:27654`；MCP 请求返回 `401 Unauthorized`）
3. 注意以下未跟踪截图目录内含 `.nsh/` 子目录，**提交时必须逐文件/逐子目录排除 `.nsh/`**：
   - `nsh/migration/screenshots/group_detail_nsh67_r225/.nsh/`
   - `nsh/migration/screenshots/nsh94_r223/.nsh/`
   - `nsh/migration/screenshots/r225_neon_nsh68_motion/.nsh/`

## 2. 按内聚类别整理的精确待提交批次清单

Zeron IPC 恢复并具备原生 `HOME=/Users/glow`（身份 `HibernalGlow <3090253564@qq.com>`）后，按以下顺序逐批执行（**仅推送 `feat/nsh-ui-migration`，不推 `main`、不 force push**）：

### A. 已有交接回执、可直接提交批次

#### Batch 1 — `i18n(nsh-recommend): migrate Recommend page strings to dict_recommend`（`NSH-65` / R225b）
- 依据：`nsh/migration/handoffs/20261231-r225b-hel-nsh65-recommend-i18n.md`
- 提交前建议验证：`nsh test --target macos --offline Nsh71I18nSymmetry.test.ts Nsh65I18n.test.tsx`
```bash
git add \
  nsh/packages/venire-ui/src/i18n/dict_recommend.ts \
  nsh/packages/venire-ui/src/i18n/nsh_i18n.ts \
  nsh/workbench/Nsh71I18nSymmetry.test.ts \
  nsh/workbench/pages/recommendFeedState.ts \
  nsh/workbench/pages/PtiloRecommendPage.tsx \
  nsh/workbench/pages/ptilo_recommend_page_cards.tsx \
  nsh/workbench/pages/ptilo_recommend_page_sections.tsx \
  nsh/workbench/pages/ptilo_recommend_page_sections_parts.tsx
git commit -m "i18n(nsh-recommend): migrate Recommend page strings to dict_recommend"
```

#### Batch 2 — `fix(nsh-rossi): move numberOfLines JSX prop into Text style`（`NSH-40` / R226）
- 依据：`nsh/migration/handoffs/20261231-r226_hel-nsh40-polish.md`
- 提交前建议验证：`nsh test --target macos --offline RossiChromeContract.test.ts`
```bash
git add \
  nsh/packages/venire-ui/src/components/rossi/BreezeSchemeRenderer.tsx \
  nsh/packages/venire-ui/src/components/settings/RossiNineGridEditor.tsx \
  nsh/workbench/pages/rossi/RossiBookshelfPage.tsx \
  nsh/workbench/pages/rossi/RossiDiscoverPage.tsx \
  nsh/workbench/pages/rossi/RossiPluginsPage.tsx
git commit -m "fix(nsh-rossi): move numberOfLines JSX prop into Text style"
```

#### Batch 3 — `fix(nsh-detail): replace remaining hardcoded colors in DanmakuOverlay with theme tokens`（`NSH-67` / R225）
- 依据：`nsh/migration/handoffs/20261231-0325_neon-to-coordinator_r225-nsh67-detail-color-closure.md`（**独立截图目录 `group_detail_nsh67_r225/` 需排除 `.nsh/`**）
- 仅纳管交接明确归属的 3 个核心文件（若需同步纳入 `PtiloImageDetailPage.tsx`、`PtiloImageDetailPageParts.tsx`、`DesktopDetailSidebarHost.tsx` 与 `group_detail_shell_real/nsh/*.png`，需先确认对应任务已收口）
```bash
git add \
  nsh/packages/venire-ui/src/components/detail/detail_tokens.ts \
  nsh/packages/venire-ui/src/components/detail/bento_detail_media_parity.tsx \
  nsh/packages/venire-ui/src/components/detail/PtiloDetailDynamicColor.test.tsx
git commit -m "fix(nsh-detail): replace remaining hardcoded colors in DanmakuOverlay with theme tokens"
```

#### Batch 4 — `test(nsh-parity): archive R225 NSH-67 detail parity harness and captures`
- 依据：`nsh/migration/handoffs/20261231-0325_neon-to-coordinator_r225-nsh67-detail-color-closure.md`（显式排除 `.nsh/`）
```bash
git add \
  nsh/migration/screenshots/group_detail_nsh67_r225/App.tsx \
  nsh/migration/screenshots/group_detail_nsh67_r225/Nsh67DetailRealParity.test.tsx \
  nsh/migration/screenshots/group_detail_nsh67_r225/Nsh67DetailRealParity.tsx \
  nsh/migration/screenshots/group_detail_nsh67_r225/nsh-m3-icons.shim.ts \
  nsh/migration/screenshots/group_detail_nsh67_r225/nsh-m3.shim.tsx \
  nsh/migration/screenshots/group_detail_nsh67_r225/nsh.json \
  nsh/migration/screenshots/group_detail_nsh67_r225/venire-ptilo-native.mock.ts \
  nsh/migration/screenshots/group_detail_nsh67_r225/venire-reader.mock.tsx \
  nsh/migration/screenshots/group_detail_nsh67_r225/venire-state-nshm.mock.ts \
  nsh/migration/screenshots/group_detail_nsh67_r225/compare \
  nsh/migration/screenshots/group_detail_nsh67_r225/nsh
git commit -m "test(nsh-parity): archive R225 NSH-67 detail parity harness and captures"
```

#### Batch 5 — `docs(nsh): archive R225-R229 handoffs and NSH-52 dart inventory blueprint`
```bash
git add \
  nsh/migration/docs/nsh-52/dart-inventory-blueprint.json \
  nsh/migration/docs/nsh-52/dart-inventory-blueprint.md \
  nsh/migration/docs/nsh-52/dart_inventory_raw.json \
  nsh/migration/handoffs/20261231-0325_neon-to-coordinator_r225-nsh67-detail-color-closure.md \
  nsh/migration/handoffs/20261231-0422_group-hel-to-coordinator_nsh-52-dart-inventory.md \
  nsh/migration/handoffs/20261231-0426_hel-to-coordinator_v29-r226-nsh59-feature-audit.md \
  nsh/migration/handoffs/20261231-r225-hel-git-commit.md \
  nsh/migration/handoffs/20261231-r225b-hel-nsh65-recommend-i18n.md \
  nsh/migration/handoffs/20261231-r226_hel-nsh40-polish.md \
  nsh/migration/handoffs/20261231-r227-hel-git-commit.md \
  nsh/migration/handoffs/20261231-r228-hel-git-commit.md \
  nsh/migration/handoffs/20261231-r229-hel-git-commit.md
git commit -m "docs(nsh): archive R225-R229 handoffs and NSH-52 dart inventory blueprint"
```

### B. 暂缓 / 待对应交接与验证闭环后拆分的批次

1. **动效常量与令牌收敛（8 个修改文件 + `r225_neon_nsh68_motion/` 排除 `.nsh/`）**：
   - `nsh/packages/venire-ui/src/components/cards/PtiloBookmarkHeartButton.tsx`
   - `nsh/packages/venire-ui/src/components/cards/PtiloCardMotion.ts`
   - `nsh/packages/venire-ui/src/components/chrome/VenireSegmentedBar.tsx`
   - `nsh/packages/venire-ui/src/components/chrome/navigation_transitions_parity.tsx`
   - `nsh/packages/venire-ui/src/components/expressive/expressive_motion.tsx`
   - `nsh/packages/venire-ui/src/components/expressive/motion_parity.tsx`
   - `nsh/packages/venire-ui/src/components/local_ranking/PtiloLocalRankingMotion.ts`
   - `nsh/packages/venire-ui/src/components/tag_article_cards/PtiloTagArticleMotion.ts`
   - （外加 `nsh/packages/venire-ui/src/components/chrome/ConnectedSettingsToolbar.tsx` 需确认归属）
   - 截图脚手架（需排除 `.nsh/`）：`nsh/migration/screenshots/r225_neon_nsh68_motion/`（目前 `compare/`、`nsh/` 为空目录）
2. **详情页侧栏宿主与实时截图更新（8 个修改文件）**：
   - `nsh/packages/venire-ui/src/components/detail/PtiloImageDetailPage.tsx`
   - `nsh/packages/venire-ui/src/components/detail/PtiloImageDetailPageParts.tsx`
   - `nsh/workbench/src/DesktopDetailSidebarHost.tsx`
   - `nsh/migration/screenshots/group_detail_shell_real/nsh/detail_host_{dark,dark_floating,light,light_floating}.png`
3. **阅读器核心与 Rossi/Ptilo 桥接（18 个修改文件 + 2 个新增文件 + `nsh94_r223/` 排除 `.nsh/`）**：
   - `core/venire_state_core/src/reader_source.rs`、`core/venire_state_core/tests/reader_source.rs`
   - `nsh/workbench/ext/venire-reader/{Cargo.toml,Cargo.lock,src/bindings.rs,src/lib.rs,src/reader_core.rs,src/session.rs,src/tests.rs,src/viewport.rs}`
   - `nsh/packages/reader-kit/src/rossi/{RossiNativeReader.tsx,RossiRadialMenuOverlay.tsx,rossi_native_session.ts,rossi_operation_binding.ts}`
   - `nsh/packages/venire-ui/src/components/settings/RossiOperationBindingEditor.tsx`
   - `nsh/workbench/pages/rossi/RossiSettingsPanels.tsx`
   - `nsh/workbench/src/PtiloReaderHost.tsx`、`nsh/workbench/src/ptilo/readerLaunch.test.ts`、`nsh/workbench/src/rossiBackend.ts`
   - `nsh/workbench/Nsh93BreezeComicDetailReader.test.tsx`
   - `nsh/migration/screenshots/nsh94_r223/`（排除 `.nsh/`）

### 推送命令（仅恢复后执行，按「先子后主」确认无子模块提交需求）
```bash
git push origin feat/nsh-ui-migration
```

## 3. 红线核查（均未触碰）

- `vendor/ptilo`（`?`）、`vendor/rossi`（`?`）
- `.nsh/`（含各 `screenshots/*/.nsh/`）
- `nsh/theme.json`
- `nsh/packages/venire-ui/src/index.ts`
- `nsh/migration/ledger/`
- `done_queue.jsonl`
- `venire_swimlane`、`venire_telegram_ui`

## 4. 唯一标记与交接路径

- **唯一标记**：`V29-R229-HEL-GIT-COMMIT`
- **新增交接文件**：`nsh/migration/handoffs/20261231-r229-hel-git-commit.md`
