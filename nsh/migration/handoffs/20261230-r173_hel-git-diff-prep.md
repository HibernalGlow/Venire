# V29-R173-HEL-GIT-DIFF-PREP 分类提交预案

- **日期**：2026-12-30（本地 2026-12-29）
- **范围**：R173 全波 14 个大任务包（含 3 文件 TS 修复 + 62 个预放行 UI 文件）+ `handoffs/` 回执归档
- **模式**：只读静态预案（零 `run_command`/`grep_search`/`list_dir`/编译/提交；由宿主机 AGY 执行实检与提交）
- **身份与署名红线**：沿用本地已有 `HibernalGlow <3090253564@qq.com>`；严禁 `git add .` / `-A`、严禁改写 author/committer、严禁任何 AI/Agent/`Co-authored-by` 署名

## 前置只读检查（宿主机 AGY 执行）

1. `git config user.name && git config user.email` — 确认输出为 `HibernalGlow` / `3090253564@qq.com`，不符即停。
2. `git status --short` — 核对改动均落在 3 个 TS 修复文件、62 个预放行 UI 文件与 `nsh/migration/handoffs/`；确认无 `vendor/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`nsh/workbench/App.tsx` 越界改动。
3. 核对 `nsh/workbench/App.tsx` 行数维持 448 行（`<=600`），且无 `NSH-88` Telegram 业务码改动、`done_queue.jsonl` 未写入。

## 内聚分类提交顺序（6 桶，逐桶显式暂存）

| 序号 | Commit 前缀与作用域 | 显式暂存路径范围（按 `git status --short` 实测子集） | 提交说明要点 |
| :--- | :--- | :--- | :--- |
| 1 | `fix(nsh-ui)` | R173 的 3 个 TS 类型/编译修复文件（互斥暂存） | 修复 NSH TSX/TS 类型错误（禁函数式 `style`/`accessibility*`、`numberOfLines`、`accessibilityRole` 与未定义 token） |
| 2 | `refactor(nsh-settings)` | `nsh/packages/venire-ui/src/components/settings/` 实测改动文件 | 消除硬编码色、接入动态明暗语义色、补齐无障碍标签/状态与窄宽 `flexShrink`（若含独立子域按子功能再拆） |
| 3 | `refactor(nsh-downloads)` | `nsh/packages/venire-ui/src/components/downloads/` 实测改动文件 | 下载页动态语义色、中文空态/加载/错误文案、无障碍属性与窄宽防裁切 |
| 4 | `refactor(nsh-detail)` | `nsh/packages/venire-ui/src/components/detail/` 实测改动文件 | 详情/画师子模块动态语义色、枚举中文化、无障碍与防挤压收口 |
| 5 | `refactor(nsh-expressive)` | `nsh/packages/venire-ui/src/components/expressive/` 实测改动文件 | Expressive 组件动态语义色、无障碍状态与窄宽防裁切收口 |
| 6 | `docs(handoffs)` | `nsh/migration/handoffs/20261230-r173_*.md` | 归档 R173 波次交接回执与本分类提交预案 |

## 执行模板（宿主机逐桶替换 `<files...>`）

```bash
git add -- <files...>
git diff --cached --name-only
git diff --cached --stat
git commit -m "<type>(<scope>): <中文简短内聚描述>"
```

- **先修后改**：第 1 桶 `fix(nsh-ui)` 优先提交，确保 3 个 TS 修复独立成笔；若某修复文件同时属于后续目录桶，须在暂存前拆分或单列核对，避免跨桶重复。
- **粒度复核**：按 `.agents/skills/venire-dev/references/git-and-submodules.md`，若 `settings/` 等单桶含多个彼此独立子域/行为（如 sync、dict、其他设置）或其它子目录出现改动，提交前继续拆分子桶。
- **越界熔断**：若发现 `vendor/` gitlink 变化、共享热点误改或未预期文件，立即剥离并停下交给用户/总控处理，不混入本波任何桶。

## 约束核对

- **基线引用**：已 `view_file` 核读 `nsh/migration/handoffs/20261230-r172_hel-git-diff-prep.md`、`AGENTS.md` 与 `.agents/skills/venire-dev/references/git-and-submodules.md`。
- **红线遵守**：零 `vendor/`、零 `git add .`、零共享热点（`nsh/theme.json` / `nsh/packages/venire-ui/src/index.ts` / `nsh/migration/ledger/`）、零 `App.tsx` 改动（448行 <=600）、零 `NSH-88` Telegram 业务码改动、零 `done_queue.jsonl` 写入。
- **工具遵守**：未调用 `run_command` / `grep_search` / `list_dir`；未编造未实测的 3+62 文件逐名清单，具体路径以宿主机 `git status --short` 为准。
- **署名遵守**：全方案与建议提交信息零 AI / Agent / `Co-authored-by` 字样。
