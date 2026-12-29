# V29-R71-HEL-GIT-COMMIT-CATEGORIZED · 分类提交交接

- **Task**: `V29-R71-HEL-GIT-COMMIT-CATEGORIZED`（`r71-hel-git-commit`）
- **Date**: `2026-12-29`
- **Branch**: `feat/nsh-ui-migration`
- **Git Identity**: `HibernalGlow <3090253564@qq.com>`（无 Agent/AI/`Co-Authored-By` 署名，未使用 `git add .`）
- **Status**: `DONE`（已完成 2 组独立 R65–R68 产物的分类提交；未触碰 R71 并发修改项、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/` 及 `.nsh/` 缓存）

## 1. 已完成的分类提交清单

| # | Commit | 类别 / 标题 | 包含文件 |
| ---: | :--- | :--- | :--- |
| 1 | `f537c57c` (`f537c57c8e4997f28ddb83259313d9c762819453`) | `docs(nsh): archive R65-R68 handoffs` | `20261229-r65_neon-nsh44-crux.md`、`20261229-r65_neon-nsh53-sidebar.md`、`20261229-r65_neon-nsh61-reader.md`、`20261229-r66_hel-fix-lib-ts.md`、`20261229-r67c_hel-nsh42-paths.md`、`20261229-r68_hel-nsh40-linecount.md`、`20261229-r68_hel-nsh69-71-audit.md`（7 文件，`+447` 行） |
| 2 | `2c556bc4` (`2c556bc46a03aad42b6c9c55304300b710f45c85`) | `fix(nsh-android): extend SDK path probes and missing env diagnostics` | `nsh/workbench/scripts/package_android_nsh.sh`（1 文件，`+25/-15` 行） |

## 2. 剩余脏文件统计与跳过明细

- **提交后、写入本 handoff 前**：`git status --short --untracked-files=all | wc -l` = **`52`**
- **写入本 handoff 后（预期）**：**`53`**（本文件 `nsh/migration/handoffs/20261229-r71_hel-git-commit.md` 未暂存/未提交，留待下轮归档）

分类明细（提交后 52 项）：
- **已追踪修改（14 项，全部跳过）**：
  - 明确跳过：`nsh/migration/ptilo_ast/rpc/App.tsx`、`nsh/packages/venire-ui/src/i18n/dict_settings.ts`、`nsh/workbench/ext/venire-ptilo-native/src/lib.rs`、`nsh/workbench/src/ptiloBackend.ts`
  - 并发/未确认是否归属独立 R65–R68 产物（保守跳过）：`VenireBubbleInlineEntry.tsx`、`VenireGlobalCarousel.tsx`、`VenireEnergyFloatingDock.tsx`、`VenireSyncStatusCard.tsx`、`ptilo_expressive_dialog_shell.tsx`、`VenireSidebar.tsx`、`Nsh68DrawerPopoverMotion.test.tsx`、`Nsh68NavMotion.test.tsx`、`PtiloLibraryButtons.test.tsx`、`PtiloLibraryRealData.test.tsx`
- **`vendor/` 子模块（2 项，跳过）**：`vendor/ptilo`（`?`）、`vendor/rossi`（`m`）
- **未追踪文件（36 项，跳过）**：
  - `nsh/migration/screenshots/r65_neon_nsh68_motion/`（8 项，含 `App.tsx` 与 `nsh.lock`）
  - `nsh/packages/venire-ui/src/components/detail/.nsh/`（24 项，`.nsh/` 缓存）
  - `nsh/workbench/Nsh68GlobalMotionSuite.test.tsx`、`PtiloLibraryButtonsHarness.tsx`、`PtiloLibraryRealDataHarness.tsx`、`PtiloNshmFacade.test.tsx`（4 项）

## 3. 验证命令、退出码与结果

| 检查项 | 命令 | 退出码 | 结果摘要 |
| :--- | :--- | :---: | :--- |
| Zeron 状态 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 695)`，`Mode: synced`，`IPC: not listening on 127.0.0.1:27654` |
| 提交 1 & 2 | `git add <explicit paths> && git -c user.name="HibernalGlow" -c user.email="3090253564@qq.com" commit -m "..."` | `0` | 生成 `f537c57c` 与 `2c556bc4`；仅 `post-commit` hook 提示 `git-lfs` 未在 `PATH` 中（不影响提交写入） |
| 剩余脏文件统计 | `git status --short --untracked-files=all \| wc -l` | `0` | `52` |
| 约束核查 | 检查 `vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`App.tsx` | `0` | 本轮均未修改、未暂存 |
