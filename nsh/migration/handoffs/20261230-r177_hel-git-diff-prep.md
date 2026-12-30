# V29-R177-HEL-GIT-DIFF-PREP 分类提交预案

- **日期**：2026-12-30（本地 2026-12-29）
- **范围**：R177 全波 14 个拆分包（第三波架构瘦身·目标主文件 `<=500` 行，全仓压至 `<600` 行）+ `nsh/migration/handoffs/` 回执归档
- **模式**：只读静态预案（零 `run_command`/`grep_search`/`list_dir`/编译/测试/提交；由宿主机 AGY 实检与执行提交）
- **身份与署名**：沿用本地已有 `HibernalGlow <3090253564@qq.com>`；严禁 `git add .` / `-A`、零 AI/Agent/`Co-Authored-By` 署名

## 前置只读检查（宿主机 AGY 执行）

1. `git config user.name && git config user.email` — 确认输出为 `HibernalGlow` / `3090253564@qq.com`，不符即停。
2. `git status --short` — 核对改动均落在 R177 拆分范围及 `nsh/migration/handoffs/`；确认无 `vendor/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`nsh/workbench/App.tsx` 越界改动。
3. 核对 `nsh/workbench/App.tsx` 维持 448 行（`<=600`）、单文件硬上限 `<=1000` 行（本波目标主文件 `<=500` 行），无 `NSH-88` Telegram 业务码改动、`done_queue.jsonl` 未写入。
4. 复核拆分包：原文件保留完整 `export { ... } from "./..."` 再导出；TSX 无箭头函数 `style`/`accessibilityLabel`/`accessibilityState`、无 `numberOfLines`/`accessibilityRole`、无 `errorContainer`/`outline` 等未定义 token。

## 内聚分类提交顺序（9 桶，逐桶显式暂存）

| 序号 | Commit 前缀与作用域 | 显式暂存路径范围（按 `git status --short` 实测子集） | 提交说明要点 |
| :--- | :--- | :--- | :--- |
| 1 | `refactor(nsh-split-tests)` | `nsh/` 下测试目录与 `*.test.*` / `*.spec.*` 实测拆分文件 | 测试文件拆分为内聚子模块并保持既有断言与覆盖不变 |
| 2 | `refactor(nsh-split-showcases)` | `nsh/` 下 showcase 演示/样例目录实测拆分文件 | Showcase 模块拆分为内聚子文件并保留完整再导出 |
| 3 | `refactor(nsh-split-settings)` | `nsh/packages/venire-ui/src/components/settings/` | 设置组件拆分并保留既有 `export` 与类型签名 |
| 4 | `refactor(nsh-split-detail)` | `nsh/packages/venire-ui/src/components/detail/` | 详情组件拆分为内聚子模块并保留完整再导出 |
| 5 | `refactor(nsh-split-chrome)` | `nsh/packages/venire-ui/src/components/chrome/` | Chrome 组件拆分并保留既有 `export` 与类型签名 |
| 6 | `refactor(nsh-split-downloads)` | `nsh/packages/venire-ui/src/components/downloads/` | 下载组件拆分并保留既有 `export` 与类型签名 |
| 7 | `refactor(nsh-split-me)` | `nsh/packages/venire-ui/src/components/me/` | 个人页组件拆分并保留既有 `export` 与类型签名 |
| 8 | `refactor(nsh-split-backend)` | `nsh/workbench/ext/` 及 `core/` 下实测拆分后端模块 | 后端模块拆分为内聚子文件并保持既有公开接口不变 |
| 9 | `docs(handoffs)` | `nsh/migration/handoffs/20261230-r177_*.md` | 归档 R177 全波 14 个拆分包回执与本分类提交预案 |

## 执行模板（宿主机逐桶替换 `<files...>`）

```bash
git add -- <files...>
git diff --cached --name-only
git diff --cached --stat
git commit -m "<type>(<scope>): <中文简短内聚描述>"
```

- **互斥暂存**：1~8 桶按路径严格互斥；若单桶含多个独立子包，提交前继续拆分子桶，避免混杂提交。
- **越界熔断**：若发现 `vendor/` gitlink 变化、共享热点误改、目标主文件 `>500` 或单文件 `>1000` 行、再导出缺失或 TSX 类型/token 违规，立即剥离并停下交总控处理。

## 约束核对

- **基线引用**：已 `view_file` 核读 `nsh/migration/handoffs/20261230-r176_hel-git-diff-prep.md`。
- **红线遵守**：零 `git add .`、零 `vendor/`、零共享热点（`nsh/theme.json` / `nsh/packages/venire-ui/src/index.ts` / `nsh/migration/ledger/`）、零 `App.tsx` 改动（448行 `<=600`）、零 `NSH-88` Telegram 业务码改动、零 `done_queue.jsonl` 写入。
- **工具与署名**：仅使用 `connect_folders` / `view_file` / `write_to_file`（零 `run_command` / `grep_search` / `list_dir`）；未编造未实测逐文件清单，具体路径以宿主机 `git status --short` 为准；零 AI / Agent / `Co-Authored-By` 署名。
