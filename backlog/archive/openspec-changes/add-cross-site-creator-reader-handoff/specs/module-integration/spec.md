## ADDED Requirements

### Requirement: 来源媒体集合移交 Rossi Reader
宿主 SHALL 允许具备媒体解析能力的来源页面将按当前来源顺序排列的媒体作品集合移交给 Rossi Reader，并保留来源标题、作品顺序和可用的后续分页能力。纯文本或无法解析媒体的条目 SHALL 不进入 Reader 集合。

#### Scenario: 创作者资料页移交媒体作品
- **WHEN** 用户从通用创作者资料页或 X 用户资料的媒体内容发起移交
- **THEN** Rossi Reader SHALL 按资料来源的顺序打开可解析作品，并在来源提供更多作品时继续加载

#### Scenario: Telegram 媒体资料或搜索结果移交
- **WHEN** 用户从 Telegram 频道/聊天媒体资料、全局消息搜索或频道内消息搜索发起移交
- **THEN** Reader SHALL 按 Telegram 返回顺序打开可读取的图片或视频消息，并保留每条消息的来源解析能力

#### Scenario: 集合为空或条目无可读媒体
- **WHEN** 当前来源集合没有可解析的媒体作品
- **THEN** 系统 SHALL 禁用或隐藏移交动作，且 SHALL NOT 打开空白 Reader
