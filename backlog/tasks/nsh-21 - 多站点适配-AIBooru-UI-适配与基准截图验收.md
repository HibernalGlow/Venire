---
id: NSH-21
title: '[多站点适配] AIBooru UI 适配与 Flutter 基准截图验收'
status: In Progress
assignee:
  - '@group-aibooru'
created_date: '2026-12-27T14:35:00Z'
labels:
  - multi-site
  - site-aibooru
  - baseline
  - screenshots
  - parity
milestone: m-1
dependencies:
  - NSH-13
  - NSH-14
references:
  - nsh/migration/screenshots/flutter_latest/aibooru/
  - nsh/migration/screenshots/group_aibooru/
  - nsh/migration/screenshots/group_aibooru/aibooru_ui_audit.md
  - vendor/ptilo/flutter/lib/shell/ptilo_site_archetype.dart
  - vendor/ptilo/flutter/lib/shell/ptilo_direct_site_catalog.dart
  - vendor/ptilo/flutter/lib/site_icons/aibooru.svg
priority: medium
ordinal: 21000
workflow_history:
  - at: '2026-12-27T14:35:00Z'
    status: To Do
  - at: '2026-12-28T10:28:00Z'
    status: In Progress
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
父任务：`NSH-14`（多站点适配总追踪）。

站点信息（来源于代码库 `ptilo_site_archetype.dart` / `ptilo_external_engine_resolver.dart` 及 `~/.freya/projects/ptilo/database/ptilo_rust.db` `__workspaces__`）：
- **规范站点键**：`aibooru`
- **原型分类**：`booru`
- **引擎映射**：`danbooru`
- **说明**：Booru / Danbooru2 原型（AI 绘画图站）

当前状态（`V28-W21-R1` + `V28-NSH21-AIBOORU-R17`）：
- 已完成真源 UI 差异盘点、隔离 harness `nsh-m3@0.3.3` 升级（`nsh.json` 声明 `"nsh-m3": "0.3.3"`，`AibooruRealParity.tsx` 替换裸 `<View role="button">` 并新增 `Danbooru2 · AI` 徽章、`G/S/Q/E` 四级评级 `Chip` 筛选与 `HTTP 422 · tag_limit` 错误态横幅，`AibooruRealParity.test.tsx` 已补充对应状态断言）。
- 使用同原型 `flutter_latest/safebooru/{desktop,mobile}/safebooru_dark_latest.png` 跑了诊断性 `compare_parity.py`（**仅作同原型参考，非真实 AIBooru 基线**）：
  - Desktop：`MAE=29.13, Match(<=12)=53.7%` → `compare/aibooru_vs_safebooru_ref_desktop_4panel.png`
  - Mobile：`MAE=37.76, Match(<=12)=45.5%` → `compare/aibooru_vs_safebooru_ref_mobile_4panel.png`
- 因 `nsh/migration/screenshots/flutter_latest/aibooru/` 缺少真实 Flutter 基准截图，且未达 95%，继续严格维持 **`In Progress`（`PARTIAL` / `BLOCKED`）**（不标 `VERIFIED`）。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 采集 `AIBooru` 真实 App 桌面端（1920×1209）与移动端（585×1209）基准截图，落盘至 `nsh/migration/screenshots/flutter_latest/aibooru/{desktop,mobile}/`（BLOCKED：目录尚不存在）
- [x] #2 盘点 `AIBooru` 相对 Pixiv 主站及同原型站点的 UI 差异（已落盘 `nsh/migration/screenshots/group_aibooru/aibooru_ui_audit.md`）
- [~] #3 按 `NSH-13` 对齐后的 `~/.freya/` 默认设置完成 NSH 侧 UI 适配（隔离 harness 已升级至 `nsh-m3@0.3.3` 并补齐 `G/S/Q/E` 评级筛选与 `HTTP 422 tag_limit` 状态；待本机/Zeron 补跑 `nsh check/test --offline`；共享 `PtiloSiteGlyph.tsx`、`site_archetype_config.ts`、`PtiloSiteHomeView.tsx` 待 `coordinator` 合入）
- [ ] #4 完成 4-Panel 对比且 `Match(<=12px) >= 95%`（有独立动画则补齐 Keyframe Filmstrip），写回 handoff 至 `nsh/migration/handoffs/`（R17 已产出同原型 Safebooru 诊断四联图：Desktop `MAE=29.13 / 53.7%`、Mobile `MAE=37.76 / 45.5%`；真实 AIBooru 四联图仍待基线补齐）
<!-- AC:END -->

