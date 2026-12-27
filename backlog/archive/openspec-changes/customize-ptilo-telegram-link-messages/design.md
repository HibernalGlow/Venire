# Design

## Context

详见 proposal.md 与 `specs/ptilo-telegram-message-links/spec.md`。共享 Telegram UI 已解析 Telegram 内链并保留目标消息 ID；Ptilo 可通过 `PtiloWorkspaceController` 创建自定义气泡，并通过 `PtiloSettingsStore` 保存设置。Rust/tgcli 历史接口支持 `beforeMessageId` 分页。

## Goals / Non-Goals

**Goals:**

- 让消息深链进入以目标消息为初始位置的 Telegram 气泡。
- 复用现有 Telegram profile bubble 页面、气泡控制器与主题组件。
- 让链接预览模式通过现有设置存储持久化。

**Non-Goals:**

- 为 Telegram 链接创建独立解析器或重复实现 bubble 生命周期。
- 扩展 Rust/tgcli 契约或加入网页元数据抓取。
- 改写 `venire.DESIGN` 的通用主题、卡片或气泡规范。

## Decisions

1. **沿用 Telegram profile bubble 页面承载消息目标。** 在 `PtiloWorkspaceController` 增加按会话和消息 ID 打开目标气泡的入口，使用唯一的 `telegram_message:<chatId>:<messageId>` workspace ID 与现有自定义 workspace 机制。bubble host 继续复用 `PtiloTelegramProfilePage`，并传入初始消息 ID。这样承接现有 Pixiv creator bubble 的 open-or-focus 导航方式，也保留 Telegram 发送者与会话上下文。直接在当前会话滚动会让深链离开当前视图时丢失目标状态。

2. **从目标消息游标读取上下文。** 初次加载目标气泡时调用现有 `aroundMessageId` 历史接口，由既有分页返回目标消息附近历史。目标未返回时显示可用附近消息或现有空态，不伪造命中。

3. **将预览呈现拆为卡片、紧凑、隐藏三种模式。** 在共享 Telegram conversation pane 中定义 UI 模式并保持正文链接处理不变。卡片模式沿用当前卡片，紧凑模式显示来源和标题，隐藏模式不渲染卡片。Ptilo 从设置存储读取 `telegram.linkPreviewStyle` 并在用户变更时写回。消息内链样式通过 `telegram.linkStyle` 保存。
4. **搜索命中后保存为全屏查询气泡。** Telegram 根工作区的全局消息搜索和会话内搜索只要返回结果，就调用现有 `telegram_search` custom workspace，并使用全屏默认模式。气泡身份包含作用范围、会话 ID 和查询词，匹配已存在气泡时聚焦它。用户之后将其切为悬浮时，侧栏默认折叠且仍可手动展开。气泡恢复查询时关闭自动创建，避免递归。

5. **深链解析成功后优先打开目标气泡。** 复用 `TelegramLinkParser` 的公开用户名与私有频道 ID 解析以及现有会话匹配逻辑。只有会话和消息 ID 均有效时打开消息气泡；普通会话链接仍打开会话，无法匹配的 URL 走现有外部链接回退。

## Risks / Trade-offs

- [目标消息已删除或服务端不返回该 ID] → 气泡保留已加载的附近历史并展示现有空态，不冒充定位成功。
- [相同聊天多个消息链接] → 每个消息使用独立 workspace ID，避免已存在的 profile bubble 抢占新的目标。
- [旧设置值或缺失值] → 未识别值回退到标准模式，不影响正文链接。

## Migration Plan

设置使用已有键 `telegram.linkStyle`、`telegram.linkPreviewStyle` 和 `telegram.confirmExternalLink`，不迁移既有数据。未知样式回退到下划线，未知预览模式回退到卡片。消息气泡使用独立的 `telegram_message:<chatId>:<messageId>` workspace ID，避免复用普通会话资料气泡时丢失目标消息。查询气泡使用现有 `telegram_search` workspace，自动行为只对主 Telegram 工作区启用。

## Out of Scope

本设计不改写根视觉契约，不增加 Rust/tgcli 能力，不触碰其他 Telegram UI 或跨站气泡规格。
