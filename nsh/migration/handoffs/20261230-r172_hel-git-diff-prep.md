# V29-R172-HEL-GIT-DIFF-PREP 分类提交预案

- **日期**：2026-12-30（本地 2026-12-29）
- **范围**：R172 全波 14 个大任务包（68 个预放行 UI 文件）+ `handoffs/` 回执归档
- **模式**：只读静态预案（零 `run_command`/`grep_search`/`list_dir`/编译/提交；由宿主机 AGY 执行实检与提交）
- **身份与署名红线**：沿用本地已有 `HibernalGlow <3090253564@qq.com>`；严禁 `git add .` / `-A`、严禁改写 author/committer、严禁任何 AI/Agent/`Co-authored-by` 署名

## 前置只读检查（宿主机 AGY 执行）

1. `git config user.name && git config user.email` — 确认输出为 `HibernalGlow` / `3090253564@qq.com`，不符即停。
2. `git status --short` — 核对改动均落在 68 个预放行 UI 文件与 `nsh/migration/handoffs/`；确认无 `vendor/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`App.tsx` 越界改动。
3. 核对 `nsh/workbench/App.tsx` 行数维持 448 行（`<=600`），且无 `NSH-88` Telegram 业务码改动、`done_queue.jsonl` 未写入。

## 内聚分类提交顺序（9 桶，逐桶显式暂存）

| 序号 | Commit 前缀与作用域 | 显式暂存路径范围（按 `git status --short` 实测子集） | 提交说明要点 |
| :--- | :--- | :--- | :--- |
| 1 | `refactor(nsh-settings-sync)` | `nsh/packages/venire-ui/src/components/settings/` 同步子域文件 | 消除硬编码色、补齐无障碍标签/状态与窄宽防裁切 |
| 2 | `refactor(nsh-settings-dict)` | `nsh/packages/venire-ui/src/components/settings/` 词典子域文件 | 接入动态语义色、统一中文空态/加载/错误文案 |
| 3 | `refactor(nsh-settings)` | `nsh/packages/venire-ui/src/components/settings/` 其余设置文件 | 对齐动态明暗主题、无障碍属性与窄宽 `flexShrink` |
| 4 | `refactor(nsh-sidebar)` | `nsh/packages/venire-ui/src/components/sidebar/` | 侧栏语义色、枚举中文化、无障碍与防裁切收敛 |
| 5 | `refactor(nsh-downloads)` | `nsh/packages/venire-ui/src/components/downloads/` | 下载页动态语义色、空态/错误中文文案与无障碍补齐 |
| 6 | `refactor(nsh-me)` | `nsh/packages/venire-ui/src/components/me/` | 个人页语义色、交互态 `accessibilityState` 与布局防挤压 |
| 7 | `refactor(nsh-expressive)` | `nsh/packages/venire-ui/src/components/expressive/` | Expressive 组件动态语义色与无障碍/窄宽收口 |
| 8 | `refactor(nsh-detail)` | `nsh/packages/venire-ui/src/components/detail/`（含 R171 已审 4 文件：`ptilo_artist_creator_host.tsx`、`ptilo_artist_manga_series_section.tsx`、`ptilo_artist_mix_source_bar.tsx`、`ptilo_artist_novel_series_section.tsx`） | 详情与画师工作台动态语义色、空态中文文案、无障碍与防裁切 |
| 9 | `docs(handoffs)` | `nsh/migration/handoffs/20261230-r171_*.md`、`nsh/migration/handoffs/20261230-r172_*.md` | 归档 R171/R172 波次交接回执与本分类提交预案 |

## 执行模板（宿主机逐桶替换 `<files...>`）

```bash
git add -- <files...>
git diff --cached --stat
git commit -m "<type>(<scope>): <中文简短内聚描述>"
```

- 建议每桶提交前复核 `git diff --cached --name-only`，若单桶内包含彼此独立子功能或跨子域改动，按 `.agents/skills/venire-dev/references/git-and-submodules.md` 继续拆分，避免大杂烩提交。
- 涉及 `settings/` 三桶（`sync` / `dict` / `settings`）须按文件职责互斥划分，同一文件不得重复暂存；先完成 `sync` 与 `dict`，再收敛其余 `settings`。
- 若宿主机检查发现 `vendor/` 指针变化或共享热点误改，立即单独剥离（不混入本波任何桶），交由用户/总控处理。

## 约束核对

- **基线引用**：已 `view_file` 核读 `nsh/migration/handoffs/20261230-r171_hel-det-art-a.md` 与 `AGENTS.md`、`.agents/skills/venire-dev/references/git-and-submodules.md`。
- **红线遵守**：零 `vendor/`、零 `git add .`、零共享热点（`theme.json` / `venire-ui/src/index.ts` / `ledger/`）、零 `App.tsx` 改动（448行 <=600）、零 `NSH-88` Telegram 业务码改动、零 `done_queue.jsonl` 写入。
- **工具遵守**：未调用 `run_command` / `grep_search` / `list_dir`；未编造未实测的 68 文件逐名清单，具体文件名以宿主机 `git status --short` 为准。
- **署名遵守**：全方案与建议提交信息零 AI / Agent / `Co-authored-by` 字样。
