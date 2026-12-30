---
id: NSH-94
title: '[硬门槛] 操作绑定自定义与九宫格完整移植至 NSH Reader 与设置页'
status: To Do
assignee: []
created_date: '2026-12-30T22:00:00Z'
labels:
  - nsh
  - rossi
  - reader
  - operation-binding
  - nine-grid
  - hard-gate
milestone: m-2
dependencies:
  - NSH-91
references:
  - vendor/rossi/rust/wulfperl/src/operation_binding/mod.rs
  - nsh/workbench/ext/venire-reader/src/lib.rs
  - nsh/packages/reader-kit/src/rossi/RossiNativeReader.tsx
priority: high
ordinal: 94000
workflow_history:
  - at: '2026-12-30T22:00:00Z'
    status: To Do
    note: 用户明确指定操作绑定自定义与九宫格为退役 Rossi 独立版硬门槛。
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
复用既有纯 Rust `wulfperl::operation_binding` 与 `operation_binding_core`（零重复实现）：
- 在 `venire-reader` 新增 `src/bindings.rs` 注册 `OperationBinding` NSHM 模块（动作目录、Neo 默认/左右手预设、3×3 九宫格坐标归一化、输入解析与翻页方向映射、同上下文冲突检出、JSON 绑定包验证与迁移、轮盘布局与命中）；
- 在 `reader-kit/src/rossi/` 新增 `rossi_operation_binding.ts` 与 `RossiRadialMenuOverlay.tsx`，接入 `RossiNativeReader.tsx` 点击/按键/滚轮分派与九宫格热区可视化预览；
- 在 `venire-ui/src/components/settings/` 新增 `RossiNineGridEditor.tsx` 与 `RossiOperationBindingEditor.tsx`，挂载至 `PtiloSettingsPage`。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 `venire-reader` Rust 单测覆盖九宫格 9 格边界、左右开方向翻页、同上下文冲突检出、JSON 导入导出往返、轮盘命中。
- [ ] #2 `RossiNativeReader` 运行时接入九宫格、键盘快捷键、滚轮与轮盘叠加层。
- [ ] #3 `RossiNineGridEditor` 与 `RossiOperationBindingEditor` 挂载至设置页并支持冲突阻断、预设切换与导入导出。
- [ ] #4 真机交互截图与键鼠/触摸手势实测通过。
<!-- AC:END -->
