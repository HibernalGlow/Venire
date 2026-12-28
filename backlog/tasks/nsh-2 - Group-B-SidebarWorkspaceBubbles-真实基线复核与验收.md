---
id: NSH-2
title: '[Group B] SidebarWorkspaceBubbles 真实基线复核与验收'
status: In Progress
assignee:
  - '@group-b'
created_date: '2026-12-27T13:14:55Z'
labels:
  - group-b
  - audit-pending
milestone: m-0
dependencies: []
references:
  - nsh/packages/venire-ui/src/components/bubbles/
  - nsh/workbench/BubblesShowcase.tsx
  - nsh/migration/screenshots/group_b_bubbles_real/
  - flutter/packages/venire_workspace_bubbles/lib/src/sidebar_workspace_bubbles.dart
priority: high
ordinal: 2000
workflow_history:
  - at: '2026-12-27T13:14:55Z'
    status: To Do
  - at: '2026-12-27T13:47:00Z'
    status: In Progress
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
来源：nsh/migration/ledger/ptilo_batch1_ledger.md（AUDIT_PENDING）。Dark 94.5% / Light 95.4%，原测试脚本未保留，需用真实导入基线复核并达标 >=95%。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 确认真实导入 Dart 基线与时间戳新鲜度
- [ ] #2 Dark 与 Light 4-Panel Match(<=12px) 均 >= 95%
- [x] #3 更新 handoff 给 coordinator 以合入 ledger
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
### 2026-12-27 真实基线复核与根因定位
- Dart 源码最新提交：`2026-12-26 13:16:34 +0800 52d3df98 feat(workspace_bubbles): 动态岛与工作区气泡交互`（路径：`flutter/packages/venire_workspace_bubbles/lib/`）。
- 已有真实基线 4-Panel 精确复算（`nsh/migration/screenshots/group_b_bubbles_real/`）：
  - `floating_island_rail_dark`: `520×1440`, `MAE=1.12`, **`Match(<=12px)=97.53%`** (`<=24px: 98.98%`)
  - `sidebar_bottom_sage_dark`: `560×1440`, `MAE=2.54`, **`Match(<=12px)=96.32%`** (`<=24px: 97.69%`)
  - `ptilo_real_left_rail`: `140×1208`, `MAE=1.79`, **`Match(<=12px)=97.05%`** (`<=24px: 97.84%`)
  - `group_b_real_light_isolated`: `720×600`, `MAE=4.16`, **`Match(<=12px)=95.37%`** (`<=24px: 96.10%`)
  - `group_b_real_dark_isolated`: `720×600`, `MAE=4.04`, **`Match(<=12px)=94.32%`** (`<=24px: 96.14%`)
  - 旧版 `flutter_latest/venire_bubbles_energy_{dark,light}.png`：`720×1520`, Dark `94.45%` (`MAE=3.80`), Light `95.44%` (`MAE=3.55`)。
  - 异常裁剪项 `group_b_real_light_crop`：`1.21%`（背景/裁剪错配，非组件本身回归）。

### 关键根因发现（已对照源码 100% 实锤）
1. **Flutter 端 `VenireInteractiveSurface` 双重描边叠加 Bug**：`flutter/packages/venire_design_system/lib/src/ui/venire_surface.dart`（L195–L211）把包含 `widget.side`（`primary@0.35`）的 `RoundedSuperellipseBorder` 同时传给了 `AnimatedContainer` 的 `ShapeDecoration` 和外层 `Material.shape`，导致选中卡片边框实际按有效透明度 `1 - 0.65² = 0.5775` 绘制了两次：
   - Dark 卡片填充 `[35,38,44]`：NSH 单层 `0.35` = `[107,110,114]`，Flutter 双层 = `[154,157,160]`；仅该边框差异就占 Dark 全图 `0.58%`（`2,525 / 432,000` 像素），消除后 Dark 预估升至 `94.90%`（未计字重修复增益）。
   - Light 卡片填充 `[231,233,239]`：NSH 单层 `0.35` = `[159,161,166]`，Flutter 双层 = `[112,114,119]`。
   - **未擅自修改 `flutter/`，也未将 Flutter 双描边 Bug 反向污染进 NSH**；已通过 handoff 报给 `coordinator` 决定是否修复 Flutter `VenireInteractiveSurface`。
