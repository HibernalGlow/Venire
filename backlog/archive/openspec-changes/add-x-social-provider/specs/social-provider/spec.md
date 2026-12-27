# Spec Delta

## Purpose

为 Venire/Ptilo 提供统一的 X（Twitter）社交数据与互动契约，使 Rust 后端能够在不嵌入完整社交客户端的前提下查询帖子、用户和动态，并安全执行有限的账号动作。

## ADDED Requirements

### Requirement: X 连接器能力声明
系统 SHALL 为 X 连接器声明平台标识、认证状态、支持的读取能力、支持的写入能力和运行环境限制。

#### Scenario: 读取能力发现
- **WHEN** 上层请求 X 连接器能力描述
- **THEN** 返回值 SHALL 明确列出帖子搜索、用户搜索、动态读取、点赞和关注是否可用，并标出当前平台与认证限制

#### Scenario: 未认证能力发现
- **WHEN** X 连接器没有有效会话
- **THEN** 能力描述 SHALL 保留平台信息，并将需要账号的读取和写入能力标为不可用或需认证

### Requirement: X 会话导入与跨设备同步
系统 SHALL 支持浏览器 Cookie Editor JSON 导出，并在桌面端支持受控的系统浏览器登录与本机 Chromium 浏览器（Chrome / Arc / Brave / Edge / Vivaldi / Dia / Chromium）Cookie 自动获取。导入或自动获取后的会话 SHALL 严格在 Rust 进程内封装为加密 envelope 并进入安全存储，仅向上层返回不透明 session reference。

#### Scenario: 导入浏览器 Cookie JSON
- **WHEN** 用户提交浏览器 Cookie Editor JSON 导出
- **THEN** 系统 SHALL 校验 X 会话所需字段，生成不透明 session reference，并且不得把原始 JSON 或 Cookie 值写入普通设置、帖子、用户、日志或 QuickJS 参数

#### Scenario: 桌面端从本机浏览器自动获取会话
- **WHEN** 用户在桌面端显式触发系统浏览器登录或自动获取本机浏览器 X 会话
- **THEN** 系统 SHALL 仅在 Rust session broker 边界内读取已登录 Chromium 浏览器的 `auth_token` 与 `ct0` 并在内存中封包为加密 envelope，返回不透明 session reference；移动端 SHALL 返回不支持并引导使用加密同步或 Cookie JSON 导入

#### Scenario: 导入数据缺少会话字段
- **WHEN** Cookie Editor JSON 缺少 `auth_token` 或 `ct0`
- **THEN** 系统 SHALL 返回认证输入错误，并且不得发起 X 外部请求或创建半有效会话

#### Scenario: 已同步会话在移动端恢复
- **WHEN** 移动端收到已授权的加密 X 会话 envelope
- **THEN** 系统 SHALL 将其恢复到本地安全存储，并让 Rust X connector 使用同一份 session reference，不要求重新登录或读取移动端系统浏览器 Cookie

#### Scenario: 用户撤销会话
- **WHEN** 用户删除 X 会话或要求撤销同步
- **THEN** 系统 SHALL 删除本地安全存储和待同步的 X 会话 envelope，并使后续请求返回需要认证

### Requirement: X 帖子与用户查询
系统 SHALL 支持按关键词查询帖子、按关键词查询用户、读取用户动态，并返回统一的帖子、用户、分页游标和来源信息。

#### Scenario: 帖子搜索
- **WHEN** 调用方提交非空关键词和可选分页参数
- **THEN** 系统 SHALL 返回结构化帖子列表、来源为 X 的平台标识，以及可继续请求下一页的分页信息

#### Scenario: 搜索用户
- **WHEN** 用户按关键字搜索账号
- **THEN** 系统 SHALL 返回匹配的用户列表和下一页游标，不得用单条精确账号查询替代

#### Scenario: 用户动态
- **WHEN** 调用方提交用户标识和可选分页参数
- **THEN** 系统 SHALL 返回该用户可见的动态列表，并保留原始帖子标识、作者标识、时间和媒体引用

