# ptilo-emoji-reactions Specification

## Purpose

定义 Ptilo 作品与画师的私人 Emoji Reaction 评价体系、与本地留存（Keep）统一的留存仓状态模型、固定方位肌肉记忆轮盘（含可选第二环）与完整选择器、卡片及多入口触发、统一筛选与动态保存视图，以及批量整理交互契约。

## ADDED Requirements

### Requirement: Emoji Reaction 与本地留存仓统一模型
系统 SHALL 将作品 Emoji Reaction 与本地留存（Keep）统一为一体化留存模型：为作品添加任意 Emoji SHALL 自动纳入本地留存，默认不触发远端站点收藏；存量 `ptilo_keeps` 与 `ptilo_account_keeps` 数据 SHALL 原地兼容为纯留存状态。

#### Scenario: 首次添加 Emoji 自动进入留存且默认不触发远端收藏
- **WHEN** 用户在默认设置（`reactions.autoBookmarkOnReact` 为关闭）下为未留存、未远端收藏的作品添加任意 Emoji Reaction
- **THEN** 系统 SHALL 立即写入该 Emoji 并将作品纳入本地留存仓，同时 SHALL NOT 发起任何远端 Pixiv 或站点收藏网络请求

#### Scenario: 开启自动收藏开关时的正向联动
- **WHEN** 用户在设置中开启 `reactions.autoBookmarkOnReact` 后为未远端收藏的作品添加 Emoji Reaction，随后又移除该 Emoji
- **THEN** 添加 Emoji 时系统 SHALL 同步触发一次远端收藏；移除 Emoji 时系统 SHALL NOT 反向取消远端收藏

#### Scenario: 兼容存量纯 Keep 与区分显式留存标志
- **WHEN** 系统读取存量 `ptilo_keeps` / `ptilo_account_keeps` 记录或用户点击 Keep 按钮切换纯留存状态
- **THEN** 存量与手动 Keep 记录 SHALL 标记为 `explicitKeep = true` 并归入留存仓「仅留存 / 未贴 Emoji」分组，系统 SHALL NOT 为其自动注入虚假 Emoji

#### Scenario: 移除最后一个 Emoji 时的留存去留与撤销
- **WHEN** 用户移除作品上最后一个 Emoji Reaction
- **THEN** 若该作品 `explicitKeep == true`，系统 SHALL 保留其纯留存状态；若 `explicitKeep == false`，系统 SHALL 自动退出本地留存，并在底部提示 5 秒内可撤销本次移除（撤销后同时恢复 Emoji 与留存状态）

#### Scenario: 封闭内置词表与自定义 Emoji 管理
- **WHEN** 用户浏览或管理 Reaction 词表
- **THEN** 系统 SHALL 提供 12 个内置 Emoji（喜欢/强烈/画风/构图/色彩/重看/好笑/触动/暗黑/设定/剧情/待定）与用户自建自定义 Emoji（支持 Unicode 字符或本地图片、必填展示名称、设置页排序优先级以及可选的 `equivalentTag` 搜索互通标签），SHALL NOT 铺开全量 Unicode 字符墙

### Requirement: 作品与画师双作用域隔离及跨站身份聚合
系统 SHALL 以 `(subjectType, subjectKey, emojiId)` 三元组物理隔离存储作品（`artwork`）与画师（`artist`）两套作用域的 Reaction；画师已关联跨站身份时 SHALL 共享统一身份键，未关联时按单站点键独立读写。

#### Scenario: 作品与画师作用域严格隔离
- **WHEN** 用户为某位画师添加或移除 Emoji Reaction，或查询任意作品的 Reaction
- **THEN** 作品作用域与画师作用域的查询与展示 SHALL 严格隔离，画师的 Reaction SHALL NOT 自动继承或污染其任何作品的数据

#### Scenario: 已关联跨站画师身份时共享评价并合并历史键
- **WHEN** 画师已存在关联的跨站 `ArtistIdentity`，或用户刚完成两个平台画师身份的关联
- **THEN** 系统 SHALL 将该画师的 Reaction 统一绑定到 `identity:<identity_id>` 跨站键，并将关联前各单站 `SourceHandle::key()` 下的既有画师 Reaction 合并去重到该跨站键下

