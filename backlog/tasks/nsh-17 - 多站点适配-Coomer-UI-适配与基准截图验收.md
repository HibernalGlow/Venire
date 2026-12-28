---
id: NSH-17
title: '[多站点适配] Coomer UI 适配与 Flutter 基准截图验收'
status: In Progress
assignee:
  - '@group-coomer'
created_date: '2026-12-27T14:35:00Z'
updated_date: '2026-12-28T00:35:00Z'
labels:
  - multi-site
  - site-coomer
  - baseline
  - screenshots
  - parity
milestone: m-1
dependencies:
  - NSH-13
  - NSH-14
references:
  - nsh/migration/screenshots/flutter_latest/coomer/
  - nsh/migration/screenshots/group_coomer/
  - vendor/ptilo/flutter/lib/shell/ptilo_site_archetype.dart
  - vendor/ptilo/flutter/lib/shell/ptilo_direct_site_catalog.dart
  - vendor/ptilo/flutter/lib/shell/ptilo_site_logo.dart
  - vendor/ptilo/flutter/lib/shell/ptilo_site_glyphs.dart
  - vendor/ptilo/flutter/lib/shell/ptilo_site_top_tabs.dart
  - vendor/ptilo/flutter/lib/shell/ptilo_floating_bottom_dock.dart
  - vendor/ptilo/flutter/lib/shell/ptilo_top_bar_config.dart
  - vendor/ptilo/flutter/lib/features/library/ptilo_pawchive_creators_view.dart
  - vendor/ptilo/flutter/lib/features/search/ptilo_visual_search_builder.dart
  - vendor/ptilo/flutter/lib/workspace/ptilo_qjs_coomer.dart
priority: medium
ordinal: 17000
workflow_history:
  - at: '2026-12-27T14:35:00Z'
    status: To Do
  - at: '2026-12-27T18:20:00Z'
    status: In Progress
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
父任务：`NSH-14`（多站点适配总追踪）。

站点信息（来源于代码库 `ptilo_site_archetype.dart` / `ptilo_external_engine_resolver.dart` 及 `~/.freya/projects/ptilo/database/ptilo_rust.db` `__workspaces__`）：
- **规范站点键**：`coomer`
- **原型分类**：`creator_archive`
- **引擎映射**：`creator_archive`
- **说明**：创作者归档原型（关注创作者 / 搜索）；注意确认图标资产

当前状态（`V28-W17-R1`，`PARTIAL` / 缺 Flutter 基线阻塞 `VERIFIED`）：
- 已完成 Flutter/Dart 真源盘点、独立隔离 harness（`nsh/migration/screenshots/group_coomer/`）、`nsh build --offline`（exit 0）与 `nsh test --offline --target macos --headless`（exit 0，1 passed / 0 failed，2.4s），并采集桌面端 `1920×1210` / 移动端 `586×1210` NSH 截图 5 张。
- 尚未获取真实 Coomer Flutter 基线（`nsh/migration/screenshots/flutter_latest/coomer/` 不存在），因此暂未执行 `compare_parity.py` 四联对比，不标 `VERIFIED`。
- 详单与共享文件变更单见 `nsh/migration/handoffs/20261227-1820_group-coomer-to-coordinator_nsh17-v28-w17-r1-partial-and-flutter-blocker.md`。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 采集 `Coomer` 真实 App 桌面端（1920×1209）与移动端（585×1209）基准截图，落盘至 `nsh/migration/screenshots/flutter_latest/coomer/{desktop,mobile}/`（BLOCKED：目录尚不存在）
- [x] #2 盘点 `Coomer` 相对 Pixiv 主站及同原型站点的 UI 差异（顶栏/侧栏导航项、搜索筛选、卡片元信息、详情页字段、站点专属设置项与 Dock 定制）
- [ ] #3 按 `NSH-13` 对齐后的 `~/.freya/` 默认设置完成 NSH 侧 UI 适配（隔离 harness 已按 `FREYA_PTILO_DEFAULTS.download.saveWhileReading.coomer = true` 落地验证；待 `coordinator` 合入共享 `@venire/ui` preset 与 `_gSiteCoomer` Glyph）
- [ ] #4 完成 4-Panel 对比且 `Match(<=12px) >= 95%`（有独立动画则补齐 Keyframe Filmstrip），写回 handoff 至 `nsh/migration/handoffs/`（PARTIAL：handoff 已写回，缺 Flutter 基线暂未运行 `compare_parity.py`）
<!-- AC:END -->

