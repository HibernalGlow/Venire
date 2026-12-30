# R166 分类提交 Git 预案（只读）

- 任务：`V29-R166-HEL-GIT-DIFF-PREP` | 状态：待宿主机 AGY 复核后分笔提交
- 基线核验：`nsh/workbench/src/siteArchetype.ts` L130-185（`allowsTabName` 跨原型 Tab 门控与 `DEFAULT_TAB_LABELS` 已读）；`nsh/workbench/src/App.tsx` 实测 **43 行**（`<=600` 行约束通过，入口纯 stub 未引入业务耦合）。
- 身份与署名：复用已有 Git 用户身份 `HibernalGlow`；严禁写入任何 AI/Agent/`Co-Authored-By` 署名。

## 禁止入库边界（Pre-Commit Redlines）
- 严禁 `git add .` / `git add -A`，必须逐笔显式 `git add -- <paths>`。
- 严禁暂存或提交 `vendor/` 子模块改动、`nsh/packages/venire-ui/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl` 及 `NSH-88` Telegram 业务码。

## 分笔提交方案（按内聚类别顺序）
1. `fix(nsh-nav): align site archetype tab gating and navigation state`
   - 范围：`nsh/workbench/src/siteArchetype.ts`、`nsh/workbench/src/App.tsx`（仅当有实改）及对应导航修复文件。
   - 核验：确认 `allowsTabName` 对 `messaging`/`social` 仅放行 `CHATS`/`FEED`，非独立站点放行全局 Spine Tab。
2. `feat(nsh-reader-core): add reader core extensions and posture integration`
   - 范围：`nsh/workbench/ext/venire-reader/**`、`nsh/packages/reader-kit/src/**`。
3. `feat(nsh-novel): land novel module core and nshm bridge updates`
   - 范围：`core/venire_novel_core/**`、`nsh/workbench/ext/venire-novel-nshm/**`。
4. `feat(nsh-wulfperl): wire wulfperl native viewer and thumb pool`
   - 范围：`nsh/workbench/ext/venire-wulfperl-native/**`（不含任何 `vendor/skwir` 改动）。
5. `refactor(nsh-ui): tighten reusable venire-ui components`
   - 范围：`nsh/packages/venire-ui/src/components/**`、`nsh/packages/venire-ui/src/i18n/**`（排除 `src/index.ts` 与 `theme.json`）。
6. `test(nsh-nav): cover site archetype tab gating and navigation flows`
   - 范围：`nsh/workbench/**` 下的导航/原型单测与回归用例。
7. `docs(handoffs): record R166 wave handoff notes`
   - 范围：`nsh/migration/handoffs/20261230-r166_*.md`（不含 `done_queue.jsonl`）。

## 宿主机 AGY 执行前核验清单
- 每笔执行前跑 `git status --short` 确认实际变更路径清单，再逐笔 `git add -- <精确路径>`。
- 每笔提交前跑 `git diff --cached --stat` 与 `git diff --cached --name-only`，确认零 `vendor/`、零共享热点、零 `NSH-88`、零 `done_queue.jsonl`。
- 提交命令均使用已有 `user.name`/`user.email`（`HibernalGlow`），不附加 `--trailer` / `Co-Authored-By`。
- 全波未执行编译、测试、构建或 `git` 写操作，由宿主机 AGY 兜底执行。
