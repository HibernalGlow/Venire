## Why

目前 Ptilo Flutter 端虽已具备 Rust `feed_progress.*` 存储接口、`PtiloFeedProgressController` 状态机以及 `QuickReviewBatchSnapshot.scrollOffset` 记录字段，但「回顾」「动态浏览」及推荐/榜单/搜索等主信息流页面均未真正接通双向读写与滚动恢复链路：
1. 「动态浏览」只挂载了只读旧横幅 `PtiloResumeProgressBanner`，从未写入滚动检查点，也无法自动翻页定位或恢复滚动位置。
2. 「回顾」在滚动时写入了 `scrollOffset`，但 `CustomScrollView` 未绑定 `ScrollController`，也从未读取并恢复。
3. 顶部功能区与「更多 (···)」菜单中缺少主动触发「恢复进度」和「跳页」的动作项；重进页面时也缺少出现后自动收起、收起后仍可从按钮/菜单手动触发的轻量提示动效。

## What Changes

- **FEATURE / BEHAVIOR / VISUAL**：
  - 接通 `PtiloFeedProgressController` 到「回顾」「动态浏览」以及「推荐」「发现子频道」「榜单」「搜索」等主要作品流页面，持久化锚点作品、索引、滚动偏移与横向分页页码，支持跨重启与切回页面后恢复。
  - 在顶部功能区（`PtiloTopBarPageHost` / `PtiloCustomizableActionGroup`）新增「恢复进度（`resumeProgress`）」与「跳页（`jumpPage`）」可自定义页面动作，既可直接作为顶栏按钮展示，也可收入「更多 (···)」菜单或按页自定义位置。
  - 重新进入带有效进度的页面且位于顶部时，在顶栏下方/顶部提示区以可自动收起（默认超时或开始主动下滑即收起）的动态提示胶囊与顶栏按钮强调动效提醒恢复；提示收起或被关闭后仍保留断点，随时可通过按钮或「更多」菜单点击恢复，并在恢复后提供短暂的「回顶部」撤销。
  - 新增自适应「跳页 / 定位」弹窗与横向分页外部控制桥接：横向分页模式下支持直接输入或点选 `1..N` 页码跳转；纵向瀑布流/信息流支持按第 `N` 项、百分比档位、回到顶部/底部跳转；回顾卡片栈模式下支持跳到指定作品索引或切换批次。

## Capabilities

### New Capabilities

- `ptilo-feed-progress-and-jump`：定义 Ptilo 信息流与回顾页的进度断点记录、重进自动收起提示、顶部功能区/更多菜单主动恢复与自适应跳页契约。

### Modified Capabilities

无（不改动根级跨模块 `navigation` 或 `backend-contracts` 契约，沿用既有 Rust `feed_progress.*` 与 `quick_review.*` 接口）。

## Impact

- 涉及 `vendor/ptilo/flutter`（`ptilo_feed_progress_controller.dart`、新增 `ptilo_feed_navigation_controls.dart`、`ptilo_horizontal_feed_pager.dart`、`ptilo_top_bar_config.dart`、`ptilo_top_bar.dart`、`ptilo_quick_review_page.dart`、`ptilo_following_view.dart`、`ptilo_recommend_view.dart`、`ptilo_mobile_recommend_feed.dart`、`ptilo_ranking_and_search_views.dart`、`ptilo_search_view.dart`、`ptilo_discover_sub_channel.dart`、i18n 与测试）及 OpenSpec 规格。
- **Out of scope**：不修改 Rust `ptilo-engine` `ptilo_feed_progress` 表结构、不修改 `venire.DESIGN` `locked` 路径、不改写原版 CMP 端代码、不批量生成其他 capability 或迁移账本条目。