## nsh-m3 设计系统基线（2026-12-28）

- 按 [`backlog/decisions/nsh-m3-vanilla-design-system.md`](../decisions/nsh-m3-vanilla-design-system.md) 使用已锁定的 `nsh-m3 0.3.3`。Flutter 组件、主题、状态与 AST 对照见 [`nsh-m3-flutter-design-system-ast-mapping.md`](../../nsh/migration/handoffs/nsh-m3-flutter-design-system-ast-mapping.md)。
- 不新增或平行手搓通用 M3 组件。保留当前实现及测试证据，迁移时优先复用库组件，只保留必要的 Venire token、未覆盖状态和领域行为适配。
- API 差异、真实 Flutter 对照和页面接入未完成前继续标记 PARTIAL，不以 harness 截图单独宣称验收完成。

## V28-NSH17-COOMER-R16 进展（2026-12-28，状态仍为 `In Progress` / `PARTIAL`）

- **`nsh/migration/screenshots/group_coomer/CoomerRealParity.tsx`（700 行）迁移至 `nsh-m3@0.3.3` 通用原语**：
  - 接入：`ThemeProvider`、`NavigationRail` / `NavigationRailItem`、`NavigationBar` / `NavigationBarItem`、`ButtonGroup` / `ButtonGroupItem`（`variant="connected"`）、`Chip`（`variant="filter"`）、`Card`（`variant="outlined"` / `"filled"`）、`Badge`（`inline`）、`Divider`、`Switch`（绑定 `FREYA_PTILO_DEFAULTS.download.saveWhileReading.coomer`）、`Icon`（`nsh-m3/icons/rounded`：`BOOKMARK`、`DASHBOARD`、`FAVORITE`、`PERSON`、`SEARCH`、`SETTINGS`、`STAR`，已清零代码中的 Unicode 伪图标 `"★"`）。
  - 保留 Coomer 领域逻辑：`CoomerGlyph`（`_gSiteCoomer` 24×24 `<Canvas>`）、`COOMER_HOME_TABS`（`latest/day/week/month`）、`COOMER_SERVICE_TABS`（`all/onlyfans/fansly/candfans`）、`DESKTOP_RAIL_ITEMS`、`MOBILE_DOCK_ITEMS`、空筛选态占位（`coomer-empty-posts` / `coomer-empty-creators`）。
- **`nsh/migration/screenshots/group_coomer/CoomerRealParity.test.tsx`（81 行）扩充回归断言**：
  - 新增桌面端 `service-tab-fansly` 投稿筛选、关注创作者页 `creator-service-candfans` 筛选、`save-while-reading-switch` 状态切换及移动端 `dock-following` 底部导航切换断言。
- **静态校验结果（沙箱无 `cargo metadata`）**：`python3` 校验 exit `0`（`unicode_star_in_code: 0`、括号/圆括号配平、`has_mount: True`）。
- **未标 `VERIFIED` 原因（阻塞项）**：
  1. `nsh/migration/screenshots/flutter_latest/coomer/` 真实 Flutter 基线目录仍不存在，无法运行 `compare_parity.py` 生成 4-Panel `Match(<=12px) >= 95%` 证据（`compare/` 为空）。
  2. `nsh/migration/screenshots/group_coomer/nsh.json` 尚未锁定 `nsh-m3@0.3.3` 依赖，需宿主机执行 `cd nsh/migration/screenshots/group_coomer && nsh add nsh-m3@0.3.3` 后再跑 `nsh check --offline` 与 `nsh test --offline --target macos --headless`。
  3. 完整详单见 `nsh/migration/handoffs/20261228-1510_group-page-me-to-coordinator_v28-nsh17-coomer-r16.md`。

