# Proposal

## Why

Telegram 全局消息搜索和频道内搜索目前只存在于当前页面状态中，切换页面后需要重新定位。将搜索条件保存为工作区气泡，可以在保留其他工作区的同时快速回到同一组消息。

## What Changes

- **FEATURE / BEHAVIOR / VISUAL**：为全局消息搜索和频道内搜索提供“保存为气泡”操作。
- 搜索气泡保存搜索词与作用范围，频道搜索同时保存频道标识和名称；重新打开时使用当前 Telegram 授权重新查询。
- 通过现有工作区气泡持久化与 Telegram 页面复用恢复搜索，不保存消息正文、结果或授权数据。

## Capabilities

### New Capabilities

- `ptilo-telegram-search-bubbles`：Telegram 搜索条件保存、恢复为工作区气泡的行为契约。

### Modified Capabilities

- 无。现有 `ptilo-telegram-ui` 能力仍在对应 OpenSpec change 中，新增气泡行为单独登记，避免并行修改尚未归档的页面规格。

## Impact

- 代码：`flutter/packages/venire_telegram_ui` 的搜索操作与文案；`vendor/ptilo/flutter` 的 Telegram 页、搜索气泡创建和工作区气泡路由。
- 复用 `WorkspaceBubbleController.openCustomWorkspace` 的持久化 metadata，以及 Telegram Rust/FRB 搜索入口，不新增后端接口。
- 影响稳定 ID `screen.ptilo.telegram`、`component.ptilo.workspace_bubble`，并新增 `feature.ptilo.telegram_search_bubbles`；设计引用 `components.workspace_bubble`。

## Out of Scope

- 不保存 Telegram 消息内容、媒体缓存、会话凭据或登录状态到气泡 metadata。
- 不新增 Telegram 后端搜索协议、后台刷新或跨设备同步。
- 不批量生成其他 capability 的规格。
