# Proposal

## Why

Rossi 文件管理器把路径导航、视图切换、排序和浏览偏好分散在多层菜单中，面包屑也无法参与顶部工作区与功能区的统一排布。Venire 已有可排序、可分流的公共动作规则和 masonry 基础，扩展这两处共享能力后，文件管理器可以直接把工具项交给用户安排，并统一画廊、瀑布流、信息流的布局入口。

## What Changes

- **FEATURE / BEHAVIOR / VISUAL / ARCHITECTURE / INTEGRATION**：扩展 Venire 公共动作表面，使按钮与面包屑等复合内容可在同一规则中排序、显示、收入更多或隐藏，并让顶部工作区与功能区共用配置和编辑器。
- 将 Rossi 文件管理器的导航、路径、视图、排序及浏览偏好接入该动作表面，保存用户的排布偏好，并保留现有 Rust 路径、筛选、排序和文件操作语义。
- 扩展公共内容布局组件，统一画廊网格、瀑布流与单列信息流的选择和自适应布局；Rossi 保留现有视图档位并补齐这三种浏览形态。
- 补充共享组件规则测试、Rossi 文件管理器桥接与 UI 测试，并记录可复核的视觉证据。
- **Out of scope**：不改变 Rust 排序算法、路径历史、多选与文件操作语义；不改 Ptilo 页面功能或迁移账本；不新增独立文件管理器壳；不批量生成其他 capability。

## Capabilities

### New Capabilities

- `workspace-action-surfaces`：跨模块统一顶部工作区与功能区的可定制动作、复合内容槽位及其排布规则。
- `adaptive-content-layouts`：共享网格、瀑布流与信息流布局模式及自适应呈现契约。

### Modified Capabilities

- 无。现有 `navigation` 只约束顶层工作区切换与 Ptilo 主导航，不覆盖页面内动作表面。

## Impact

- 共享 UI：`flutter/packages/venire_design_system` 的顶部工作区规则、动作编辑器及自适应内容布局。
- Rossi 子模块：`vendor/rossi/lib/workspace/widgets/cards/`、文件管理器设置持久化、Rust 文件管理器视图枚举的 FRB 绑定与对应测试。
- OpenSpec：新增 `workspace-action-surfaces` 与 `adaptive-content-layouts` 两个共享 capability；四项 Requirement 分别注册稳定 ID `component.workspace.action_surface`、`component.workspace.action_surface.persistence`、`component.workspace.content_layout` 与 `component.workspace.content_layout.ordering`，状态从 `source-inferred` 起步。
- DESIGN：按根 `venire.DESIGN` 既有 token 与组件执行；本次只做 VERIFY 差异报告，不改写设计契约。
