---
id: NSH-59
title: 全量功能完美移植持续巡检（扫描未移植/仅外观占位的细节与小功能）
status: To Do
assignee: []
created_date: '2026-12-28 18:35'
updated_date: '2026-12-28 18:35'
labels:
  - nsh
  - audit
  - parity
  - continuous
  - p0
dependencies: []
priority: high
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
常驻巡检任务（每波次可派 1~2 个专门的全新扫描会话并行执行）：

主动扫描 `vendor/ptilo/flutter/lib/`、`flutter/packages/`、`flutter/modules/` 与 `nsh/` 之间的真实功能差距，重点揪出以下「假完成」问题：

- 只有 UI 外观/静态示例数据，没有接真实 Rust 后端或 `~/.freya/` 持久化；
- 按钮 `onPress` 为空回调、仅打印日志或弹假提示；
- 设置项字段名与原版不一致、或缺少原版复杂子设置；
- 仍有 `bulk_emit.py` / `⟦nX⟧` / `.gen.tsx` 遗留桩位；
- 遗漏小功能（回顾轮盘自定义、本地采集复杂设置、搜索历史/预设、翻译路由、同步 JSON 额外字段合并、手势/评论/标签分组等）。

每轮扫描输出结构化差异清单至 `nsh/migration/handoffs/` 并按优先级拆回对应 Backlog 任务卡逐项真正实现。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 每轮巡检均基于实读源码与 `grep` 证据，明确列出文件路径、行号、缺失功能点、原版 Dart 对照与建议归属任务卡。
- [ ] #2 绝不把静态外观占位误判为已完工；发现的问题均能落回可执行的实现任务。
<!-- AC:END -->
