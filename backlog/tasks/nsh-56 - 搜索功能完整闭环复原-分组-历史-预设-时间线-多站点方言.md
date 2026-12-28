---
id: NSH-56
title: 搜索功能完整闭环复原（分组、历史、预设、时间线、多站点方言与后端直连）
status: To Do
assignee: []
created_date: '2026-12-28 18:35'
updated_date: '2026-12-28 18:35'
labels:
  - nsh
  - search
  - rust-backend
  - parity
  - p1
dependencies:
  - NSH-32
  - NSH-49
priority: high
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
对照原版 Flutter 搜索工作区与 Ptilo Rust 搜索后端，完整补齐搜索功能全链路（拒绝仅外观壳子）：

1. 关键词/标签/画师/ID 智能路由解析、补全联想、搜索历史与保存预设（持久化 `~/.freya/`）。
2. 标签分类分组（`CategoryGroupedWrap`）、时间线视图（`TimelineView`）、画师作用域栏（`ArtistScopeBar`）、高级筛选弹窗与分页游标直连 Rust 后端。
3. 清理所有 `.gen.tsx` 遗留占位与重复过滤逻辑，确保零假数据兜底遮盖真实报错。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 逐项核对原版搜索全部功能点与设置字段，补齐缺失的筛选/历史/预设/时间线/多站点方言能力。
- [ ] #2 搜索结果与分页均由真实 Rust 后端驱动，错误态/空态/加载态真实呈现。
- [ ] #3 `nsh check --offline` 零报错，搜索契约与交互单测通过。
<!-- AC:END -->
