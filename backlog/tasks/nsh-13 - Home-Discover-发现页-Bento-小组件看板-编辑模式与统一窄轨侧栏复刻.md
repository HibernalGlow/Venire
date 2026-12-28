---
id: NSH-13
title: '[Home / Discover] 发现页 Bento 小组件看板、编辑模式与统一窄轨侧栏复刻（对齐最新实机图）'
status: In Progress
assignee:
  - '@group-d'
created_date: '2026-12-27T15:00:00Z'
labels:
  - home
  - discover
  - bento
  - latest-baseline
milestone: m-0
dependencies: []
references:
  - nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-discover.png
  - nsh/migration/screenshots/flutter_latest/ptilo/desktop/discover-edit.png
  - nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-discover.png
  - nsh/migration/screenshots/flutter_latest/ptilo/mobile/discover-edit.png
  - nsh/workbench/App.tsx
priority: high
ordinal: 13000
workflow_history:
  - at: '2026-12-27T15:00:00Z'
    status: To Do
  - at: '2026-12-28T00:10:00Z'
    status: In Progress
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
当前 `nsh/workbench/App.tsx` 的发现页仍是老版平铺复刻（旧宽侧栏 + 旧 `PtiloTopBar` 三段 Tab + 单调热度标签/卡片平铺）。参考最新实机图 `flutter_latest/ptilo/{desktop,mobile}/{tab-discover,discover-edit}.png`，重构发现页与全局桌面导航壳：

1. **全局统一桌面 60px Expressive 橄榄绿窄轨侧栏**：
   - 所有主页面（推荐 / 发现 / 动态 / 搜索 / 我的 / 设置）统一使用 60px 窄轨侧栏（不再仅在搜索页使用），顶部 `P` 标志，底部头像 + 快捷设置 + 侧栏切换；去掉主页顶部的旧版 `推荐/发现/榜单` 分段栏。
2. **发现页顶栏**：
   - 桌面端：`发现` 图标与标题 + 右侧 Connected Button Group（编辑 / 搜索 / 刷新 / 设置 / 更多）。
   - 移动端：首行 `发现` + 头像 + 下载角标(`99+`) + 设置；次行右对齐 Connected Button Group（编辑 / 搜索 / 刷新 / 更多）。
3. **5 大 Bento 小组件看板布局**（桌面双列网格，移动端纵向单列流）：
   - **当前最热（`2×2`）**：左大图 `#1`（星形徽章 + `当前最热` 胶囊 + 底部标题/作者）+ 右侧上下 `#2` / `#3` + 底部橄榄绿全宽按钮 `热榜 30+ →`。
   - **热度标签（`2×1`）**：标题 + `探索 40 →` + 横滑方形圆角标签图（下方中/日双行标签名）。
   - **最新作品（`2×1`，青绿色底）**：左侧闪电星形徽章 + 大号 `30` + `最新投稿 →`；右侧横滑作品卡（带 `7P` / `AI` 徽章、标题、作者首字头像、收藏心形）。
   - **本月收藏（`2×2`，深橄榄绿底）**：标题 + `30 佳作 >`，左大图 + 右上下 2 图，左上角心形收藏数胶囊。
   - **特辑 Pixivision（`2×2`）**：左宽主卡（带绿色图标 + `PIXIVISION 特辑` 胶囊 + 标题/日期）+ 右侧竖卡（`插画` 胶囊 + 标题/日期）。
4. **看板编辑模式（`discover-edit.png`）**：
   - 顶部编辑提示横幅（`随机换形` / `重置默认` / `完成` + 撤销按钮）；每个小组件顶部叠加编辑条（拖拽句柄、组件名、`外观`、`↑↓`、尺寸 `2×2`/`2×1`、`×`）及右下角缩放角标。
<!-- SECTION:DESCRIPTION:END -->

## Progress Notes

