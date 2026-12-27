## ADDED Requirements

### Requirement: Telegram 会话头像

Telegram 会话列表、会话搜索结果和当前会话标题栏在 peer 有头像时 SHALL 显示已授权读取的 Telegram 头像。

#### Scenario: 频道有头像
- **WHEN** 已授权的会话列表或会话搜索包含有头像的频道
- **THEN** 频道头像 SHALL 使用现有语义频道形状显示受限的 Telegram 照片字节

#### Scenario: 头像缺失或不可用
- **WHEN** peer 没有头像，或照片读取失败
- **THEN** UI SHALL 保留现有首字母或语义图标占位图，且会话仍可正常使用

#### Scenario: 会话隔离
- **WHEN** Telegram 会话退出或会话列表被替换
- **THEN** 新列表 SHALL NOT 复用先前会话的头像字节
