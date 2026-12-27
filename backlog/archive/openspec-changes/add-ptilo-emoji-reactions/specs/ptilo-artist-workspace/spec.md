## ADDED Requirements

### Requirement: 画师工作区独立私人评价与可撤销一键应用
系统 SHALL 在画师工作区的 profile 区块下方独立展示画师自身 Emoji Reaction 行，并在严格保持下方作品网格隔离的同时提供用户主动触发且可撤销的「一键应用到该画师全部作品」操作。

#### Scenario: 画师自身评价展示与网格隔离
- **WHEN** 用户打开画师工作区并为该画师添加或查看画师级 Emoji Reaction
- **THEN** 画师自身 Emoji 胶囊 SHALL 展示在 profile 区块下方独立「我的评价」行（符合 `venire.DESIGN` 的 `components.artist_workspace` 视觉契约），下方作品网格中的作品卡片 SHALL NOT 显示画师级的 Reaction

#### Scenario: 主动触发一键应用到该画师全部作品
- **WHEN** 用户在画师工作区主动点击「应用到该画师全部作品」并确认弹窗
- **THEN** 系统 SHALL 将选定的画师 Emoji 批量写入该画师已加载作品的作品作用域并同步纳入本地留存，同时在底部提供 5 秒内可撤销本次批量写入的操作
