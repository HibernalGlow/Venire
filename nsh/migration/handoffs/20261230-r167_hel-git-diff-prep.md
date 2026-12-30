# R167 分类提交 Git 预案（只读）

- 任务：`V29-R167-HEL-GIT-DIFF-PREP` | 状态：待宿主机 AGY 复核后分笔提交
- 基线核验：承接 `nsh/migration/handoffs/20261230-r166_hel-git-diff-prep.md`；`nsh/workbench/src/App.tsx` 实测 **43 行**（`<=600` 行红线通过，仅保留顶层 bootstrap 装配 stub）。
- 身份与署名：复用已有 Git 身份 `HibernalGlow`；严禁写入任何 AI/Agent/`Co-Authored-By` 署名或 `--trailer`。

## 禁止入库边界（Pre-Commit Redlines）
- 严禁 `git add .` / `git add -A`，必须逐笔显式 `git add -- <精确路径>`。
- 严禁暂存或提交 `vendor/` 子模块改动、共享热点（`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`）、`done_queue.jsonl` 及 `NSH-88` Telegram 业务码。

## 分笔提交方案（按内聚类别顺序）
1. `refactor(nsh-wulfperl): tighten native viewer and bridge modules`
   - 范围：`nsh/workbench/ext/venire-wulfperl-native/src/**`（不含测试文件与任何 `vendor/skwir` 改动）。
2. `test(nsh-novel): add unit tests for novel core and nshm bridge`
   - 范围：`core/venire_novel_core/**`、`nsh/workbench/ext/venire-novel-nshm/**` 下的新增/更新测试文件。
3. `test(nsh-wulfperl): add unit tests for wulfperl native viewer and thumb pool`
   - 范围：`nsh/workbench/ext/venire-wulfperl-native/**` 下的测试文件（含 `src/thumb_pool/**` 用例，不含 `vendor/`）。
4. `feat(reader-kit): add reader kit modules and rossi integration`
   - 范围：`nsh/packages/reader-kit/src/**`（含 `rossi/` 子目录，排除无关全局配置）。
5. `refactor(nsh-detail): refine detail panel components`
   - 范围：`nsh/packages/venire-ui/src/components/detail/**`（严禁触碰 `venire-ui/src/index.ts` 与 `theme.json`）。
6. `docs(handoffs): record R167 wave handoff notes`
   - 范围：`nsh/migration/handoffs/20261230-r167_*.md`（不含 `done_queue.jsonl`）。

## 宿主机 AGY 执行前核验清单
- 每笔执行前运行 `git status --short` 核对实际变更路径，仅对属于该内聚类别的路径执行 `git add -- <精确路径>`。
- 每笔提交前运行 `git diff --cached --stat` 与 `git diff --cached --name-only`，确认零 `vendor/`、零共享热点、零 `NSH-88`、零 `done_queue.jsonl`。
- 确认 Git 提交身份为已有 `HibernalGlow`，零 AI/Agent/`Co-Authored-By` 署名；按 `AGENTS.md` 单一内聚改动拆分。
- 本任务全程只读预案，未执行编译、测试、构建或 `git` 写操作，由宿主机 AGY 兜底执行。
