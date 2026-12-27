# 动态页推荐画师关注与折叠

## 1. 推荐卡片快捷关注
- [x] 1.1 在 `PtiloRecommendedArtistsWidget._buildArtistCard` 增加「关注/已关注」按钮，复用 `PtiloWorkspaceController.toggleFollowArtist` 与 `followedArtistIds`。
- [x] 1.2 按钮使用双语 tooltip 与 `AppGlyphs.personAdd`/`check`，不新增第二套关注状态。

## 2. 已关注折叠与开关
- [x] 2.1 拆分已关注/未关注画师；折叠开启时主列表仅保留未关注卡片，已关注画师渲染为头像 + 昵称 + 勾选的 `VenireAnimatedPill` 横向胶囊。
- [x] 2.2 在标题栏（`minimal`/`header` 的 `extraTrailing` 与 `ambient` 头部）加入折叠/展开图标按钮，状态持久化为 `following.recommendedArtistsCollapseFollowed`，默认开启；不占内容区高度。
- [x] 2.3 为 `VenireAnimatedPill` 增加可选 `leading` 槽位并在 Ptilo 胶囊中传入 `PtiloAvatarImage`。
- [x] 2.4 补齐中英翻译键：`recommend_artists_follow`、`recommend_artists_collapse_followed`、`recommend_artists_expand_followed`、`recommend_artists_all_followed`。

## 3. 测试与验证门禁
- [x] 3.1 新增 `vendor/ptilo/flutter/test/artwork-detail/ptilo_recommended_artists_follow_test.dart`，覆盖默认折叠、快捷关注、关闭折叠恢复完整卡片、再次折叠、设置持久化与 ambient 标题栏开关。
- [x] 3.2 `flutter analyze lib/features/library/ptilo_recommended_artists_widget.dart test/ptilo_recommended_artists_follow_test.dart` 无问题；`flutter analyze flutter/packages/venire_design_system/lib/src/ui/venire_chips_and_badges.dart` 仅保留文件既有的 `material.dart` 弃用提示。
- [x] 3.3 `flutter test test/ptilo_recommended_artists_follow_test.dart` 通过（920×216 小组件尺寸）。
- [x] 3.4 `openspec validate add-ptilo-recommended-artist-follow-collapse --strict` 通过；`ptilo_creator_dialogs_golden_test.dart` 的 `ptilo_recommended_artists_desktop_dark_energy` 存在与本变更无关的 174px 本地字体/字形漂移，已记录为既有环境差异。
