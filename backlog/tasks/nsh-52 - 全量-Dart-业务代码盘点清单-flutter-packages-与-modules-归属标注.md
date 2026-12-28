---
id: NSH-52
title: 全量 Dart 业务代码盘点清单（flutter/packages 与 flutter/modules 归属标注）
status: To Do
assignee: []
created_date: '2026-12-28 18:04'
updated_date: '2026-12-28 18:04'
labels:
  - rust-first
  - audit
  - blueprint
  - flutter-compat
  - p0
dependencies: []
priority: high
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
对 `flutter/packages/` 与 `flutter/modules/` 执行一次完整的可执行蓝图盘点：逐文件/类/函数/状态字段标注归属类别：

- `Rust Core`（应移入/收敛至已有或新建 Rust crate）
- `NSH UI`（纯布局、动画、视觉状态，留在 NSH TSX）
- `Platform Adapter`（文件选择器、系统权限、窗口等平台能力）
- `可删除重复实现`（已有 Rust 实现或重复 Controller 同步逻辑）

并映射至对应现有 crate（`venire_state_core`、`venire_bubbles_core`、`venire_novel_core`、`venire_source_core`、`venire_timeline_core`、`venire_translation_core`、`venire_sync_core`、`freya_core`、`freya_download_core`、`venire_model_runtime`、`venire_plugin_host`、`ptilo-rust`）。

### 强约束
- **只读盘点**，不破坏或删除任何 Flutter 文件，确保老版 Flutter 随时可用。
- **独立提交**：盘点报告作为独立文档提交。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 覆盖 `flutter/packages/` 与 `flutter/modules/` 全部主要业务模块，输出结构化 Markdown/JSON 迁移蓝图（含文件路径、建议归属、目标 Rust crate、Flutter 兼容策略）。
- [ ] #2 标注前 10 个迁移收益最高、最先退役重复 Dart 逻辑的切入点。
- [ ] #3 与现有 `NSH-43..NSH-51` 任务 ID 双向关联，独立提交。
<!-- AC:END -->
