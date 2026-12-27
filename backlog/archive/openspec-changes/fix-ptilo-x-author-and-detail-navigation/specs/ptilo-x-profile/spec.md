## ADDED Requirements

### Requirement: 从作品打开 X 作者资料
系统 SHALL 复用当前 X 站点会话加载作者资料与动态，查询失败时提供重试。

#### Scenario: 数字标识查询失败
- **WHEN** 作者数字标识查询失败且仍有有效会话与作者用户名
- **THEN** 系统 SHALL 仅在用户名查询返回相同数字标识时采用该资料。

#### Scenario: 切换动态标签
- **WHEN** 用户切换标签后继续加载原列表
- **THEN** 系统 SHALL 使用原列表的作者和标签分页。
