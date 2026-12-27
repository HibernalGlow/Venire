# 工作区撤销

## Why
快速回顾的“上一批”只能切换内容。误点“完成”需要一次操作就能恢复原批次和原有阅读进度。其他工作区也需要一致、可预测的撤销入口。

## What Changes
- 分类 FEATURE、BEHAVIOR、VISUAL、INTEGRATION、ARCHITECTURE。
- 回顾顶部工作区撤销最近一次批次完成或单件标记。卡片切换和小组件看板接入独立的局部历史。
- 操作按账号和编辑上下文隔离，异步写入期间阻止重复撤销。评价沿用原有五秒提示条和后端令牌。

## Capabilities
### New Capabilities
- workspace-undo 负责工作区作用域、看板编辑和评价撤销。
- ptilo-quick-review 负责回顾完成和已读标记的撤销。

### Modified Capabilities
无。沿用 feature.navigation.retained_workspace 与 contract.backend.ptilo_rust_first，不改变导航或后端路由约定。

## Impact
公共 Flutter 包、Ptilo 回顾入口、现有 FRB 调用与账号快照。Out of scope 包括跨页面全局栈、重做、远端破坏性操作与批量生成其他规格。
