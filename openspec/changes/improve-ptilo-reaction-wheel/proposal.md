# Proposal

## Why
手机上添加作品或画师评价可能直接弹出列表。固定槽位也让刚创建或刚用过的 Emoji 需要反复进入完整选择器查找。

## What Changes
- BEHAVIOR / VISUAL。触摸直接展示同心扇区，整块可点可滑。保留读屏列表、常驻多选和中心更多。
- 固定槽位外追加独立快捷弧，优先展示新建自定义项和当前作用域的最近使用项。

## Capabilities

### New Capabilities
无。

### Modified Capabilities
- `ptilo-emoji-reactions` 沿用未归档的 `add-ptilo-emoji-reactions` 能力，追加触摸和快捷弧要求。

## Impact
涉及 `feature.ptilo.emoji_reaction_radial_wheel`、`feature.ptilo.emoji_reaction_card_and_surfaces` 和 `feature.ptilo.artist_workspace_reactions`。共享轮盘负责布局，Ptilo 提供现有目录、最近记录与操作。

Out of scope 包括修改持久化协议、重排固定槽、批量生成其他 capability 和迁移验收。
