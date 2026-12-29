# V28-R66-HEL-GIT-COMMIT-CATEGORIZED · 分类提交交接

- **Task**: `V28-R66-HEL-GIT-COMMIT-CATEGORIZED`（`r66-hel-git-commit`）
- **Date**: `2026-12-29`
- **Branch**: `feat/nsh-ui-migration`
- **Git Identity**: `HibernalGlow <3090253564@qq.com>`（无 Agent/AI/`Co-Authored-By` 署名）
- **Status**: `DONE`（已完成 12 组内聚分类提交；未触碰 `vendor/`、`nsh/packages/venire-ui/src/components/detail/.nsh/` 缓存及并发写入中的 9 个新修改文件）

## 1. 已完成的分类提交清单（12 个 commit）

| # | Commit | 类别 / 标题 | 主要范围 |
| ---: | :--- | :--- | :--- |
| 1 | `20fec6f6` | `feat(nsh-bubbles): gate FRB feature and add venire-bubbles-nshm facade` | `core/venire_bubbles_core/{Cargo.toml,src/ffi.rs,src/lib.rs}`、`nsh/workbench/ext/venire-bubbles-nshm/`、`nsh/migration/tools/verify_nsh43_core_boundaries.py`（7 文件，NSH-43） |
| 2 | `18864ffe` | `refactor(nsh-following): split PtiloFollowingPage into modular subcomponents` | `nsh/workbench/pages/PtiloFollowingPage.tsx` 及 5 个 `ptilo_following_page_*.tsx`（6 文件，NSH-40） |
| 3 | `67e0c312` | `fix(nsh-sync): harden syncCompat three-way merge and GitHub card summary` | `nsh/workbench/src/syncCompat.ts`、`VenireSyncStatusCard.tsx`、`SyncSettingsParity.test.tsx`（3 文件，NSH-58） |
| 4 | `174dd9f2` | `fix(nsh-detail): propagate AMOLED override and wire detail_real actions` | `detail/` 16 文件 + `detail_real/` 4 文件（20 文件，NSH-67；排除 `.nsh/` 缓存） |
| 5 | `4cf4930d` | `feat(nsh-detail-sidebar): update sidebar tabs, responsive layout, and host` | `PtiloDetailSidebar*`、`PtiloResponsiveMedia*`、`DesktopDetailSidebarHost.tsx`（7 文件，NSH-53） |
| 6 | `55769937` | `feat(nsh-reader): update Rossi reader surface, posture gestures, and tests` | `nsh/packages/reader-kit/src/{posture.ts,rossi/*}`（10 文件，NSH-61） |
| 7 | `105adf01` | `fix(nsh-search): add search error helpers and filter/error coverage` | `nsh/workbench/search/*`（6 文件，NSH-56） |
| 8 | `11b27dca` | `refactor(nsh-i18n): split nsh_i18n dictionary into domain modules` | `nsh/packages/venire-ui/src/i18n/{nsh_i18n,dict_*}.ts`、`Nsh65I18nKeyAudit.test.tsx`（6 文件，NSH-65） |
| 9 | `2df35836` | `feat(nsh-state): update venire-state-nshm bridge and native facades` | `nsh/workbench/ext/venire-state-nshm/*`、`venire-ptilo-native/src/facades.rs`、`StateNshmPoc.test.tsx`（4 文件） |
| 10 | `84ae3194` | `fix(nsh-ui): update shared UI sheets, motion, widgets, and test shims` | 共享 UI 弹窗、动效、下载队列、搜索看板及 `test_env_shims.d.ts`（11 文件） |
| 11 | `36a8c4cc` | `docs(backlog): add NSH-69..NSH-75 tasks and architecture decision` | `backlog/tasks/nsh-69..75*.md`、`backlog/decisions/nsh-three-layer-architecture-and-native-primitives.md`、`backlog/archive/.../tasks.md`（12 文件） |
| 12 | `17cae986` | `docs(nsh): archive R64-R66 handoffs and R65 parity screenshots` | 6 份 R64–R66 handoff + `r65_neon_nsh53_sidebar`、`r65_neon_nsh61_reader` 截图/测试脚手架（16 文件） |

## 2. 严格排除与未动项

- **`vendor/` 子模块**：`vendor/ptilo`（`?`）与 `vendor/rossi`（`m`）全程未暂存、未修改、未提交。
- **缓存目录**：`nsh/packages/venire-ui/src/components/detail/.nsh/` 全程未暂存、未删除、未提交。
- **并发新改动的 9 个文件（提交后才出现在 `git status` 中，按零冲突原则留待下一轮确认后再提交）**：
  - `nsh/packages/venire-ui/src/components/bubbles/VenireBubbleInlineEntry.tsx`
  - `nsh/packages/venire-ui/src/components/carousel/VenireGlobalCarousel.tsx`
  - `nsh/packages/venire-ui/src/components/mobile/VenireEnergyFloatingDock.tsx`
  - `nsh/packages/venire-ui/src/components/settings/ptilo_expressive_dialog_shell.tsx`
  - `nsh/packages/venire-ui/src/components/sidebar/VenireSidebar.tsx`
  - `nsh/workbench/Nsh68DrawerPopoverMotion.test.tsx`
  - `nsh/workbench/Nsh68NavMotion.test.tsx`
  - `nsh/workbench/ext/venire-ptilo-native/src/lib.rs`
  - `nsh/workbench/src/ptiloBackend.ts`

## 3. 备注与待宿主验证

- 全部提交执行期间 git 提示本仓库配置了 Git LFS 但当前 `PATH` 中未找到 `git-lfs`（仅 `post-commit` hook 警告，不影响提交对象写入，退出码均为 `0`）。
- 涉及 `test_env_shims.d.ts` 及 R65/R66 TS 改动的宿主侧类型复跑请见 `20261229-r66_hel-fix-booru-wf.md`、`20261229-r65_neon-nsh40-slim.md`、`20261229-r65_neon-nsh58-sync.md` 与 `20261229-r65_neon-nsh67-detail.md` 中列出的 `nsh check --offline` 命令。
- 本轮为纯 Git 分类提交任务，无源码修改，不涉及 UI 截图或四联图对比。
