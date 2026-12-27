# Design

## Context

参见 proposal.md。Ptilo 已有 `PtiloReaderWorks` 与宿主 `_handoffWorks`，Telegram 与 X 的单作品路径也已能构造 `PtiloArtworkItem`。共享创作者框架与站点资料页由不同层维护，跨模块交付继续通过现有 contracts/dispatcher 装配。

## Goals / Non-Goals

**Goals**

- 复用 `PtiloReaderWorks` 表达有序、去重、可延续加载的集合。
- 让共享创作者资料框架可接收站点提供的可选移交动作。
- Telegram 私有媒体仍经 Telegram 原有媒体解析与生命周期路径读取。

**Non-Goals**

- 不增加公共包对 Ptilo 类型的依赖。
- 不将站点网络、账号或媒体解析逻辑移入公共资料组件。
- 不改写 `.DESIGN` 或其他未相关视觉契约。

## Decisions

- 公共资料组件只暴露通用 `Widget` 动作插槽，站点适配器负责构造动作与 Reader 集合，避免设计系统包依赖业务模型。
- X 资料页将当前媒体时间线映射为 `PtiloArtworkItem`，通过现有工作区回调移交。
- Telegram 的资料页与搜索结果都从原始消息对象映射为作品条目，Reader 解析回调仍由 Telegram 媒体解析器执行；不复制或持久化私有媒体文件。
- 按需复用现有顶部操作规范与无障碍标签，不新增视觉模式。

## Risks / Trade-offs

- Telegram 私有媒体需要保持会话有效 → 复用现有 Telegram Reader resolver，并为集合会话覆盖释放与失败路径测试。
- 时间线加载器的游标可能变化 → 初始接入保持来源游标透明，重复页由 `PtiloReaderWorks` 去重。

## Migration Plan

无持久化数据迁移。动作回调均为可选，旧页面调用保持兼容。

## Out of Scope

不改 Rossi Reader 的展示、收藏或历史策略，不调整迁移账本状态。
