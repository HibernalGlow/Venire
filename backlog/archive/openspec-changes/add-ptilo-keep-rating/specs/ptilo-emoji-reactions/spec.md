## ADDED Requirements

### Requirement: 轮盘侧挂纵向评分柱
系统 SHALL 在调出 Emoji 评价轮盘时于轮盘侧边展示 Yoin 风格的纵向胶囊评分柱，支持 0.0–10.0（步进 0.1，满分显示 `10`，未评为空）连续评分与边缘自适应防越界布局。

#### Scenario: 边缘自适应镜像定位
- **WHEN** 用户在靠近屏幕右边缘的锚点触发轮盘（扇形向左展开）
- **THEN** 纵向评分柱 MUST 自动镜像放置于轮盘左侧，并与轮盘及底部清空槽一同夹紧在视口安全区内

#### Scenario: 按住拖甩一笔直达评分与清分
- **WHEN** 用户按住触发器并直接拖入纵向评分柱松手
- **THEN** 系统 MUST 提交松手位置对应的 0.1 精度评分并收起轮盘；若当前已有分数且拖入柱底 `Cookie9Sided` 警示清空槽后松手，系统 MUST 清除评分并提供撤销提示

#### Scenario: 常驻态连续操作
- **WHEN** 轮盘以常驻模式展开并点击或拖动纵向评分柱
- **THEN** 系统 MUST 立即提交评分或清分并更新显示，且保持轮盘浮层继续打开以便用户继续选择 Emoji

### Requirement: 评分持久化与双作用域留存联动
系统 SHALL 在 Rust SQLite 中以整数 `scoreTenths`（0..=100，保持 `PRAGMA user_version = 14`）持久化作品与画师双作用域评分，并与本地留存（Keep）状态统一联动。

#### Scenario: 作品打分自动纳入留存与清分自动退出
- **WHEN** 用户为尚未留存的作品打分
- **THEN** 系统 MUST 将该作品纳入本地留存并标记 `explicitKeep = false`；清除评分且作品无活跃 Emoji 时 MUST 自动退出留存，并返回 5 秒撤销凭证以恢复原评分及留存状态

#### Scenario: 有评分时移除最后一枚 Emoji 保留留存
- **WHEN** 用户移除某已评分作品的最后一枚 Emoji
- **THEN** 系统 MUST 维持该作品的本地留存状态，直到评分也被清除

#### Scenario: 跨站画师身份关联归并评分
- **WHEN** 多个平台的画师被关联为同一跨站身份
- **THEN** 系统 MUST 事务性将原平台键下的画师评分归并至 `identity:<id>` 并对旧键写入墓碑

### Requirement: 全端评分展示与快捷编辑入口
系统 SHALL 在作品卡片、详情页、画师工作区与完整选择器提供一致的评分视觉与编辑入口，且遵循 `venire.DESIGN` 实体形状契约。

#### Scenario: 卡片右上角 Cookie12 评分章与窄卡收敛
- **WHEN** 作品已评且在瀑布流/网格卡片渲染
- **THEN** 卡片右上角 MUST 展示 `Cookie12Sided` 评分章（无 Emoji 仅有评分时替代纯留存箱徽标），窄卡扣除徽标预算后 Emoji 胶囊不得溢出，点击徽标打开常驻轮盘与纵向评分柱

#### Scenario: 详情页、画师页锚定浮层与完整选择器横向评分条
- **WHEN** 用户点击详情页或画师工作区的评分章（含未评占位）
- **THEN** 系统 MUST 以锚定浮层弹出纵向评分柱与清空槽（桌面端不使用 BottomSheet）；打开完整选择器时顶部 MUST 展示 0.0–10.0 横向胶囊评分条

### Requirement: 留存仓评分排序、统一筛选与动态视图
系统 SHALL 支持按评分排序与按评分状态/区间筛选，并可保存为动态视图。

#### Scenario: 按评分升降序均将未评作品排在末尾
- **WHEN** 用户在留存仓或统一筛选中选择按评分降序或升序排列
- **THEN** 已评分作品 MUST 按 `scoreTenths` 排序，未评分作品无论升降序 MUST 恒排在末尾

#### Scenario: 评分筛选与纯留存语义隔离
- **WHEN** 用户筛选 `rated_only`、`unrated_only`、评分区间 `[min, max]` 或 `plain_keep_only`
- **THEN** `plain_keep_only` MUST 仅返回既无 Emoji 也无评分的留存作品，区间筛选 MUST 仅返回已评且落入闭区间的作品

### Requirement: 评分数据 WebDAV 云同步与 ZIP 备份
系统 SHALL 将 `ratings` 纳入 `emojiReactions` 同步域与 `emoji_reactions.json` 备份，执行基于 `updatedAt` 的三路 LWW 合并并维持 Keep 一致性。

#### Scenario: 三路 LWW 合并与恢复补齐 Keep
- **WHEN** 两台设备分别修改同一作品/画师评分或从 ZIP 恢复含活跃作品评分的备份
- **THEN** 合并 MUST 以最新 `updatedAt` 胜出（平局按 `remote_preferred` 决胜），且活跃作品评分恢复后 MUST 确保对应 Keep 行存在
