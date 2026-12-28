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

## nsh-m3 设计系统基线（2026-12-28）

- 按 [`backlog/decisions/nsh-m3-vanilla-design-system.md`](../decisions/nsh-m3-vanilla-design-system.md) 使用已锁定的 `nsh-m3 0.3.3`。Flutter 组件、主题、状态与 AST 对照见 [`nsh-m3-flutter-design-system-ast-mapping.md`](../../nsh/migration/handoffs/nsh-m3-flutter-design-system-ast-mapping.md)。
- 不新增或平行手搓通用 M3 组件。保留当前实现及测试证据，迁移时优先复用库组件，只保留必要的 Venire token、未覆盖状态和领域行为适配。
- API 差异、真实 Flutter 对照和页面接入未完成前继续标记 PARTIAL，不以 harness 截图单独宣称验收完成。

## V28-NSH18-DANBOORU-R17 核查与进展（2026-12-28，状态仍为 `In Progress` / `PARTIAL`）

- **目录路径核实**：`nsh/migration/screenshots/group_danbooru/` 不存在；实际独立 harness 目录为 `nsh/migration/screenshots/group_multisite_danbooru_real/`（与本卡 AC #3 引用一致）。
- **`nsh-m3@0.3.3` 迁移缺口盘点（只读核查）**：
  - `group_multisite_danbooru_real/DanbooruRealParity.tsx` 直接复用共享 `nsh/packages/venire-ui/src/components/sites/PtiloSiteHomeView.tsx` + `DANBOORU_SITE_PRESET`；该共享目录目前检索 `nsh-m3` 为 **0** 处引用，且 `group_multisite_danbooru_real/nsh.json` 尚未锁定 `nsh-m3@0.3.3`。
  - 因本轮约束仅限修改 Danbooru 截图目录与 `nsh-18` 任务卡，未越权修改共享 `nsh/packages/venire-ui/src/components/sites/`。
- **`DanbooruRealParity.test.tsx` 状态用例扩充（71 行）**：
  - 保留原有 4 张 `nsh/*.png` 截图路径与断言，新增 `raiden shogun · genshin impact` 内容校验、`site-date-chip-clear` 清除后反向断言、`site-home-tab-{week,month,random}` 往返切换校验，以及移动端 `compact` 布局下的 `site-home-tab-day` `#1` 榜单断言。
- **既有证据与基线核实**：
  - `group_multisite_danbooru_real/nsh/` 保留 4 张实测截图（`danbooru_desktop_dark_latest.png`、`danbooru_desktop_dark_day_dated.png`、`danbooru_desktop_light_day.png`、`danbooru_mobile_dark_latest.png`）。
  - `nsh/migration/screenshots/flutter_latest/danbooru/` 与 `group_multisite_danbooru_real/flutter/`、`compare/` 均不存在或为空，暂无法运行 `compare_parity.py` 生成 4-Panel `Match(<=12px) >= 95%` 对比图。
- **详单**：见 `nsh/migration/handoffs/20261228-1522_group-page-me-to-coordinator_v28-nsh18-danbooru-r17.md`。

## V28-BIG-NSH18-DANBOORU-R28 `nsh-m3@0.3.3` 升级、清零硬编码 hex 与三主题/筛选/分页/空错误态扩充（2026-12-28）

- 见 handoff `20261228-0036_group-page-me-to-coordinator_v28-big-nsh18-danbooru-r28.md`。
- **共享组件升级（`nsh/packages/venire-ui/src/components/sites/`）**：
  - `PtiloSiteHomeView.tsx`（487→655 行）：接入 `nsh-m3@0.3.3` `Button`、`ButtonGroup`/`ButtonGroupItem`、`Card`、`Chip`；新增 `themeMode`（支持 `calm_m3e` Dark/Light 与 `energy` Dark/Light 三主题切换）；清零 `#FFFFFF` 与 `rgba(255,255,255,0.85)` 硬编码；补齐 `accessibilityLabel`、评级筛选栏（`ALL`/`G`/`S`/`Q`/`E`）、分页条（`上一页`/`下一页`/`第 X / Y 页`）、空态卡片（`暂无匹配作品`+`重置筛选`）与错误态卡片（`加载失败`+`重试`）。
  - `site_archetype_config.ts`（306→333 行）：移除 `DANBOORU_SITE_PRESET` 中的硬编码 `#2B6CB0`（改为 `accentRole: "primary"`，保留可选 `accentColor?` 兼容），新增 `SiteRatingFilter` 与 `SITE_RATING_FILTER_OPTIONS`。
  - `PtiloSiteGlyph.tsx`（114 行）：补齐 `<Canvas>` `accessibilityLabel`。
- **Showcase 与测试扩充（`nsh/migration/screenshots/group_multisite_danbooru_real/`）**：
  - `DanbooruRealParity.tsx`（136 行）：补齐 `themeMode`（`calm_m3e`/`energy`）、`errorMessage` 切换控件与 `G`/`S`/`Q` 评级样本。
  - `DanbooruRealParity.test.tsx`（71→115 行）：保留原有 4 张截图路径与断言，新增评级筛选（`G`/`Q`/`E` 空态+重置）、分页、错误态+重试、`Dark`/`Light`/`Energy` 三主题切换与桌面/移动双尺寸覆盖。
- **静态校验**：`python3` 校验 **`exit 0`**，5 个文件均满足 `lines <= 1000`、`hex=[]`、`numberOfLines=0`、`svg=0`、`bal=(0, 0, 0)`。
- **状态仍为 `In Progress` / `PARTIAL`**：AC #1 真实 Flutter 基线截图与 AC #4 4-Panel `>= 95%` 像素验收待完成，宿主机待补跑 `nsh check --offline` 与 `DanbooruRealParity.test.tsx`。
