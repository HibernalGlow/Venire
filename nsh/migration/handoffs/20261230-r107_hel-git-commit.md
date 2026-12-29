# R107 Helium 分类提交交接（NSH-80 闭环 / 纯 `nsh/test` 迁移 / Handoff 归档）

- 任务 ID：`V29-R107-HEL-GIT-COMMIT`
- 分支：`feat/nsh-ui-migration`
- 身份：`HibernalGlow <3090253564@qq.com>`（无任何 AI/Agent/`Co-Authored-By` 署名）
- 基线 HEAD：`4ac5e56ef80a6c00110ff3bb850c78bfbc5b2ace`
- 完成 HEAD：`25940a4988c7f36e4dcf90d763081e4f59c84d2e`
- 环境约束：未执行 `cargo build/check/test` 或 `nsh build/check`；未使用 `git add .`；未触碰 `vendor/`、`.nsh/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`。

## 核验结果

### 1. 类别 1 — NSH-80 详情右停靠侧栏修复闭环
- Commit：`8c49d23da32688850483bf0957263f3d11ef30e7`
- Author / Committer：`HibernalGlow <3090253564@qq.com>`
- Message：`fix(nsh-detail): close NSH-80 sidebar drag handle, narrow header, and dial overlap`
- Stat：`5 files changed, 408 insertions(+), 71 deletions(-)`
  - `backlog/tasks/nsh-80 - 视觉对照修复-详情右停靠侧栏握把失效顶栏裁切与徽标遮挡.md` (`10 +-`)
  - `nsh/packages/venire-ui/src/components/detail/PtiloDetailSidebarModes.test.tsx` (`82 +`)
  - `nsh/packages/venire-ui/src/components/detail/PtiloDetailSidebarModes.tsx` (`184 +-`)
  - `nsh/workbench/src/DesktopDetailSidebarHost.test.ts` (`105 +`, new)
  - `nsh/workbench/src/DesktopDetailSidebarHost.tsx` (`98 +-`)

### 2. 类别 2 — `skwirReaderBridge` 与 `readerLaunch` 单测迁移至纯 `nsh/test`
- Commit：`9dc8bd71961af66ab40088daceb48a7283b6b820`
- Author / Committer：`HibernalGlow <3090253564@qq.com>`
- Message：`test(nsh): migrate skwirReaderBridge and readerLaunch tests to pure nsh/test`
- Stat：`2 files changed, 354 insertions(+), 354 deletions(-)`
  - `nsh/workbench/src/ptilo/readerLaunch.test.ts` (`2 +-`)
  - `nsh/workbench/src/skwirReaderBridge.test.ts` (`706 +-`)

### 3. 类别 3 — 归档 R103 与 R106 交接文档
- Commit：`25940a4988c7f36e4dcf90d763081e4f59c84d2e`
- Author / Committer：`HibernalGlow <3090253564@qq.com>`
- Message：`docs(nsh): archive completed R103 NSH-80 and R106 test migration handoffs`
- Stat：`2 files changed, 78 insertions(+)`
  - `nsh/migration/handoffs/20261230-r103_neon-nsh80-sidebar-close.md` (`49 +`, new)
  - `nsh/migration/handoffs/20261230-r106_hel-fix-skwir-launch-tests.md` (`29 +`, new)

## 提交前/后检查

- `node:*` 导入自检：上述 4 个目标单测文件（`PtiloDetailSidebarModes.test.tsx`、`DesktopDetailSidebarHost.test.ts`、`skwirReaderBridge.test.ts`、`readerLaunch.test.ts`）均无 `node:` 导入。
- 残留工作区状态（全部为严格排除项及本次新建交接文档）：
  - ` ? vendor/ptilo`
  - ` ? vendor/rossi`
  - `?? nsh/packages/reader-kit/tests/.nsh/`
  - `?? nsh/packages/venire-ui/src/components/detail/.nsh/`
  - `?? nsh/migration/handoffs/20261230-r107_hel-git-commit.md`
- 提示：提交期间 `post-commit` 钩子提示 `git-lfs` 未在 PATH 中，但不影响本次纯文本提交。
- 按要求未写入 `done_queue.jsonl`。
