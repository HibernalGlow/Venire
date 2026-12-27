# Spec Delta

## Purpose

为 Ptilo 提供内嵌 Rust 的 Telegram 个人账号能力，使用户能够独立登录并搜索、读取和发送会话消息，同时将账号凭据与消息数据限制在 Ptilo 自身的数据域内。

## ADDED Requirements

### Requirement: Telegram 个人账号登录与状态
系统 SHALL 支持使用 Telegram 个人账号完成登录，并将验证码与可选的两步验证密码作为独立步骤提交。

#### Scenario: 请求登录验证码
- **WHEN** 用户提交手机号并请求登录
- **THEN** 系统 SHALL 发起 Telegram 登录并返回下一步状态，且 SHALL NOT 要求用户安装 Telegram Desktop 或提供 tdata

#### Scenario: 提交验证码
- **WHEN** 登录流程等待验证码且用户提交有效验证码
- **THEN** 系统 SHALL 建立已认证会话，或返回需要两步验证的状态

#### Scenario: 提交两步验证密码
- **WHEN** Telegram 要求两步验证且用户提交有效密码
- **THEN** 系统 SHALL 完成登录并返回账号状态

#### Scenario: 登录凭据无效或过期
- **WHEN** Telegram 拒绝验证码、密码或已过期的登录步骤
- **THEN** 系统 SHALL 返回可区分且可重试的认证错误，SHALL NOT 把失败报告为已登录

### Requirement: Telegram 会话数据隔离
系统 SHALL 将 Telegram session 与本地会话数据保存在 Ptilo 项目数据目录，并提供显式退出与清除授权的行为。

#### Scenario: 保存账号会话
- **WHEN** Telegram 登录成功
- **THEN** 系统 SHALL 将 MTProto session 保存在 Ptilo 私有数据域，SHALL NOT 将其写入共享 Freya 数据、QuickJS 插件配置或日志

#### Scenario: 检查或退出账号
- **WHEN** 用户检查登录状态或请求退出
- **THEN** 系统 SHALL 返回当前认证状态，或撤销授权并清除本地 session

### Requirement: Telegram 会话和消息查询
系统 SHALL 支持读取用户可访问的会话、按名称搜索会话、查询消息并读取指定会话的历史消息。

#### Scenario: 搜索会话
- **WHEN** 已登录用户按名称或用户名搜索会话
- **THEN** 系统 SHALL 返回匹配会话的稳定标识、标题、会话类型与可用用户名

#### Scenario: 搜索消息
- **WHEN** 已登录用户提交消息查询，可选限定会话
- **THEN** 系统 SHALL 返回匹配消息及其会话标识、发送者、时间和文本，并区分空结果与请求失败

#### Scenario: 读取会话历史
- **WHEN** 已登录用户请求指定会话的历史消息及分页游标
- **THEN** 系统 SHALL 返回有序消息页与下一页游标，且 SHALL 保留 Telegram 返回的消息标识、发送者、时间、文本及回复关系

#### Scenario: 查询及读取消息图片
- **WHEN** 历史或搜索结果包含可显示的 Telegram 照片或图片文件
- **THEN** 系统 SHALL 保留说明文字并返回图片尺寸和剧透标识，列表不携带图片字节或下载凭据。已登录用户可按会话及消息标识异步读取有大小上限的预览或大图。拒绝错误会话、已删除、阅后即焚和未经主动打开的剧透内容。图片不写入共享存储或日志。


#### Scenario: 我的收藏与频道媒体作品
- **WHEN** 已登录用户读取我的收藏、其他会话或搜索结果
- **THEN** 系统 SHALL 以会话和消息标识联合区分作品，每条消息独立映射一件作品，保留作者、转发来源、说明、时间、话题标签和可用图像或视频尺寸。仅返回预览元数据，按需读取封面或视频片段，校验会话与消息归属并排除自毁媒体。禁止将私有媒体、访问引用或消息文字写入共享作品、播放记录或日志。

#### Scenario: 未登录时查询
- **WHEN** 未认证用户请求任何 Telegram 会话或消息查询
- **THEN** 系统 SHALL 返回明确的未认证错误，SHALL NOT 返回缓存数据伪装成实时结果

### Requirement: Telegram 文本消息发送
系统 SHALL 允许已登录用户向指定且可访问的会话发送文本消息，并报告 Telegram 返回的发送结果。

#### Scenario: 发送消息成功
- **WHEN** 已登录用户向指定会话提交非空文本
- **THEN** 系统 SHALL 返回已创建消息的标识与服务端时间

#### Scenario: 发送失败或目标不可访问
- **WHEN** Telegram 拒绝发送或目标会话无法解析
- **THEN** 系统 SHALL 返回失败状态与安全错误信息，SHALL NOT 将未确认的发送报告为成功