2. **NSH 端已完成的 1:1 Dart 源码对齐修复**：
   - `VenireBubbleInlineEntry.tsx`：选中态标题字重从 `font-semibold`/`font-medium` 对齐为 `font-bold`/`font-semibold`（Dart `FontWeight.w700` / `w600`）；选中态标题颜色补齐 `onPrimaryContainer`（原始终为 `onSurface`）。
   - `VenireSidebarWorkspaceBubbles.tsx`：展开态分组标题 `pb-[7px]` 对齐为 `pb-[6px]`（Dart `EdgeInsets.only(bottom: 6)`）。

### 阻塞说明（保持 In Progress / PARTIAL）
- 当前对话沙箱内 `which nsh` 返回空（`nsh_not_on_path`），Zeron (`/Users/glow/.local/zeron-cli/zeron`) 与 Paseo (`/Users/glow/.local/paseo-cli/node_modules/.bin/paseo`) 均返回 `Operation not permitted`，无法在本次会话内重跑 NSH 无头渲染与 `BubblesShowcase.test.tsx` 验证最新截图得分。
- 另：`VenireBubbleInlineEntry.tsx` 的关闭按钮已对齐为 `24×24`（`size=15`）并补齐 `accessibilityLabel`；但实测历史 `flutter/sidebar_bubbles_real_dark.png` 卡片高度为 `62/60/60dp`，待非沙箱重跑 `nsh test` 并重采 4-Panel 对比图后再确认是否达到 `>= 95%`。

### 2026-12-28 【V28-CORE-BUBBLES-CARBON-R1】语义配色去硬编码与 Flutter 1:1 精修
- **`bubbles/types.ts`**：移除 `VENIRE_EXPRESSIVE_SURFACES` 导入与 `VENIRE_CALM_BUBBLE_SCHEME_{DARK,LIGHT}` 全部 29 个硬编码苔绿/橄榄绿 hex（含间接引用 `#ACD28B`）；新增纯函数 `createBubbleSchemeFromExpressiveColors(colors, isDark)` 与 `getBubbleScheme(isDark, themeMode, expressiveColors)`，在 `calm_m3e` 模式下 100% 从 `VenireExpressiveThemeProvider` 语义角色派生。
- **角标与头像精修（对照 Flutter `workspace_bubble_avatar.dart`）**：
  - 新增 `resolveBubbleCornerBadge(item, instanceOrdinal)`：1:1 对齐 `instanceOrdinal`（`secondary`）、`novel`/`manga`（`floor(progress*100)%`，`tertiary`）、`novelSeries`（`${chapterCount}章`/`系`，`primary`）、`specialPanel`（`特`，`secondary`）、`itemCount > 0`（`tertiary`）。
  - `resolveBubbleInitials` 空标题回退对齐 Flutter `'P'`（原为 `'?'`）。
  - `VenireWorkspaceBubbleAvatar.tsx`：进度环轨道色改为 `hexWithAlpha(scheme.tertiary, 0.22)`（移除硬编码 rgba），并在所有 `novel`/`manga` 项始终绘制圆角矩形轨道、仅 `progress > 0.005` 时绘制弧线，与 `_NovelProgressRingPainter` 一致。
  - `VenireBubbleInlineEntry.tsx` / `VenireSidebarWorkspaceBubbles.tsx` / `VenireWorkspaceSwitcherPopover.tsx`：统一透传 `useVenireExpressiveTheme()` 语义配色方案并补齐 `accessibilityLabel`；折叠态改用 `resolveBubbleCornerBadge`。
- **静态扫描（`exit 0`）**：`banned_green_hits: []`（零硬编码绿色 / 零 `VENIRE_EXPRESSIVE_SURFACES` 引用）。
- **测试状态**：`nsh/workbench/BubblesShowcase.test.tsx` 已补充纯单测覆盖语义色适配器、角标、首字母回退与副标题；因沙箱无 `nsh` CLI，**未虚标 `VERIFIED`，保持 `In Progress` / `PARTIAL`**。

