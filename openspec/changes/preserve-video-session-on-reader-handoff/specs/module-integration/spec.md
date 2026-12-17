# Spec Delta

## ADDED Requirements

### Requirement: 跨模块视频会话交接
从作品详情页向 Reader 打开当前正在播放的视频时，模块间交接 SHALL 转移当前播放会话所有权，使 Reader 继续使用同一活动 transport、当前位置与播放状态，且不得重新打开视频源。

#### Scenario: Reader 接管正在播放的视频
- **WHEN** 用户从详情页对当前视频触发“在阅读器中打开”，且 Reader 请求的视频与活动播放会话匹配
- **THEN** Reader SHALL 接管原 transport 并保持当前位置和播放/暂停状态，不得重建 transport 或重新打开视频源

#### Scenario: 会话无法接管
- **WHEN** Reader 收到的视频与活动播放会话不匹配，或会话已不可用
- **THEN** Reader SHALL 使用常规播放初始化，并释放未被接管的旧会话，确保同一视频不会由两个活动 transport 同时播放

### Requirement: 详情页视频包含在 Reader 媒体请求中
当作品详情页提供“在阅读器中打开”操作时，当前作品的视频 URL SHALL 随作品媒体序列传递到 Reader，Reader SHALL 将该视频识别为可播放页面并匹配对应的播放会话。

#### Scenario: 从混合媒体作品打开视频页
- **WHEN** 当前视频来自包含图片和视频的作品，且用户从详情页打开 Reader
- **THEN** Reader SHALL 能导航到与详情页当前播放会话对应的视频页面

#### Scenario: Telegram 详情或气泡打开视频 Reader
- **WHEN** 用户从 Telegram 详情页或保活气泡打开当前正在播放的视频
- **THEN** Telegram SHALL 将当前视频会话句柄随 `OpenMediaRequest` 或工作区 Reader collection 传递
- **AND** Reader SHALL 接管同一 transport，不得为该视频重新打开 Telegram 流

#### Scenario: Telegram 混合媒体与评论区媒体
- **WHEN** Telegram Reader 集合包含图片、视频以及设置允许收录的评论区媒体
- **THEN** 只有当前详情视频对应的 Reader 页可以领取活动播放会话
- **AND** 其他图片或视频页 SHALL 继续按普通媒体解析，不得共享或抢占该会话
