---
id: NSH-15
title: '[多站点适配] Pawchive UI 适配与 Flutter 基准截图验收'
status: In Progress
assignee:
  - '@multi-site'
created_date: '2026-12-27T14:35:00Z'
labels:
  - multi-site
  - site-pawchive
  - baseline
  - screenshots
  - parity
milestone: m-1
dependencies:
  - NSH-13
  - NSH-14
references:
  - nsh/migration/screenshots/flutter_latest/pawchive/
  - nsh/migration/docs/sites/pawchive_ui_audit.md
  - vendor/ptilo/flutter/lib/shell/ptilo_site_archetype.dart
  - vendor/ptilo/flutter/lib/shell/ptilo_direct_site_catalog.dart
  - vendor/ptilo/flutter/lib/site_icons/pawchive.png
priority: high
ordinal: 15000
workflow_history:
  - at: '2026-12-27T14:35:00Z'
    status: To Do
  - at: '2026-12-27T14:58:00Z'
    status: In Progress
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
父任务：`NSH-14`（多站点适配总追踪）。

站点信息（来源于代码库 `ptilo_site_archetype.dart` / `ptilo_external_engine_resolver.dart` 及 `~/.freya/projects/ptilo/database/ptilo_rust.db` `__workspaces__`）：
- **规范站点键**：`pawchive`
- **原型分类**：`creator_archive`
- **引擎映射**：`pawchive`
- **说明**：创作者归档原型（关注创作者 / 搜索 / Fanbox & Patreon 投稿流）

当前状态：已完成 AC #2（源码与 `~/.freya/` 差异盘点）；尚待采集独立桌面端/移动端真实 App 基准截图、NSH UI 适配与 4-Panel 像素对比。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 采集 `Pawchive` 真实 App 桌面端（1920×1209）与移动端（585×1209）基准截图，落盘至 `nsh/migration/screenshots/flutter_latest/pawchive/{desktop,mobile}/`
- [x] #2 盘点 `Pawchive` 相对 Pixiv 主站及同原型站点的 UI 差异（顶栏/侧栏导航项、搜索筛选、卡片元信息、详情页字段、站点专属设置项与 Dock 定制）— 见 `nsh/migration/docs/sites/pawchive_ui_audit.md`
- [ ] #3 按 `NSH-13` 对齐后的 `~/.freya/` 默认设置完成 NSH 侧 UI 适配（复用 `@venire/ui` 原子组件，避免单站点硬编码污染公共组件）
- [ ] #4 完成 4-Panel 对比且 `Match(<=12px) >= 95%`（有独立动画则补齐 Keyframe Filmstrip），写回 handoff 至 `nsh/migration/handoffs/`
<!-- AC:END -->
