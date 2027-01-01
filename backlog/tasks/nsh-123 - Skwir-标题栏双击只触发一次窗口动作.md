---
id: NSH-123
title: Skwir 标题栏双击只触发一次窗口动作
status: In Progress
assignee: []
created_date: '2027-01-01T20:23:00Z'
labels: []
dependencies: []
type: bug
ordinal: 122000
workflow_history:
  - at: '2027-01-01T20:23:01Z'
    status: In Progress
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
修复 gpui-fast 迁移后 Skwir 双击内容区也会切换窗口大小、多个顶栏区域重复响应的问题。按 Skwir ADR-138 保留系统偏好和标签栏双击新建标签。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 透明和原生标题栏各有唯一处理方，内容区与控件不触发窗口缩放
- [ ] #2 无界面回归覆盖重叠区域、标签栏和独立双击，锁定编译通过
- [ ] #3 隔离 macOS 桌面实测两种标题栏切换、缩放还原、文件打开和输入框选词
<!-- AC:END -->
