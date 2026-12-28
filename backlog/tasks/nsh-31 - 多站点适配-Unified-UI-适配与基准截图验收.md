---
id: NSH-31
title: '[多站点适配] Unified UI 适配与 Flutter 基准截图验收'
status: In Progress
assignee:
  - '@group-unified'
created_date: '2026-12-27T14:35:00Z'
updated_date: '2026-12-28T16:35:00Z'
labels:
  - multi-site
  - site-unified
  - baseline
  - screenshots
  - parity
  - nsh-m3
milestone: m-1
dependencies:
  - NSH-13
  - NSH-14
references:
  - nsh/migration/screenshots/flutter_latest/unified/
  - nsh/migration/screenshots/group_unified/
  - nsh/migration/handoffs/20261228-1030_group-unified-to-coordinator_nsh31-r1-harness-and-baseline-blocker.md
  - nsh/migration/handoffs/20261228-1115_group-unified-to-coordinator_nsh31-nshm3-pivot-r1.md
  - nsh/migration/handoffs/20261228-1635_group-unified-to-coordinator_nsh31-r26-nshm3-upgrade-and-lock-blocker.md
  - vendor/ptilo/flutter/lib/shell/ptilo_site_archetype.dart
  - vendor/ptilo/flutter/lib/shell/ptilo_direct_site_catalog.dart
  - vendor/ptilo/flutter/lib/shell/ptilo_site_logo.dart
  - vendor/ptilo/flutter/lib/workspace/ptilo_workspace_navigation.dart
  - vendor/ptilo/flutter/lib/features/search/ptilo_search_scope_controls.dart
priority: low
ordinal: 31000
workflow_history:
  - at: '2026-12-27T14:35:00Z'
    status: To Do
  - at: '2026-12-28T10:30:00Z'
    status: In Progress
  - at: '2026-12-28T16:35:00Z'
    status: In Progress
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
父任务：`NSH-14`（多站点适配总追踪）。

站点信息（来源于代码库 `ptilo_site_archetype.dart` / `ptilo_direct_site_catalog.dart` / `ptilo_workspace_navigation.dart`）：
- **规范站点键**：`multi:unified`（通用自定义多源空间，归类 `custom_multi`）
- **原型分类**：`custom_multi`（`多源聚合`）
- **引擎映射**：`multi` / 默认聚合搜索来源 `all_prisma`
- **说明**：自定义多源聚合空间（保留旧版/统一入口兼容，`isCustomMultiSource: true`，不支持新窗口打开与单站开关切换）

当前状态（V28-BIG-NSH31-UNIFIED-FULL-R26）：
- **R1 已保留**：4 张 NSH 基线截图（桌面 `1920×1208` × 3、移动 `586×1208` × 1）与 Dart 真源 UI 差异清单完整保留。
- **R26 已完成**：`group_unified` 独立 harness 已正式接入 `nsh-m3@0.3.3`，升级全部 Unified 组件（跨站点切换 `Chip`、统一 `Card` 壳层、空态/错误态/分页、`NavigationRail`/`NavigationBar`/`AppBar`/`ButtonGroup`），静态规范扫描 `hex=0 / numberOfLines=0 / inlineSvg=0 / accessibilityLabel=46`；`nsh check --offline`（`exitCode=0`）与 `nsh build --offline`（`exitCode=0`，`25.2 KB js / 90.5 KB bytecode`，较 R1 缩减 56.8%）均已通过。
- **当前阻塞**：`nsh test --offline --target macos --headless` 因并发会话（`group_coomer`，`pid 50152`）占用共享锁超时（`CLIENT_TIMEOUT`）；真实 Unified Flutter 基线目录 `nsh/migration/screenshots/flutter_latest/unified/` 仍不存在，故保持 `In Progress`（不标 `VERIFIED`）。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 采集 `Unified` 真实 App 桌面端（1920×1209）与移动端（585×1209）基准截图，落盘至 `nsh/migration/screenshots/flutter_latest/unified/{desktop,mobile}/`（BLOCKED：目录尚不存在）
- [x] #2 盘点 `Unified` 相对 Pixiv 主站及同原型站点的 UI 差异（顶栏/侧栏导航项、搜索筛选、卡片元信息、详情页字段、站点专属设置项与 Dock 定制）— 详见 R1 handoff
- [x] #3 在隔离写域内升级 Unified 全部相关组件复用 `nsh-m3@0.3.3` 并清零硬编码 hex / `numberOfLines` / 内联 `<svg>`，补齐 `accessibilityLabel` 与动态语义主题 token（`nsh check` & `nsh build` PASS；共享热点文件 `site_archetype_config.ts` 与 `PtiloSiteGlyph.tsx` 待 `coordinator` 合入）
- [ ] #4 复跑 R26 扩充 Showcase 测试并完成 4-Panel 对比且 `Match(<=12px) >= 95%`（BLOCKED：共享 `nsh` headless 测试锁被并行会话占用 + 待真实 Unified Flutter 基线）
<!-- AC:END -->
