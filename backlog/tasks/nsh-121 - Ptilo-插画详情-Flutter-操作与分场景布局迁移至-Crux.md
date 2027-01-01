---
id: NSH-121
title: Ptilo 插画详情 Flutter 操作与分场景布局迁移至 Crux
status: In Progress
assignee:
  - '@group-f'
created_date: '2027-01-01T18:05:53Z'
labels:
  - detail
  - crux
  - parity
dependencies: []
priority: high
ordinal: 120000
workflow_history:
  - at: '2027-01-01T18:05:53Z'
    status: In Progress
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
以用户 01-02 红框图、Flutter detail、venire_bento_detail 为基准。保留 Reader、Rossi、拖拽、标签、弹幕、视频、气泡与动态色。动作选中立即反馈，失败回退。布局切换沿用已有容器转场，轮盘沿用现有开合和指针命中，减少动效时不得阻塞操作。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 双入口下载、收藏、关注、Keep、稍后再看与列表、气泡同步，错误可见，切换作品隔离旧响应
- [ ] #2 评价星标、内嵌轮盘、更多、评分、清除与持久化回读，Keep 联动
- [ ] #3 位置菜单可直接选择左右停靠、左右浮动、居中、穹顶和已有自由浮动，窄屏适配
- [ ] #4 详情自动与手动翻译、失败重试、原文切换、标签与设置共用后端
- [ ] #5 全局与推荐、动态、快速回顾、画师、发现、搜索、榜单、收藏及其他上下文隔离，兼容 Flutter 原存储
- [ ] #6 模块显隐排序、标签位置样式宽度、工具项排序分配与各项自定义实际生效并可恢复
- [ ] #7 Crux 业务状态、nshm 桥与纯绘制组件分层，无界面回归与性能检查
- [ ] #8 隔离环境真实交互、四联图、动画帧及迁移门禁
<!-- AC:END -->

## Implementation checklist

- [x] Rust/Crux detail-panel domain with scoped context resolution, module and toolbar edits, position modes, stale-operation guards, translation planning, and work-action intents
- [x] `nshm` facade exposes `StateFacade.detailPanel` and bridge regression coverage
- [x] NSH detail host routes bookmark, follow, Keep, and watch-later intents through Crux before invoking persistence callbacks
- [x] NSH position menu, context editor, module order editor, toolbar visibility/order, tab placement/style/width, and translation controls are wired
- [x] Rust core tests `107 passed`, NSH bridge tests `19 passed`
- [ ] Full NSH TypeScript check is green. Current workspace still has unrelated Rossi, Canvas, and legacy detail parity type errors
- [ ] Real isolated UI interaction, screenshot parity, animation-frame parity, and performance sampling remain unverified
