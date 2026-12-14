## ADDED Requirements

### Requirement: Flutter 收藏本地标签编辑与 Agent 两阶段安全整理界面
系统 SHALL 在 `vendor/ptilo/flutter` 为作品详情及收藏库提供统一收藏检视、本地组织标签（`bookmark_local_tags`）维护及 Agent `Plan (Dry-Run) -> Diff Preview -> Confirm -> Apply -> Rollback` 交互界面；界面 SHALL 复用 `venire_design_system` 弹窗与控件并适配 Material 3 Expressive 与 EnergyUI 双主题。

#### Scenario: Dry-Run 预览展示变更差异并在守卫阻断时禁止执行
- **WHEN** 用户提交整理参数生成计划，其中包含在 `strict_raw` 模式下无法唯一映射的中文标签或歧义词
- **THEN** 界面 SHALL 高亮展示 `UNRESOLVED` / `AMBIGUOUS` 阻断提示并保持确认执行按钮处于禁用状态，直至移除或消歧阻断项

#### Scenario: 显式确认执行计划并支持审计历史一键回滚
- **WHEN** 用户查看合法计划的标签 Diff 预览后点击确认执行，并在审计历史页对已执行记录发起回滚
- **THEN** 系统 SHALL 携带 `confirmedByUser = true` 与计划哈希/幂等键完成 `agent_ops.bookmarks.apply`，展示逐项执行状态，并可通过 `agent_ops.rollback` 恢复到操作前状态
