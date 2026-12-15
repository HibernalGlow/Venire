# Proposal

## Why

Ptilo 在 macOS 调试构建与编译构建之间切换时，X 会话读取会反复触发钥匙串授权。真实账号点赞请求没有总时限，网络响应不返回时页面持续处于忙碌状态，用户无法判断动作是否已送达。

## What Changes

- BUGFIX、BEHAVIOR：把已授权的 X 会话迁移并保存到 Freya 的 Ptilo 私有配置目录，使同一设备上的调试版与编译版复用该会话；旧钥匙串数据只用于一次性兼容迁移。
- BUGFIX、BEHAVIOR：为 X 读取与写入请求设置有界等待；超时写操作返回“结果未知”，页面恢复交互并提示先检查当前状态，不自动重发。
- 保持 Rust 负责 X 会话与网络请求，Flutter 只呈现状态并保存兼容迁移数据。

## Capabilities

### New Capabilities
- `x-session-persistence`: Freya 私有目录中的本机 X 会话持久化与旧凭据迁移。
- `x-action-resilience`: X 账号写操作的超时、未知结果和界面恢复语义。

### Modified Capabilities

无。当前仓库尚无归档的 `social-provider` 主规格，本变更不伪称修改该主规格。

## Impact

- Ptilo Rust `x_rpc` 与 X service、Flutter `PtiloXClient` 和 X 页面状态处理。
- X 会话数据从 Secure Storage 迁移至 Freya Ptilo 私有配置目录。会话凭据仍须避免进入日志、普通设置及 UI。
- 影响稳定需求 ID `data.social.x_session_import_sync` 与 `feature.social.x_actions`。

## Out of Scope

不改 X 登录来源、网络库、点赞/关注的业务范围、自动重试策略或视觉布局，不执行新的真实账号点赞、关注或发帖，不批量生成其他 capability。
