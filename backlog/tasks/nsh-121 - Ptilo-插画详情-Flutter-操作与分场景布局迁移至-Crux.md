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
- [ ] #6 模块边框连续调节、显隐排序、标签位置样式宽度、工具项排序分配与各项自定义实际生效并可恢复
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
| 轮盘 | `ptilo_reaction_inline_row.dart:47`、`venire_reaction_wheel.dart:240-268,420-530,743-809` | 根 Overlay，单击按钮中心，长按指针位置，松手未命中保持打开，拖拽命中后收起，Keep 长按，边缘扇形、双环、快捷项、更多、自定义图片、撤销。原始按下位置 18dp 内的长按不提交，Twemoji、触感和标签设置接入 |
| 评分 | `ptilo_reaction_rating_widgets.dart:100-183` | 对照 `venire_rating_bar.dart` 的 32dp 十二瓣徽章，满分显示 10，独立弹层 72dp，柱宽高 46×162。轮盘和独立评分共用柱内读数、清除及 Rust 命中，拖动 0.1，辅助操作 0.5，保留长按预设 |
| 场景和位置 | `ptilo_live_detail_tabs.dart`、`ptilo_workspace_tab_details.dart:21-139`、`venire_bento_detail` | 位置菜单与窄屏回退，继承场景首次修改独立保存，模块顺序、工具显隐、溢出、标签位置和宽度，账号和工作区隔离页码，普通列表单作品替换，详情内跳转或已有多作品才保留栈，多作品栈最多 12 项，最多缓存 16 个作用域 |
| 翻译和标签 | `features/detail/translation/`、`ptilo_detail_bento_sections.dart` | 标题、作者、描述、标签、评论及回复，自动和手动、原文、部分失败重试，标签选择仍使用原始键，字典分类、收藏、屏蔽、搜索 |
| 媒体与恢复 | `ptilo_detail_and_workspace_views.dart`、`venire_bento_detail` | 收起时实际高度归零，保留页码与恢复入口，工具条、弹幕、Reader、气泡、视频和 Rossi 回归 |
| 拖出 | `ptilo_detail_bento_cards.dart:815-868`、`core/ptilo_native_drag.dart` | macOS Pixiv 插画按场景开关显示，文件承诺按需读取原图，无可用原图时提供作品链接。缓存可用时显示 132 点、圆角 16 的裁切拖影，否则使用系统图标 |
| 画师评价与关注 | `ptilo_artist_workspace.dart:636-650`、`ptilo_reaction_store.dart:87-103` | Pixiv 画师气泡复用原地轮盘，Rust 引擎解析关联身份。同号不同主体分别排队，画师评价不触发作品收藏及 Keep。关注按 ID 隔离，不使用显示名称匹配 |
| 评论与回复 | `ptilo_detail_bento_sections.dart`、Ptilo 引擎评论回执 | 原顺序、文字优先预览、作者 ID、窄栏下一条、虚拟化。Rust 处理页偏移与去重。回执必须匹配作品，失败保留草稿。现有接口为平铺列表，保留父评论 ID，未提供独立回复翻页 |
| 词典与翻译来源 | `features/detail/translation/`、`venire_translation_core` | 自动、手动、六种引擎、Index 三档、系统翻译与前后回退，未完成字段再调度。词典导入、同步、别名、观测和站点选择，编辑后列表与气泡拒绝旧查询。翻译偏好、轮盘和布局写入失败恢复 Freya 镜像 |

## 01-02 动态详情回归

