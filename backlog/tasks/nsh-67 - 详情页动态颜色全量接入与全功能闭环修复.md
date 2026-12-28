---
id: NSH-67
title: 详情页动态颜色全量接入与全功能闭环修复（消除乱色与空壳功能）
status: To Do
assignee: []
created_date: '2026-12-28 19:36'
updated_date: '2026-12-28 19:36'
labels:
  - nsh
  - detail
  - dynamic-color
  - expressive-theme
  - parity
  - p0
dependencies:
  - NSH-53
  - NSH-37
priority: high
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
针对当前详情页「动态颜色完全没接入、看起来乱、基本功能不全」的问题，进行彻底收口：

1. **动态颜色 100% 全覆盖**：全面扫描 `nsh/packages/venire-ui/src/components/detail/`（含 `PtiloImageDetailPage`、`PtiloDetailMediaModules`、`PtiloDetailSidebarModes`、`PtiloDetailSidebarTabsAndOrder`、`PtiloDetailTagGroups`、`PtiloDetailCommentsAndSwipe`、`translation/` 等），清除全部硬编码旧绿/纯黑/孤立 hex，统一通过 `useVenireExpressiveTheme()` 消费 `primary`/`surfaceContainer*`/`onSurface*`/`outlineVariant`（适配暗/亮/AMOLED/Energy/系统动态色）。
2. **全功能真实闭环**：逐项接通收藏、关注、Keep、多图切换（复用 `VenireGlobalCarousel`）、缩放/平移、标签点击搜索与分组折叠、评论区加载/回复/点赞/发送、画师作品与相关推荐、翻译开关、左右滑动手势、4 形态常驻侧栏切换与顺序自定义。
3. **模块化约束**：严禁往 `App.tsx` 堆叠详情逻辑。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 详情页目录内硬编码主题背景/文字色清零，暗/亮/Energy/动态色切换均即时同步。
- [ ] #2 核心互动（收藏/关注/Keep/多图轮播/标签分组/评论区/翻译/侧栏4形态）全部真实接线，零空回调占位。
- [ ] #3 `nsh check --offline` 零报错，详情页契约与主题矩阵单测通过，补齐四联图截图对照。
<!-- AC:END -->
