---
id: NSH-22
title: '[多站点适配] Konachan UI 适配与 Flutter 基准截图验收'
status: In Progress
assignee:
  - '@group-konachan'
created_date: '2026-12-27T14:35:00Z'
labels:
  - multi-site
  - site-konachan
  - baseline
  - screenshots
  - parity
milestone: m-1
dependencies:
  - NSH-13
  - NSH-14
references:
  - nsh/migration/screenshots/flutter_latest/konachan/
  - nsh/migration/screenshots/group_konachan/
  - vendor/ptilo/flutter/lib/shell/ptilo_site_archetype.dart
  - vendor/ptilo/flutter/lib/shell/ptilo_direct_site_catalog.dart
  - vendor/ptilo/flutter/lib/shell/ptilo_site_glyphs.dart
  - vendor/ptilo/flutter/lib/shell/ptilo_site_logo.dart
  - vendor/ptilo/flutter/lib/workspace/ptilo_qjs_konachan.dart
  - vendor/ptilo/flutter/lib/site_icons/konachan.png
priority: medium
ordinal: 22000
workflow_history:
  - at: '2026-12-27T14:35:00Z'
    status: To Do
  - at: '2026-12-28T10:28:00Z'
    status: In Progress
  - at: '2026-12-28T16:28:00Z'
    status: In Progress
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
父任务：`NSH-14`（多站点适配总追踪）。

站点信息（来源于代码库 `ptilo_site_archetype.dart` / `ptilo_external_engine_resolver.dart` / `ptilo_qjs_konachan.dart` 及 `~/.freya/projects/ptilo/database/ptilo_rust.db` `__workspaces__`）：
- **规范站点键**：`konachan`（`booru.konachan`）
- **原型分类**：`booru`
- **引擎映射**：`moebooru`
- **说明**：Booru / Moebooru 原型（高清壁纸）

当前状态（`V28-BIG-NSH22-KONACHAN-FULL-R26`，`PARTIAL` / `BLOCKED`）：
- **AC #2 已完成**：对照 Dart 真源完成 UI 差异盘点（`nsh/migration/screenshots/group_konachan/konachan_ui_audit.md`）。
- **R26 组件全面升级（`nsh-m3@0.3.3` + 零硬编码）**：
  - 新增 `konachan_contract.ts`（141 行）：声明式详情路由契约（`buildKonachanDetailRoute`）、响应式桌面 3 列/移动 2 列网格间距计算（`computeKonachanGridMetrics`，消除 `170px` 右侧留白）及标签/画师过滤（`filterKonachanItems`）。
  - 新增 `KonachanComponents.tsx`（315 行）：全面复用 `nsh-m3@0.3.3`（`SearchBar`、`Chip`、`Card`、`Badge`、`Button`）实现 `KonachanSearchTagBar`、`KonachanEmptyState`、`KonachanErrorState`、`KonachanDetailPreviewBar` 与动态语义色 `KonachanGlyphMark`（1:1 `_gSiteKonachan`）。
  - 升级 `KonachanRealParity.tsx`（544 行）：使用 `ThemeProvider render={(scheme) => ...}` 驱动全部颜色，复用 `NavigationRail` / `NavigationRailItem`（桌面）、`NavigationBar` / `NavigationBarItem`（移动，消除 `293pt` 溢出）、`ButtonGroup variant="connected"` + `ButtonGroupItem`（5 项声明式 Tab）、`Divider` 与 `Scroll`。
  - 扩充 `KonachanRealParity.test.tsx`（122 行）：覆盖 preset 不变量、网格间距边界、详情路由契约、搜索/标签过滤、空态/错误态恢复、暗/亮色及桌面 `960×604`/移动 `293×604` 双尺寸。
  - **静态审计与类型校验实测**：`KonachanComponents.tsx` / `KonachanRealParity.tsx` / `konachan_contract.ts` 中硬编码 hex = `0`、`numberOfLines` = `0`、内联 `<svg>` = `0`（仅 `konachan_preset.ts` 保留 Dart 真源 `0xFF8B4F9E` 单一种子色 `#8B4F9E`），`accessibilityLabel` 合计 `28` 处；`tsc --noEmit -p nsh/migration/screenshots/group_konachan/tsconfig.json` → `exit 0`（`TSC_EXIT=0`）。
- **AC #1 / AC #4 阻塞（`BLOCKED`）**：`nsh/migration/screenshots/flutter_latest/konachan/{desktop,mobile}/` 不存在，缺真实 Konachan Flutter 基线；且本轮沙箱调用 `/Users/glow/.local/bin/nsh` 返回 `Operation not permitted`（Zeron `IPC: not listening on 127.0.0.1:27654`），未跑 headless `nsh test` 实拍截图，不标记 `VERIFIED`。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 采集 `Konachan` 真实 App 桌面端（1920×1209）与移动端（585×1209）基准截图，落盘至 `nsh/migration/screenshots/flutter_latest/konachan/{desktop,mobile}/`（**BLOCKED**：尚无真实 Flutter 基线）
- [x] #2 盘点 `Konachan` 相对 Pixiv 主站及同原型站点的 UI 差异（顶栏/侧栏导航项、搜索筛选、卡片元信息、详情页字段、站点专属设置项与 Dock 定制）
- [ ] #3 按 `NSH-13` 对齐后的 `~/.freya/` 默认设置完成 NSH 侧 UI 适配（复用 `nsh-m3@0.3.3` 与 `@venire/ui`，避免单站点硬编码污染公共组件）（**PARTIAL / BLOCKED**：`group_konachan/` 隔离组件已完成 R26 `nsh-m3@0.3.3` 升级与 `tsc --noEmit` 通过；待解除 `nsh` CLI 权限执行 headless 测试/截图，并由 `coordinator` 合入共享热点）
- [ ] #4 完成 4-Panel 对比且 `Match(<=12px) >= 95%`（有独立动画则补齐 Keyframe Filmstrip），写回 handoff 至 `nsh/migration/handoffs/`（**BLOCKED**：依赖 AC #1 真实 Flutter 基线与 AC #3 NSH 截图；已写 R1 与 R26 交接单至 `nsh/migration/handoffs/`）
<!-- AC:END -->
