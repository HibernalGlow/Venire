# V29-R225-HEL-GIT-COMMIT 回执

- **日期**：2026-12-31
- **任务**：`[V29-R225-HEL-GIT-COMMIT]` 执行 R225 分类 Git 提交（每波 1 路专门提交任务，按内聚类别拆分）
- **状态**：`COMMITTED_AND_PUSHED`（**已分类提交 3 笔并推送 `origin/feat/nsh-ui-migration`**）
- **当前分支**：`feat/nsh-ui-migration`（已推送 `34f7e657..d49b5afc`）
- **提交身份**：`HibernalGlow <3090253564@qq.com>`（通过 Zeron MCP 在 `glow-air` 原生读取 `/Users/glow/.gitconfig`，未使用 `--author` / `GIT_AUTHOR_*` / `-c user.*` 绕过，未加 Agent/AI 署名）
- **构建目标**：`CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`（本轮未触发 Cargo 构建）

## 1. Zeron IPC 与 Git 身份复核

- **本地沙箱终端（`client:run_command`）**：
  - `/Users/glow/.local/zeron-cli/zeron status`（退出码 `0`）：`Engine: running (pid 695)`、`Mode: synced`、`Auth: signed in as 3090253564@qq.com`、`IPC: not listening on 127.0.0.1:27654`。
  - `ls -la /Users/glow/.gitconfig` 与 `cat /Users/glow/.gitconfig` 在受限沙箱中仍返回 `Operation not permitted`（`HOME=/Users/glow/.gemini/users/user1`），`git var GIT_AUTHOR_IDENT` 退出码 `128`。
- **Zeron MCP（`custom_local_mcp__zeron:*`）已恢复可用**：
  - `custom_local_mcp__zeron:whoami` 成功返回 `localDeviceId: "bfbf4bcc-56ab-4202-afb8-864f86446650"`、`workspaceScope: "synced"`。
  - `custom_local_mcp__zeron:run_command`（`glow-air`）下 `HOME=/Users/glow`，`/Users/glow/.gitconfig` 可读，原生 `git var GIT_AUTHOR_IDENT` 返回 `HibernalGlow <3090253564@qq.com> 1798658641 +0800`。

## 2. 提交前验证（通过 Zeron MCP 在 `glow-air` 实跑）

- **命令**：
  ```bash
  /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline nsh/workbench/FreyaSharedStore.test.tsx nsh/workbench/SiteSwitchRuntimeLinkage.test.ts
  ```
- **退出码**：`0`
- **结果**：`10 tests: 10 passed, 0 failed (734ms)`（总耗时 `1682ms`）

## 3. 本轮分类提交清单（3 笔）

1. **`6b16a726`** — `fix(nsh-detail): replace Show wrapper with ternary in AI compare stage`
   - `nsh/packages/venire-ui/src/components/detail/ptilo_ai_compare_viewer_extra.tsx`（`1 file changed, 61 insertions(+), 67 deletions(-)`）
2. **`5e461e25`** — `test(nsh-siteswitch): verify booru archetype fallback and runtime linkage`
   - `nsh/workbench/FreyaSharedStore.test.tsx`
   - `nsh/workbench/SiteSwitchRuntimeLinkage.test.ts`（新增；合计 `2 files changed, 135 insertions(+), 2 deletions(-)`）
3. **`d49b5afc`** — `docs(nsh): archive R223 and NSH-89 handoff receipts`
   - `nsh/migration/handoffs/20261231-0318_neon-to-coordinator_nsh89-gpui-host-cache.md`
   - `nsh/migration/handoffs/20261231-r223_hel-nsh72-rossi-core.md`
   - `nsh/migration/handoffs/20261231-r223_hel-nsh73-ugoira-ai-compare.md`
   - `nsh/migration/handoffs/20261231-r223_hel-nsh76-siteswitch.md`（合计 `4 files changed, 244 insertions(+)`）

- **锁文件**：本轮工作区无新增或修改的机械性锁文件，无需独立锁文件提交。
- **推送结果**：`git push origin feat/nsh-ui-migration` 退出码 `0`（`34f7e657..d49b5afc  feat/nsh-ui-migration -> feat/nsh-ui-migration`）。未推送 `main`，未 force push。

## 4. 红线与未触碰项

- 严格排除且未触碰：`vendor/ptilo`、`vendor/rossi`、`.nsh/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`done_queue.jsonl`、`venire_swimlane`、`venire_telegram_ui`。
- 未混入提交期间新出现的并行修改（留待收口后下一波处理）：
  - `M nsh/packages/venire-ui/src/i18n/nsh_i18n.ts`
  - `M nsh/workbench/Nsh71I18nSymmetry.test.ts`
  - `?? nsh/packages/venire-ui/src/i18n/dict_recommend.ts`

## 5. 唯一标记与交接路径

- **唯一标记**：`V29-R225-HEL-GIT-COMMIT`
- **新增交接文件**：`nsh/migration/handoffs/20261231-r225-hel-git-commit.md`