#### Scenario: 未关联跨站身份时按单站键独立隔离
- **WHEN** 画师尚未建立跨站 `ArtistIdentity` 关联
- **THEN** 系统 SHALL 使用单站点规范键 `SourceHandle::key()`（如 `pixiv:123`、`kemono:fanbox:456`）独立存储与读取其画师评价

### Requirement: 肌肉记忆 Emoji 轮盘、可选第二环与完整选择器
系统 SHALL 提供基于固定方位以支持肌肉记忆的径向 Emoji 轮盘（默认 6 扇区、支持 4–8 自定义，并支持设置开启固定方位可选第二环）及完整选择器；动效与形状 SHALL 遵守 `venire.DESIGN` 的临界阻尼与超椭圆契约。

#### Scenario: 混合手势速甩与常驻多选
- **WHEN** 用户在触发入口按住并拖过中心死区方向阈值后松手，或短按入口/停留在中心死区松手
- **THEN** 拖甩松手 SHALL 立即切换目标扇区 Emoji 的选中状态并收起轮盘；短按或中心松手 SHALL 保持轮盘展开以支持连续点选多个 Emoji，不随每次选择立即关闭

#### Scenario: 固定方位内圈与可选第二环肌肉记忆
- **WHEN** 用户使用轮盘或切换最近使用的 Emoji，或在设置开启可选第二环后按住拖过外圈半径阈值
- **THEN** 内圈与可选第二环的方位槽位 SHALL 保持固定不随近期使用动态重排（第二环默认关闭，开启后同样支持 4–8 槽位自定义）；拖过外圈阈值时 SHALL 切换至第二环对应扇区并给出边界触觉反馈

#### Scenario: 边缘自适应、动效与无障碍降级
- **WHEN** 轮盘在贴近屏幕边缘打开，或系统开启减少动态效果 / 启用无障碍导航
- **THEN** 贴近边缘时轮盘 SHALL 自动切换为向内展开的扇形；动效 SHALL 遵守 `venire.DESIGN` 的 `tokens.motion.spring.overshoot` 零过冲与 `tokens.motion.reduced_motion`；无障碍导航下 SHALL 降级为 `tokens.motion.roles.overlayPopover` / `tokens.motion.roles.overlaySheet` 等价列表选择器且满足 `policy.a11y.target_size`

#### Scenario: 中心按钮打开完整选择器
- **WHEN** 用户点击或拖选轮盘中心 `⋯` 按钮（或详情页更多按钮）
- **THEN** 系统 SHALL 打开完整选择器面板，包含按名称/等价标签搜索框、当前作用域独立维护的「最近使用」（最多 12 项，不影响轮盘固定方位）、7 个 Ptilo 语义分组（喜爱/画风/构图/色彩/情绪/用途/其他）以及低频自定义 Emoji 创建入口

#### Scenario: 轮盘槽位下方默认显示含义与推特 Emoji 字体开关
- **WHEN** 用户打开 Emoji 轮盘或在详情页/卡片查看 Emoji 评价标记
- **THEN** Emoji 文本 SHALL 默认使用存放在 Freya 共享资源目录（`~/.freya/shared/resources/fonts/Twemoji.Mozilla.ttf`）的推特 Emoji（Twemoji）字体渲染（缺失或关闭开关时平滑回退系统 Emoji）；轮盘各槽位图标下方 SHALL 默认显示紧凑含义胶囊（`showSlotLabels` 默认开启，可在设置中一键关闭）

#### Scenario: Emoji 评价与轮盘设置并入「画框与卡片」连线舞台
- **WHEN** 用户打开「画框与卡片」设置页（引线 / 画布 / 列表模式）
- **THEN** 「Emoji 评价与轮盘」SHALL 作为 Expressive 节点卡片（`cards.reactions`）直接纳入主舞台连线系统，连接至主舞台实时评价与试滑轮盘锚点（`reactions`），使用紧凑切换胶囊（无传统 `SwitchListTile`）控制推特字体、下方含义、同步收藏、第二环与触感反馈，并通过按钮打开槽位与自定义 Emoji 详情管理弹窗

### Requirement: 作品卡片右上角胶囊、双入口触发与详情及快速回顾接入
系统 SHALL 在作品卡片接管右上角 Keep 徽标位展示 Emoji 胶囊（全样式统一零增高），提供 `[♥]` 长按拖甩与桌面 hover `[＋]` 双入口及菜单兜底，并在作品详情页与快速回顾操控轮盘中接入评价能力。

