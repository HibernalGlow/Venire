# 评价轮盘

## Purpose
补充 Ptilo 的作品与画师评价触摸方式，让使用者在固定位置连续点选或一次滑选，并在下次打开时直接找到新建或最近使用的表情。Out of scope 包括评价存储与收藏策略。

## MODIFIED Requirements

### Requirement: 肌肉记忆 Emoji 轮盘、可选第二环与完整选择器
系统 SHALL 提供基于固定方位以支持肌肉记忆的径向 Emoji 轮盘（默认 6 扇区、支持 4–8 自定义，并支持设置开启固定方位可选第二环）及完整选择器；动效与形状 SHALL 遵守 `venire.DESIGN` 的临界阻尼与超椭圆契约。

系统 SHALL 在同心轮盘上按每圈实际项目数等分可用角度，保留固定槽位顺序，支持整块扇区命中。此要求细化 `add-ptilo-emoji-reactions` 的轮盘，最近记录可用于独立快捷弧。

#### Scenario: 触摸添加评价
- **WHEN** 用户点作品或画师添加评价，或从卡片长按菜单选择评价
- **THEN** 直接展示轮盘，中心更多进入完整选择器，外部点按收起，读屏激活仍可使用列表

#### Scenario: 滑选和连选
- **WHEN** 用户按住拖入可见扇区松手或在常驻轮盘点选扇区
- **THEN** 滑选一次切换并关闭，停在中心松手保留轮盘，点选支持连续切换，打开期间固定每个扇区对应的表情
- **AND** 靠边时扇区向内展开并避开系统遮挡，未绘制方向不触发评价，动效遵守 venire.DESIGN 的 `tokens.motion.roles.overlayPopover` 和 `tokens.motion.reduced_motion`

#### Scenario: 再次使用新建或最近的表情
- **WHEN** 用户保存自定义表情或用过固定槽以外的表情，再次打开轮盘，包括重新启动并加载目录后
- **THEN** 固定圈之外的快捷弧 SHALL 优先包含最新自定义项和当前作用域最近使用项，最多六项，去重并跳过已删除和固定圈可见项
- **AND** 没有候选则隐藏快捷弧，用户设置的第二圈和作品、画师各自的使用历史保持独立

#### Scenario: 混合手势速甩与常驻多选
- **WHEN** 用户在触发入口按住并拖过中心死区方向阈值后松手，或短按入口/停留在中心死区松手
- **THEN** 拖甩松手 SHALL 立即切换目标扇区 Emoji 的选中状态并收起轮盘；短按或中心松手 SHALL 保持轮盘展开以支持连续点选多个 Emoji，不随每次选择立即关闭

#### Scenario: 固定方位内圈与可选第二环肌肉记忆
- **WHEN** 用户使用轮盘或切换最近使用的 Emoji，或在设置开启可选第二环后按住拖过外圈半径阈值
- **THEN** 内圈与可选第二环的方位槽位 SHALL 保持固定不随近期使用动态重排（第二环默认关闭，开启后同样支持 4–8 槽位自定义）；拖过外圈阈值时 SHALL 切换至第二环对应扇区并给出边界触觉反馈

#### Scenario: 边缘自适应、动效与无障碍降级
- **WHEN** 轮盘在贴近屏幕边缘打开，或系统开启减少动态效果 / 启用无障碍导航
- **THEN** 贴近边缘时轮盘 SHALL 自动切换为向内展开的扇形；动效 SHALL 遵守 `venire.DESIGN` 的 `tokens.motion.spring.overshoot` 零过冲与 `tokens.motion.reduced_motion`；读屏语义激活时 SHALL 降级为 `tokens.motion.roles.overlayPopover` / `tokens.motion.roles.overlaySheet` 等价列表选择器且满足 `policy.a11y.target_size`

#### Scenario: 中心按钮打开完整选择器
- **WHEN** 用户点击或拖选轮盘中心 `⋯` 按钮（或详情页更多按钮）
- **THEN** 系统 SHALL 打开完整选择器面板，包含按名称/等价标签搜索框、当前作用域独立维护的「最近使用」（最多 12 项，不影响轮盘固定方位）、7 个 Ptilo 语义分组（喜爱/画风/构图/色彩/情绪/用途/其他）以及低频自定义 Emoji 创建入口

#### Scenario: 轮盘槽位下方默认显示含义与推特 Emoji 字体开关
- **WHEN** 用户打开 Emoji 轮盘或在详情页/卡片查看 Emoji 评价标记
- **THEN** Emoji 文本 SHALL 默认使用存放在 Freya 共享资源目录（`~/.freya/shared/resources/fonts/Twemoji.Mozilla.ttf`）的推特 Emoji（Twemoji）字体渲染（缺失或关闭开关时平滑回退系统 Emoji）；轮盘各槽位图标下方 SHALL 默认显示紧凑含义胶囊（`showSlotLabels` 默认开启，可在设置中一键关闭）

#### Scenario: Emoji 评价与轮盘设置并入「画框与卡片」连线舞台
- **WHEN** 用户打开「画框与卡片」设置页（引线 / 画布 / 列表模式）
- **THEN** 「Emoji 评价与轮盘」SHALL 作为 Expressive 节点卡片（`cards.reactions`）直接纳入主舞台连线系统，连接至主舞台实时评价与试滑轮盘锚点（`reactions`），使用紧凑切换胶囊（无传统 `SwitchListTile`）控制推特字体、下方含义、同步收藏、第二环与触感反馈，并通过按钮打开槽位与自定义 Emoji 详情管理弹窗
