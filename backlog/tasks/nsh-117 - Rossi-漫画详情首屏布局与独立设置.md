---
id: NSH-117
title: Rossi 漫画详情首屏布局与独立设置
status: In Progress
assignee: []
created_date: '2026-12-31T15:08:27Z'
updated_date: '2026-12-31T15:21:47Z'
field_updated_at:
  content: '2026-12-31T15:21:47.732Z'
labels: []
dependencies: []
ordinal: 116000
workflow_history:
  - at: '2026-12-31T15:08:27Z'
    status: In Progress
  - at: '2026-12-31T15:21:47Z'
    checked: {ac: [1, 2, 3]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
从作品详情的设置进入 Rossi 独立布局，优先显示阅读入口和标签。复用现有详情、预览和阅读会话。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 普通详情在站点设置中控制全屏，保留悬浮台独立操作。
- [x] #2 可调整轮播区域比例、标签与开始阅读顺序，设置可恢复且与图站隔离。
- [x] #3 单话作品一行阅读和下载，多话保留选集与批量操作。
- [ ] #4 隔离宿主复核窄屏、宽屏、浅深色与键盘触屏交互。
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
复用 M3 Switch、Slider、ButtonGroup 和按钮的焦点、按压与选择反馈。拖动只预览高度，结束保存。复用详情手势的 overlaySheet 过渡及低动效行为，切换顺序即时重排。
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
功能、交互与视觉调整。默认共用 Rossi 整站设置，开启此漫画源单独设置时首次复制当前整站配置，关闭后恢复跟随并保留上次单源值。普通详情默认关闭当前页全屏。打开后隐藏标题、页面栏及主导航，保留返回和设置。悬浮台使用独立窗口模式。上下排列时，轮播区含缩略条默认上限为可用高度的 28%，可选 15% 至 60%，短窗保留必要操作高度。左右并排时自动适应。阅读行默认在标签之前，支持互换，无标签不占位。单话直达下载，多话按需展开，每次展示最多 8 话。

本次专项规范见 backlog/docs/specs/navigation.md，沿用 venire.DESIGN 及已锁定 M3 组件。无界面验证通过 8 项 Rust 页面、4 项桥接和 33 项 Bun 测试。Freya 用真实读写适配和模拟存储重载，未写真实用户配置。应用入口 live 和 Rossi 示例仅打包。应用入口 TypeScript 诊断与修改前相同，仍为 51 条。未启动图形宿主，保留第 4 项。
<!-- SECTION:NOTES:END -->
