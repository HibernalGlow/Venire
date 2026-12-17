# Design

## Context
作品摘要未传递 Pixiv 用户关注字段。详情已有翻译计划、凭据与缓存，卡片有独立的预览偏好。

## Goals / Non-Goals
保留现有账号、卡片布局和翻译服务。新增翻译后端和修改阅读器在范围外（out of scope）。

## Decisions
- feature.ptilo.feed_follow_indicator 沿用作者状态行和主题语义色，来源提供初始关系，工作区的最新操作覆盖旧快照。遵守 venire.DESIGN 的 policy.a11y 和 tokens.color。
- feature.ptilo.content_translation 在已有翻译设置中增加显示选项，兼容旧双语和替换偏好。通过原有计划批量处理活跃卡片的文本，只在展示层组合译文，遵循 venire.DESIGN 的 policy.reuse 和 tokens.typography。

## Risks / Trade-offs
长文本可能挤占紧凑卡片，分别限制两种语言行数。在线引擎会接收内容，自动调用沿用用户选择，设置明确提示。未配置或请求失败时保留原文。
