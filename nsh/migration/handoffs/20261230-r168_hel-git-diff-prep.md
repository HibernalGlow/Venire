# R168 分类提交 Git 预案（只读）

- 任务：`V29-R168-HEL-GIT-DIFF-PREP` | 状态：待宿主机 AGY 复核后分笔提交
- 基线说明：沿用 R166 预案格式（`20261230-r166_hel-git-diff-prep.md`）；本次按约束记录 `App.tsx` 448 行（`<=600` 行红线内）；未调用任何 shell/检索/列目录命令。
- 身份与署名：复用已有 Git 身份 `HibernalGlow`；零 AI/Agent/`Co-Authored-By` 署名。

## 禁止入库边界（Pre-Commit Redlines）
- 严禁 `git add .` / `git add -A`，每笔必须显式 `git add -- <精确路径>`。
- 严禁暂存或提交 `vendor/` 子模块改动、`nsh/packages/venire-ui/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl` 及 `NSH-88` Telegram 业务码。

## 分笔提交方案（按内聚类别顺序）
1. `refactor(nsh-detail-real): streamline real detail view components and state`
   - 范围：`nsh/packages/venire-ui/src/components/detail/**` 及对应 detail real 实装文件（仅限本波实改且不含热点导出文件）。
   - 核验：确认未破坏原有 props/export 契约，未新增未核实导入，未混入 `theme.json` / `src/index.ts`。
2. `refactor(nsh-dialogs): consolidate dialog components and interactions`
   - 范围：`nsh/packages/venire-ui/src/components/**` 下的 dialog 相关实改文件（或对应 workbench dialog 路径）。
   - 核验：确认仅含 dialog 内聚重构，不夹带 `NSH-88` Telegram 业务码或 `App.tsx` 越界改动。
3. `refactor(nsh-expressive): refine expressive ui primitives and motion`
   - 范围：`nsh/packages/venire-ui/src/components/expressive/**`（排除 `theme.json` 与 `nsh/packages/venire-ui/src/index.ts`）。
   - 核验：确认组件契约与导出兼容，未改动共享热点与 `vendor/`。
4. `docs(handoffs): record R168 wave handoff notes`
   - 范围：`nsh/migration/handoffs/20261230-r168_*.md`（不含 `done_queue.jsonl`）。

## 宿主机 AGY 执行前核验清单
- 每笔前先跑 `git status --short`，核实实际改动文件后再逐笔 `git add -- <精确路径>`。
- 每笔提交前跑 `git diff --cached --stat` 与 `git diff --cached --name-only`，确认零 `vendor/`、零共享热点（`theme.json` / `venire-ui/src/index.ts` / `ledger/`）、零 `NSH-88`、零 `done_queue.jsonl`。
- 核对 `App.tsx` 行数 `<=600`（本次约束基线 448 行），且零 AI/Agent/`Co-Authored-By` trailer。
- 本任务未执行编译、测试、构建或 `git` 写操作，统一由宿主机 AGY 兜底执行。