- 2026-12-28 00:10（R23｜`[V28-CORE-NSH13-DISC-R23]`）：
  - 核查并优化 `nsh/workbench/pages/PtiloDiscoverPage.tsx`（1821 行 → 增补空态后仍零 `<svg>`、零 `numberOfLines`、零 `#5D7A44`/`#ACD28B`/`#6B8E42`）。
  - 既有 `nsh-m3@0.3.3` 复用确认：`Badge`、`ButtonGroup`、`ButtonGroupItem`、`Chip`、`Icon`、`IconButton`、`Shape`、`Tab`、`Tabs` 及 `nsh-m3/icons/rounded`。
  - 清理 4 处组件内旧硬编码 hex，改用动态语义 token：
    - L370 `DiscoverArtworkHeroTile`：`fillColor="#242820"` → `VENIRE_EXPRESSIVE_SURFACES.dark.surfaceContainer`
    - L740 `DiscoverLatestPulseStrip`：`fillColor="#143536"` → `p().tealCardBg`
    - L807 `DiscoverLatestPulseStrip` 作者首字头像：`backgroundColor: "#47573D"` + `text-white` → `p().primaryContainer` + `p().onPrimaryContainer`
    - L833 `DiscoverLatestPulseStrip` 已收藏心形：`"#FF7B8E"` → `p().error`
  - 移动端底部 `VenireFloatingDock` 避让升级（L1587）：`paddingBottom: isCompact() ? 96 : 24` → **`isCompact() ? 104 : 28`**。
  - 核对 Bento 编辑态（顶部横幅 + `WidgetEditHeader` 已在位）并补齐全源为空时的语义空态卡片（`testID="discover-empty-state"`，`VenireSuperellipseSurface` + `DiscoverShapeBadge` + `Chip` 刷新按钮）。
  - 已新增只追加 handoff：`nsh/migration/handoffs/20261228-0010_group-d-to-coordinator_nsh13-disc-r23.md`。
  - 保持 `In Progress` / `PARTIAL`（AC #1–#4 待宿主机验证与 4-Panel 截图对比）。

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 桌面壳全 Tab 统一为 60px Expressive 橄榄绿窄轨侧栏，移除主页旧版三段 `PtiloTopBar`
- [ ] #2 完整实现发现页 5 大 Bento 小组件（当前最热 / 热度标签 / 最新作品 / 本月收藏 / 特辑 Pixivision）并接入 `ptiloBackend.ts` 真实数据
- [ ] #3 实现发现页编辑模式（顶部横幅 + 组件悬浮编辑条 + 尺寸/顺序切换）
- [ ] #4 桌面与移动端基于 `flutter_latest/ptilo/{desktop,mobile}/{tab-discover,discover-edit}.png` 完成 4-Panel 对比且 `Match(<=12px) >= 95%`
<!-- AC:END -->

## nsh-m3 设计系统基线（2026-12-28）

- 按 [`backlog/decisions/nsh-m3-vanilla-design-system.md`](../decisions/nsh-m3-vanilla-design-system.md) 使用已锁定的 `nsh-m3 0.3.3`。Flutter 组件、主题、状态与 AST 对照见 [`nsh-m3-flutter-design-system-ast-mapping.md`](../../nsh/migration/handoffs/nsh-m3-flutter-design-system-ast-mapping.md)。
- 不新增或平行手搓通用 M3 组件。保留当前实现及测试证据，迁移时优先复用库组件，只保留必要的 Venire token、未覆盖状态和领域行为适配。
- API 差异、真实 Flutter 对照和页面接入未完成前继续标记 PARTIAL，不以 harness 截图单独宣称验收完成。

## V28-BIG-NSH13-14-HOMES-R28 复核与清零（2026-12-28）

- 清理 `PtiloDiscoverPage.tsx` 最后 3 处 JSX 内联硬编码 hex（L779 `#BCEBEC` → `p().tealCardFg`；L955/L978 心形 `#FFFFFF` → `rgba(255,255,255,0.95)` scrim 前景）。
- 复核结果：JSX 内联 hex `0`、`numberOfLines` `0`、`<svg>` `0`；`safeAreaBottom` 已接入 `resolveMobileBottomPadding(props.safeAreaBottom)`；`nsh-m3@0.3.3` 复用完整；Bento 编辑态与空态（`discover-empty-state`）已在位。
- 扩充 `nsh/migration/screenshots/group_page_discover/DiscoverPage.test.tsx`，覆盖编辑模式切换及桌面/移动 Light + `safeArea: { bottom: 34 }` 截图矩阵。
- 交接单：`nsh/migration/handoffs/20261228-0040_group-d-to-coordinator_v28-big-nsh13-14-homes-r28.md`。
