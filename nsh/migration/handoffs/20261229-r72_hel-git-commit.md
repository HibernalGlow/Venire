# V29-R72-HEL-GIT-COMMIT-R71 · 分类提交 R71 拆分产物与交接文档

- **Task**: `V29-R72-HEL-GIT-COMMIT-R71`（`r72-hel-git-commit`）
- **Date**: `2026-12-29`
- **Branch**: `feat/nsh-ui-migration`
- **Git Identity**: `HibernalGlow <3090253564@qq.com>`（严守 `ghostwriter`：无 Agent/AI/`Co-Authored-By` 署名，未使用 `git add .`）
- **Status**: `DONE`（已完成 3 组 R71 独立拆分产物与已完工交接文档的分类提交；未触碰在编 R71/R72 文件、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/` 及 `.nsh/` 缓存）

## 1. 已完成的分类提交清单

| # | Commit | 类别 / 标题 | 包含文件 |
| ---: | :--- | :--- | :--- |
| 1 | `f86ba6de` (`f86ba6de35718fa8b3943fe4d136ad565b79eaca`) | `refactor(nsh-settings): split PtiloSettingsPage into shared helpers and visuals` | `nsh/workbench/pages/PtiloSettingsPage.tsx`、`nsh/workbench/pages/ptilo_settings_page_shared.tsx`、`nsh/workbench/pages/ptilo_settings_page_visuals.tsx`（3 文件，`+845/-724`） |
| 2 | `a633db3d` (`a633db3d981521d3a3857d61aff7a433d7295e3a`) | `refactor(nsh-me): split PtiloMePage into types and sections` | `nsh/workbench/pages/PtiloMePage.tsx`、`nsh/workbench/pages/ptilo_me_page_sections.tsx`、`nsh/workbench/pages/ptilo_me_page_types.ts`（3 文件，`+971/-750`；注：`ptilo_me_page_types.ts` 为 `PtiloMePage.tsx` 直接重导出依赖，已随同提交以保证提交可编译） |
| 3 | `462ca53a` (`462ca53a97ae6fbd3fa9ce12bad9baecc3d3bcdf`) | `docs(nsh): archive completed R71 handoffs` | `nsh/migration/handoffs/20261229-r71_hel-git-commit.md`、`20261229-r71_hel-sync-diff.md`、`20261229-r71_hel-split-settings.md`、`20261229-r71_hel-split-me.md`、`20261229-r71_neon-nsh61-rossi-audit.md`、`20261229-r71_neon-nsh71b-qr-slice.md`（6 文件，`+587`） |

## 2. 剩余脏文件统计与跳过明细

- **提交后、写入本 handoff 前**：`git status --short --untracked-files=all | wc -l` = **`85`**
- **写入本 handoff 后（预期）**：**`86`**（本文件 `nsh/migration/handoffs/20261229-r72_hel-git-commit.md` 未暂存/未提交，留待下轮归档）

明确跳过项（均未暂存、未提交）：
- `App.tsx`（`nsh/workbench/App.tsx`、`nsh/migration/ptilo_ast/rpc/App.tsx`、`nsh/migration/screenshots/r65_neon_nsh68_motion/App.tsx`）
- `PtiloRecommendPage.tsx`、`ptilo_recommend_page_{cards,sections,shared}.tsx`
- `freyaSharedStore.ts`、`freyaSharedStorePersistence.ts`、`freyaSharedStoreTypes.ts`
- `PtiloLibraryPage.tsx`、`ptilo_library_page_shared.tsx`、`PtiloLibrary*.{test.tsx,tsx}`
- `nsh/packages/venire-ui/src/components/x/`
- `nsh/packages/venire-ui/src/i18n/dict_settings.ts`
- `nsh/workbench/src/ptiloBackend.ts`
- `nsh/workbench/ext/venire-ptilo-native/`
- `nsh/workbench/PtiloNshmFacade.test.tsx`
- `vendor/ptilo`（`?`）、`vendor/rossi`（`m`）
- `nsh/packages/venire-ui/src/components/detail/.nsh/`（24 项缓存）
- 其余并发修改/未追踪的 R71/R72 文件与交接文档（`20261229-r71_hel-{fix-misc-18,fix-shims-102,i18n-symm}.md`、`20261229-r71_neon-{nsh42-app-back,nsh60-facade,nsh69a-rosier,split-freya-store,split-recommend}.md`、`appMobileShell*.ts`、`Nsh71I18nSymmetry.test.ts`、`Nsh68*.test.tsx`、`r65_neon_nsh68_motion/` 等）

## 3. 验证命令、退出码与结果

| 检查项 | 命令 | 退出码 | 结果摘要 |
| :--- | :--- | :---: | :--- |
| Zeron 状态 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Data dir: /Users/glow/.zeron`，`Mode: synced`，`Engine: running (pid 695)`，`IPC: not listening on 127.0.0.1:27654` |
| 待提交文件核对 | `ls -la ...`（12 文件） | `0` | 12 个待提交文件全部存在且已落盘 |
| 分类提交 1–3 | `git add -- <explicit paths> && git -c user.name="HibernalGlow" -c user.email="3090253564@qq.com" commit -m "..."` | `0` | 生成 `f86ba6de`、`a633db3d`、`462ca53a`；仅 `post-commit` hook 提示 `git-lfs` 未在 `PATH` 中（不影响提交写入） |
| 剩余脏文件统计 | `git status --short --untracked-files=all \| wc -l` | `0` | `85`（写入本 handoff 前；写入后预期 `86`） |
| 约束核查 | 检查 `vendor/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`App.tsx` | `0` | 均未修改、未暂存、未提交 |
