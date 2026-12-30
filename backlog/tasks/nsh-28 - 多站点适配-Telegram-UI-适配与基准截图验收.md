---
id: NSH-28
title: '[多站点适配] Telegram UI 适配与 Flutter 基准截图验收'
status: To Do
assignee:
  - '@unassigned'
created_date: '2026-12-27T14:35:00Z'
labels:
  - multi-site
  - site-telegram
  - baseline
  - screenshots
  - parity
milestone: m-1
dependencies:
  - NSH-13
  - NSH-14
references:
  - nsh/migration/screenshots/flutter_latest/telegram/
  - vendor/ptilo/flutter/lib/shell/ptilo_site_archetype.dart
  - vendor/ptilo/flutter/lib/shell/ptilo_direct_site_catalog.dart
  - vendor/ptilo/flutter/lib/site_icons/telegram.svg
priority: high
ordinal: 28000
workflow_history:
  - at: '2026-12-27T14:35:00Z'
    status: To Do
---

## Description

> **方向已调整（2026-12-30）**：本卡的自写 Telegram UI 路线已被 [`NSH-88`](nsh-88%20-%20Telegram-%E6%96%B9%E5%90%91%E8%B0%83%E6%95%B4-%E5%BC%83%E7%94%A8%E8%87%AA%E5%86%99-UI-%E6%94%B9%E4%B8%BA%E6%A1%8C%E9%9D%A2%E7%AB%AF%E6%89%BF%E8%BD%BD%E5%AE%8C%E6%95%B4-Quill-%E4%B8%8E%E5%A4%96%E7%BD%AE-TDLib-1.8.73.md) 取代——不再维护自写 Telegram UI，改为桌面端承载完整 Quill（GPUI + Rust）+ 外置 TDLib `1.8.73`（`QUILL_TDJSON_PATH`），移动端完全不编译。本卡现有代码与 R26 历史证据暂作冻结保留，待 `NSH-88` 调研定型后按退役清单处理。

<!-- SECTION:DESCRIPTION:BEGIN -->
父任务：`NSH-14`（多站点适配总追踪）。

站点信息（来源于代码库 `ptilo_site_archetype.dart` / `ptilo_external_engine_resolver.dart` 及 `~/.freya/projects/ptilo/database/ptilo_rust.db` `__workspaces__`）：
- **规范站点键**：`telegram`
- **原型分类**：`messaging`
- **引擎映射**：`telegram`
- **说明**：独立消息站点原型（CHATS 首页与消息搜索，不绑定图库来源）

当前状态：尚无独立桌面端/移动端真实 App 基准截图，也尚未进行 NSH UI 适配与 4-Panel 像素对比。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 采集 `Telegram` 真实 App 桌面端（1920×1209）与移动端（585×1209）基准截图，落盘至 `nsh/migration/screenshots/flutter_latest/telegram/{desktop,mobile}/`
- [ ] #2 盘点 `Telegram` 相对 Pixiv 主站及同原型站点的 UI 差异（顶栏/侧栏导航项、搜索筛选、卡片元信息、详情页字段、站点专属设置项与 Dock 定制）
- [ ] #3 按 `NSH-13` 对齐后的 `~/.freya/` 默认设置完成 NSH 侧 UI 适配（复用 `@venire/ui` 原子组件，避免单站点硬编码污染公共组件）
- [ ] #4 完成 4-Panel 对比且 `Match(<=12px) >= 95%`（有独立动画则补齐 Keyframe Filmstrip），写回 handoff 至 `nsh/migration/handoffs/`
<!-- AC:END -->

## nsh-m3 设计系统基线（2026-12-28）

- 按 [`backlog/decisions/nsh-m3-vanilla-design-system.md`](../decisions/nsh-m3-vanilla-design-system.md) 使用已锁定的 `nsh-m3 0.3.3`。Flutter 组件、主题、状态与 AST 对照见 [`nsh-m3-flutter-design-system-ast-mapping.md`](../../nsh/migration/handoffs/nsh-m3-flutter-design-system-ast-mapping.md)。
- 不新增或平行手搓通用 M3 组件。保留当前实现及测试证据，迁移时优先复用库组件，只保留必要的 Venire token、未覆盖状态和领域行为适配。
- API 差异、真实 Flutter 对照和页面接入未完成前继续标记 PARTIAL，不以 harness 截图单独宣称验收完成。

## R26 推进记录（2026-12-28，`V28-BIG-NSH28-TELEGRAM-FULL-R26`）

- **状态**：`PARTIAL` / `BLOCKED`（静态审计与 `tsc --noEmit` 通过；`nsh test` / `nsh check` 命中 `error File exists (os error 17)`，且真实 Flutter 基线与 4-Panel 对比尚未完成，**未标记 `VERIFIED`**）。
- **组件与 `nsh-m3@0.3.3` 升级**（共 10 个文件，总计 `1332` 行，单文件均 `<= 1000` 行）：
  - `telegram_tokens.ts`（83 行）、`telegram_formatters.ts`（154 行）：接入 `VenireExpressiveThemeState` 动态语义 token；新增 `truncateTelegramText`（替代 `numberOfLines`）与 `computeTelegramMediaGridLayout`。
  - `TelegramMediaGroupBadge.tsx`（21 行）：移除原硬编码 `rgba(0,0,0,0.68)` / `#FFFFFF`，复用 `<Badge inline containerColor="inverseSurface" contentColor="inverseOnSurface" />`。
  - `TelegramMessageImagePlaceholder.tsx`（101 行）、`TelegramVideoPreviewPlaceholder.tsx`（67 行）：复用 `<Button variant="tonal" size="small">` 与 `<LoadingIndicator size={28} />`。
  - `TelegramFeedMessageRow.tsx`（196 行）：修复两处 `<Each>` accessor，复用 `<Card>` / `<Avatar>` / `<Chip>` / `<Button>` / `<LoadingIndicator>`，接入 `truncateTelegramText` 与加载/空态处理。
  - `TelegramChannelCard.tsx`（134 行，新增）、`TelegramMediaGrid.tsx`（121 行，新增）：复用 `nsh-m3@0.3.3` 原语实现频道卡片（含未读数 `<Badge>`）与 1/2/3/4+ 媒体网格（含 `+N` 溢出角标）。
  - `TelegramShowcase.tsx`（353 行，新增）、`TelegramShowcase.test.tsx`（102 行，新增）：覆盖暗/亮色切换、桌面/移动双尺寸、频道切换、空态、错误重试、6P 媒体网格与 `<Each>` 回归测试。
- **静态合规审计**：硬编码 hex / `rgba(` / 内联 `<svg>` 为 `0`；`numberOfLines` 代码调用为 `0`（仅 3 处注释/模拟文案/测试说明提及该词）；`accessibilityLabel` 合计 `30` 处。
- **实测校验**：
  - `tsc --noEmit -p nsh/workbench/tsconfig.json`（过滤 `telegram|Telegram`）：`NO_TELEGRAM_TSC_ERRORS`（exit `0`）。
  - `nsh test --offline --target macos TelegramShowcase.test.tsx`：`error File exists (os error 17)`（`EXIT_CODE=1`）。
  - `nsh check --offline`：`error File exists (os error 17)`（`CHECK_EXIT=1`）。
- **交接**：[`20261228-0035_group-telegram-to-coordinator_nsh28-telegram-full-r26.md`](../../nsh/migration/handoffs/20261228-0035_group-telegram-to-coordinator_nsh28-telegram-full-r26.md)。
