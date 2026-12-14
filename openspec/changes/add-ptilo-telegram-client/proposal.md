# Proposal

## Why

用户已明确要求用个人 Telegram 账号，并选择已 fork 的 `tgcli` 作为代码基础，接入形态为 Rust 内嵌能力。当前 fork 只有 CLI binary，Ptilo Rust 无法复用其登录与 MTProto 客户端，用户也无法通过 Ptilo 完成会话搜索、消息读取和发送。

## What Changes

- 对可访问的照片与 JPEG、PNG、WebP 图片文件提供按消息读取的预览和大图。
- 将 fork 的 MTProto 客户端能力整理为可复用 Rust library，同时保留 `tgcli` 命令行入口。
- 在 Ptilo Rust 后端接入个人账号认证流程，包括发起登录、提交验证码、按需提交两步验证密码、检查登录状态与退出。
- 在 Ptilo Rust 契约中提供聊天搜索、消息搜索、会话历史读取与文本消息发送，并将 Telegram session 独立保存在 Ptilo 数据目录。
- Flutter 与 CMP 调用统一的 Ptilo Rust 能力，耗时网络操作经过异步生成绑定，不引入外部 CLI 运行时。
- 明示使用 fork 公开的共享 `api_id` / `api_hash` 所带来的 Telegram 条款、账号风控与服务可用性风险。
- 提供每条消息的作品资料、视频封面和按需播放能力，区分本人收藏与普通私聊。

## Capabilities

### New Capabilities
- `ptilo-telegram`: Ptilo 内嵌 Telegram 个人账号连接、会话认证、聊天/消息搜索读取及发送行为。

### Modified Capabilities
- `backend-contracts`: 新增 Telegram Rust-first 能力路由与异步调用要求，不为其增加 Kotlin 业务实现或失败重放。

## Impact

- 变更分类：`FEATURE`、`ARCHITECTURE`、`INTEGRATION`。
- `vendor/tgcli` fork：新增可复用 library API，并保持 CLI 行为可用。
- `vendor/ptilo/rust`：修改 workspace、core/engine 与 FRB/UniFFI 绑定，增加 Telegram 客户端门面和测试。
- `bridges/ptilo_bridge` 与 Ptilo Flutter/CMP 适配：仅接入生成绑定并转换契约，不重复实现 Telegram 逻辑。
- 本地账号数据限定在 Ptilo 项目目录下；Telegram session 与消息内容不得写入共享 Freya 区或 QuickJS 插件配置。
- 验证以离线契约/序列化/路由测试和跨平台编译为主，不使用真实账号执行登录或发送消息。

## Out of Scope

- X/Twitter 连接器及与 Telegram 的统一社交模型。
- Bot API、tdata 导入、外部 `tgcli` 子进程、通用附件下载、实时 daemon、群组管理和频道管理。
- 获得 Telegram 自有 `api_id`、公开分发合规审查或规避共享凭据限制。
- 其他后端能力路由改写、Telegram Kotlin 业务实现、批量同步或重组其他 capability。
- 向 QuickJS 插件暴露 Telegram 消息或凭据。
- 批量生成其他 capability 规格或迁移账本条目。
