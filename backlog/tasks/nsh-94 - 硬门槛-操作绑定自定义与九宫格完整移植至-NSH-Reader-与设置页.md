---
id: NSH-94
title: '[硬门槛] 操作绑定自定义与九宫格完整移植至 NSH Reader 与设置页'
status: In Progress
assignee:
  - '@v29-r223-neon-nsh94'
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
  - nsh/migration/handoffs/20261231-0348_worker-to-coordinator_v29-r223-nsh94-operation-binding.md
priority: high
ordinal: 94000
workflow_history:
  - at: '2026-12-30T22:00:00Z'
    status: To Do
    note: 用户明确指定操作绑定自定义与九宫格为退役 Rossi 独立版硬门槛。
  - at: '2026-12-31T03:48:00Z'
    status: In Progress
    note: '[V29-R223-NEON-NSH94] 修复 bindings.rs 阅读方向解析/轮盘激活查询并补全单测；打通 OperationBinding 原生桥接、RossiNativeReader 九宫格/键鼠/滚轮/右键轮盘派发、RossiRadialMenuOverlay 细粒度响应式条件渲染及主题色修复；NSH macOS 桌面/移动端无头交互测试与四联图通过；venire-reader cargo test 受并行任务外部文件 vendor/rossi/rust/reader_engine/src/tile_plan.rs:511 (Rust 2024 保留字 gen) 阻塞，暂不标 VERIFIED。'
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
- [ ] #1 `venire-reader` Rust 单测覆盖九宫格 9 格边界、左右开方向翻页、同上下文冲突检出、JSON 导入导出往返、轮盘命中。（已补全 `bindings.rs` 修复与 6 项单测；因外部未跟踪文件 `vendor/rossi/rust/reader_engine/src/tile_plan.rs:511` 触发 Rust 2024 `gen` 保留字编译错误，待该外部文件修复后重跑验证）
- [x] #2 `RossiNativeReader` 运行时接入九宫格、键盘快捷键、滚轮与轮盘叠加层。
- [x] #3 `RossiNineGridEditor` 与 `RossiOperationBindingEditor` 挂载至设置页并支持冲突阻断、预设切换与导入导出。
- [ ] #4 真机交互截图与键鼠/触摸手势实测通过。（已完成 macOS NSH 桌面 `1920x1209` 与移动端 `585x1209` 无头交互测试及四联对比图，待真机实测与全量设置页像素对齐）
<!-- AC:END -->

## 2026-12-31 联调记录

操作编辑器从 Rossi 原库读取绑定，保存时保留上下文、轮盘、未知字段及同步配置。已测九宫格右中区域从 2/47 到 3/47，反转滚轮与默认绑定回退有单测。待补实体触屏和完整宿主新版本复测。