#### Scenario: 空查询参数
- **WHEN** 调用方提交空关键词或空用户标识
- **THEN** 系统 SHALL 返回参数错误，并且不得发起外部请求

### Requirement: X 账号互动
系统 SHALL 提供点赞、取消点赞、关注和取消关注的显式动作，并返回可区分的成功、认证失败、权限不足、限流和结果未知状态。

#### Scenario: 点赞成功
- **WHEN** 已认证账号对有效帖子标识发起点赞
- **THEN** 系统 SHALL 返回成功状态、平台标识和目标帖子标识

#### Scenario: 写操作认证失败
- **WHEN** 外部平台拒绝动作且原因是会话失效或缺少认证
- **THEN** 系统 SHALL 返回认证失败状态，不得把动作报告为成功

#### Scenario: 外部结果未知
- **WHEN** 请求在写操作完成前因超时或连接中断结束
- **THEN** 系统 SHALL 返回结果未知状态，并禁止自动重放可能产生重复副作用的动作

### Requirement: 认证与凭据隔离
X 连接器 SHALL 将会话凭据限制在 Rust session broker、进程内的受信任请求库和安全存储边界内，QuickJS 插件 SHALL NOT 自动读取浏览器 Cookie、宿主 Token、完整 Cookie 字符串或核心数据库。

#### Scenario: 宿主显式注入会话引用
- **WHEN** 宿主为一次 X 请求显式提供已授权 session reference
- **THEN** 连接器 SHALL 仅在该请求及其受控 transport 内解析会话，并不得把凭据写入普通帖子、用户或日志字段

#### Scenario: QuickJS 缺少会话
- **WHEN** QuickJS transport 未获得宿主显式会话
- **THEN** 系统 SHALL 返回需要认证状态，并不得尝试从运行环境或浏览器文件系统猜测 Cookie

#### Scenario: QuickJS 只接收会话引用
- **WHEN** QuickJS transport 获得宿主显式 session reference
- **THEN** 宿主 SHALL 在受控边界内解析会话，QuickJS 参数 SHALL 不包含 `auth_token`、`ct0` 或完整 Cookie 字符串

### Requirement: Transport 可替换且结果一致
系统 SHALL 允许 X 连接器在不改变上层契约的情况下升级或替换进程内的原生请求库，并统一解析数据与错误。

#### Scenario: 移动端请求
- **WHEN** 用户在移动端调用已支持的 X 能力
- **THEN** 系统 SHALL 复用与桌面相同的请求核心，不依赖独立可执行文件或插件读取浏览器数据

#### Scenario: 切换 transport
- **WHEN** 宿主将 X transport 从一种实现切换到另一种实现
- **THEN** 上层 SHALL 继续接收相同的帖子、用户、分页和动作结果模型，transport 特有错误 SHALL 被映射为统一错误类别

#### Scenario: transport 不可用
- **WHEN** 首选 transport 不存在、未安装或不支持当前平台
- **THEN** 系统 SHALL 返回明确的不可用状态，并不得静默调用不具备同等认证或写入语义的备用实现

### Requirement: X 连接器范围边界
本阶段 SHALL 只提供帖子和用户读取、点赞及关注，并由纯 Rust `TwikitTransport` 提供生产传输层（保持 xsh 与 Go Hub 停编、零 Go 编译）；不得把 X Developer API 计费、私信、发帖、回复、书签、媒体上传、内置 WebView 登录、移动端系统浏览器 Cookie 回读、手动粘贴零散 Cookie 或 Telegram 接入伪装成已支持能力。

#### Scenario: 请求未支持动作
- **WHEN** 调用方请求本阶段未声明的 X 动作
- **THEN** 系统 SHALL 返回明确的不支持状态，并且不得调用另一个 transport 猜测执行该动作

#### Scenario: 非产品用途限制
- **WHEN** 上层尝试把 X 数据用于模型训练、自动化群发或绕过平台风控
- **THEN** 连接器 SHALL 拒绝该用途，并保留正常查询与用户显式互动的边界

范围外（out of scope）见 X 连接器范围边界。