## nsh-m3 设计系统基线（2026-12-28）

- 按 [`backlog/decisions/nsh-m3-vanilla-design-system.md`](../decisions/nsh-m3-vanilla-design-system.md) 使用已锁定的 `nsh-m3 0.3.3`。Flutter 组件、主题、状态与 AST 对照见 [`nsh-m3-flutter-design-system-ast-mapping.md`](../../nsh/migration/handoffs/nsh-m3-flutter-design-system-ast-mapping.md)。
- 不新增或平行手搓通用 M3 组件。保留当前实现及测试证据，迁移时优先复用库组件，只保留必要的 Venire token、未覆盖状态和领域行为适配。
- API 差异、真实 Flutter 对照和页面接入未完成前继续标记 PARTIAL，不以 harness 截图单独宣称验收完成。

## V28-BIG-NSH21-AIBOORU-R28 全面升级与静态清零（2026-12-28）

- 见 handoff `20261228-1745_worker-to-coordinator_big-nsh21-aibooru-r28.md`。
- **升级内容**：
  - `nsh/packages/venire-ui/src/components/sites/PtiloSiteGlyph.tsx`（174 行）：1:1 复刻 Flutter 真源 `_gSiteAibooru`（叠放圆角卡片 + 中心 AI 四角星芒，`ptilo_site_glyphs.dart:99-119`）。
  - `nsh/migration/screenshots/group_aibooru/AibooruRealParity.tsx`（451 行）：
    - **清零硬编码 hex**：`#6D28D9` 改为 `VENIRE_PALETTE_PRESETS.indigoNight.seed`，运行时由 `useVenireExpressiveTheme()` 动态注入 `accentColor: theme().colors.primary`；`code_hex=0, nol=0, svg=0`。
    - **无障碍标签**：补齐 14 处 `accessibilityLabel`（站点图标、G/S/Q/E 评级筛选、模型标签、422 错误提示与关闭按钮、空态卡片与重置按钮、主题/Energy/布局切换）。
    - **AI 模型/生成标签 Chip**：复用 `nsh-m3@0.3.3` `Chip` 新增 `Illustrious XL` / `FLUX.1 Dev` / `NovelAI v3` / `Pony XL` 筛选行与行内清空按钮。
    - **空态与错误态**：新增 `aibooru-empty-state` `Card`（含 `clear-filters` 重置按钮）与语义化 `aibooru-tag-limit-banner` `Card`（`error` 色标题 + `dismiss-tag-limit` 恢复按钮）。
    - **Dark / Light / Energy 切换**：新增 `toggle-energy` 按钮切换 `indigoNight` ↔ `energy` 预设，支持双尺寸桌面/移动联动。
  - `nsh/migration/screenshots/group_aibooru/AibooruRealParity.test.tsx`（136 行）：扩充为 2 个独立用例，覆盖模型/评级筛选、空态恢复、`HTTP 422 · tag_limit` 恢复、Indigo Dark/Light、EnergyUI Dark/Light 与 Mobile `293x604` 双尺寸截图。
- **静态审计**：Python 3 校验全部 3 个文件 `brace_diff=0, paren_diff=0, code_hex=0, nol=0, svg=0`、`exit 0`。
- **阻塞与状态**：沙箱无 `nsh` CLI（`nsh_not_on_path`），且 `nsh/migration/screenshots/flutter_latest/aibooru/` 真实基准截图仍缺失，严格维持 **`In Progress`（`PARTIAL` / `BLOCKED`）**（不标 `VERIFIED`）。
