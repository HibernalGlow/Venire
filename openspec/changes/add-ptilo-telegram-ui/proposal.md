# Proposal

## Why

Ptilo 已有 Telegram 个人账号客户端，用户仍无法从站点切换器打开会话。增加站点入口，让用户能直接登录、查找和阅读消息、发送文本。

## What Changes

- 会话历史和会话内搜索按需显示图片，点击可放大。
- 桌面与移动端共用 Telegram 独立站点，支持切换、选中、冷启动恢复，保留 Pawchive 快捷入口，不改变 13 个主导航 Tab。
- 根据当前认证步骤展示表单或会话列表。支持全局与会话内搜索、历史分页、发送确认与退出。
- 我的收藏及频道内每条消息均有作品详情，复用现有详情侧栏和播放器。

## Capabilities

### New Capabilities

- `ptilo-telegram-ui` 负责站点入口和会话界面，稳定 ID 为 `screen.ptilo.telegram`。

### Modified Capabilities

无。复用 `ptilo-telegram` 的 `feature.ptilo.telegram_account_auth`、`feature.ptilo.telegram_queries`、`feature.ptilo.telegram_text_send`、`data.ptilo.telegram_session_isolation` 及 `contract.backend.ptilo_rust_first`。

## Impact

FEATURE、BEHAVIOR、VISUAL。独立版与聚合版共用 Ptilo Flutter 页面及现有异步桥接，无新依赖。

## Out of Scope

不改 CMP、图源插件、后端协议或 X，不批量生成其他 capability，不增加通用附件传输、推送或本地消息库。
