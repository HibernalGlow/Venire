---
id: NSH-30
title: '[多站点适配] BooruFlow UI 适配与 Flutter 基准截图验收'
status: To Do
assignee:
  - '@unassigned'
created_date: '2026-12-27T14:35:00Z'
labels:
  - multi-site
  - site-booruflow
  - baseline
  - screenshots
  - parity
milestone: m-1
dependencies:
  - NSH-13
  - NSH-14
references:
  - nsh/migration/screenshots/flutter_latest/booruflow/
  - vendor/ptilo/flutter/lib/shell/ptilo_site_archetype.dart
  - vendor/ptilo/flutter/lib/shell/ptilo_direct_site_catalog.dart
  - vendor/ptilo/flutter/lib/shell/ptilo_site_logo.dart
priority: medium
ordinal: 30000
workflow_history:
  - at: '2026-12-27T14:35:00Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
父任务：`NSH-14`（多站点适配总追踪）。

站点信息（来源于代码库 `ptilo_site_archetype.dart` / `ptilo_external_engine_resolver.dart` 及 `~/.freya/projects/ptilo/database/ptilo_rust.db` `__workspaces__`）：
- **规范站点键**：`booruflow`
- **原型分类**：`custom_multi`
- **引擎映射**：`multi`
- **说明**：自定义多源聚合空间（`all_prisma` 跨源搜索与发现流）

当前状态：尚无独立桌面端/移动端真实 App 基准截图，也尚未进行 NSH UI 适配与 4-Panel 像素对比。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 采集 `BooruFlow` 真实 App 桌面端（1920×1209）与移动端（585×1209）基准截图，落盘至 `nsh/migration/screenshots/flutter_latest/booruflow/{desktop,mobile}/`
- [ ] #2 盘点 `BooruFlow` 相对 Pixiv 主站及同原型站点的 UI 差异（顶栏/侧栏导航项、搜索筛选、卡片元信息、详情页字段、站点专属设置项与 Dock 定制）
- [ ] #3 按 `NSH-13` 对齐后的 `~/.freya/` 默认设置完成 NSH 侧 UI 适配（复用 `@venire/ui` 原子组件，避免单站点硬编码污染公共组件）
- [ ] #4 完成 4-Panel 对比且 `Match(<=12px) >= 95%`（有独立动画则补齐 Keyframe Filmstrip），写回 handoff 至 `nsh/migration/handoffs/`
<!-- AC:END -->
