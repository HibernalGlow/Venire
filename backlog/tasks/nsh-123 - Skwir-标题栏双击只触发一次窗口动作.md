---
id: NSH-123
title: Skwir 标题栏双击只触发一次窗口动作
status: In Progress
assignee: []
created_date: '2027-01-01T20:23:00Z'
updated_date: '2027-01-01T20:36:00Z'
field_updated_at:
  content: '2027-01-01T20:36:00.674Z'
labels: []
dependencies: []
type: bug
ordinal: 122000
workflow_history:
  - at: '2027-01-01T20:23:01Z'
    status: In Progress
  - at: '2027-01-01T20:36:00Z'
    checked: {ac: [1, 2]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
修复 gpui-fast 迁移后 Skwir 双击内容区也会切换窗口大小、多个顶栏区域重复响应的问题。按 Skwir ADR-138 保留系统偏好和标签栏双击新建标签。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 透明和原生标题栏各有唯一处理方，内容区与控件不触发窗口缩放
- [x] #2 无界面回归覆盖重叠区域、标签栏和独立双击，锁定编译通过
- [ ] #3 隔离 macOS 桌面实测两种标题栏切换、缩放还原、文件打开和输入框选词
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Wulfperl/vendor/skwir 的 venire 分支已移除 crates/ui/src/gpui_compat.rs 中恒为真的 is_frontmost。elements/window_drag.rs 的 area 按当前命中区域处理按下事件，Shell::sync 保留内嵌宿主的标题栏归属。vendor/gpui-fast/macos/src/window.rs 同步 request_decorations、window_decorations 与 titlebar_double_click。完整文件范围和验证命令见 Wulfperl 的 fix-skwir-titlebar-double-click。28 项无界面专测、独立版构建及内嵌配置编译通过。临时回放对比 e1e3b5ea7，内容双击触发标题栏动作 2 → 0 次，标题栏 2 → 1 次。未启动图形宿主，待隔离桌面验收。
<!-- SECTION:NOTES:END -->
