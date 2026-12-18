## Purpose

让用户在任意站点内管理其他站点的搜索预设，并能在统一本地榜中按指定来源采集、继续和重新浏览作品，保持主站点及已有数据独立。

## ADDED Requirements

### Requirement: 预设的局部站点选择
预设列表 SHALL 默认跟随所在站点，允许独立选择其他站点或综合模式。保存与编辑 SHALL 明示并持久化具体站点，缺少来源的历史预设按 Pixiv 读取。

#### Scenario: 跨站浏览
- **WHEN** 用户从 Pixiv 局部选择 Danbooru
- **THEN** 只展示 Danbooru 的预设和对应操作，主导航保持 Pixiv，综合模式可查看所有来源及其归属

#### Scenario: 同名查询
- **WHEN** 用户保存与另一个站点同名的查询
- **THEN** 仅在所选站点内匹配更新目标，用户可通过编辑显式更改归属

### Requirement: 按预设站点采集
本地榜 SHALL 按持久化站点调用相应搜索，支持 Pixiv、Danbooru、Gelbooru，隔离各站断点和结果。无法支持的来源 SHALL 明确失败。

#### Scenario: 外站分页
- **WHEN** 在其他主站点下补采或续采 Booru 预设
- **THEN** 使用该站账号和分页规则，去重保存作品，重读时保留来源、原生编号和媒体地址

#### Scenario: 变更归属
- **WHEN** 已采集的预设改绑其他站点
- **THEN** 不把原站作品或断点当作目标站数据，不丢弃原站作品
