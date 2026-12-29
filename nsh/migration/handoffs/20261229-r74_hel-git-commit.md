# V29-R74-HEL-GIT-COMMIT-R71R72 · 分类提交 R71/R72 独立产物与 R71-R73 交接文档

- **Task**: `V29-R74-HEL-GIT-COMMIT-R71R72`（`r74-hel-git-commit`）
- **Date**: `2026-12-29`
- **Branch**: `feat/nsh-ui-migration`
- **Git Identity**: `HibernalGlow <3090253564@qq.com>`（严守 `ghostwriter`：无 Agent/AI/`Co-Authored-By` 署名，未使用 `git add .`）
- **Status**: `DONE`（已完成 5 组 R71/R72 独立产物与 R71-R73 交接文档的分类提交；未触碰在编文件、`vendor/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/` 及 `.nsh/` 缓存）

## 1. 已完成的分类提交清单

| # | Commit | 类别 / 标题 | 包含文件 |
| ---: | :--- | :--- | :--- |
| 1 | `9e485fcc` (`9e485fcc6e8b33e6b8e40d75cd70cfc44f7de176`) | `refactor(nsh-recommend): split PtiloRecommendPage into shared, cards, and sections` | `nsh/workbench/pages/PtiloRecommendPage.tsx`、`ptilo_recommend_page_cards.tsx`、`ptilo_recommend_page_sections.tsx`、`ptilo_recommend_page_shared.tsx`（4 文件，`+1744/-1513`） |
| 2 | `f5972419` (`f59724192ef45fb29e6299ac712fd9b4378f0a8e`) | `refactor(nsh-store): split freyaSharedStore into types and persistence modules` | `nsh/workbench/src/freyaSharedStore.ts`、`freyaSharedStorePersistence.ts`、`freyaSharedStoreTypes.ts`（3 文件，`+808/-567`） |
| 3 | `25cb18bf` (`25cb18bfbebece1ba072f34952c7eecafc201b74`) | `feat(nsh-app): extract appMobileShell helpers and wire App back handling` | `nsh/workbench/App.tsx`（437 行 `<= 600`）、`nsh/workbench/src/appMobileShell.ts`（189 行）、`nsh/workbench/src/appMobileShell.test.ts`（3 文件，`+468/-46`） |
| 4 | `8d5f1def` (`8d5f1def2f4f83f44678e2f4cfc8d9be19a77ef3`) | `test(nsh-backend): update ptiloBackend and add PtiloNshmFacade tests` | `nsh/workbench/src/ptiloBackend.ts`、`nsh/workbench/PtiloNshmFacade.test.tsx`（2 文件，`+161/-13`） |
| 5 | `9d5aa7dd` (`9d5aa7ddc60ed6a1cf23cbf4ed20e6c6f952e012`) | `docs(nsh): archive completed R71-R73 handoffs` | 22 份未追踪 `nsh/migration/handoffs/20261229-r7{1,2,3}_*.md`（`+2228`；其余 6 份 `r71_*` 已在 `462ca53a` 归档） |

注：`nsh/workbench/src/test_env_shims.d.ts` 当前无本地改动（已在 `84ae3194` / `d4f4453b` 提交），故未重复暂存。

## 2. 剩余脏文件统计与跳过明细

- **提交后、写入本 handoff 前**：`git status --short --untracked-files=all | wc -l` = **`74`**（暂存区 **`0`**）
- **写入本 handoff 后（预期）**：**`75`**（本文件 `nsh/migration/handoffs/20261229-r74_hel-git-commit.md` 未暂存/未提交，留待下轮归档）

明确跳过项（均未暂存、未提交）：
- `nsh/packages/venire-ui/src/components/x/`（10 个文件）
- `nsh/workbench/pages/PtiloLibraryPage.tsx`、`ptilo_library_page_shared.tsx`、`PtiloLibrary*.{test.tsx,tsx}`
- `nsh/workbench/ext/venire-ptilo-native/`（`src/facades.rs`、`src/lib.rs`）
- `vendor/ptilo`（`?`）、`vendor/rossi`（`m`）
- `nsh/packages/venire-ui/src/components/detail/.nsh/`（24 项缓存）
- `nsh/migration/ptilo_ast/rpc/App.tsx` 与 `nsh/migration/screenshots/r65_neon_nsh68_motion/`（非 `nsh/workbench/App.tsx`）
- 其余并发修改/未追踪 UI 组件与测试文件（`bubbles/`、`carousel/`、`detail/`、`expressive/`、`mobile/`、`quick_review/`、`settings/`、`sidebar/`、`i18n/dict_settings.ts`、`DesktopDetailSidebarHost.tsx`、`Nsh68*.test.tsx`、`Nsh71I18nSymmetry.test.ts`、`X*.tsx`、`FreyaSharedStore.test.tsx`、`PtiloQuickReviewDeadButtons.test.tsx`）

## 3. 验证命令、退出码与结果

| 检查项 | 命令 | 退出码 | 结果摘要 |
| :--- | :--- | :---: | :--- |
| Zeron 状态 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Data dir: /Users/glow/.zeron`，`Mode: synced`，`Engine: running (pid 695)`，`IPC: not listening on 127.0.0.1:27654` |
| `AGENTS.md` 行数与约束核查 | `wc -l nsh/workbench/App.tsx ...` 与 `git status --short -- nsh/workbench/src/test_env_shims.d.ts` | `0` | `nsh/workbench/App.tsx` = 437 行（`<= 600`）；`test_env_shims.d.ts` 无脏改动（已提交于 `84ae3194`） |
| 分类提交 1–5 | `git add -- <explicit paths> && git -c user.name="HibernalGlow" -c user.email="3090253564@qq.com" commit -m "..."` | `0` | 生成 `9e485fcc`、`f5972419`、`25cb18bf`、`8d5f1def`、`9d5aa7dd`；仅 `post-commit` hook 提示 `git-lfs` 未在 `PATH` 中（不影响提交写入） |
| 暂存区清零与脏文件统计 | `git status --short --untracked-files=all \| wc -l` / `git diff --cached --name-only \| wc -l` | `0` | 脏文件 **`74`**（写入本 handoff 后预期 **`75`**），暂存区 **`0`** |
