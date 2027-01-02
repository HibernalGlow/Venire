# Handoff: [V29-R244AD-HEL-GIT-COMMIT] 分类提交 Venire 工作区未提交改动

- **From**: `@git-commit`
- **To**: `@coordinator`
- **Unique Marker**: `V29-R244AD-HEL-GIT-COMMIT`
- **Branch**: `feat/nsh-ui-migration`
- **Date**: `2027-01-02T16:45:00+08:00`
- **Author / Committer**: `HibernalGlow <3090253564@qq.com>`（严格沿用仓库既有提交身份，未添加任何 Agent/AI 署名）
- **Status**: `DONE`（6 个最小内聚提交已完成，暂存区清空；未触碰 `vendor/` 及本地临时文件）

## 1. 提交清单（按时间顺序，最小内聚拆分）

| # | Hash | Commit Message | 文件数 | 范围说明 |
|---|---|---|---|---|
| 1 | `cded3a1d` | `fix(chrome): unify calm_m3e tokens and preserve bubblePlacement fallback` | 3 | `chrome_tokens.ts` 直引 `VENIRE_EXPRESSIVE_SURFACES`；`freyaSharedStore.ts` 与 `freyaSharedStoreHelpers.ts` 保留 `bubblePlacement` fallback |
| 2 | `9fc656d0` | `test(nsh-35): add calm_m3e token and topBarDraft contract tests and parity shots` | 4 | `Nsh35IntegrationContracts.test.tsx` 契约测试、`RealTopBarShim.tsx` 补齐 `ThemeProvider`、NSH-35 桌面/移动端四联图 |
| 3 | `2b089d42` | `docs(handoffs): archive V29-R244Z NSH-35 integration handoff` | 1 | 归档 `20270102-1632_group-integration-to-coordinator_v29-r244z-hel-imp-nsh35.md` |
| 4 | `01bcbfbc` | `fix(theme): refine ambient aurora, media artwork, player widgets, and gallery pages` | 6 | `VenireAmbientAurora.tsx`、`VenireMediaArtwork.tsx`、`VenirePlayerWidgets.tsx`、`VenireThemeGalleryPages12.tsx`、`VenireThemeGalleryPages34.tsx`、`venire_theme_provider.tsx` |
| 5 | `886b08d5` | `test(theme-gallery): expand Yoin gallery capture and comparison tool to 4 pages` | 44 | `GalleryApp.tsx`、`gallery_capture.test.tsx`、`tools/compare_yoin_gallery.py` 与 `nsh/migration/screenshots/yoin_gallery/*.png`（p1–p4 全部更新/新增） |
| 6 | `5346d587` | `docs(backlog): update NSH-126 summary for 4-page Yoin gallery parity` | 1 | `backlog/tasks/nsh-126 - Yoin-主题包与共享主题包基底.md` 同步 4 页 Gallery 验证摘要 |

## 2. 刻意保留未提交项（禁止误提交）

- **子模块（未授权变动，未触碰）**：`vendor/ptilo`、`vendor/rossi`
- **本地工具 / 临时文件 / 构建软链**：`.workbuddy/`、`.zeron-message-forks-4083173a7066.md`、`nsh/workbench/target`（指向 `/Volumes/VenireBuild/workbench-target` 的软链）、`venire-rust-target-mode`
- **无关散落截图（未确认归属，保留不动）**：`nsh/downloads_shell_dark.png`、`nsh/downloads_shell_dark_template.png`、`nsh/downloads_shell_light.png`、`nsh/downloads_shell_light_template.png`

## 3. 执行与验证说明

- 每次提交前均逐一执行 `git diff --cached --stat` 核对暂存内容，未使用 `git add .`。
- 提交完成后 `git diff --cached --stat` 为空，HEAD 指向 `5346d587`。
- 注意：仓库配置了 Git LFS hook，当前 PATH 未安装 `git-lfs`，提交时 `post-commit` 打印了提示但不影响正常提交（退出码均为 `0`）。
- Zeron 状态：`/Users/glow/.local/zeron-cli/zeron status` 返回 `Engine: running (pid 69143)`、`IPC: not listening on 127.0.0.1:27654`。
- 本任务仅负责 Git 分类拆分提交，未修改业务代码、未重跑 UI 构建或重新采集截图；`nsh-35` 与 `nsh-126` 对应截图及验证状态分别以其原交接/卡片记录为准。
