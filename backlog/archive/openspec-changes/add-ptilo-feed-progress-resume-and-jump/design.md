## Context

1. Rust 引擎已提供 `feed_progress.get / save / delete / list`（`vendor/ptilo/rust/crates/ptilo-engine/src/desktop_storage_ext.rs`），`PtiloFeedProgressController` 已定义状态机（`hidden`、`promptExpanded`、`promptCollapsed`、`locating`、`undoable`）与跨端 `FeedProgressStreamKey` 命名约定。
2. 顶部功能区由 `PtiloTopBarPageHost`、`PtiloCustomizableActionGroup` 与 `PtiloTopBarZoneConfig` 统一管理，已内置 `visible`（直接显示）/ `overflow`（更多菜单）/ `hidden`（隐藏）三态规则与持久化自定义面板。
3. 视觉约束遵循 `venire.DESIGN`：`RoundedSuperellipseBorder`（`tokens.radius.*`）、临界阻尼零过冲弹簧（`tokens.motion.spring.*` / `tokens.motion.roles.*`）、禁用裸色值与手搓等价按钮/弹窗容器（`ADR-0016`），尊重 `reduced_motion`。

## Goals / Non-Goals

- **Goals**：
  - 让「回顾」与「动态浏览」（并复用同一基础设施覆盖「推荐」「榜单」「搜索」「发现子频道」）真实读写进度并在重新进入时提示可恢复。
  - 在顶部功能区与「更多 (···)」菜单提供稳定的「恢复进度」与「跳页」主动入口。
  - 顶部提示动效在超时或开始浏览后自动收起不遮挡内容，且收起后断点仍保留，按钮与「更多」菜单始终可点。
  - 同时兼容纵向瀑布流/信息流、横向分页流（`PtiloHorizontalFeedPager`）与回顾卡片栈。
- **Non-Goals**：
  - 不改动 Rust SQLite schema、不新增后端 RPC、不修改 `venire.DESIGN` 锁定路径、不重写现有瀑布流分桶算法。

## Decisions

1. **单一进度控制链路（复用 `PtiloFeedProgressController` + 新增共享 UI 宿主/动作构建器）**
   - 依据 `ADR-0016` 与 `venire.DESIGN` 的 `policy.reuse`，抽离可复用的 `ptilo_feed_navigation_controls.dart`，统一提供：
     - `PtiloFeedResumeTopBanner`：渲染顶部自动收起胶囊提示（重进进入 `promptExpanded`，超时按 `navigation.topNotificationDurationSeconds` 或默认 8s 回退至 `promptCollapsed`；定位中显示翻页进度与停止按钮；恢复后 3.5s 显示「回顶部」撤销）。
     - `buildPtiloFeedResumeActionSpec` / `buildPtiloFeedJumpActionSpec`：向 `PtiloTopBarPageHost` / `PtiloCustomizableActionGroup` 注入标准页面动作，按钮在 `promptExpanded` 时带温和徽标/脉动提示（`tokens.motion.roles.microEffect`，减弱动效时静态），`promptCollapsed` 后安静驻留。
     - `showPtiloFeedJumpDialog`：复用 `VenireDialogShell` + `showVenireOverlay`，按当前视图模式自适应呈现（横向页码跳转 / 纵向按项或百分比跳转 / 卡片栈按索引跳转）。
   - **Why**：避免在「回顾」「动态」「推荐」等 6 个页面重复编写相同的顶栏状态条、计时器与跳页弹窗代码。

2. **横向分页控制器与作用域（`PtiloHorizontalFeedPagerController` + `PtiloFeedPagerScope`）**
   - 为 `PtiloHorizontalFeedPager` 增加可选 `controller` 与 `PtiloFeedPagerScope` 继承作用域，暴露 `currentPage`、`pageCount`、`jumpToPage`、`jumpToItemIndex`，并在翻页时同步写入 `PtiloFeedProgressController`（记录 `pageIndex` 与该页首项 `approxIndex`）。
   - **Why**：`PtiloHorizontalFeedPager` 嵌套在 `PtiloSliverMasonryGrid` / `PtiloSocialFeedLayout` 内部，通过 `InheritedWidget` 作用域无需修改中间所有 Sliver 辅助函数的公开签名即可实现顶部按钮跳页与进度同步。

3. **「回顾」兼容既有 `scrollOffset` 快照**
   - `PtiloQuickReviewPage` 的 `CustomScrollView` 绑定真实 `ScrollController`，同时保留 `ctrl.saveViewportForBatch` 写入，并在初始化/切换批次时先尝试 `feed_progress.get`，若无记录且 `activeBatch.scrollOffset >= 140`（或栈模式 `scrollIndex > 0`）则用其播种检查点，确保升级后既有回顾进度立即可恢复；程序化恢复滚动期间屏蔽覆盖写入，防止归零冲掉进度。

4. **流键（StreamKey）与页面行为一致**
   - 动态浏览使用 `following:<restrict>:<media>`（兼容回退旧键 `following:<restrict>`）；回顾使用 `quick_review:<batchId>`；推荐/榜单/搜索/发现子频道分别绑定对应流键，遵守 `browsing.rememberFeedProgress` 与 `browsing.feedProgressResumeMode`（`BANNER` / `AUTO` / `MANUAL`）。

## Risks / Trade-offs

- **快速回顾批次变化或动态流顶部新增内容导致像素漂移**：通过锚点作品 ID + 邻近作品 ID + 最多 5 页自动加载兜底（已在 `PtiloFeedProgressController.resume` 实现），找不到再按比例/像素兜底，并在恢复后提供 3.5s「回顶部」一键撤销。
- **顶部功能区窄屏拥挤**：将 `resumeProgress` 与 `jumpPage` 注册为可自定义 `PtiloHeaderActionSpec`，依托 `PtiloCustomizableActionGroup` 的 `autoOverflow` 与用户自定义规则，在空间不足时自动折入「更多 (···)」菜单，不破坏移动端布局。
- **Out of scope**：本变更不覆盖云同步冲突界面、不重构 `PtiloDiscoverView` 看板小组件内部滚动、不批量更新迁移账本状态。
