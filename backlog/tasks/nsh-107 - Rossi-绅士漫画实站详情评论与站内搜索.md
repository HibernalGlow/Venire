---
id: NSH-107
title: Rossi 绅士漫画实站详情、评论与站内搜索
status: In Progress
created_date: '2026-12-31 17:31'
labels: [rossi, breeze, reader]
dependencies: []
priority: high
ordinal: 107000
---

## Description

复用 .freya 已启用的绅士漫画插件。按真实的 metadata 与 onTap 打开单源搜索。站点请求、作者识别、评论解析和标签动作由 Breeze QJS 插件实现。Venire 只消费通用契约，按能力独立加载评论和重试，不影响开书。旧版插件未声明评论能力时不发请求。

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 在发现选择绅士漫画，最新列表显示真实封面、详情与章节，核对作者和标签。
- [ ] #2 评论区区分空结果、加载错误与真实内容。标签和搜此源只调用当前站，保留独立的 Rossi 聚合入口。
- [ ] #3 从真实详情进入 Reader，首帧可见、可翻页并返回。
<!-- AC:END -->
