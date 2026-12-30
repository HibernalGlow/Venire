# V29-R174-HEL-GIT-DIFF-PREP 分类提交预案

- **日期**：2026-12-30（本地 2026-12-29）
- **范围**：R174 全波 14 个大任务包（63 个真实文件，覆盖全部 `pages/` 与剩余预放行组件）+ `handoffs/` 回执归档
- **模式**：只读静态预案（零 `run_command`/`grep_search`/`list_dir`/编译/提交；由宿主机 AGY 执行实检与提交）
- **身份与署名红线**：沿用本地已有 `HibernalGlow <3090253564@qq.com>`；严禁 `git add .` / `-A`、严禁改写 author/committer、零 AI/Agent/`Co-authored-by` 署名

## 前置只读检查（宿主机 AGY 执行）

1. `git config user.name && git config user.email` — 确认输出为 `HibernalGlow` / `3090253564@qq.com`，不符即停。
2. `git status --short` — 核对改动均落在 63 个预放行 UI/页面文件与 `nsh/migration/handoffs/`；确认无 `vendor/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`nsh/workbench/App.tsx` 越界改动。
3. 核对 `nsh/workbench/App.tsx` 行数维持 448 行（`<=600`），且无 `NSH-88` Telegram 业务码改动、`done_queue.jsonl` 未写入。

## 内聚分类提交顺序（6 桶，逐桶显式暂存）

| 序号 | Commit 前缀与作用域 | 显式暂存路径范围（按 `git status --short` 实测子集） | 提交说明要点 |
| :--- | :--- | :--- | :--- |
| 1 | `refactor(nsh-pages)` | `nsh/workbench/pages/`（及所属 `pages/` 实测改动文件） | 页面层动态明暗语义色、空态/加载/错误中文恢复提示、无障碍标签/状态与窄宽防裁切 |
| 2 | `refactor(nsh-chrome)` | `nsh/packages/venire-ui/src/components/chrome/` 实测改动文件 | 顶栏/底栏/外壳组件去硬编码色、补齐无障碍属性与 `flexShrink`/`minWidth` 防挤压 |
| 3 | `refactor(nsh-me)` | `nsh/packages/venire-ui/src/components/me/` 实测改动文件 | 个人页组件语义色切换、英文枚举/调试文案清理、无障碍状态与窄宽收口 |
| 4 | `refactor(nsh-expressive)` | `nsh/packages/venire-ui/src/components/expressive/` 实测改动文件 | Expressive 组件动态语义色、无障碍状态与窄宽防裁切收口 |
| 5 | `refactor(nsh-settings)` | `nsh/packages/venire-ui/src/components/settings/` 实测改动文件 | 设置页剩余预放行组件语义色、无障碍与中文提示打磨（多子域可按子功能拆桶） |
| 6 | `docs(handoffs)` | `nsh/migration/handoffs/20261230-r174_*.md` | 归档 R174 全波交接回执与本分类提交预案 |

## 执行模板（宿主机逐桶替换 `<files...>`）

```bash
git add -- <files...>
git diff --cached --name-only
git diff --cached --stat
git commit -m "<type>(<scope>): <中文简短内聚描述>"
```

- **互斥暂存**：63 个文件在 1~5 桶间按路径严格互斥；若剩余预放行组件涉及 `sidebar/` 或 `energy/`，按同类目录单独成桶或随对应内聚域提交前复核。
- **粒度复核**：若 `pages/` 或 `settings/` 单桶含彼此独立子功能，提交前继续拆分子桶，避免巨型混杂提交。
- **越界熔断**：若发现 `vendor/` gitlink 变化、共享热点误改或 TS 类型违规（函数式 `style`/`accessibility*`、`numberOfLines`、`accessibilityRole`、未定义 token），立即剥离并停下交总控处理。

## 约束核对

- **基线引用**：已 `view_file` 核读 `nsh/migration/handoffs/20261230-r173_hel-git-diff-prep.md`。
- **红线遵守**：零 `vendor/`、零 `git add .`、零共享热点（`nsh/theme.json` / `nsh/packages/venire-ui/src/index.ts` / `nsh/migration/ledger/`）、零 `App.tsx` 改动（448行 <=600）、零 `NSH-88` Telegram 业务码改动、零 `done_queue.jsonl` 写入。
- **工具遵守**：仅调用 `connect_folders` / `view_file` / `write_to_file`，未调用 `run_command` / `grep_search` / `list_dir`；未编造未实测的 63 文件逐名清单，具体路径以宿主机 `git status --short` 为准。
- **署名遵守**：全方案与建议提交信息零 AI / Agent / `Co-authored-by` 署名。