- [x] 按 `ptilo_interactive_workspace.dart:776-809`、`ptilo_workspace_surfaces.dart:347-352` 和 `ptilo_live_detail_tabs.dart:19-26` 区分列表、详情内跳转和恢复。单作品在四种位置均不占标签空间。
- [x] 按 `ptilo_detail_illust_layout.dart:88-90,379-432,568-586,703-778` 和 `ptilo_detail_bento_cards.dart:342-516` 复核实际栏宽、折叠态标题、作者与关注联排和模块分列。
- [x] 按 `ptilo_tag_category_badges.dart:28-71`、`ptilo_detail_bento_sections.dart:230-253,374-412,907-938` 和 `ptilo_detail_tag_auto_pack.dart` 恢复原始分类、同行合并、同列堆叠与双向虚线。
- [x] 按用户新截图反馈，Ptilo 详情各模块共用底色并取消独立框线和重复内边距。Flutter 共享 Bento 默认仍带底色和边框，此处以用户明确的无缝要求为准。保留其他使用者的外观。
- [x] 自定义详情页与工具区 → 模块布局 → 模块边框。新配置和旧配置未设置时默认为 0，无框和有框按钮直达 0 和 100。拖动时实时预览标签和评论，松手后按全局或所选场景写入，保留小数和模块顺序。场景重置后继承全局设置。
- [x] 按 `ptilo_bubble_workspace_host.dart:453-560` 使用独立历史。主工作区单项列表点击替换，详情内打开相关作品或已有多项时累积。画师气泡选择旧项置顶、返回弹出一项、全部关闭只清理该气泡。Rust 仅向 UI 投影最近 12 个 ID。
- [ ] 在隔离的窄栏和宽屏宿主核对 0、临界值、50、100，重启后验证全局与动态场景，比较标签虚线、评论滚动、作者行、轮盘展开与恢复页码。所有勾选仅表示源码接线与后台测试。

### 01-02 追加回归证据

- Rust `--lib detail_` 61 项、布局 6 项、翻译 18 项、状态桥 `--lib detail_` 6 项通过。气泡桥测试在 Cargo 启动时未找到 Swift 运行库，向同一无界面测试二进制传入 `DYLD_LIBRARY_PATH=/usr/lib/swift` 和 `DYLD_FALLBACK_LIBRARY_PATH=/usr/lib/swift` 后 7 项通过。全库单元测试 333 项通过，`skwir_session.rs:853` 现有焦点断言失败。
- 真实 detailPanel 桥加 Node 适配器验证跨账号、同号不同来源、动态和搜索往返、关联标签恢复页码、155/330 宽排布、37.125% 场景配置回读和顺序保留。动作回归 9 项通过。Node 布局、虚线、预览和轮盘回归 34 项通过，Bun 按钮宽度 2 项通过。
- `tools/state-contracts` 生成与检查均通过。工作台全量 tsc 留有 203 条其他诊断，上述改动文件无诊断。新桥接字段为 `BubbleView.detailTabIds`。验证使用临时目录，无实机启动或真实账号写入。实机验收仍为 0 / 8。

## 验证记录

2027-01-02 后台无界面复测。先前并行修改导致的 reader_bindings 编译阻塞已解除。以下 Rust 数字来自当前工作树，未用早期临时副本替代。测试数量与 AC 验收数量分开统计。

