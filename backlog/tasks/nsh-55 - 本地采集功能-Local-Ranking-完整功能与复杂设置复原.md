---
id: NSH-55
title: 本地采集功能（Local Ranking / Local Capture）完整功能与复杂设置复原
status: To Do
assignee: []
created_date: '2026-12-28 18:35'
updated_date: '2026-12-28 18:35'
labels:
  - nsh
  - local-ranking
  - capture
  - settings
  - parity
  - p1
dependencies:
  - NSH-32
priority: high
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
对照 `vendor/ptilo/flutter/lib/` 原版源码，完整实现本地采集（Local Ranking / Shaft Rank / 本地榜单采集）及其**全部详细、复杂的设置项**：

1. 采集任务配置（数据源范围、时间窗口、排序权重、去重/过滤规则、并发/节流、失败重试、增量/全量模式、结果上限与缓存策略）。
2. 运行控制（启动/暂停/取消/续跑、实时进度、日志/错误详情、历史采集记录与结果对比）。
3. 设置字段与 `~/.freya/` 原版完全一致，读写同一个数据目录，兼容老版 Flutter。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 对照原版 Dart 源码逐项核对全部采集设置项与运行状态机，输出缺口清单并逐一补齐。
- [ ] #2 所有复杂设置项均真实读写 `~/.freya/`（字段名/类型/默认值与原版完全一致），不再存在仅展示无落盘的占位控件。
- [ ] #3 `nsh check --offline` 零报错，采集控制与设置持久化单测通过。
<!-- AC:END -->
