---
id: NSH-18
title: '[多站点适配] Danbooru UI 适配与 Flutter 基准截图验收'
status: In Progress
assignee:
  - '@multi-site-danbooru'
created_date: '2026-12-27T14:35:00Z'
labels:
  - multi-site
  - site-danbooru
  - baseline
  - screenshots
  - parity
milestone: m-1
dependencies:
  - NSH-13
  - NSH-14
references:
  - nsh/migration/screenshots/flutter_latest/danbooru/
  - nsh/migration/docs/sites/danbooru_ui_audit.md
  - vendor/ptilo/flutter/lib/shell/ptilo_site_archetype.dart
  - vendor/ptilo/flutter/lib/shell/ptilo_direct_site_catalog.dart
  - vendor/ptilo/flutter/lib/site_icons/danbooru.svg
priority: high
ordinal: 18000
workflow_history:
  - at: '2026-12-27T14:35:00Z'
    status: To Do
  - at: '2026-12-27T15:42:00Z'
    status: In Progress
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
父任务：`NSH-14`（多站点适配总追踪）。

站点信息（来源于代码库 `ptilo_site_archetype.dart` / `ptilo_external_engine_resolver.dart` 及 `~/.freya/projects/ptilo/database/ptilo_rust.db` `__workspaces__`）：
- **规范站点键**：`danbooru`
- **原型分类**：`booru`
- **引擎映射**：`danbooru`
- **说明**：Booru 原型（高精度标签 / 图集池）；~/.freya/ 已有 `navigation.siteDockLayouts` 独立配置

当前状态：已完成 AC #2（源码与 `~/.freya/` 差异盘点，含 `navigation.siteDockLayouts.danbooru` 与 `danbooruQjsManifest`）及 AC #3（配置驱动的 `components/sites/` NSH UI 适配 + 独立无头验收测试全绿 `1 passed, 0 failed, 6.6s`，产出 2× Retina 桌面/移动 Dark/Light 4 张 NSH 截图）；尚待在实机 App 切换至 Danbooru 采集 `flutter_latest/danbooru/{desktop,mobile}/` 真实基线截图（AC #1）并执行 4-Panel `>= 95%` 像素验收（AC #4）。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 采集 `Danbooru` 真实 App 桌面端（1920×1209）与移动端（585×1209）基准截图，落盘至 `nsh/migration/screenshots/flutter_latest/danbooru/{desktop,mobile}/`
- [x] #2 盘点 `Danbooru` 相对 Pixiv 主站及同原型站点的 UI 差异（顶栏/侧栏导航项、搜索筛选、卡片元信息、详情页字段、站点专属设置项与 Dock 定制）— 见 `nsh/migration/docs/sites/danbooru_ui_audit.md`
- [x] #3 按 `NSH-13` 对齐后的 `~/.freya/` 默认设置完成 NSH 侧 UI 适配（复用 `@venire/ui` 原子组件，避免单站点硬编码污染公共组件）— 见 `nsh/packages/venire-ui/src/components/sites/` 及 `group_multisite_danbooru_real/DanbooruRealParity.test.tsx`（Zeron 实测 `1 passed, 0 failed, 6.6s`）
- [ ] #4 完成 4-Panel 对比且 `Match(<=12px) >= 95%`（有独立动画则补齐 Keyframe Filmstrip），写回 handoff 至 `nsh/migration/handoffs/`
<!-- AC:END -->
