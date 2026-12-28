---
id: NSH-27
title: '[多站点适配] Anime-Pictures UI 适配与 Flutter 基准截图验收'
status: In Progress
assignee:
  - '@group-anime-pictures'
created_date: '2026-12-27T14:35:00Z'
labels:
  - multi-site
  - site-anime_pictures
  - baseline
  - screenshots
  - parity
milestone: m-1
dependencies:
  - NSH-13
  - NSH-14
references:
  - nsh/migration/screenshots/flutter_latest/anime_pictures/
  - nsh/migration/screenshots/group_multisite_anime_pictures_real/
  - vendor/ptilo/flutter/lib/shell/ptilo_site_archetype.dart
  - vendor/ptilo/flutter/lib/shell/ptilo_direct_site_catalog.dart
  - vendor/ptilo/flutter/lib/site_icons/anime_pictures.png
priority: low
ordinal: 27000
workflow_history:
  - at: '2026-12-27T14:35:00Z'
    status: To Do
  - at: '2026-12-28T23:23:00Z'
    status: In Progress
  - at: '2026-12-28T23:55:00Z'
    status: In Progress
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
父任务：`NSH-14`（多站点适配总追踪）。

站点信息（来源于代码库 `ptilo_site_archetype.dart` / `ptilo_external_engine_resolver.dart` 及 `~/.freya/projects/ptilo/database/ptilo_rust.db` `__workspaces__`）：
- **规范站点键**：`anime_pictures`
- **原型分类**：`booru`
- **引擎映射**：`anime_pictures`
- **说明**：Booru 原型（Anime-Pictures 专属引擎）

当前状态（`V28-BIG-NSH27-ANIPIC-FULL-R26`，`PARTIAL` / `BLOCKED`，**未达 95%，不标记 `VERIFIED`**）：
- 真实既有隔离 harness 目录为 `nsh/migration/screenshots/group_multisite_anime_pictures_real/`（`nsh/packages/` 与 `nsh/workbench/src/` 下当前无其他 Anime-Pictures 文件）。
- 已完成 **AC #2**（既有差异盘点：`nsh/migration/handoffs/20261228-0005_group-anime-pictures-to-coordinator_nsh27-ui-diff-inventory.md`）。
- 本轮（`R26`）在 `R17` 基础上完成全面闭环升级：
  - **100% 复用 `nsh-m3@0.3.3` 原生组件**：`NavigationRail`/`NavigationRailItem`、`NavigationBar`/`NavigationBarItem`、`ButtonGroup`/`ButtonGroupItem`、`Card`、`Chip`（标签筛选）、`Button`（空态重置、错误重试、分页加载更多与禁用尾态）、`Badge`、`IconButton`。
  - **零硬编码审计清零**：移除全部硬编码 hex（`#2B6CB0`、`#EBF4FF`、`#FFFFFF`），改由 `VenireExpressiveThemeProvider`（`preset={isEnergy() ? "energy" : "indigoNight"}`）驱动；`grep -rnE "#[0-9a-fA-F]{3,8}|numberOfLines|<svg" AnimePicturesRealParity.tsx AnimePicturesRealParity.test.tsx` 退出码 `1`（**0 命中**）。
  - **无障碍与截断**：全量补齐中文 `accessibilityLabel`；长标题采用 NSH 原生 `class="line-clamp-1"` + `textOverflow: "ellipsis"`（零 `numberOfLines`）。
  - **边界状态与分页**：补齐 `ready` / `empty`（`暂无匹配作品` + `恢复示例`）/ `error`（`加载失败` + `重试`）与分页（`ANIME_PICTURES_PAGE_SIZE = 4`、`ANIME_PICTURES_SAMPLE_ITEMS` 8 项、`已显示 X / Y 项`、`加载更多` / 禁用 `已显示全部`）。
  - **三主题 + 双尺寸测试**：扩充 `AnimePicturesRealParity.test.tsx` 为 3 个测试块，覆盖契约/2-Tab/语义标题、桌面（`960×604`）/移动（`390×806`）× 暗/亮/Energy 三主题、布局切换、标签筛选、空态重置、错误重试与分页边界。
