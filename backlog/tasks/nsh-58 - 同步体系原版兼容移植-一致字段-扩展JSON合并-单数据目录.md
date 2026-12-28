---
id: NSH-58
title: 同步体系原版 100% 兼容移植（一致设置字段、兼容扩展 JSON 合并、单数据目录）
status: To Do
assignee: []
created_date: '2026-12-28 18:35'
updated_date: '2026-12-28 18:35'
labels:
  - nsh
  - sync
  - webdav
  - freya
  - compat
  - p0
dependencies:
  - NSH-32
  - NSH-48
priority: high
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
目前同步体系仅做**原版兼容移植**，不新增破坏性新功能，严格满足三条兼容铁律：

1. **设置字段完全一致**：所有同步相关设置 key、类型、默认值与老版 Flutter 完全一致（不得另起一套命名）。
2. **同步 JSON 字段一致 + 前向兼容合并**：同步载荷 JSON 字段名与结构保持与原版完全一致；遇到额外未知字段时必须**原样保留、不影响合并**（严禁丢字段或解析报错）。
3. **单一数据目录**：读写统一使用同一个 `~/.freya/` 数据目录，严禁创建第二套平行 NSH 数据目录。

同时接通 `venire_sync_core`（WebDAV 等）：同步按钮、冲突策略、自动同步开关、状态/错误/上次同步时间与重试反馈真实可用。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 逐项核对原版 Flutter 与 NSH 同步设置字段表，确认 100% 一致。
- [ ] #2 编写并跑通 JSON 合并单测：包含「原版载荷」「含额外未知字段的扩展载荷」「双向合并保留未知字段不丢失」。
- [ ] #3 核查确认读写均指向同一个 `~/.freya/` 数据目录，无第二数据目录。
- [ ] #4 `nsh check --offline` 与 `venire_sync_core` 校验通过。
<!-- AC:END -->
