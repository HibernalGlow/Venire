---
id: NSH-49
title: 时间线、搜索与筛选统一走 Rust Core（venire_timeline_core + 查询解析与分页游标）
status: To Do
assignee: []
created_date: '2026-12-28 18:04'
updated_date: '2026-12-28 18:04'
labels:
  - rust-first
  - timeline
  - search
  - flutter-compat
  - p2
dependencies:
  - NSH-44
priority: medium
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
基于已有 `core/venire_timeline_core`（日/周/月/年分桶、相对时间、未标记时间、艺术家二级分组、热度排序、每页独立配置归一化），将大量作品的搜索解析、筛选、排序与分页游标统一交由 Rust 执行：

- **Rust 负责**：`UpdateTimelineConfig` 配置归一化、分桶排序、查询条件解析、过滤规则、排序与分页游标。
- **NSH 负责**：搜索输入框、筛选弹窗、时间线分组渲染。

### 强约束
- 禁止在大列表场景下每次渲染通过 TSX 遍历全量作品执行过滤/排序。
- **保持老版 Flutter 兼容**：`flutter/packages/venire_search` 与现有调用维持兼容。
- **独立提交**：本任务独立提交。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 NSH 搜索与时间线页面通过 Rust 接口返回分桶/分页 sections，移除 TSX 全量过滤排序热路径。
- [ ] #2 `venire_timeline_core` 单测与 NSH 契约测试通过，Flutter 既有时间线行为无回归。
<!-- AC:END -->
