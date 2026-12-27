# ptilo-artist-workspace Specification (Delta)

## ADDED Requirements

### Requirement: 外部画师简介与跨平台身份抽取展示
系统 SHALL 自动从外部站点提供的画师档案、Wiki、创作者链接、帖子来源以及 Pixiv 用户简介中抽取作者简介、别名与跨平台身份（包括但不限于 Pixiv、X/Twitter、Fanbox、Patreon、Fantia、Skeb 等），并在画师工作区的「资料」区块、画师横幅简介摘要与托管创作者页展示；点击可打开对应站内工作区或外部链接，并支持复制平台 ID。

#### Scenario: 外站画师加载简介与跨平台身份
- **WHEN** 用户打开一个外部站点画师工作区或切换到其「资料」区块
- **THEN** 系统 SHALL 经真实后端解析并展示站点提供的简介/Wiki、别名列表及已识别的所有平台身份条目，且 SHALL NOT 将 Pixiv 作品链接（如 `pixiv.net/artworks/<id>`）误判为 Pixiv 画师 UID

#### Scenario: 从 Fanbox 归档推导 Pixiv UID
- **WHEN** 创作者归档来源（Pawchive / Kemono / Coomer）的 `service` 为 `fanbox` 且创作者 ID 为纯数字
- **THEN** 系统 SHALL 自动推导出对应的 `pixiv` 平台数字 UID 身份并参与聚合与持久化

### Requirement: 默认提供 Pixiv Glyph 跳转能力
系统 SHALL 在非 Pixiv 画师区域（画师横幅、画师顶栏操作、作品详情作者胶囊旁及托管创作者页）默认渲染 Pixiv 矢量 glyph 按钮；按钮视觉与尺寸 SHALL 遵守 `venire.DESIGN` 与共享 glyph 契约。

#### Scenario: 已解析到 Pixiv UID 时直接跳转
- **WHEN** 该外部画师已关联或持久化至少一个数字 Pixiv UID，且用户点击 Pixiv glyph 按钮
- **THEN** 系统 SHALL 直接打开该 UID 对应的站内 Pixiv 画师工作区

#### Scenario: 未解析到 Pixiv UID 时默认搜索
- **WHEN** 尚未解析到 Pixiv UID，且用户点击 Pixiv glyph 按钮
- **THEN** 系统 SHALL 以画师常用名或标签关键词默认打开站内 Pixiv 画师搜索视图

### Requirement: 独立于关注的跨平台身份持久化
系统 SHALL 在后台 SQLite 存储中持久保存每次解析、查看或关注动作收集到的所有画师平台 ID、别名、原始链接与简介元数据；关注与否及取消关注 SHALL NOT 删除或清空已收集的平台 ID，并 SHALL 提供按身份、工作区 ID 或平台键查询与列举的后端契约。

#### Scenario: 未关注状态下收集并持久保存平台 ID
- **WHEN** 用户仅浏览或解析外站画师或详情（尚未点击关注）
- **THEN** 系统 SHALL 将识别到的全部平台 ID 与画师元数据写入 SQLite 并支持后续查询

#### Scenario: 取消关注不丢失平台 ID
- **WHEN** 用户取消关注任一 Pixiv 或外站画师
- **THEN** 系统 SHALL 仅移除关注关系，SHALL NOT 删除已采集并持久化在数据库中的跨平台身份与平台 ID 记录
