# NSH Migration Handoffs（跨组文件信箱）

用于多个独立对话（Gemini App / Codex / Gemini CLI / Claude）在 **Venire NSH 迁移**中实现零冲突、可审计的间接通信。

## 目录分工（与仓库真源边界）

| 路径 | 职责 | 写入权限 |
| :--- | :--- | :--- |
| `backlog/docs/specs/`（`doc-1`..`doc-13`）、`venire.DESIGN`、`docs/adr/` | 规范与设计真源（原 `openspec/` 已完整迁移至 `backlog/` 并移除根目录；历史归档在 `backlog/archive/openspec-{changes,meta}/`；`venire.DESIGN` 暂保留） | 总控 / 专项变更 |
| `backlog/` | `Backlog.md` 任务卡、分组里程碑、前置依赖与验收清单 | 各组更新自己认领的 `NSH-*.md` |
| `nsh/migration/handoffs/` | 跨组交接、阻塞提问、共享契约变更单（**只追加新文件**） | 所有分组均可新建；归档时移入 `archive/` |
| `nsh/migration/ledger/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts` | 共享热点文件 | **仅由总控（`coordinator`）统一合入**，其他组通过 handoff 提变更单 |

## 命名与防冲突铁律

1. **一消息一文件（Append-Only）**：永远不要覆盖或编辑其他分组写的 handoff 文件。
2. **文件命名格式**：
   `YYYYMMDD-HHMM_<from>-to-<to>_<slug>.md`
   例如：`20261227-1430_group-a-to-coordinator_sidebar-parity-ready.md`
3. **常见分组标识**：
   - `coordinator`（总控 / 合并 / 账本更新）
   - `group-a`（`VenireSidebar`）
   - `group-b`（`SidebarWorkspaceBubbles`）
   - `group-c`（`PtiloTopBar` + Energy）
   - `group-d`（`PtiloFeedCards`）
   - `group-f`（`PtiloImageDetailPage`）
   - `group-g`（`PtiloSearchWorkspace`）
   - `group-ranking`（Local Ranking）
   - `group-tag-article`（Tag & Article Cards）
   - `group-shell`（页面组装 & Rust/JVM 绑定）
4. **处理完毕后归档**：接收方或总控确认解决后，将原文件移至 `nsh/migration/handoffs/archive/`，并在新 handoff 或对应 `backlog/` 任务卡中记录结果。

## Gemini App 多组调度短指令（直接复制）

### 1. 分组对话开场 / 认领任务
```text
你现在担任 Venire NSH 迁移的 <group-id> 负责人。
请先读取：
1. backlog/tasks/<NSH-X>.md
2. nsh/migration/handoffs/ 中发给 <group-id> 或 all 的最新未归档文件
3. 遵循 flutter-to-nsh-migration 规范与 OpenSpec/DESIGN 约束执行。

铁律：
- 只修改你负责的组件目录和你认领的任务卡；
- 如需改动 nsh/theme.json、packages/venire-ui/src/index.ts 或 ledger，不要直接覆盖，请在 nsh/migration/handoffs/ 按 TEMPLATE.md 新建一条给 coordinator 的变更单；
- 完成后更新任务卡状态与实测数据，并在 nsh/migration/handoffs/ 新建一条发给 coordinator 的交接文件（不要 git commit）。
```

### 2. 总控对话同步 / 合入
```text
你现在担任 Venire NSH 迁移的 coordinator。
请检查 backlog/tasks/ 状态以及 nsh/migration/handoffs/ 中所有未归档的 handoff 文件：
1. 汇总各组最新进度、阻塞点和待我决策的问题；
2. 统一处理共享热点文件（nsh/theme.json、venire-ui/src/index.ts、ledger）的变更单；
3. 将已处理的 handoff 移入 archive/，并给出下一步应派发给各组的简短指令。
```