## V28-BIG-NSH17-COOMER-FULL-R26 进展（2026-12-28，状态仍为 `In Progress` / `PARTIAL`）

- **`nsh/migration/screenshots/group_coomer/nsh.json`**：显式声明 `"dependencies": { "nsh-m3": "0.3.3" }`。
- **`nsh/migration/screenshots/group_coomer/CoomerRealParity.tsx`（907 行，<= 1000 行）**：
  - 全量复用 `nsh-m3@0.3.3` 原语：`VenireExpressiveThemeProvider` / `useVenireExpressiveTheme`（薄桥接 `nsh-m3` `ThemeProvider`，支持 `appearanceOverride` 动态明暗切换）、`NavigationRail` / `NavigationRailItem`、`NavigationBar` / `NavigationBarItem`、`SearchBar`（`size="compact"`, `clearable`）、`ButtonGroup` / `ButtonGroupItem`、`Chip`（`variant="filter"` 来源与媒体类型筛选）、`Card`（`outlined`/`filled`）、`Badge`（`inline` 排名/媒体/来源徽标）、`Button`、`IconButton`、`Divider`、`Switch`、`Icon`（`nsh-m3/icons/rounded`）。
  - 补齐组件闭环：创作者列表（支持来源+搜索筛选）、投稿卡片（6 条示例数据支持 2 页分页）、筛选工具栏（`最新/日榜/周榜/月榜` + `全部/OnlyFans/Fansly/CandFans` + `全部媒体/图集/视频/附件` + 搜索）、空态（`coomer-empty-posts` / `coomer-empty-creators` + `reset-filters-btn`）、错误态（`coomer-error-state` + `retry-btn`）、分页栏（`coomer-pagination` + `page-prev` / `page-next`）。
  - 静态审计结果：代码内硬编码 hex `0`、硬编码 `rgba(` `0`、`numberOfLines` `0`、内联 `<svg>` `0`（仅 JSDoc 注释提及）；补齐 `accessibilityLabel` 共 `23` 处。
- **`nsh/migration/screenshots/group_coomer/CoomerRealParity.test.tsx`（115 行）**：
  - 覆盖桌面暗色（`960×604.5` 逻辑 -> ~`1920×1209`）、桌面亮色、紧凑移动端（`292.5×604.5` 逻辑 -> ~`585×1209`）、排名切换排序与 `#1` 徽标、分页上下页切换、来源筛选、媒体筛选、空筛选态与重置、错误态与重试恢复、关注创作者视图筛选、`save-while-reading-switch` 开关与移动端 `dock-following` 切换。
- **构建与测试验证（`glow-air` Zeron CLI）**：
  - `nsh build --offline`：exit `0`（`Built the Rust crate nsh-m3 (1.1s)`，`Built App.tsx into .nsh/out (65.9 KB js, 232.1 KB bytecode, 4 assets, 157ms)`）。
  - `nsh test --offline --target macos --headless CoomerRealParity.test.tsx`：已在后台启动（`cmd-ef122cdb1c2d@bfbf4bcc-56ab-4202-afb8-864f86446650`），因并行会话占用 `.describe.lock` 并首次编译 `nsh-m3` macOS dev host（`nsh_core`/`nsh_base`/`nsh_engine`/`wgpu_core`），截至本轮写回时仍在运行（309s+），**尚未取得退出码 `0` 与新版截图**，不伪造 `VERIFIED`。
- **仍阻塞项（维持 `PARTIAL`）**：
  1. `nsh/migration/screenshots/flutter_latest/coomer/` 真实 Flutter 基线目录仍不存在，AC #1 / #4 无法执行 `compare_parity.py`。
  2. 需等待上述后台 macOS dev host 编译完成后复跑/收集 `CoomerRealParity.test.tsx` 通过结果及新版截图（含 `coomer_desktop_dark_error.png`）。
  3. 完整详单见 `nsh/migration/handoffs/20261228-1635_group-coomer-to-coordinator_v28-big-nsh17-coomer-full-r26.md`。
