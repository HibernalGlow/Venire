# 20261230-r180_hel-git-diff-prep

- **任务**：`V29-R180-HEL-GIT-DIFF-PREP`（只读预案，零编译/零命令/零提交）
- **基线**：仅依据 `20261230-r179_hel-split-dl-wiz.md`、`20261230-r179_hel-split-dl-path-w.md` 与 `AGENTS.md` 拟定；未扫描 R180 其余文件清单，宿主机 AGY 须以 `git status --short` 实测路径逐一核对。

## 分类提交顺序与精确路径方案

1. **`refactor(nsh-split-downloads): split migration wizard and path planner widgets`**（R179 已落盘 2 包）
   - `nsh/packages/venire-ui/src/components/downloads/ptilo_download_migration_wizard_dialog.tsx`（627→~140 行，完整再导出）
   - `nsh/packages/venire-ui/src/components/downloads/ptilo_download_migration_wizard_parts.tsx`（新建，~455 行）
   - `nsh/packages/venire-ui/src/components/downloads/ptilo_download_path_planner_widgets.tsx`（613→~375 行，完整再导出）
   - `nsh/packages/venire-ui/src/components/downloads/ptilo_download_path_planner_widgets_parts.tsx`（新建，~230 行）
   - 若 R180 含同目录 `downloads/` 拆分包，按单组件独立追加或合并为独立 `refactor(nsh-split-downloads)` 提交，避免混入跨模块改动。
2. **`refactor(nsh-split-detail): split detail component modules`**（R180 detail 域拆分包）
   - 宿主机仅暂存 `nsh/packages/venire-ui/src/components/detail/` 下本轮拆分文件及对应 `*_parts.tsx`，确认原文件完整再导出。
3. **`refactor(nsh-split-pages): split workbench page modules`**（R180 pages 域拆分包）
   - 宿主机仅暂存 `nsh/workbench/pages/` 下本轮拆分文件及对应子模块，核对零导出删改。
4. **`refactor(nsh-split-workbench): split workbench support modules`**（R180 workbench 其余拆分包）
   - 宿主机仅暂存 `nsh/workbench/` 下对应子模块；核对 `nsh/workbench/App.tsx` 维持 448 行（`<=600` 目标，硬上限 `<=1000`）。
5. **`fix(nsh-a11y): align accessibility labels and states`**（独立无障碍修复）
   - 若 R180 存在独立 a11y 补齐 hunk，用 `git add -p` 单独拆分；禁止箭头函数属性，禁止 `numberOfLines`/`accessibilityRole`。
6. **`refactor(nsh-theme-tokens): replace undefined errorContainer tokens`**（未定义 token 修复）
   - 覆盖 R179 两处顺手修复（`errorContainer`/`onErrorContainer` → `error`/`onError`）及 R180 涉及 `outline` → `outlineVariant` 的独立 hunk（建议宿主机用 `git add -p` 与结构拆分剥离；若难以剥离则注明在对应拆分提交信息中）。
7. **`docs(handoffs): append R179 and R180 handoff notes`**（交接文档独立提交）
   - `nsh/migration/handoffs/20261230-r179_hel-split-dl-wiz.md`
   - `nsh/migration/handoffs/20261230-r179_hel-split-dl-path-w.md`
   - `nsh/migration/handoffs/20261230-r180_hel-git-diff-prep.md` 及同轮其余 `20261230-r180_*.md` 回执。

## 宿主机 AGY 执行与红线自检

- **逐路径暂存**：严禁 `git add .` / `git add -A`，每次提交前执行 `git diff --cached --stat` 核对范围。
- **身份与署名**：复用已有身份 `HibernalGlow <3090253564@qq.com>`；严禁 `git config` / `--author` / `--committer` / `GIT_AUTHOR_*` / `git -c user.*`；提交信息零 AI/Agent/`Co-Authored-By`/`Generated with` 署名。
- **禁区核对**：`git diff --cached --name-only` 不得出现 `vendor/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`NSH-88` Telegram 业务码、`done_queue.jsonl`。
- **体量与类型门禁**：提交前验证全部自有源码单文件 `<=1000` 行、`App.tsx` `<=600` 行，且无 `errorContainer`/`outline` 残留与箭头函数 `style`/`accessibility*`；R180 其余 9 包待宿主机按真实 diff 补齐具体文件名后执行提交。
- **状态**：预案已落盘，未修改源码与 `done_queue.jsonl`；测试/构建/提交交由宿主机 AGY 兜底。
