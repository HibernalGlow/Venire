# V29-R240T-HEL-GIT-COMMIT 分类提交交接记录

- 任务标记：`[V29-R240T-HEL-GIT-COMMIT]`
- 分支：`feat/nsh-ui-migration`
- 仓库：`/Users/glow/Base/Code/Freya/Venire`
- 提交身份：`HibernalGlow <3090253564@qq.com>`（未添加任何 Agent/AI 署名）
- 磁盘状态（`/`）：`25Gi` 可用（`460Gi` 总量，`35%` 已用）
- 校验工具：Zeron CLI 在线（`Engine: running`, `IPC: listening on 127.0.0.1:27654`），但 `zeron tool call run_command` 返回 `HTTP 403: bearer token belongs to a different agent process`；本轮 Git 操作经 `client:run_command` 直接完成，每批提交前均核对 `git diff --cached --stat`。

## 提交清单（8 个最小内聚提交）

| 提交哈希 | 分类 | 变更规模 | 提交信息 |
| --- | --- | --- | --- |
| `daf74ae9` | `venire_state_core` | 2 files (+969) | `feat(venire_state_core): 新增 skwir_open 目标分类模块` |
| `2b0f7bba` | `venire_state_core` / `venire_bubbles_core` | 58 files (+2080 / -1282) | `refactor(venire_state_core): 拆分 Crux 子应用组合与按域版本增量并接入 schema feature` |
| `199294c3` | `state-contracts` / `venire-state-nshm` | 26 files (+3666 / -1397) | `feat(state-contracts): 新增 Rust 状态契约生成器与 NSHM 按域增量桥接` |
| `0a76c79e` | `reactions` | 13 files (+717 / -387) | `feat(reactions): 升级评价轮盘与评分柱并同步 Crux/NSHM 桥接及测试` |
| `b3e20f97` | `detail` / `translation` | 15 files (+160 / -27) | `feat(detail): 完善详情身份操作卡、词典版本失效、翻译桥接与快速审阅适配` |
| `1d693a2d` | `venire-ui` | 5 files (+272 / -296) | `refactor(venire-ui): 对话框、设置测试与 X 操作按钮复用 nsh-m3 并更新原语展示页` |
| `70d2868a` | `nsh-migration` | 27 files (+43 / -7, bin) | `test(nsh-migration): 归档 R240C/R240G/R240M/R216 对照截图与 shim` |
| `3302c426` | `docs` / `backlog` | 6 files (+291 / -10) | `docs(nsh): 更新 NSH-121/124 任务记录并归档四份交接文件` |

## 严格未触碰 / 未提交项

- 子模块（按要求不动 `vendor/` 未授权改动）：`vendor/ptilo`、`vendor/rossi`
- 本地临时/环境文件（未盲目 `git add .`）：`.workbuddy/`、`.zeron-message-forks-4083173a7066.md`、`venire-rust-target-mode`
- 并行任务期间新出现的 9 处改动（保留原状供对应任务自行提交）：
  - `.agents/skills/venire-dev/SKILL.md`
  - `.agents/skills/venire-dev/references/architecture-and-modules.md`
  - `AGENTS.md`
  - `docs/adr/0028-crux-framework-agnostic-rust-state-core.md`
  - `nsh/workbench/ext/venire-breeze-ffi/src/updates.rs`
  - `nsh/workbench/pages/rossi/RossiPluginsPage.tsx`
  - `nsh/workbench/pages/rossi/RossiUpdatesPage.tsx`
  - `nsh/workbench/src/PtiloReaderHost.tsx`
  - `nsh/workbench/src/rossiCruxBridge.test.ts`

## 说明

本任务为纯 Git 分类提交整理，未改动业务代码或 UI 组件，故未重新触发 `nsh test` 与截图采样；未触碰 Telegram 或远程浏览器/Quill 会话。
