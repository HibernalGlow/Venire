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
以用户 01-02 红框图、Flutter detail、venire_bento_detail 为基准。保留 Reader、Rossi、拖拽、标签、弹幕、视频、气泡与动态色。动作选中立即反馈，失败回退。布局切换沿用已有容器转场，轮盘以触发器为圆心在根浮层原地展开，禁止挤开卡片下方内容，减少动效时不得阻塞操作。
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

## Flutter 源码对照与实现检查

2027-01-02 以用户红框截图确定检查区域，以 Flutter 源码判定实际行为。下列勾选仅代表接线或无界面检查，8 项 AC 均保留真实运行验收。

| 项目 | 原版依据 | 迁移和检查要点 |
| --- | --- | --- |
| 操作卡、窄栏 | `ptilo_detail_bento_cards.dart:515-696`、`venire_connected_button_group.dart:529-557` | 320/260 分档，42/38/36 高，超宽保留更多按钮，收藏心形回弹，保留气泡动作 |
| 收藏、关注、稍后查看、Keep | `ptilo_reaction_store.dart`、`ptilo_detail_bento_cards.dart` | `detail_panel/actions.rs` 派发和回执，列表、主栏、气泡共享，账号切换隔离，连续点击及失败回读 |
| 下载 | `ptilo_detail_download_feedback.dart:9-239` | `detail_panel/download.rs` 优先精确 taskId，再匹配站点及数值 ID，两个入口共享状态，12% 以上显示确定进度，失败重试，完成定位文件 |
| 轮盘 | `ptilo_reaction_inline_row.dart:47`、`venire_reaction_wheel.dart:240-268,420-530,743-809` | 根 Overlay，单击按钮中心，长按指针位置，松手未命中保持打开，拖拽命中后收起，Keep 长按，边缘扇形、双环、快捷项、更多、自定义图片、撤销 |
| 评分 | `ptilo_reaction_rating_widgets.dart:100-183` | 星标独立竖条，轮盘附带评分和清除，共享 Rust 命中与 0.1 进位，保留长按预设 |
| 场景和位置 | `ptilo_live_detail_tabs.dart`、`ptilo_workspace_tab_details.dart:21-139`、`venire_bento_detail` | 位置菜单与窄屏回退，继承场景首次修改独立保存，模块顺序、工具显隐、溢出、标签位置和宽度，账号和工作区隔离页码，保留 12 页签 × 16 个上下文缓存上限 |
| 翻译和标签 | `features/detail/translation/`、`ptilo_detail_bento_sections.dart` | 标题、作者、描述、标签、评论及回复，自动和手动、原文、部分失败重试，标签选择仍使用原始键，字典分类、收藏、屏蔽、搜索 |
| 媒体与恢复 | `ptilo_detail_and_workspace_views.dart`、`venire_bento_detail` | 收起时实际高度归零，保留页码与恢复入口，工具条、弹幕、Reader、气泡、视频和 Rossi 回归 |
| 拖出 | `ptilo_detail_bento_cards.dart:815-868`、`core/ptilo_native_drag.dart` | macOS Pixiv 插画按场景开关显示，文件承诺按需读取原图，无可用原图时提供作品链接。缓存可用时显示 132 点、圆角 16 的裁切拖影，否则使用系统图标 |

## 验证记录

- [x] `venire_state_core` 无界面单元测试中，`detail_panel` 23 项、`reactions` 7 项通过（含拖拽来源校验），独立布局 6 项、翻译 15 项通过。桌面导航切换和工作区恢复在一次 UI 批处理中应用 Rust 的页签和页码。
- [x] `venire-state-nshm` 23 项通过，含轮盘坐标、评分和清除命中。`venire-ptilo-native` 离线翻译 12 项通过。Swift 拖出和翻译联合类型检查、原生模块 cargo check 通过。
- [x] Bun 20 项通过，含 3591 组按钮预算、异步顺序、撤销、账号隔离、回读失败、翻译传输和下载队列突发更新合并。Node 13 项通过，含轮盘与评分的真实 TSX 结构和回调，以及 10001 个折叠手势采样。模拟渲染不覆盖原生事件分发和坐标实测。
- [ ] `venire_state_core --lib` 上次 174 通过、1 失败。并行播放器用例 `playback.rs:136` 在 ReaderVisible(false) 之前预期 Open(1)，实得 Suspend。
- [ ] 工作台 TypeScript 全量检查 367 条诊断，涉及旧版详情对照组件、Rossi、Widget 和其他模块。聚焦详情和桥接的 42 个文件 0 诊断。仍需在完整宿主确认原生链接和运行行为。
- [ ] 使用隔离宿主检查真实下载、失败重试、定位文件、拖到 Finder、苹果翻译、凭据存取、云翻译及跨账号操作，不写入真实用户账号做测试。
- [ ] 对照 `nsh/migration/screenshots/flutter_latest/ptilo/desktop/detail-*.png` 分别采集位置、折叠、评论、自定义、翻译、轮盘、星标、下载和异常态。量测打开轮盘前后标签卡 Y 坐标不变，核对窄屏、动画中间帧、键盘和辅助功能、GPU 帧耗及滚动性能。
- [ ] 本任务 AC 实机验收 VERIFIED / TOTAL 为 0 / 8。无本次运行截图，不升级迁移账本。
