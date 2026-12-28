---
id: NSH-14
title: '[Home / Recommend] 推荐主页（今日排行榜横条 + 多列瀑布流 + Expressive 移动 Dock）复刻'
status: In Progress
assignee:
  - '@group-d'
created_date: '2026-12-27T15:00:00Z'
labels:
  - home
  - recommend
  - masonry
  - latest-baseline
milestone: m-0
dependencies:
  - NSH-13
references:
  - nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-recommend.png
  - nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-recommend.png
  - nsh/migration/screenshots/flutter_latest/ptilo/desktop/hub-0.png
  - nsh/workbench/App.tsx
  - nsh/packages/venire-ui/src/components/mobile/
priority: high
ordinal: 14000
workflow_history:
  - at: '2026-12-27T15:00:00Z'
    status: To Do
  - at: '2026-12-28T14:55:00Z'
    status: In Progress
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
当前 `nsh/workbench/App.tsx` 的推荐主页与移动端浮动 Dock 仍为老版复刻。参考最新实机图 `flutter_latest/ptilo/{desktop,mobile}/tab-recommend.png`，重构推荐主页与移动端底部导航：

1. **推荐页顶栏**：
   - 桌面端：`推荐` 图标与标题 + 左侧 2 枚分段快捷钮（推荐 / 标签筛选）+ 右侧 Connected Action Group（布局密度 / `18+` 分级 / 刷新 / 筛选 / 搜索 / 更多）。
   - 移动端：首行 `Pixiv` + 图标、头像、设置；次行左 2 枚快捷钮 + 右侧 5 键 Connected Action Group。
2. **今日排行榜横条**：
   - 圆角深橄榄底容器，头部 `今日排行榜` + 右侧浅绿 `查看更多 >`；下方横向滚动 `#1`～`#8` 榜单小卡（`#1`～`#3` 带异形浅绿徽章，其余带深色圆角徽章 + 底部渐隐标题/作者）。
3. **多列瀑布流（Masonry）作品流**：
   - 按作品真实纵横比自适应高度（桌面 5 列、移动 2 列），替代当前固定等高卡片网格。
   - 多页作品支持 `1/3P` / `1/2P` 徽章与卡片内右侧露出下一页切片预览的独特视觉样式；左下角叠加标题、绿色 `#标签` 胶囊（如有）、作者首字头像 + 作者名 + 红心收藏数，右下角独立收藏心形按钮。
4. **移动端 Expressive 橄榄绿浮动 Dock**：
   - Tab 对齐最新 4 项：`推荐 / 发现 / 动态 / 我的`（替换旧版 `推荐 / 发现 / 榜单 / 我的`），采用深橄榄绿大胶囊底座与浅绿有机异形选中高亮块。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 实现推荐页顶栏（快捷分段 + Connected Action Group）与 `今日排行榜` 横向卡片条（`PtiloRecommendPage.tsx` 已基于 `nsh-m3` `ButtonGroup` / `IconButton` / `Shape` / `Badge` / `VenireSuperellipseSurface` 实现）
- [x] #2 实现真实纵横比多列瀑布流（桌面多列 / 移动 2 列），支持多页右侧切片预览与标签/收藏数叠层（`PtiloMasonryGrid` + `RecommendArtworkCard`）
- [ ] #3 更新移动端底部浮动 Dock 为 Expressive 橄榄绿样式及最新 4 Tab（`推荐 / 发现 / 动态 / 我的`）（本轮已为 `PtiloRecommendPage.tsx` 移动端增加底部留白 `paddingBottom: 104` 避让浮动 Dock；壳层 `App.tsx` 禁止本轮修改，待后续宿主集成验收）
- [ ] #4 基于 `flutter_latest/ptilo/{desktop,mobile}/tab-recommend.png` 完成 4-Panel 对比且 `Match(<=12px) >= 95%`
<!-- AC:END -->

## nsh-m3 设计系统基线（2026-12-28）

- 按 [`backlog/decisions/nsh-m3-vanilla-design-system.md`](../decisions/nsh-m3-vanilla-design-system.md) 使用已锁定的 `nsh-m3 0.3.3`。Flutter 组件、主题、状态与 AST 对照见 [`nsh-m3-flutter-design-system-ast-mapping.md`](../../nsh/migration/handoffs/nsh-m3-flutter-design-system-ast-mapping.md)。
- 不新增或平行手搓通用 M3 组件。保留当前实现及测试证据，迁移时优先复用库组件，只保留必要的 Venire token、未覆盖状态和领域行为适配。
- API 差异、真实 Flutter 对照和页面接入未完成前继续标记 PARTIAL，不以 harness 截图单独宣称验收完成。

