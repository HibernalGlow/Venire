---
id: NSH-45
title: 工作区气泡后端化迁移（venire_bubbles_core 驱动 NSH 气泡 UI 并兼容 Flutter）
status: In Progress
assignee: ['@group-b']
created_date: '2026-12-28 18:04'
updated_date: '2026-12-28 18:04'
labels:
  - rust-first
  - bubbles
  - nsh
  - flutter-compat
  - p1
dependencies:
  - NSH-43
  - NSH-44
priority: medium
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
基于已有 `core/venire_bubbles_core`，将工作区气泡行为完全收敛至 Rust，NSH 与 Flutter 共用同一套气泡状态机（Rossi、Ptilo 即使 UI 布局不同也保持完全一致的行为）：

- **Rust 负责**：气泡创建/关闭、选中态、焦点栈、回退栈、LRU 休眠、内存估算、保留策略、状态持久化、手机端气泡位置裁决。
- **NSH 负责**：`WorkspaceBubbleView`、`WorkspaceFloatingStage`、`WorkspaceBottomBar` 绘制、拖动/展开/折叠动画、悬浮层、拖拽命中与触摸交互。

### 强约束
- **保持老版 Flutter 兼容**：`flutter/packages/venire_workspace_bubbles` 中的 `WorkspaceBubbleController` 继续通过兼容层消费 `venire_bubbles_core`。
- **独立提交**：本任务独立提交。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 NSH 气泡组件由 Rust `BubbleState`（workspaces、selected_id、focus_stack、window_mode、retention_state）驱动，不在 TSX 重复维护焦点栈/LRU/持久化逻辑。
- [ ] #2 拖动/展开/折叠动画与悬浮层命中测试留在 NSH，不跨 FFI。
- [ ] #3 `venire_bubbles_core` 单测、NSH 契约测试与 Flutter 既有气泡控制器兼容检查均通过。
<!-- AC:END -->
