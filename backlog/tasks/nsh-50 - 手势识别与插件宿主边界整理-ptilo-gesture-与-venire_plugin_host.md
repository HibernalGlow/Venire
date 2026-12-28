---
id: NSH-50
title: 手势识别与插件宿主边界整理（ptilo-gesture + venire_plugin_host 权限隔离）
status: To Do
assignee: []
created_date: '2026-12-28 18:04'
updated_date: '2026-12-28 18:04'
labels:
  - rust-first
  - gesture
  - plugin-host
  - flutter-compat
  - p2
dependencies: []
priority: low
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
进一步明确手势系统与原生插件宿主的 Rust / NSH 边界：

1. **手势系统（对标 `flutter/packages/venire_gesture_commands` + `ptilo-gesture`）**：
   - **NSH 负责**：鼠标/触控笔轨迹采集、实时 HUD、录制画板、手势设置页面。
   - **Rust 负责**：手势模板匹配、方向链识别、作用域匹配、命令绑定、自定义模板管理、手势偏好持久化。
   - 严禁在 NSH TSX 自建平行手势匹配算法。
2. **插件宿主（`core/venire_plugin_host`）**：
   - 完善插件安装、启停、权限校验与生命周期隔离，使插件直接接入 Rust 能力而不经过 Flutter 业务 Controller。

### 强约束
- **保持老版 Flutter 兼容**，并保持本任务独立提交。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 NSH 仅将采样轨迹数组提交至 `ptilo-gesture` 并消费识别命令结果，无 TSX 平行模板匹配逻辑。
- [ ] #2 `venire_plugin_host` 梳理安装/启停/权限隔离契约，并保留 Flutter 现有宿主兼容。
<!-- AC:END -->