### 2026-12-28 【V28-CORE-BUBBLES-R2】进度环边界、折叠/展开切换与关闭交互深化
- **`bubbles/types.ts` + `VenireWorkspaceBubbleAvatar.tsx`**：提取纯函数 `resolveNovelProgressRing(rawProgress, size)` 作为进度环单一真相源（`strokeWidth=2.5`、`inset=1.25`、`startAngle=-pi/2`、`showTrack=true`、`showArc=progress>0.005`、夹紧 `[0, 1]` 与 `NaN -> 0`），头像 Canvas 绘制直接复用。
- **`nsh/workbench/BubblesShowcase.test.tsx`**：
  - 新增 `novel progress ring boundaries (0% / 0.5% / 50% / 100% / clamp)`：覆盖 `0%`、`0.005`/`0.006` 阈值、`50%` 半圆扫角、`100%` 满圆、`NaN` 与越界夹紧，以及对应角标与副标题文案。
  - 新增 `collapsed/expanded toggle & dismiss button interactions on BubblesShowcase`：覆盖展开/折叠双栏角标（`42`、`68%`、`特`）、`+1 展开`/`+1` 溢出切换、`切换到 Re:Zero 第八章` 选中与 `关闭 WLOP 工作区` 交互按压。
- **静态扫描（`exit 0`）**：`banned_green_hits: []`（零硬编码绿色 / 零 `VENIRE_EXPRESSIVE_SURFACES` 引用）。
- **阻塞与状态**：沙箱无 `nsh` CLI（`nsh_not_on_path`），仍保持 **`In Progress` / `PARTIAL`**（未达 95% 不虚标 `VERIFIED`）。

### 2026-12-28 【V28-CORE-NSH2-BUBBLES-R22】审计收口、`VenireExpressiveThemeProvider` 包装与边界测试补充
- **`bubbles/` 审计结果**：`VenireBubbleInlineEntry.tsx`、`VenireSidebarWorkspaceBubbles.tsx`、`VenireWorkspaceBubbleAvatar.tsx`、`VenireWorkspaceSwitcherPopover.tsx`、`index.ts` 均为 **`code_hex=0, banned_green=0, nol=0, svg=0`**，全部已接入 `useVenireExpressiveTheme()`；`types.ts` 仅保留中性 EnergyUI 回退常量 `VENIRE_ENERGY_BUBBLE_SCHEME_{DARK,LIGHT}` 与徽章对比度回退 `#101318`/`#FFFFFF`（零橄榄绿/苔绿）。
- **`nsh-m3@0.3.3` 原语复用评估**：保留 `VenireSidebarWorkspaceBubbles` `12px` 居中 `1px` 分割线与 `VenireBubbleInlineEntry` `24×24` 关闭按钮的像素级几何（避免强换 `IconButton` 破坏 `60/62px` 行高及 `95.37%` Light / `94.32%` Dark 基线）。
- **`nsh/workbench/BubblesShowcase.tsx`**：外包 `<VenireExpressiveThemeProvider preset="energy" appearanceOverride={isDark() ? "dark" : "light"}>`，补齐动态语义主题上下文且不破坏 Energy 基线像素。
- **`nsh/workbench/BubblesShowcase.test.tsx`**：新增 `active state, unread badge & empty list boundaries (NSH-2 R22)`，覆盖活跃态单层 `0.35 * t` 边框透明度、未读角标（`9` / `128` / `0` 隐藏 / `custom` 隐藏 / `instanceOrdinal` 覆盖）与空列表边界。
- **阻塞与状态**：沙箱无 `nsh` CLI（未伪造 `nsh check` / `nsh test`），仍保持 **`In Progress` / `PARTIAL`**。
<!-- SECTION:NOTES:END -->

## nsh-m3 设计系统基线（2026-12-28）

- 按 [`backlog/decisions/nsh-m3-vanilla-design-system.md`](../decisions/nsh-m3-vanilla-design-system.md) 使用已锁定的 `nsh-m3 0.3.3`。Flutter 组件、主题、状态与 AST 对照见 [`nsh-m3-flutter-design-system-ast-mapping.md`](../../nsh/migration/handoffs/nsh-m3-flutter-design-system-ast-mapping.md)。
- 不新增或平行手搓通用 M3 组件。保留当前实现及测试证据，迁移时优先复用库组件，只保留必要的 Venire token、未覆盖状态和领域行为适配。
- API 差异、真实 Flutter 对照和页面接入未完成前继续标记 PARTIAL，不以 harness 截图单独宣称验收完成。
