# Spec Delta

## ADDED Requirements

### Requirement: 跨模块视频会话交接
当作品详情页向 Reader 打开当前视频，且两处支持共享播放器 surface 时，模块间交接 SHALL 将同一个有状态的视频播放器控件显示在 Reader 对应的视频区域，并保留原有播放会话、当前位置与播放状态。详情区域与 Reader SHALL NOT 同时显示或驱动该视频控件。

#### Scenario: Reader 显示详情页的同一视频控件
- **WHEN** 用户从详情页对当前视频触发“在阅读器中打开”，且 Reader 视频页与详情视频 surface 的媒体身份匹配
- **THEN** Reader SHALL 显示详情页使用的同一个视频播放器控件，且原有播放会话、当前位置和播放/暂停状态 SHALL 保持不变
- **AND** 视频控件 SHALL 从详情显示区域移出，不得在 Reader 中重新创建播放会话或重新打开视频源

#### Scenario: Reader 请求不匹配的视频
- **WHEN** Reader 视频页的媒体身份与详情视频 surface 不匹配，或该 surface 已不可用
- **THEN** Reader SHALL 使用该视频页原有的播放初始化路径，且 SHALL NOT 抢占详情视频 surface

### Requirement: 详情页视频包含在 Reader 媒体请求中
当作品详情页提供“在阅读器中打开”操作时，当前作品的视频 URL SHALL 随作品媒体序列传递到 Reader，Reader SHALL 将该视频识别为可播放页面并在该页匹配对应的播放器 surface。

#### Scenario: 从混合媒体作品打开当前视频页
- **WHEN** 当前视频来自包含图片和视频附件的作品，且用户从详情页打开 Reader
- **THEN** 图片和视频 SHALL 按作品媒体序列进入 Reader，初始页 SHALL 对应详情页当前视频
- **AND** 只有该匹配视频页 SHALL 显示详情页移入的同一个视频播放器控件

#### Scenario: Telegram 详情或气泡打开视频 Reader
- **WHEN** 用户从 Telegram 详情页或保活气泡打开当前正在播放的视频
- **THEN** Telegram SHALL 将当前视频 surface 及对应作品 ID 随 `OpenMediaRequest` 或工作区 Reader collection 传递
- **AND** Reader SHALL 将同一个视频播放器控件移入匹配视频页，不得为该视频重复打开 Telegram 流

#### Scenario: Telegram 混合媒体与评论区媒体
- **WHEN** Telegram Reader 集合包含图片、视频以及设置允许收录的评论区媒体
- **THEN** 只有当前详情视频对应的 Reader 页可以显示详情视频 surface
- **AND** 其他图片、其他视频或评论区媒体 SHALL 继续按普通媒体解析，不得共享或抢占该 surface