#### Scenario: 卡片右上角胶囊状态与三样式一致性
- **WHEN** 作品卡片在 `overlay`、`below` 或 `minimal` 样式下渲染且处于无评价、纯留存或有 Emoji 状态
- **THEN** 无留存且无 Emoji 时右上角 SHALL 完全隐藏；仅纯留存时 SHALL 显示原留存徽标；有 Emoji 时 SHALL 接管右上角显示最多 3 个按用户优先级排序的胶囊（使用 `venire.DESIGN` 的 `tokens.radius.full`）与 `+N` 折叠徽标（窄卡自动回退为聚合摘要胶囊），不显示数字计数且卡片高度零增加

#### Scenario: 卡片双入口触发与原有手势防冲突
- **WHEN** 用户短按卡片 `[♥]` 按钮、按住拖甩 `[♥]` 按钮、在桌面悬停/聚焦卡片点击 `[＋]`，或长按/右键触发卡片上下文菜单
- **THEN** 短按 `[♥]` SHALL 保持既有收藏切换与 3.2 秒画师快跳提示；按住拖甩 `[♥]` SHALL 唤出 Emoji 轮盘并在轮盘激活期间抑制画师快跳胶囊防重叠；桌面悬停或键盘聚焦 SHALL 显现轻量 `[＋]` 入口；上下文菜单（含右键、卡片本体长按与 `Shift+F10`）SHALL 提供「Emoji 评价」兜底入口且不与菜单冲突

#### Scenario: 点击卡片已有胶囊快捷移除与重开
- **WHEN** 用户点击卡片右上角已显示的单个 Emoji 胶囊（或 `+N` 徽标）
- **THEN** 点击单个 Emoji 胶囊 SHALL 立即移除该 Emoji 并弹出 5 秒撤销条；点击 `+N` 徽标 SHALL 展开该作品完整 Emoji 选择器

#### Scenario: 作品详情页常驻 Reaction 行与快速回顾接入
- **WHEN** 用户进入作品详情页，或在快速回顾页面（`PtiloQuickReviewPage`）将操控轮盘槽位绑定为 `openEmojiReaction` 并触发
- **THEN** 详情页 SHALL 在标题/操作区块呈现可换行且不折叠的 Reaction 行（空态仅保留轻量添加入口）；快速回顾操控轮盘 SHALL 允许绑定 `openEmojiReaction` 并在触发时唤出当前作品的 Emoji 轮盘

### Requirement: 统一筛选评价维度、动态保存视图与批量整理
系统 SHALL 扩展统一筛选器（`PtiloUnifiedFilter`）以支持跨作用域 Emoji 筛选与动态保存视图，将 `PtiloKeepView` 升级为 Emoji 留存仓，并在多选工作流中支持批量添加与按并集移除评价。

#### Scenario: 统一筛选器跨作用域筛选与活动胶囊联动
- **WHEN** 用户在统一筛选面板设置作品或画师的 Emoji 条件（支持任一、全部、排除模式以及「画师有 🎨 AND 作品有 🔥」跨作用域组合）
- **THEN** 筛选器 SHALL 即时过滤结果，并通过统一筛选状态栏输出可单独移除的评价筛选胶囊

#### Scenario: 保存筛选条件为动态视图
- **WHEN** 用户将当前筛选条件保存为动态视图（默认自动生成名称，支持重命名、编辑条件与删除）
- **THEN** 新满足条件的留存/评价作品 SHALL 自动出现在该视图中而无需手动归档；编辑或删除动态视图 SHALL NOT 修改或删除任何底层 Reaction 或 Keep 数据

#### Scenario: 留存仓升级为 Emoji 留存仓
- **WHEN** 用户打开本地留存仓页面（`PtiloKeepView`）
- **THEN** 顶部 SHALL 提供快捷 Emoji 筛选条、独立的「仅留存 / 未贴 Emoji」筛选分组以及已保存动态视图切换入口

#### Scenario: 批量多选添加与按并集移除评价
- **WHEN** 用户在多选模式下选中多件作品并触发「批量评价」或「批量移除评价」
- **THEN** 批量添加 SHALL 增量写入选中的 Emoji 而不覆盖每件作品既有的其他评价；批量移除 SHALL 展示选中作品当前已有的 Emoji 并集供勾选移除，并支持 5 秒撤销