- **验证结果**：
  - `grep -rnE "#[0-9a-fA-F]{3,8}|numberOfLines|<svg" AnimePicturesRealParity.tsx AnimePicturesRealParity.test.tsx` → `GREP_EXIT=1`（0 命中）。
  - `nsh check --offline` → `CHECK_EXIT=0`（`✓ No type errors in .`）。
  - `nsh test --offline --target macos --headless AnimePicturesRealParity.test.tsx` → `TEST_EXIT=1`（`[UNRESOLVED_IMPORT] Could not resolve 'nsh-m3'`，因 `group_multisite_anime_pictures_real/nsh.json` 未锁定 `nsh-m3@0.3.3` 运行时依赖）。
- **阻塞 1（AC #1 / AC #4）**：`nsh/migration/screenshots/flutter_latest/anime_pictures/{desktop,mobile}/` 为空目录（0 张 PNG），尚无真实 Flutter App 基线截图，无法执行 `compare_parity.py` 四联图与 `MAE`/`Match(<=12)` 验收。
- **阻塞 2（离线测试打包）**：`group_multisite_anime_pictures_real/nsh.json` 尚未锁定 `nsh-m3@0.3.3` 依赖或离线 alias，直接执行 `nsh test --offline --target macos --headless` 报 `[UNRESOLVED_IMPORT] Could not resolve 'nsh-m3'`（退出码 `1`）。R1 既有 3 张 NSH 截图与 3 张 `REF-ONLY` 四联图仍保留。
- **阻塞 3（AC #3 共享热点待合入）**：共享 `PtiloSiteGlyph.tsx` / `site_archetype_config.ts` 尚无 `anime_pictures` 专属预设与猫耳图标，共享 `PtiloSiteHomeView.tsx` 仍未迁至 `nsh-m3@0.3.3`。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 采集 `Anime-Pictures` 真实 App 桌面端（1920×1209）与移动端（585×1209）基准截图，落盘至 `nsh/migration/screenshots/flutter_latest/anime_pictures/{desktop,mobile}/`（**BLOCKED**：目录已存在但为空，尚无真实 Flutter 基线）
- [x] #2 盘点 `Anime-Pictures` 相对 Pixiv 主站及同原型站点的 UI 差异（顶栏/侧栏导航项、搜索筛选、卡片元信息、详情页字段、站点专属设置项与 Dock 定制）（见 `20261228-0005_group-anime-pictures-to-coordinator_nsh27-ui-diff-inventory.md`）
- [ ] #3 按 `NSH-13` 对齐后的 `~/.freya/` 默认设置完成 NSH 侧 UI 适配（复用 `@venire/ui` 原子组件，避免单站点硬编码污染公共组件）（**PARTIAL**：R26 隔离 harness 已升级至 `VenireExpressiveThemeProvider` + `nsh-m3@0.3.3`、`0` 硬编码 hex/`numberOfLines`/`<svg>`、补齐 `accessibilityLabel`/长标题截断/空态/错误态/分页与三主题双尺寸测试，`nsh check --offline` 零错误；但 `nsh.json` 离线依赖锁定及共享 `PtiloSiteGlyph.tsx`/`site_archetype_config.ts`/`PtiloSiteHomeView.tsx` 待 `coordinator` 合入）
- [ ] #4 完成 4-Panel 对比且 `Match(<=12px) >= 95%`（有独立动画则补齐 Keyframe Filmstrip），写回 handoff 至 `nsh/migration/handoffs/`（**BLOCKED**：依赖 AC #1 真实 Flutter 基线；已追加 R26 交接单至 `nsh/migration/handoffs/`）
<!-- AC:END -->

## nsh-m3 设计系统基线（2026-12-28）

- 按 [`backlog/decisions/nsh-m3-vanilla-design-system.md`](../decisions/nsh-m3-vanilla-design-system.md) 使用已锁定的 `nsh-m3 0.3.3`。Flutter 组件、主题、状态与 AST 对照见 [`nsh-m3-flutter-design-system-ast-mapping.md`](../../nsh/migration/handoffs/nsh-m3-flutter-design-system-ast-mapping.md)。
- 不新增或平行手搓通用 M3 组件。保留当前实现及测试证据，迁移时优先复用库组件，只保留必要的 Venire token、未覆盖状态和领域行为适配。
- API 差异、真实 Flutter 对照和页面接入未完成前继续标记 PARTIAL，不以 harness 截图单独宣称验收完成。
