---
id: NSH-14
title: '[多站点适配] 补齐其余全部站点的 UI 适配、Flutter 基准截图与拆解任务'
status: In Progress
assignee:
  - '@coordinator'
created_date: '2026-12-27T14:32:28Z'
labels:
  - multi-site
  - baseline
  - screenshots
  - parity
milestone: m-1
dependencies:
  - NSH-13
references:
  - nsh/migration/screenshots/flutter_latest/ptilo/desktop/
  - nsh/migration/screenshots/flutter_latest/ptilo/mobile/
  - nsh/migration/screenshots/flutter_latest/ptilo/desktop/settings-booruSources.png
  - vendor/ptilo/flutter/lib/shell/ptilo_site_archetype.dart
  - vendor/ptilo/flutter/lib/shell/ptilo_direct_site_catalog.dart
  - vendor/ptilo/flutter/lib/workspace/ptilo_external_engine_resolver.dart
priority: high
ordinal: 14000
workflow_history:
  - at: '2026-12-27T14:32:28Z'
    status: To Do
  - at: '2026-12-27T14:35:00Z'
    status: In Progress
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
目前迁移工作仅完成了 **Pixiv**（`ptilo`）单一站点的 UI 与基准截图（见 `nsh/migration/screenshots/flutter_latest/ptilo/{desktop,mobile}/`）。

已从代码库（`ptilo_site_archetype.dart`、`ptilo_external_engine_resolver.dart`、`site_icons/`）及 `~/.freya/projects/ptilo/database/ptilo_rust.db`（`__workspaces__`）完成盘点，共 **18** 个已配置工作空间：
- **已有基准截图（1 个）**：`ptilo` → Pixiv（`pixiv`，pinned）
- **已拆解为独立子任务（17 个，15 单站 + 2 多源）**：
  - 创作者归档（3）：`NSH-15` Pawchive、`NSH-16` Kemono、`NSH-17` Coomer
  - Booru（10）：`NSH-18` Danbooru、`NSH-19` Yande.re、`NSH-20` Gelbooru、`NSH-21` AIBooru、`NSH-22` Konachan、`NSH-23` Wallhaven、`NSH-24` Safebooru、`NSH-25` Realbooru、`NSH-26` Rule34、`NSH-27` Anime-Pictures
  - 独立社交/消息（2）：`NSH-28` Telegram、`NSH-29` X
  - 自定义多源空间（2）：`NSH-30` BooruFlow、`NSH-31` Unified

**代码库已注册引擎/图标、但尚未在 `~/.freya/` 建空间的二期候选池**：
`e621`（`e926`）、`zerochan`、`sankaku`、`derpibooru`、`furbooru`、`szurubooru`、`hydrus`、`shimmie2`、`eshuushuu`、`nozomi`、`hybooru`、`rule34us`、`paheal`、`arena`、`fapello`，以及 `breeze.*` 漫画插件源。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 盘点当前仓库与 `~/.freya/` 中需要适配的全部站点清单（18 个已配置空间 + 代码库二期候选池）
- [ ] #2 为每个未适配站点补齐真实 App 的桌面端与移动端基准截图（按站点分目录落盘于 `nsh/migration/screenshots/flutter_latest/<site_key>/`）
- [x] #3 为每个未适配站点在 `backlog/tasks/` 创建独立的 UI 适配与 `>= 95%` 4-Panel 像素/动效验收子任务（`NSH-15`..`NSH-31`）
- [ ] #4 完成各站点 UI 适配时默认沿用 `NSH-13` 对齐后的 `~/.freya/` 默认设置，并避免跨站点误复用单站点硬编码文案或布局
<!-- AC:END -->

## nsh-m3 设计系统基线（2026-12-28）

- 按 [`backlog/decisions/nsh-m3-vanilla-design-system.md`](../decisions/nsh-m3-vanilla-design-system.md) 使用已锁定的 `nsh-m3 0.3.3`。Flutter 组件、主题、状态与 AST 对照见 [`nsh-m3-flutter-design-system-ast-mapping.md`](../../nsh/migration/handoffs/nsh-m3-flutter-design-system-ast-mapping.md)。
- 不新增或平行手搓通用 M3 组件。保留当前实现及测试证据，迁移时优先复用库组件，只保留必要的 Venire token、未覆盖状态和领域行为适配。
- API 差异、真实 Flutter 对照和页面接入未完成前继续标记 PARTIAL，不以 harness 截图单独宣称验收完成。
