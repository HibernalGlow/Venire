---
id: NSH-23
title: '[多站点适配] Wallhaven UI 适配与 Flutter 基准截图验收'
status: In Progress
assignee:
  - '@group-wallhaven'
created_date: '2026-12-27T14:35:00Z'
labels:
  - multi-site
  - site-wallhaven
  - baseline
  - screenshots
  - parity
milestone: m-1
dependencies:
  - NSH-13
  - NSH-14
references:
  - nsh/migration/screenshots/flutter_latest/wallhaven/
  - nsh/migration/screenshots/group_wallhaven/
  - vendor/ptilo/flutter/lib/shell/ptilo_site_archetype.dart
  - vendor/ptilo/flutter/lib/shell/ptilo_direct_site_catalog.dart
  - vendor/ptilo/flutter/lib/site_icons/wallhaven.png
priority: medium
ordinal: 23000
workflow_history:
  - at: '2026-12-27T14:35:00Z'
    status: To Do
  - at: '2026-12-28T23:23:00Z'
    status: In Progress
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
父任务：`NSH-14`（多站点适配总追踪）。

站点信息（来源于代码库 `ptilo_site_archetype.dart` / `ptilo_external_engine_resolver.dart` 及 `~/.freya/projects/ptilo/database/ptilo_rust.db` `__workspaces__`）：
- **规范站点键**：`wallhaven`
- **原型分类**：`booru`
- **引擎映射**：`wallhaven`
- **说明**：Booru 原型（高分辨率桌面壁纸）

当前状态：**`PARTIAL` / `BLOCKED`**（非 `VERIFIED`）：
- **R26 已完成**：按 `nsh-m3@0.3.3` 与 `VenireExpressiveThemeProvider` 全面升级 `nsh/migration/screenshots/group_wallhaven/WallhavenM3SiteHome.tsx`：
  - 新增 `WallhavenWallpaperCard`（复用 `Card` + `Badge` 分辨率/比例角标 `4K · 16:9` / `2K · 16:9` / `21:9 · 21:9` / `5K · 16:9` + 榜单/分级角标 + 收藏切换按钮）。
  - 新增 `WALLHAVEN_COLOR_FILTERS` 色板筛选栏（`nsh-m3` `Chip variant="filter"` + 语义角色色点）。
  - 新增空态（`site-empty-state` + `Shape clover4Leaf` + `重置筛选`）与错误态（`site-error-state` + `Shape cookie9Sided` `errorContainer` + `重试`）。
  - 静态审计清零：0 处 `numberOfLines`、0 处内联 `<svg>`、0 处硬编码 UI hex/`rgba(`（仅保留 Dart 真源站点品牌种子 `accentColor: "#2B6CB0"` 传入 `VenireExpressiveThemeProvider`），补齐 **31 处** `accessibilityLabel`。
  - 扩充 `WallhavenM3Parity.test.tsx` 覆盖桌面（`960×604`：暗/亮/4K/收藏/色板筛选/空态重置/错误态重试）与移动（`293×604`：暗/榜单/色板空态/亮）共 **8 张目标截图用例**。
- 阻塞点：① `flutter_latest/wallhaven/{desktop,mobile}/` 为空目录（尚无真实 Wallhaven Flutter 基准截图）；② 本机 Zeron IPC 未监听 `127.0.0.1:27654` 且 `group_wallhaven` 执行 `nsh check --offline`（`HOME=/Users/glow`）报 `error File exists (os error 17)`，无法采图及运行 `compare_parity.py` 核验 `Match(<=12px) >= 95%`。
- R17 / R26 详情见：
  - `nsh/migration/handoffs/20261228-2323_group-wallhaven-to-coordinator_nsh23-wallhaven-r17.md`
  - `nsh/migration/handoffs/20261228-1628_group-wallhaven-to-coordinator_nsh23-wallhaven-r26.md`
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 采集 `Wallhaven` 真实 App 桌面端（1920×1209）与移动端（585×1209）基准截图，落盘至 `nsh/migration/screenshots/flutter_latest/wallhaven/{desktop,mobile}/`（BLOCKED：目录为空）
- [x] #2 盘点 `Wallhaven` 相对 Pixiv 主站及同原型站点的 UI 差异（顶栏/侧栏导航项、搜索筛选、卡片元信息、详情页字段、站点专属设置项与 Dock 定制，详见 R17 handoff）
- [ ] #3 按 `NSH-13` 对齐后的 `~/.freya/` 默认设置完成 NSH 侧 UI 适配（独立 `nsh-m3@0.3.3` harness 已就绪，待宿主复跑离线 check/build 并由 `coordinator` 合入 `WALLHAVEN_SITE_PRESET` 至共享 `site_archetype_config.ts`）
- [ ] #4 完成 4-Panel 对比且 `Match(<=12px) >= 95%`（有独立动画则补齐 Keyframe Filmstrip），写回 handoff 至 `nsh/migration/handoffs/`（BLOCKED：待基线与无头 NSH 截图补齐）
<!-- AC:END -->

## nsh-m3 设计系统基线（2026-12-28）

- 按 [`backlog/decisions/nsh-m3-vanilla-design-system.md`](../decisions/nsh-m3-vanilla-design-system.md) 使用已锁定的 `nsh-m3 0.3.3`。Flutter 组件、主题、状态与 AST 对照见 [`nsh-m3-flutter-design-system-ast-mapping.md`](../../nsh/migration/handoffs/nsh-m3-flutter-design-system-ast-mapping.md)。
- 不新增或平行手搓通用 M3 组件。保留当前实现及测试证据，迁移时优先复用库组件，只保留必要的 Venire token、未覆盖状态和领域行为适配。
- API 差异、真实 Flutter 对照和页面接入未完成前继续标记 PARTIAL，不以 harness 截图单独宣称验收完成。
