# Spec Delta

## Purpose

为 Ptilo 提供 Telegram 消息链接的直接查看与预览样式偏好，使用户能从消息正文或预览卡片进入目标内容，并按阅读密度调整预览。

## ADDED Requirements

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

### Requirement: 链接预览显示模式可自定义并持久化
系统 SHALL 提供标准、紧凑和隐藏三种消息链接预览模式，默认使用标准模式，并保存用户选择以供后续会话恢复。

#### Scenario: 选择紧凑预览
- **WHEN** 用户将链接预览模式设为紧凑
- **THEN** 系统 SHALL 以较低信息密度显示预览标题与来源，并持久化该选择

#### Scenario: 隐藏链接预览
- **WHEN** 用户将链接预览模式设为隐藏
- **THEN** 系统 SHALL 隐藏预览卡片，仍保留消息正文中链接的样式与点击行为

#### Scenario: 恢复已保存模式
- **WHEN** 用户再次打开 Telegram 或重启应用
- **THEN** 系统 SHALL 恢复最近保存的链接预览模式；没有已保存值时 SHALL 使用标准模式

## Out of Scope

- 抓取或生成 Telegram 未提供的网页预览元数据。
- 改变普通网页链接的外部打开策略、Telegram 消息发送或编辑行为。
- 批量创建其他 capability 规格或更新迁移账本。
