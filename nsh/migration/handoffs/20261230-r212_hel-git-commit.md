# R212-HEL-GIT-COMMIT 回执

- **任务**: 【V29-R212-HEL-GIT-COMMIT】分类提交 Git（R211B 已完工回执与源码）
- **分支**: `feat/nsh-ui-migration`
- **日期**: 2026-12-30
- **提交身份**: `HibernalGlow <3090253564@qq.com>`（通过 `git -c user.name=HibernalGlow -c user.email=3090253564@qq.com commit` 单次指定，未修改本地 git config；无任何 Agent/AI/Co-Authored-By 署名）
- **远端推送**: 未推送远端
- **Zeron CLI 状态**: `/Users/glow/.local/zeron-cli/zeron status` → `exit_code=0`（`Mode: synced`，`Engine: running (pid 695)`，`IPC: not listening on 127.0.0.1:27654`）

## 已完成提交清单（7 笔）

| # | Hash | 主题 | 纳入文件数 | Diff 统计 |
|---:|---|---|---:|---|
| 1 | `7fbc4360` | `refactor(nsh-detail): clear legacy Each and Pressable APIs in detail components` | 15 | 209 insertions(+), 228 deletions(-) |
| 2 | `f9694067` | `refactor(nsh-downloads): clear legacy Each, If, and Pressable APIs in downloads adapters` | 5 | 204 insertions(+), 217 deletions(-) |
| 3 | `d0de3513` | `refactor(nsh-search): clear legacy Each and errorContainer APIs in search workspace` | 15 | 95 insertions(+), 291 deletions(-) |
| 4 | `8218ab51` | `refactor(nsh-discover): replace bare container color tokens with theme().colors` | 2 | 4 insertions(+), 4 deletions(-) |
| 5 | `7cba5747` | `test(nsh-screenshots): add container and error palette tokens to discover shell shim` | 1 | 12 insertions(+) |
| 6 | `db24107b` | `feat(nsh-skwir): forward theme palette overrides and locale to embedded GPUI host` | 4 | 277 insertions(+), 31 deletions(-) |
| 7 | `4fa3fdff` | `docs(nsh): archive R211B API cleanup and discover warnings receipts` | 4 | 255 insertions(+) |

合计：46 个文件（42 个源码/测试文件 + 4 份 R211B 回执），全部通过明确路径 `git add <paths>` 暂存，未使用 `git add .`。

注：执行过程中第 4 笔一度遇到并行进程引起的瞬时 `.git/index.lock`，确认锁已释放且出现并行新增的 `20261230-r211_hel-discover-warnings.md` 后，已完成剩余第 4–7 笔提交。

## 跳过的违禁项与边界检查

- `vendor/ptilo`（`git status`: `? vendor/ptilo`）— 命中 `vendor/` 禁区，已跳过未暂存。
- `vendor/rossi`（`git status`: `? vendor/rossi`）— 命中 `vendor/` 禁区，已跳过未暂存。
- 其余禁触路径（`.nsh/`、`venire_swimlane`、`venire_telegram_ui`、`done_queue.jsonl`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`）均未出现在改动中，也未触碰。

## 本回执归档前工作区状态

```text
 ? vendor/ptilo
 ? vendor/rossi
```

## 说明与未验证项

- 本任务为纯 Git 分类提交与回执归档，未执行 `cargo`、未重跑截图对比；R211B 各分片的运行时回归与四联图验证仍按各分片回执维持 `PENDING` / 未标 `VERIFIED`。
