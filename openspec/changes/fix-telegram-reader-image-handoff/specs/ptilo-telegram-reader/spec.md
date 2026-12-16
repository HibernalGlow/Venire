# Spec Delta

## ADDED Requirements

### Requirement: Telegram 气泡媒体交给工作区阅读器

当 Telegram 嵌入气泡中的媒体被请求打开时，页面 SHALL 通过工作区拥有的 Reader collection 回调移交媒体，并保持媒体解析器资源有效到 Reader 会话结束。

#### Scenario: 气泡中的单项媒体打开
- **WHEN** 用户在 Telegram 气泡中点击一张图片或视频
- **THEN** Telegram SHALL 将该媒体作为 Reader collection 的首项交给工作区，并由 Reader 会话关闭回调释放临时资源

### Requirement: Telegram 讨论区媒体收录

当 Telegram Reader 的讨论区媒体设置开启时，Reader SHALL 在频道原帖媒体之后，按讨论区消息顺序追加可读媒体，并按原帖与评论消息分组展示缩略图；用户切换到后续消息组时，之前的组 SHALL 自动折叠。该设置默认关闭并持久化。

#### Scenario: 设置关闭
- **WHEN** Telegram 讨论区媒体收录设置关闭
- **THEN** Reader SHALL 仅包含频道原帖的媒体

#### Scenario: 设置开启且频道帖子有评论
- **WHEN** 设置开启且频道帖子关联讨论消息
- **THEN** Reader SHALL 将原帖媒体和讨论消息媒体按消息顺序分组连续呈现

#### Scenario: 切换评论媒体缩略图组
- **WHEN** 用户切换到某一评论消息的缩略图组
- **THEN** Reader SHALL 展开当前消息组并折叠之前已离开的消息组
