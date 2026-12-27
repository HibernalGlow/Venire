---
id: NSH-14
title: '[Home / Recommend] 推荐主页（今日排行榜横条 + 多列瀑布流 + Expressive 移动 Dock）复刻'
status: To Do
assignee:
  - '@group-d'
created_date: '2026-12-27T15:00:00Z'
labels:
  - home
  - recommend
  - masonry
  - latest-baseline
milestone: m-0
dependencies:
  - NSH-13
references:
  - nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-recommend.png
  - nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-recommend.png
  - nsh/migration/screenshots/flutter_latest/ptilo/desktop/hub-0.png
  - nsh/workbench/App.tsx
  - nsh/packages/venire-ui/src/components/mobile/
priority: high
ordinal: 14000
workflow_history:
  - at: '2026-12-27T15:00:00Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
当前 `nsh/workbench/App.tsx` 的推荐主页与移动端浮动 Dock 仍为老版复刻。参考最新实机图 `flutter_latest/ptilo/{desktop,mobile}/tab-recommend.png`，重构推荐主页与移动端底部导航：

1. **推荐页顶栏**：
   - 桌面端：`推荐` 图标与标题 + 左侧 2 枚分段快捷钮（推荐 / 标签筛选）+ 右侧 Connected Action Group（布局密度 / `18+` 分级 / 刷新 / 筛选 / 搜索 / 更多）。
   - 移动端：首行 `Pixiv` + 图标、头像、设置；次行左 2 枚快捷钮 + 右侧 5 键 Connected Action Group。
2. **今日排行榜横条**：
   - 圆角深橄榄底容器，头部 `今日排行榜` + 右侧浅绿 `查看更多 >`；下方横向滚动 `#1`～`#8` 榜单小卡（`#1`～`#3` 带异形浅绿徽章，其余带深色圆角徽章 + 底部渐隐标题/作者）。
3. **多列瀑布流（Masonry）作品流**：
   - 按作品真实纵横比自适应高度（桌面 5 列、移动 2 列），替代当前固定等高卡片网格。
   - 多页作品支持 `1/3P` / `1/2P` 徽章与卡片内右侧露出下一页切片预览的独特视觉样式；左下角叠加标题、绿色 `#标签` 胶囊（如有）、作者首字头像 + 作者名 + 红心收藏数，右下角独立收藏心形按钮。
4. **移动端 Expressive 橄榄绿浮动 Dock**：
   - Tab 对齐最新 4 项：`推荐 / 发现 / 动态 / 我的`（替换旧版 `推荐 / 发现 / 榜单 / 我的`），采用深橄榄绿大胶囊底座与浅绿有机异形选中高亮块。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 实现推荐页顶栏（快捷分段 + Connected Action Group）与 `今日排行榜` 横向卡片条
- [ ] #2 实现真实纵横比多列瀑布流（桌面多列 / 移动 2 列），支持多页右侧切片预览与标签/收藏数叠层
- [ ] #3 更新移动端底部浮动 Dock 为 Expressive 橄榄绿样式及最新 4 Tab（`推荐 / 发现 / 动态 / 我的`）
- [ ] #4 基于 `flutter_latest/ptilo/{desktop,mobile}/tab-recommend.png` 完成 4-Panel 对比且 `Match(<=12px) >= 95%`
<!-- AC:END -->
