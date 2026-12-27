# Proposal

## Why

Telegram 消息中的 `t.me` 深链目前只能切换到会话，无法直接查看目标消息。链接预览也没有可调的展示方式，用户难以按阅读空间选择信息密度。

## What Changes

- **FEATURE / BEHAVIOR**：点击指向具体 Telegram 消息的链接时，解析会话与消息标识，并默认在独立气泡中打开目标消息及其附近上下文。
- **FEATURE / BEHAVIOR**：全局或会话内 Telegram 搜索一旦命中结果，自动创建或聚焦全屏显示且保留查询范围的搜索气泡，再次从侧栏选择时转为悬浮，且悬浮侧栏默认折叠。
- **FEATURE / VISUAL**：提供标准、紧凑和隐藏三种链接预览显示模式，保存用户选择并在后续会话中恢复。
- 目标会话或消息无法解析时提供稳定回退行为，不影响普通外部链接的打开。

## Capabilities

### New Capabilities

- `ptilo-telegram-message-links`：Telegram 消息深链导航与链接预览显示偏好。

### Modified Capabilities

- 无。

## Impact

- 影响 `flutter/packages/venire_telegram_ui` 的链接解析、消息时间线与预览卡片。
- 影响 Ptilo 的 Telegram bubble workspace 路由和偏好持久化。
- 历史消息通过现有 Telegram `beforeMessageId` 查询能力读取，不新增后端业务真源。
- **Out of scope**：普通网页链接预览内容抓取、Telegram 消息编辑/发送行为、批量生成其他 capability 规格或迁移账本。
