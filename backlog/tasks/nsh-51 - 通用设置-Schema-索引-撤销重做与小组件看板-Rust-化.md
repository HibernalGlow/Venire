---
id: NSH-51
title: 通用设置 Schema、活动统计、设置索引、撤销重做与小组件看板 Rust 化（兼容 Flutter）
status: To Do
assignee: []
created_date: '2026-12-28 18:04'
updated_date: '2026-12-28 18:04'
labels:
  - rust-first
  - settings-schema
  - widget-board
  - undo
  - adr-0029
  - flutter-compat
  - p3
dependencies:
  - NSH-44
priority: low
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
基于 ADR-0029 与现有规划，将混合在 Dart UI 层中的设置定义与跨模块辅助能力逐步抽离为框架无关 Rust 模型：

- **设置定义与注册**：拆分业务配置定义 `SettingDefinition { id, keys, default_value, constraints }`（Rust 持有）与 UI 描述 `<SettingEntry id=... editor=... widget=... />`（NSH / Flutter 各自持有），可供桌面、移动、CLI 与插件共用。
- **设置活动统计与设置搜索索引**：统一收敛到 Rust。
- **撤销 / 重做（`venire_undo`）**：评估跨模块命令历史下沉至 Rust 的边界与收益。
- **小组件看板**：布局、位置、持久化模型由 Rust 管理，视觉渲染与拖拽留前端。
- **跨模块任务调度与内容身份**：统一任务注册/取消/恢复与 ID/来源关系。

### 强约束
- **保持老版 Flutter 兼容**，旧 `VenireSettingEntry` 仍可映射到新 Schema；**独立提交**。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 产出设置 Schema、设置搜索索引、撤销/重做与小组件看板的 Rust 接口草案与最小可用原型。
- [ ] #2 Rust Schema 不包含任何 TSX/Widget 类型引用；Flutter 旧 `VenireSettingEntry` 可保持兼容映射。
<!-- AC:END -->
