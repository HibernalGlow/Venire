---
id: NSH-53
title: 详情侧边栏常驻全形态复原、全局轮播图、横纵图自适应响应式与返回/互动细节闭环
status: In Progress
assignee: []
created_date: '2026-12-28 18:12'
updated_date: '2026-12-28 18:12'
labels:
  - nsh
  - detail
  - sidebar
  - carousel
  - responsive
  - predictive-back
  - p0
dependencies:
  - NSH-4
  - NSH-42
priority: high
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
对照 `vendor/ptilo/flutter/lib/` 原版源码，完整复原用户重点关注的详情页与全局交互核心体验（绝不漏项）：

1. **横屏常驻详情侧边栏全形态复原**：
   - 悬浮居中（floating center）、全悬浮（full floating）、左侧栏（docked left）、右侧栏（docked right）等多种形态；
   - 内置**带图多标签页功能**（带缩略图/图标预览的多 Tab 切换）；
   - 侧边栏内部**组件顺序可自定义**（持久化至 `~/.freya/`）。
2. **全局通用轮播图组件（`VenireGlobalCarousel`）**：
   - 不局限于详情页，全站多处复用；
   - 支持左右滑动手势、页码/指示器、键盘/滚轮切换、预加载与缩略图联动。
3. **横屏 / 悬浮模式下纵图 & 横图自适应响应式布局**：
   - 按图片宽高比（`portrait` / `landscape` / `square` / `panorama`）自动计算舞台占比、侧边栏让位与避让边距。
4. **返回与导航体验闭环**：
   - 移动端 Predictive Back 预测性返回全链路；
   - 桌面端**悬浮返回按钮**（Floating Back Button）。
5. **详情互动细节全闭环**：
   - **标签分组**（Tag Grouping & 自动分栏/折叠）；
   - **评论区**（Comments Pane 完整列表/回复/空态/错误态/分页）；
   - **左右滑动手势**（作品切换 / 多图翻页 / 边界回弹）。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 详情侧边栏支持常驻模式下悬浮居中、全悬浮、左停靠、右停靠形态切换，内置带图多标签页并支持内部组件顺序自定义与持久化。
- [ ] #2 抽出全站可复用 `VenireGlobalCarousel` 组件，详情页与至少 1 个其他页面/Showcase 完成复用验证。
- [ ] #3 横屏/悬浮模式下纵图与横图均能自动计算让位与响应式比例，无裁切遮挡。
- [ ] #4 移动端 Predictive Back 与桌面端悬浮返回按钮均真实可用。
- [ ] #5 标签分组、评论区与左右滑动手势均已真实实现并通过 `nsh check` 与单测。
<!-- AC:END -->