## V28-CORE-NSH14-REC-R18 核验与动态主题清理（2026-12-28）

- 见 handoff `20261228-1455_group-d-to-coordinator_v28-core-nsh14-rec-r18.md`。
- **消除硬编码绿色**：移除 `PtiloRecommendPage.tsx` 中硬编码的 `getSagePalette()`（`#A9D28E` / `#2C4F1A` / `#C5EEA9` / `#0C0F09` / `#161A13` 等）与作品卡硬编码橄榄绿标签/头像（`rgba(56, 84, 38, 0.86)` / `#D3F0BA` / `#3D4F35` / `#DCE8D1`）；拆出 `PtiloRecommendPageInner` 并接入已导入的 `useVenireExpressiveTheme()` 动态色板（`mapThemeColorsToPalette`）。
- **清理残留占位**：`nextCursor` 在无 `initialWorks` 时不再初始化为硬编码假游标 `"ptilo:local-history:30"`，改为 `props.initialWorks && props.initialWorks.length > 0 ? "ptilo:local-history:30" : null`，避免空态误显“加载更多”。
- **移动 Dock 避让**：移动端滚动容器底部留白从 `28` 提升至 `isCompact() ? 104 : 28`，避让 `VenireFloatingDock`。
- **验证与阻塞**：Zeron CLI `nsh check --offline`（`nsh/workbench`）在完成 `venire-ptilo-native` / `venire-skwir-native` / `venire-wulfperl-native` 检查后，因另一进程持有 `.nsh/rust-describe/.describe.lock` 触碰 120s 超时（`exitCode: null, timedOut: true`）；`grep` 复核确认硬编码绿色零残留。整体维持 `In Progress` / `PARTIAL`。

## V28-CORE-NSH14-TEST-R19 回归测试与全仓类型校验（2026-12-28）

- 见 handoff `20261228-1505_group-d-to-coordinator_v28-core-nsh14-test-r19.md`。
- **硬编码绿色复核**：`PtiloRecommendPage.tsx` 已清零硬编码 UI 橄榄绿；仅保留数据驱动的标签家族语义色 `TAG_SEED_COLORS.green: "#6A9C51"`（第 214 行）。
- **新增回归测试**：新建 `nsh/workbench/RecommendShowcase.test.tsx`，覆盖 3 项契约/回归断言：
  1. 动态主题色板透传（`ptiloSage` / `energy` / `customSeedColor: "#4D829E"` / `amoledBlack: true` 解析为不同语义色，`amoledBlack` 深色 `surface === "#000000"`）；
  2. 空态 `nextCursor === null` 保护（不含无条件 `signal<string | null>("ptilo:local-history:30")`，空 `initialWorks` 不显“加载更多推荐作品”）；
  3. 移动端 compact 底部留白避让断言（`viewportWidth < 760` 时 `paddingBottom >= 104`，桌面端 `28`）。
- **全仓类型校验**：`.describe.lock` 已释放，Zeron CLI（`glow-air`）运行 `cd nsh/workbench && nsh check --offline` → **`exit 0`**（`12638 ms`，`No type errors in .`）。
- **状态维持**：AC #3（壳层 `VenireFloatingDock` 实机 4-Tab 联动）与 AC #4（`tab-recommend.png` 桌面/移动 4-Panel `>=95%`）仍待完成，维持 `In Progress` / `PARTIAL`。

## V28-BIG-NSH13-14-HOMES-R28 复核与清零（2026-12-28）

- 清理 `PtiloRecommendPage.tsx` 最后 3 处 JSX 内联硬编码 hex（L1272 错误图标 `#FFB4AB` → `nsh-m3` `ColorRole` `"error"`；L394/L654 scrim 标题 `#FFFFFF` → `rgba(255,255,255,0.96)`）。
- 复核结果：JSX 内联 hex `0`、`numberOfLines` `0`、`<svg>` `0`；`safeAreaBottom` 已接入 `resolveMobileBottomPadding(props.safeAreaBottom)`；`nsh-m3@0.3.3` 复用完整；空态、标签空态与错误重试横幅均已在位。
- 扩充 `nsh/migration/screenshots/group_page_recommend/RecommendPage.test.tsx`，覆盖桌面/移动 Light + `safeArea: { bottom: 34 }` 截图矩阵。
- 交接单：`nsh/migration/handoffs/20261228-0040_group-d-to-coordinator_v28-big-nsh13-14-homes-r28.md`。
