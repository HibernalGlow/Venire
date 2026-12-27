# 动态页推荐画师关注与折叠设计

## Context
`PtiloRecommendedArtistsWidget` 位于动态页空间小组件看板，当前使用 `VenireWidgetCardShell` + `VenireRecommendedCreatorCard` 展示推荐画师。关注状态与关注动作已存在于 `PtiloWorkspaceController.followedArtistIds` / `toggleFollowArtist`，无需新增后端契约。

## Goals / Non-Goals
- 在推荐卡片头部提供低干扰的快捷关注按钮，复用既有 M3 按钮与 `AppGlyphs.personAdd` / `check`。
- 已关注画师以「头像 + 昵称 + 勾选」紧凑胶囊折叠展示，避免在推荐主列表重复占据完整卡片。
- 折叠开关放在标题栏的折叠/展开图标按钮中并持久化；只在存在已关注画师时显示，避免额外占用内容区高度。
- 范围外（out of scope）：不改推荐排序/分页，不改全屏推荐面板，不新增设置页分区，不改 `.design` 视觉契约。

## Decisions
- **关注状态单一真源**：按钮直接读取 `followedArtistIds`，点击调用 `toggleFollowArtist`，沿用既有乐观更新、失败回调和设置持久化。
- **折叠开关放在标题栏**：`minimal`/`header` 模式接入 `extraTrailing`，`ambient` 模式接入 `_buildAmbientHeader`；仅在存在已关注画师时显示图标按钮，不新增内容区占位行。
- **紧凑胶囊复用公共组件**：为 `VenireAnimatedPill` 增加可选 `leading` 槽位，把 `PtiloAvatarImage` 作为头像放入，不再手搓头像胶囊。
- **折叠状态持久化**：使用 `Ptilo` 设置 KV 键 `following.recommendedArtistsCollapseFollowed`，默认 `true`，与既有小组件外观键同路径族。
- **空态与列表上限**：折叠时主列表最多保留 12 张未关注卡片；全部已关注时显示提示并保留下方胶囊栏。

## Risks / Trade-offs
- 折叠开启时，用户刚点关注的目标会立即从主列表移入下方胶囊，可能造成位置跳变；该行为正是折叠语义，且通过「已关注 N」胶囊与下方头像栏提供反馈。
- 紧凑胶囊仅提供进入画师页的入口，取消关注需进入画师页或关闭折叠后在卡片上操作，避免在窄胶囊里放置误触风险高的取消关注按钮。
- 内容区顶部胶囊占用约 34dp 高度；在 1 行跨度卡片上已通过 Widget 测试（920×216）验证无溢出，仍需真机窄屏触控核验。
