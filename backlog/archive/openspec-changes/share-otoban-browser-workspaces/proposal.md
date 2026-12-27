## Why
当前 Ptilo 网页入口只有占位页。用户还需要在 Rossi 泳道和 Ptilo 气泡分别浏览网页，避免一次关闭或媒体选择影响另一处。

## What Changes
- 让两个 Flutter 独立版及聚合宿主复用 Otoban，通过面板、气泡和选中文本菜单打开。
- 将选择交给发起窗口，沿用详情和 Reader 的会话隔离规则。

## Capabilities
### Modified Capabilities
- `module-integration`：扩展嵌入式能力分发和并存约束。

## Impact
FEATURE / BEHAVIOR / INTEGRATION / VISUAL。对应 feature.module_integration.shared_browser_workspaces，影响共享包与两个既有宿主。

## Out of Scope
不批量生成其他 capability，不发布上游、不引入新应用壳、跨进程同步或破解受保护媒体。
