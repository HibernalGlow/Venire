## 1. 规格与设计核对

- [x] 1.1 完成强制发现（`openspec list --json`、`openspec/specs/`、`openspec/ids.yaml`、`venire.DESIGN`）并建立 `add-ptilo-feed-progress-resume-and-jump` 变更。

## 2. 进度控制器与横向分页控制器

- [x] 2.1 扩展 `PtiloFeedProgressCheckpoint` 与 `PtiloFeedProgressController`：支持 `pageIndex`、种子回退检查点（`seedFallbackCheckpoint`）、切回激活态提示（`activateView`）、超时遵循通知时长设置（`navigation.topNotificationDurationSeconds`），以及提示收起后仍可手动触发恢复；支持可空 `workspaceController` 以兼容独立预览/测试。
- [x] 2.2 扩展 `PtiloHorizontalFeedPager` 与 `ptilo_social_feed_layout.dart`：新增 `PtiloHorizontalFeedPagerController` 与 `PtiloFeedPagerScope`，支持外部跳页、按项映射页码、点击页码条触发跳页弹窗以及页码变更同步检查点。

## 3. 顶部功能区动作、自动收起提示与跳页弹窗

- [x] 3.1 在 `ptilo_top_bar_config.dart` 注册 `resumeProgress` 与 `jumpPage` 动作 ID。
- [x] 3.2 新增 `ptilo_feed_navigation_controls.dart`：实现 `PtiloFeedNavigationCoordinator`、`PtiloFeedResumeTopBanner`（自动收起动效、定位进度、3.5s 回顶部撤销、减弱动效降级）、`buildPtiloFeedResumeActionSpec`（含提示期间微脉冲徽标动效）、`buildPtiloFeedJumpActionSpec` 与 `showPtiloFeedJumpDialog`。

## 4. 接入浏览与回顾视图

- [x] 4.1 「回顾」（`PtiloQuickReviewPage` & `_QuickReviewExpressiveHeader`）：绑定 `ScrollController`、接入 `PtiloFeedNavigationCoordinator` 与 `PtiloFeedPagerScope`、回读既有 `scrollOffset`/`scrollIndex`、在顶栏动作与「更多」菜单挂载「恢复进度」和「跳页」、顶部挂载 `PtiloFeedResumeTopBanner`。
- [x] 4.2 「动态浏览」（`PtiloFollowingView`）：绑定 `ScrollController`、接入 `PtiloFeedNavigationCoordinator`（双向读写 `following:<restrict>:<media>` 并支持 `following:<restrict>` 回退与自动翻页加载）、替换为 `PtiloFeedResumeTopBanner`、接入顶部与「更多」菜单动作及 `PtiloFeedPagerScope`。
- [x] 4.3 复用到「推荐」「移动推荐」「榜单」「搜索」「发现子频道」主信息流视图。
- [x] 4.4 i18n 采用现有 `ptiloL10n` 双语辅助与现有 `t.ptilo.*` 词条，无需改动 `slang` JSON。

## 5. 验证与门禁

- [x] 5.1 新增并运行 `test/ptilo_feed_progress_and_jump_test.dart`（6 passed）、`test/ptilo_feed_header_alignment_test.dart`（2 passed）、`test/ptilo_top_bar_adaptive_merge_test.dart`（2 passed），共 10/10 passed。
- [x] 5.2 运行 `flutter analyze` 检查全部新增与改动文件（11 items, No issues found）。
- [x] 5.3 执行 `openspec validate --specs --strict`（8 passed）与 `openspec validate add-ptilo-feed-progress-resume-and-jump --strict`（valid）。
- [ ] 5.4 Unknown / Needs Verification：未执行真机/桌面端实际运行与 golden 截图对比；仓库工作区既有未提交重构导致的旧测试失败（`ptilo_quick_review_persistence_test.dart`、`ptilo_top_bar_persistence_test.dart`、`ptilo_cmp_control_metrics_test.dart`、`ptilo_notifications_bridge_test.dart`）不在本次改动范围内。
