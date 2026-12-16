# Proposal

## Why

Ptilo 的顶部动作区由多个页面共用，当前按钮形状只能由整个动作组统一决定。用户需要对每个动作分别选择是否使用 Venire 的连接形状，并让设置在预览与实际页面间保持一致。

## What Changes

- 为顶部动作规则增加逐项连接形状配置，并持久化到全局及页面覆盖配置。
- 在顶部工作区自定义面板中为每个动作提供形状开关。
- 预览与共用工具栏按同一动作规则渲染形状。

## Capabilities

### New Capabilities
- `ptilo-toolbar-actions`: Ptilo 共用顶部动作区的逐项形状配置。

### Modified Capabilities
- None

## Impact

变更涉及 Venire 共用动作组配置、Ptilo 顶部工作区配置与设置界面。旧配置缺少形状字段时按关闭处理。范围不包含详情页动作工具栏、Tab 外观或其他模块工具栏。

范围外包括详情页工具栏、Tab 外观、其他模块工具栏及按钮排序与显隐行为。变更分类为 FEATURE、BEHAVIOR、VISUAL、INTEGRATION。稳定 ID 为 `feature.ptilo.toolbar_action_shapes`。
