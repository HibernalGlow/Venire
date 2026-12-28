---
id: NSH-57
title: 翻译功能完整闭环复原（正文/详情翻译、路由编辑器、凭据安全存储与后端直连）
status: To Do
assignee: []
created_date: '2026-12-28 18:35'
updated_date: '2026-12-28 18:35'
labels:
  - nsh
  - translation
  - security
  - parity
  - p1
dependencies:
  - NSH-48
priority: medium
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
对照原版 `detail/translation/`、`venire_translation_core` 与 Flutter 实现，完整复原翻译功能：

1. 详情页标题/简介/标签/评论区翻译与原文/译文切换、批量/按需翻译状态机、缓存与失败重试。
2. 翻译路由编辑器（`ptilo_translation_route_editor`）、模型/服务商切换、目标语言与术语/提示词配置。
3. **凭据安全**：API Key / 凭据仅走安全存储或单次 RPC，严禁明文写入普通设置 JSON 或日志。
4. 字段与原版 `~/.freya/` 完全一致，兼容老版 Flutter。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 `detail/translation/` 下全部 `.gen.tsx` 已清零并重写为真实 `.tsx` 功能组件。
- [ ] #2 翻译调用、路由切换、缓存、错误重试与凭据安全存储核查全部通过。
- [ ] #3 `nsh check --offline` 零报错，配套单元测试通过。
<!-- AC:END -->
