## Context
遵循 ADR-0015/0016/0021。独立版宿主和聚合版已有容器，Otoban 仍为本地未发布的包。

## Goals / Non-Goals
复用浏览器及宿主组件并隔离实例。跨模块只通过共享包和现有 Reader 契约。

## Decisions
- Flutter 适配层放在 venire_browser，直接使用 Otoban 公开控件和输入解析。每个挂载实例有自己的控制器、页面和回调。选区动作必须由用户触发，避免自动发送文字。
- 复用 venire.DESIGN 的 components.workspace_bubble、patterns.retained_workspace_switch、policy.reuse 与 constraints，沿用系统文本菜单、现有泳道与气泡，不自建视觉组件。
- 仅在本地工作区覆盖 Otoban 依赖。媒体请求遵守 contract.media.webpage_reader_credentials_session_scope，不把凭据存入面板状态或选区。

## Risks / Trade-offs
本地依赖尚无可固定版本，设备平台视图和系统 Cookie 存储需单独实测，实例隔离不代表不同浏览器身份。

## Out of Scope
不修改 Otoban、共享播放器、上游许可、迁移账本与锁定视觉决策。
