# V29-R176-HEL-GIT-DIFF-PREP 分类提交预案

- **日期**：2026-12-30（本地 2026-12-29）
- **范围**：R176 全波 14 个超大文件拆分包（第二波架构瘦身·目标主文件 `<=600` 行）+ `nsh/migration/handoffs/` 回执归档
- **模式**：只读静态预案（零 `run_command`/`grep_search`/`list_dir`/编译/测试/提交；由宿主机 AGY 实检与执行提交）
- **身份与署名**：沿用本地已有 `HibernalGlow <3090253564@qq.com>`；严禁 `git add .` / `-A`、零 AI/Agent/`Co-Authored-By` 署名

## 前置只读检查（宿主机 AGY 执行）

1. `git config user.name && git config user.email` — 确认输出为 `HibernalGlow` / `3090253564@qq.com`，不符即停。
2. `git status --short` — 核对改动均落在 R176 拆分范围及 `nsh/migration/handoffs/`；确认无 `vendor/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`nsh/workbench/App.tsx` 越界改动。
3. 核对 `nsh/workbench/App.tsx` 维持 448 行（`<=600`）、自有源码均 `<=1000` 行（本波拆分主文件目标 `<=600` 行），无 `NSH-88` Telegram 业务码改动、`done_queue.jsonl` 未写入。
4. 复核拆分包：原文件保留完整 `export { ... } from "./..."` 再导出；TSX 无箭头函数 `style`/`accessibilityLabel`/`accessibilityState`、无 `numberOfLines`/`accessibilityRole`、无 `errorContainer`/`outline` 等未定义 token。

## 内聚分类提交顺序（8 桶，逐桶显式暂存）

| 序号 | Commit 前缀与作用域 | 显式暂存路径范围（按 `git status --short` 实测子集） | 提交说明要点 |
| :--- | :--- | :--- | :--- |
| 1 | `refactor(nsh-split-tests)` | `nsh/` 下测试目录与 `*.test.*` / `*.spec.*` 实测拆分文件 | 测试超大文件拆分为内聚子模块并保持既有断言与覆盖不变 |
| 2 | `refactor(nsh-split-pages)` | `nsh/workbench/pages/` 实测拆分文件 | 页面层超大文件拆分为内聚子模块并保留完整再导出 |
| 3 | `refactor(nsh-split-search)` | `nsh/packages/venire-ui/src/components/search/` 或搜索组件实测路径 | 搜索组件超大文件拆分为内聚子模块并保留既有 `export` |
| 4 | `refactor(nsh-split-downloads)` | `nsh/packages/venire-ui/src/components/downloads/` | 下载组件超大文件拆分并保留既有 `export` 与类型签名 |
| 5 | `refactor(nsh-split-detail)` | `nsh/packages/venire-ui/src/components/detail/` | 详情组件超大文件拆分为内聚子模块并保留完整再导出 |
| 6 | `refactor(nsh-split-settings)` | `nsh/packages/venire-ui/src/components/settings/` | 设置组件超大文件拆分并保留既有 `export` 与类型签名 |
| 7 | `refactor(nsh-split-expressive)` | `nsh/packages/venire-ui/src/components/expressive/` | Expressive 组件超大文件拆分并保留既有 `export` 与类型签名 |
| 8 | `docs(handoffs)` | `nsh/migration/handoffs/20261230-r176_*.md` | 归档 R176 全波 14 个拆分包回执与本分类提交预案 |

## 执行模板（宿主机逐桶替换 `<files...>`）

```bash
git add -- <files...>
git diff --cached --name-only
git diff --cached --stat
git commit -m "<type>(<scope>): <中文简短内聚描述>"
```

- **互斥暂存**：1~7 桶按路径严格互斥；若单桶含多个独立子包，提交前继续拆分子桶，避免混杂提交。
- **越界熔断**：若发现 `vendor/` gitlink 变化、共享热点误改、主文件 `>600` 或单文件 `>1000` 行、再导出缺失或 TSX 类型/token 违规，立即剥离并停下交总控处理。

## 约束核对

- **基线引用**：已 `view_file` 核读 `nsh/migration/handoffs/20261230-r175_hel-git-diff-prep.md`。
- **红线遵守**：零 `git add .`、零 `vendor/`、零共享热点（`nsh/theme.json` / `nsh/packages/venire-ui/src/index.ts` / `nsh/migration/ledger/`）、零 `App.tsx` 改动（448行 `<=600`）、零 `NSH-88` Telegram 业务码改动、零 `done_queue.jsonl` 写入。
- **工具与署名**：仅使用 `connect_folders` / `view_file` / `write_to_file`（零 `run_command` / `grep_search` / `list_dir`）；未编造未实测逐文件清单，具体路径以宿主机 `git status --short` 为准；零 AI / Agent / `Co-Authored-By` 署名。