- [x] `cargo test --offline --locked --manifest-path core/venire_state_core/Cargo.toml --lib --test detail_panel_layout --test detail_translation` 通过 204 + 6 + 17 项。库测试包括详情 25、详情手势 6、评价相关 9 项。修正了播放器卸载顺序的过期断言及 Rossi 测试中的可变绑定，未改两者产品行为。
- [x] `venire-state-nshm` 库 24 项和 `--test detail_translation` 2 项通过。验证锚点、拖动阈值、双环和评分区域。普通依赖树未发现 NSH、Flutter、GPUI、UniFFI 或 JNI 依赖进入状态核心。
- [x] `venire_translation_core` 库 16 项、`venire-ptilo-native` 离线翻译 12 项及词典缓存失效 1 项通过。Swift 拖出与翻译联合类型检查通过 arm64 和 x86_64。Apple 走 macOS 26+ 的已安装语言包，只有明确的 notInstalled 重试一次，间隔 300ms。
- [x] Node 28 项通过，覆盖 `reactionOverlay.test.mjs`、`PtiloDetailSpatialMetrics.test.mjs`、`detail_layout.test.mjs`。检查轮盘前后内容节点数、锚点、评分拖出及仅提交一次、触感、图片失败回退、5120 宽视口的局部绘制范围、10001 点折叠采样和万条列表的按需渲染。此处为组件模拟，未测实际像素或 GPU。
- [x] 本地 Rust CLI 与模拟 RPC 回执执行动作 9、图片会话 8、账号往返 1 项通过。Bun 通过 35 项，含操作宽度和评价 10、下载 3、翻译传输 13、卡片与快速回顾 8、挂载翻译控制器 1。包括延迟加载偏好、并发写入回滚、同号画师与作品隔离。CLI、卡片和挂载测试部分使用临时适配脚本。
- [x] 聚焦文件 `git diff --check` 通过。工作台 `tsc -p tsconfig.json --pretty false` 的详情、轮盘和本次接线文件 0 诊断。
- [ ] 工作台全量类型检查有 179 条诊断，涉及 Rossi、顶部栏、Widget 等，快速回顾独立控制盘仍有 `emoji_rating` 分支类型差异。未完成整个宿主构建。
- [ ] 审核剩余适配逻辑。TS 仍负责桥接请求排序、异步生命周期、偏好镜像与视口缓存。画师工作区尚有本地筛选、批量选择，未接入 Flutter 画师评价批量应用至全部作品的独立入口。原生评论没有独立回复分页与点赞能力。尚不能断言所有界面只剩绘制。
- [ ] 在隔离测试账号和签名宿主上确认收藏、Keep、关注、评论、下载重试和定位文件、拖到 Finder、Apple 翻译、凭据存取及云端回退。实测重启、切换账号和跨上下文状态恢复。未向用户真实账号写入。
- [ ] 对照 `nsh/migration/screenshots/flutter_latest/ptilo/desktop/detail-*.png` 的 12 张参考图及原版源码，补齐位置、折叠、评论、自定义、翻译、轮盘、星标、下载和异常态的隔离截图。测量轮盘前后标签卡 Y 坐标，核对窄屏、边缘避让、动画中间帧、辅助功能、触感、GPU 帧耗及滚动性能。
- [ ] 本任务实机 VERIFIED / TOTAL 为 0 / 8。未启动用户桌面的 GUI 或 headless 宿主，无本次 NSH 四联图与动画帧。保持 In Progress，不升级共享账本。

## 01-02 21:29 评论与画师作品之间的空白

- [x] 对照 `ptilo_detail_bento_sections.dart:1319-1326` 和 `ptilo_detail_illust_layout.dart:395,585`。去掉每条评论固定预留 68dp 的算法。1 至 6 条按内容布局，行间 6dp，堆叠、侧栏、三栏上限分别为 200、220、260dp。7 条起最小高度已超上限，继续使用虚拟列表。
- [x] 35 项无界面回归通过，含两条短评论、空文字、头像与全部入口和万条列表回收。工作台 tsc 仍有 237 条其他诊断，本次修改的三个 TSX/TS 实现文件无诊断。
- [ ] 隔离宿主对照截图检查两条短评论后画师作品标题的位置，覆盖长译文换行及有框、无框。实机 VERIFIED / TOTAL 仍为 0 / 8。

## 01-02 详情自定义独立弹层

- [x] 对照 Flutter 的 `ptilo_detail_live_settings_sheet.dart` 和 `VenireAdaptiveSheet.show`。按窗口 640dp 断点选择 `nsh-m3 0.5.0` 的模态 SideSheet 或 BottomSheet。底部两档为 68% 和 94%，由库接管滚动、安全区、拖动与遮罩。
- [x] 移除详情页头部的内联自定义卡片。普通工具条、Quick Strip 和轮盘共用弹层入口。编辑场景在切换弹层形态时保留，重新打开时跟随当前详情上下文。保留宽屏评论工作区和 Rossi 设置。独立模块排序入口也改为弹层。
- [x] 39 项 Node 回归和 2 项 Bun 动作布局测试通过。覆盖 420dp 详情栏置于 1280dp 窗口、639/640dp 边界、关闭时不创建编辑器、切换场景、快捷键与返回。工作台 tsc 本次改动文件零诊断，其他文件 225 条。完整 nsh check 等待共享 Cargo 构建锁，本轮停止该检查。
- [ ] 已补充 ImageInspectorShowcase 手机和窄停靠栏验收脚本，待隔离宿主核对遮罩、拖动吸附、关闭动画、底层滚动位置和原版截图。实机 VERIFIED / TOTAL 仍为 0 / 8。
