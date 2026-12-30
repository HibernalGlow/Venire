# V29-R161-HEL-UI-DL-VIEW 回执

- **目标文件**：`nsh/packages/venire-ui/src/components/downloads/ptilo_downloads_view.tsx`
- **状态**：已完成代码打磨，保持原有 props / export 契约不变，未新增未核实导入。

## 改动摘要
1. **无障碍标签与状态补齐**：为顶部返回、打开目录、分组切换、全部重试、路径模板、刷新、状态 Tab、站点筛选、进行中子筛选、空态「查看历史记录」按钮、任务行、历史行及操作菜单按钮全部补齐中文 `accessibilityLabel`；为筛选/开关/禁用态按钮补齐 `accessibilityState`（`selected` / `expanded` / `disabled`）。
2. **语义色优化**：`Tree__PtiloDownloadsViewState__buildFeed_statusAction` 由单一 `secondaryContainer` 改为按任务状态使用 M3 语义色（失败/已取消→`errorContainer`、已完成→`primaryContainer`、已暂停→`surfaceContainerHigh`、排队中→`tertiaryContainer`、下载中→`secondaryContainer`）。
3. **英文枚举与空态修复**：
   - `taskStatusLabel` 新增 `cancelled` 显式映射至 `labels.cancelled`（「已取消」），避免与「失败」混淆。
   - 任务副标题来源兜底增加 `"未知来源"`。
   - 历史记录 Tab 新增无数据时的空态卡片（`暂无历史下载记录。`）。

## 约束核对
- 未调用 `run_command` / `grep_search` / `list_dir`
- 未修改 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl`
- 后续构建/类型检查/提交交由宿主机 AGY 兜底。
