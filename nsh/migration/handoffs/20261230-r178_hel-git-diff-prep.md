# V29-R178-HEL-GIT-DIFF-PREP 分类提交预案

- **日期**：2026-12-30（本地 2026-12-29）
- **范围**：R178 全波 14 个拆分包（第四波收官瘦身·目标主文件 `<=460` 行，全仓 `nsh/` 所有文件压至 `<600` 行）+ `nsh/migration/handoffs/` 回执归档
- **模式**：只读静态预案（零 `run_command`/`grep_search`/`list_dir`/编译/测试/提交；由宿主机 AGY 实检与执行提交）
- **身份与署名**：沿用本地已有 `HibernalGlow`；严禁 `git add .` / `-A`、零 AI/Agent/`Co-Authored-By` 署名

## 前置只读检查（宿主机 AGY 执行）

1. `git config user.name && git config user.email` — 确认输出身份为已有 `HibernalGlow`，不符即停。
2. `git status --short` — 核对改动均落在 R178 拆分范围及 `nsh/migration/handoffs/`；确认无 `vendor/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`nsh/workbench/App.tsx` 越界改动。
3. 核对 `nsh/workbench/App.tsx` 维持 448 行（`<=600`）、单文件硬上限 `<=1000` 行（本波目标主文件 `<=460` 行，全仓 `nsh/` 所有文件 `<600` 行），无 `NSH-88` Telegram 业务码改动、`done_queue.jsonl` 未写入。
4. 复核拆分包：原文件保留完整 `export { ... } from "./..."` 再导出；TSX 无箭头函数 `style`/`accessibilityLabel`/`accessibilityState`、无 `numberOfLines`/`accessibilityRole`、无 `errorContainer`/`outline` 等未定义 token。

## 内聚分类提交顺序（6 桶，逐桶显式暂存）

| 序号 | Commit 前缀与作用域 | 显式暂存路径范围（按 `git status --short` 实测子集） | 提交说明要点 |
| :--- | :--- | :--- | :--- |
| 1 | `refactor(nsh-split-pages)` | `nsh/` 下页面级组件实测拆分文件 | 页面模块拆分为内聚子文件并保留完整再导出，压至 `<600` 行 |
| 2 | `refactor(nsh-split-downloads)` | `nsh/packages/venire-ui/src/components/downloads/` | 下载组件拆分为内聚子模块并保留既有 `export` 与类型签名 |
| 3 | `refactor(nsh-split-settings)` | `nsh/packages/venire-ui/src/components/settings/` | 设置组件拆分为内聚子模块并保留既有 `export` 与类型签名 |
| 4 | `refactor(nsh-split-detail)` | `nsh/packages/venire-ui/src/components/detail/` | 详情组件拆分为内聚子模块并保留完整再导出 |
| 5 | `refactor(nsh-split-workbench)` | `nsh/workbench/` 下实测拆分文件（不含 `App.tsx`） | Workbench 模块拆分为内聚子文件并保持既有公开接口不变 |
| 6 | `docs(handoffs)` | `nsh/migration/handoffs/20261230-r178_*.md` | 归档 R178 第四波全波 14 个拆分包回执与本分类提交预案 |

## 执行模板（宿主机逐桶替换 `<files...>`）

```bash
git add -- <files...>
git diff --cached --name-only
git diff --cached --stat
git commit -m "<type>(<scope>): <中文简短内聚描述>"
```

- **互斥暂存**：1~5 桶按路径严格互斥；若单桶含多个独立子包，提交前继续拆分子桶，避免混杂提交。
- **越界熔断**：若发现 `vendor/` gitlink 变化、共享热点误改、目标主文件 `>460` / 任一 `nsh/` 文件 `>=600` / 单文件 `>1000` 行、再导出缺失或 TSX 类型/token 违规，立即剥离并停下交总控处理。

## 约束核对

- **基线引用**：已 `view_file` 核读 `nsh/migration/handoffs/20261230-r177_hel-git-diff-prep.md`。
- **红线遵守**：零 `git add .`、零 `vendor/`、零共享热点（`nsh/theme.json` / `nsh/packages/venire-ui/src/index.ts` / `nsh/migration/ledger/`）、零 `App.tsx` 改动（448 行 `<=600`）、零 `NSH-88` Telegram 业务码改动、零 `done_queue.jsonl` 写入。
- **工具与署名**：仅使用 `connect_folders` / `view_file` / `write_to_file`（零 `run_command` / `grep_search` / `list_dir`）；未编造未实测逐文件清单，具体路径以宿主机 `git status --short` 为准；零 AI / Agent / `Co-Authored-By` 署名。
