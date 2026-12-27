# Spec Delta

## Purpose

为 Ptilo 提供 Telegram 消息链接的直接查看与预览样式偏好，使用户能从消息正文或预览卡片进入目标内容，并按阅读密度调整预览。

## ADDED Requirements

### Requirement: Telegram 消息内链样式与预览偏好可自定义
系统 SHALL 提供下划线、胶囊、加粗和弱化四种消息内链样式，以及卡片、紧凑和隐藏三种预览模式，并持久化用户选择。默认样式为下划线，默认预览为卡片。

#### Scenario: 保存消息内链样式
- **WHEN** 用户在 Telegram 设置中选择一种消息内链样式或预览模式
- **THEN** 系统 SHALL 立即应用选择并保存到 `telegram.linkStyle` 与 `telegram.linkPreviewStyle`

#### Scenario: 恢复已保存样式
- **WHEN** 用户重新打开 Telegram
- **THEN** 系统 SHALL 恢复已保存的消息内链样式、预览模式和外链确认偏好，未知值回退到默认值

#### Scenario: 隐藏链接预览
- **WHEN** 用户将链接预览模式设为隐藏
- **THEN** 系统 SHALL 隐藏预览卡片，仍保留消息正文中链接的样式与点击行为

### Requirement: Telegram 消息深链打开目标消息气泡
系统 SHALL 解析带会话与消息标识的 Telegram 深链，并默认在独立气泡中打开目标消息及其附近上下文。

#### Scenario: 打开公开频道消息链接
- **WHEN** 用户点击指向可访问用户名会话中指定消息的 Telegram 链接
- **THEN** 系统 SHALL 解析会话与消息标识，打开该会话的独立消息气泡，并显示目标消息附近的历史

#### Scenario: 打开私有频道消息链接
- **WHEN** 用户点击包含私有频道标识与消息标识的 Telegram 链接，且该会话可访问
- **THEN** 系统 SHALL 在独立消息气泡中打开目标消息及其附近上下文

#### Scenario: 链接没有消息标识
- **WHEN** 用户点击只指向 Telegram 会话的内部链接
- **THEN** 系统 SHALL 打开对应会话，且 SHALL NOT 创建目标消息气泡

#### Scenario: 目标不可解析或不可访问
- **WHEN** 系统无法解析链接指向的会话或消息
- **THEN** 系统 SHALL 保留可用的会话打开行为，或将无法处理的链接交给外部链接处理器，且 SHALL NOT 打开错误消息

### Requirement: Telegram 消息搜索命中后自动打开搜索气泡
系统 SHALL 在全局消息搜索或频道、论坛会话内搜索返回至少一条结果后，自动创建或聚焦对应查询的全屏工作区气泡，并保留查询范围和查询词。

#### Scenario: 全局搜索得到结果
- **WHEN** 用户执行非空全局消息搜索且至少返回一条结果
- **THEN** 系统 SHALL 自动保存并打开或聚焦全屏显示查询结果的全局 Telegram 搜索气泡

#### Scenario: 频道或论坛搜索得到结果
- **WHEN** 用户执行非空频道或论坛会话搜索且至少返回一条结果
- **THEN** 系统 SHALL 自动保存并打开或聚焦保留原会话标识和查询词的全屏 Telegram 搜索气泡

#### Scenario: 搜索无结果
- **WHEN** 用户执行搜索且结果为空
- **THEN** 系统 SHALL 保持当前搜索页面，且 SHALL NOT 创建搜索气泡

#### Scenario: 搜索气泡转为悬浮时默认折叠侧栏
- **WHEN** 用户将已保存的 Telegram 搜索气泡切换为悬浮形态
- **THEN** 系统 SHALL 默认折叠侧栏，同时允许用户手动展开

#### Scenario: 搜索气泡恢复结果
- **WHEN** 自动打开的搜索气泡再次执行查询
- **THEN** 系统 SHALL 在该气泡中显示结果，且 SHALL NOT 再次创建同范围、同查询的重复气泡

