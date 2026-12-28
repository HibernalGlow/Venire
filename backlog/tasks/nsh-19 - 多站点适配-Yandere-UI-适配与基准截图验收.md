---
id: NSH-19
title: '[多站点适配] Yande.re UI 适配与 Flutter 基准截图验收'
status: In Progress
assignee:
  - '@group-yandere'
created_date: '2026-12-27T14:35:00Z'
labels:
  - multi-site
  - site-yandere
  - baseline
  - screenshots
  - parity
milestone: m-1
dependencies:
  - NSH-13
  - NSH-14
references:
  - nsh/migration/screenshots/flutter_latest/yandere/
  - nsh/migration/screenshots/group_yandere/
  - vendor/ptilo/flutter/lib/shell/ptilo_site_archetype.dart
  - vendor/ptilo/flutter/lib/shell/ptilo_direct_site_catalog.dart
  - vendor/ptilo/flutter/lib/shell/ptilo_site_glyphs.dart
  - vendor/ptilo/flutter/lib/workspace/ptilo_qjs_yandere.dart
  - vendor/ptilo/flutter/lib/site_icons/yandere.png
priority: high
ordinal: 19000
workflow_history:
  - at: '2026-12-27T14:35:00Z'
    status: To Do
  - at: '2026-12-28T02:15:00Z'
    status: In Progress
  - at: '2026-12-28T08:30:00Z'
    status: In Progress
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
父任务：`NSH-14`（多站点适配总追踪）。

站点信息（来源于代码库 `ptilo_site_archetype.dart` / `ptilo_external_engine_resolver.dart` 及 `ptilo_qjs_yandere.dart`）：
- **规范站点键**：`yandere`
- **原型分类**：`booru`
- **引擎映射**：`moebooru`
- **说明**：Booru / Moebooru 原型（高清原图 / 扫图归档）

当前状态（`V28-BIG-NSH19-YANDERE-FULL-R26`，`PARTIAL` / `BLOCKED`）：
- **已完成**：
  - **AC #2**：源码真源差异盘点（`nsh/migration/screenshots/group_yandere/yandere_ui_audit.md`）。
  - **R26 组件全面升级（`nsh-m3@0.3.3`）**：`group_yandere/nsh.json` 声明 `nsh-m3: "0.3.3"`，`YandereRealParity.tsx` / `yandere_preset.ts` 完成评级角标（`S`/`Q`/`E` 语义 `ColorRole`）、评级筛选（`全部`/`S`/`Q`/`E`）、标签 Chip 筛选与清除、画廊卡片、工具栏（`Toolbar`）、分割线（`Divider`）、空态/错误态（`Card` + `Button`）升级；`YandereRealParity.tsx` 清零硬编码 hex、`numberOfLines`、内联 `<svg>`，补齐全量 `accessibilityLabel` 与 `clampAspectRatio([0.55, 1.85])`。
  - **静态与离线构建门禁**：`nsh check --offline`（`exit 0`，`No type errors in .`）、`nsh build --offline`（`exit 0`，`53.5 KB js, 160.4 KB bytecode, 4 assets, 21ms`）。
  - **Showcase 测试扩充**：`YandereRealParity.test.tsx` 已覆盖桌面/移动深浅双色、评级筛选（`S`/`Q`/`E`/`ALL`）、标签 Chip 过滤清除、日榜日期 Chip、空态重置、错误态重试与布局切换。
- **阻塞 / 待办**：
  - **AC #1 / AC #4（`BLOCKED`）**：`nsh/migration/screenshots/flutter_latest/yandere/{desktop,mobile}/` 尚无真实 Flutter App 基线截图，暂无法执行 `compare_parity.py` 四联图对比与 `MAE`/`Match(<=12)` 验收，不标记 `VERIFIED`。
  - **无头测试运行中**：`nsh test --offline --target macos --headless` 已在 `glow-air` 启动并完成 `nsh-m3` 编译，正在编译 macOS dev host（后台命令 `cmd-f5e3fe7b1d44`）。
  - **共享组件待合入**：共享 `PtiloSiteGlyph.tsx` / `site_archetype_config.ts` / `PtiloSiteHomeView.tsx` 待 `coordinator` 统一合入。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 采集 `Yande.re` 真实 App 桌面端（1920×1209）与移动端（585×1209）基准截图，落盘至 `nsh/migration/screenshots/flutter_latest/yandere/{desktop,mobile}/`（**BLOCKED**：尚无真实 Flutter 基线）
- [x] #2 盘点 `Yande.re` 相对 Pixiv 主站及同原型站点的 UI 差异（顶栏/侧栏导航项、搜索筛选、卡片元信息、详情页字段、站点专属设置项与 Dock 定制）
- [ ] #3 按 `NSH-13` 对齐后的 `~/.freya/` 默认设置完成 NSH 侧 UI 适配（复用 `@venire/ui` 原子组件，避免单站点硬编码污染公共组件）（**PARTIAL**：隔离 harness `group_yandere/` 已全面升级至 `nsh-m3@0.3.3` 并清零 hex/`numberOfLines`/`<svg>`；共享 `PtiloSiteGlyph.tsx` / `site_archetype_config.ts` / `PtiloSiteHomeView.tsx` 待 `coordinator` 合入）
- [ ] #4 完成 4-Panel 对比且 `Match(<=12px) >= 95%`（有独立动画则补齐 Keyframe Filmstrip），写回 handoff 至 `nsh/migration/handoffs/`（**BLOCKED**：依赖 AC #1 真实 Flutter 基线；已写 R26 交接单至 `nsh/migration/handoffs/`）
<!-- AC:END -->
