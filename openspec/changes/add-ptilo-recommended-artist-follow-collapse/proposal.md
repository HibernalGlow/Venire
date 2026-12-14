# 动态页推荐画师快速关注与已关注折叠

## Why
动态页的推荐画师目前只能进入画师页后关注；推荐列表里已关注的画师又会继续占据完整卡片位置，降低发现新画师的效率。需要在推荐卡片上直接关注，并把已关注画师收拢为更紧凑的展示。

## What Changes
- 变更分类：FEATURE、BEHAVIOR、VISUAL。
- 动态页「推荐画师」未关注卡片新增「关注」按钮，点击调用既有 `toggleFollowArtist` 后端真源并即时切换为「已关注」。
- 已关注画师默认折叠：从完整推荐卡片列表中移出，改为带画师头像、昵称与勾选标记的横向紧凑胶囊。
- 折叠开关放在小组件标题栏：存在已关注画师时显示折叠/展开图标按钮（折叠态高亮），点击在折叠与展开间切换，不额外占用内容区高度；状态持久化为 `following.recommendedArtistsCollapseFollowed`，默认开启。
- 推荐画师全部已关注时，主区域显示提示文案，已关注画师仍在下方胶囊栏可点开。
- 折叠模式仍保留最多 12 张未关注推荐卡片；关闭折叠时恢复原有全部卡片列表与「已关注」按钮文案。

## Capabilities
### New Capabilities
- `ptilo-following-recommended-artists`：动态页推荐画师的快捷关注、已关注画师紧凑折叠表示与折叠开关持久化。

### Modified Capabilities
无。

受影响 ID：`openspec/ids.yaml` 当前没有动态页推荐画师的既有条目；本变更以新增 capability 的 Requirement 标题作为后续稳定 ID 锚点。

## Impact
涉及 `vendor/ptilo/flutter/lib/features/library/ptilo_recommended_artists_widget.dart`、Ptilo 中英翻译表及 `venire_design_system` 的 `VenireAnimatedPill` 可选前置内容槽位。范围外（out of scope）：不改变推荐算法与分页协议，不改动画师详情页/推荐画师全屏面板，不新增设置页独立分区，不批量生成其他 capability。
