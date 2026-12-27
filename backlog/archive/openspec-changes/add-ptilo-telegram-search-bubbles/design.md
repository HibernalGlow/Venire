# Design

## Context

现有搜索输入与结果面位于可复用包 `venire_telegram_ui`，Ptilo 适配层负责 Telegram bridge 和工作区操作。`WorkspaceBubbleItem` 已支持持久化自定义 metadata，气泡宿主目前没有 Telegram 搜索类型的恢复路由。视觉沿用 `venire.DESIGN` 的 `components.workspace_bubble`、宿主 Material 3 Expressive 主题与 `policy.a11y.target_size`。

## Goals / Non-Goals

**Goals:**

- 在全局消息搜索与频道内搜索中提供显式保存操作。
- 仅持久化查询词、作用范围、频道标识和频道名称，重新打开时通过既有 Telegram 授权与搜索入口取数。
- 让相同范围和查询聚焦现有气泡，区分不同频道或查询。

**Non-Goals:**

- 不引入 Telegram 专用气泡核心类型，不扩展 Rust bubble ABI。
- 不缓存结果、媒体或授权凭据，也不增加后台同步。

## Decisions

1. **搜索 UI 通过可选回调请求保存。** `venire_telegram_ui` 将非空全局查询与非空频道查询交给宿主；频道回调附带当前 `TelegramChatItem`。全局操作只在消息搜索模式出现，频道操作只在频道的搜索栏出现。Ptilo 提供中英文“保存为气泡”标签，并在宿主中完成持久化。替代方案是在通用 UI 包里直接依赖 workspace bubbles，这会让独立 Telegram UI 与 Ptilo 宿主耦合，因此不采用。
2. **用既有 custom workspace 承载 Telegram 查询。** `PtiloWorkspaceController` 以 `telegram_search` 为 custom kind，通过查询范围、频道 ID 和查询词构成稳定身份，并在 metadata 中保存恢复所需字段；打开相同身份时复用现有气泡控制器的聚焦行为。新增 Rust bubble kind 会扩展无关的核心契约，替代方案不采用。
3. **气泡恢复复用 Telegram 页面状态机。** 气泡宿主将 metadata 传给 Telegram 页面。全局搜索恢复消息搜索模式和查询词；频道搜索恢复频道 ID、名称与线程查询词。页面按现有流程检查授权并重新请求结果，结果、媒体和凭据不进入 bubble metadata。
4. **视觉保持既有搜索栏和气泡语言。** 操作使用搜索栏内现有 M3 Expressive 图标按钮样式，满足 `policy.a11y.target_size`。气泡形态遵循 `components.workspace_bubble`。此变更不编辑根级 `venire.DESIGN`，因为没有新增视觉 token 或通用组件。

## Risks / Trade-offs

- **保存的查询在之后可能返回不同结果** → 仅保存搜索条件，每次重新打开都执行新查询，并遵循当前授权错误流程。
- **搜索词会进入本机气泡持久化数据** → 只有用户主动保存时才写入，只包含恢复搜索必需的字段，不写入消息或登录数据。
- **频道可能已不可访问或改名** → 使用持久化频道标识重新查询，并通过已有错误提示呈现不可用状态。

## Out of Scope

- 不新增跨设备传输或加密策略；数据沿用当前本机 workspace bubble 存储。
- 不修改 `venire.DESIGN`、既有迁移账本或 Telegram 后端契约。
