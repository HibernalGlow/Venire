---
id: NSH-5
title: '[Group G] PtiloSearchWorkspace 对齐最新实机图重构（看板/筛选/本地榜/图源可见性/分栏）'
status: In Progress
assignee:
  - '@group-g'
created_date: '2026-12-27T13:14:56Z'
labels:
  - group-g
  - search
  - latest-baseline
milestone: m-0
dependencies: []
references:
  - nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-search.png
  - nsh/migration/screenshots/flutter_latest/ptilo/desktop/search-edit.png
  - nsh/migration/screenshots/flutter_latest/ptilo/desktop/search-filter.png
  - nsh/migration/screenshots/flutter_latest/ptilo/desktop/search-local.png
  - nsh/migration/screenshots/flutter_latest/ptilo/desktop/search-visibility.png
  - nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-search.png
  - nsh/workbench/PtiloSearchBoardView.tsx
  - nsh/packages/venire-ui/src/components/search_workspace/
priority: high
ordinal: 5000
workflow_history:
  - at: '2026-12-27T13:14:56Z'
    status: To Do
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
原有搜索页实现仍偏向旧版复刻，且旧任务卡在 `zephyr` Rust hook 采集上。现已具备完整最新实机图基线（`nsh/migration/screenshots/flutter_latest/ptilo/{desktop,mobile}/`），直接以最新实机图与对应 Dart 源码为唯一验收标准，将 `PtiloSearchBoardView` / `search_workspace` 升级对齐最新版：

1. **搜索小组件看板（`tab-search.png` / `mobile/tab-search.png`）**：
   - 顶栏：左侧 `搜索` 标题 + 搜索/本地榜双段切换胶囊；右侧翻译切换、用户、筛选、视图、更多 Connected Action Group；次行 `图源` + `Pixiv ▾` + 媒体胶囊（`全部 / 插画 / 漫画 / 动图 / 小说`）。
   - 看板区：`搜索小组件看板` + `定制布局`；顶部橄榄绿大卡含模式下拉（`智能 ▾`）+ 搜索输入框 + 浅绿 `搜索` 按钮 + 下方 `作品 / 画师 / 小说` 切换；下方双栏（左：按 `角色 / 设计 / 通用` 分类的搜索预设胶囊含篇数与更多菜单，支持 `Pixiv ▾ / 分类中 / 时间线`；右：青绿色 `搜索历史与置顶` 卡片，含 `N 置顶` 徽章、`分类中 / 时间线 / 显隐 / 清空`、绿色高亮置顶项与分类历史胶囊）。
   - 桌面右侧常驻可拖拽分栏详情面板（空态：`尚未选择作品` + `拖拽边缘调宽 · 轻点握把收起`）。
2. **看板编辑模式（`search-edit.png`）**：
   - 顶部切换为 `恢复默认` + `完成编辑`；每个小组件（`搜索与筛选 4×2`、`搜索预设 2×1`、`搜索历史与置顶 2×1`）显示悬浮编辑条（`外观`、`↑↓`、网格尺寸切换）。
3. **双列搜索筛选弹窗（`search-filter.png`）**：
   - 标题 `搜索筛选` + `已开 N 项` 徽章；左列：`排序方式`（含按日期筛选时的绿色提示卡片）、`users入り 热度门槛` + `收藏数区间`、`投稿时间`（含可视化选择与起止日期）；右列：`画幅与清晰度`、`作品类别`、`内容分级与 AI`、`过滤已收藏作品` / `屏蔽疑似违规作品` 开关；底部：`最终检索词` 实时预览条 + `关闭` / `应用并搜索`。
4. **本地热度榜模式（`search-local.png`）**：
   - 顶部预设选择器（`标签名 · 图源 · N 篇 ▾`）+ 浅绿 `立即更新` 按钮 + 更多按钮；次行 `榜内搜索` + `收藏↓` + `全部时间` + 筛选；主体 `#1` 英雄大卡（含底部 4 键操作条：收藏/下载/AI/热度）+ 下方多列编号卡片，联动右侧分栏详情。
5. **图源搜索入口与历史可见性弹窗（`search-visibility.png`）**：
   - 覆盖 `pixiv`、`all_prisma`、`pawchive`、`kemono`、`coomer`、`danbooru`、`gelbooru`、`e621` 的三态分段控制（`自动跟随工作空间` / `强制显示` / `强制隐藏`）。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 对齐 `tab-search.png`（桌面/移动）与 `search-edit.png` 完成搜索小组件看板、编辑模式与右侧可拖拽分栏
- [ ] #2 对齐 `search-filter.png` 与 `search-visibility.png` 补齐双列筛选弹窗与 8 图源三态可见性配置弹窗
- [ ] #3 对齐 `search-local.png` 完成本地热度榜子模式（预设条、工具栏、`#1` 英雄卡与多列榜卡）
- [ ] #4 基于 `flutter_latest/ptilo/{desktop,mobile}/` 实机基线完成 4-Panel 对比且 `Match(<=12px) >= 95%`
<!-- AC:END -->

## nsh-m3 设计系统基线（2026-12-28）

- 按 [`backlog/decisions/nsh-m3-vanilla-design-system.md`](../decisions/nsh-m3-vanilla-design-system.md) 使用已锁定的 `nsh-m3 0.3.3`。Flutter 组件、主题、状态与 AST 对照见 [`nsh-m3-flutter-design-system-ast-mapping.md`](../../nsh/migration/handoffs/nsh-m3-flutter-design-system-ast-mapping.md)。
- 不新增或平行手搓通用 M3 组件。保留当前实现及测试证据，迁移时优先复用库组件，只保留必要的 Venire token、未覆盖状态和领域行为适配。
- API 差异、真实 Flutter 对照和页面接入未完成前继续标记 PARTIAL，不以 harness 截图单独宣称验收完成。

## V28-CORE-NSH5-SEARCH-R18 进展（2026-12-28，PARTIAL）

- **真实后端接线核对（`nsh/workbench/search/searchBackend.ts`，633 行）**：
  - 全量直连 `dispatchRpc`（`libptilo_uniffi.dylib`），涵盖 `search.presets.list`、`search.history.{list,record,remove,pin_toggle,clear}`、`search.illustrations`、`search.users`、`search.novels`、`booru.{search,popular}` 与 `local_ranking.list`。
  - 零 mock 预设、零 mock 历史、零静默回退到无关推荐流；Booru 源下的画师/小说检索与 Pixiv 动图筛选均显式返回 `unsupported`/`note` 说明。
  - `isBackendAvailable()` 在 Rust 后端不可用时显式返回错误状态，UI 层在 `SearchResultsPane` 展示错误卡片与重试按钮。
- **`nsh-m3@0.3.3` 原语对齐与硬编码色值清零**：
  - `nsh/workbench/search/SearchResultsPane.tsx`（252→296 行）：已将错误态容器、画师结果卡与小说结果卡升级为 `nsh-m3` `Card`（`variant="outlined"`），头部/搜索栏与结果区之间补充 `Divider`；为头部查询文本、智能路由提示条、画师名/账号与小说标题/作者补齐 `minWidth: 0` / `flexShrink: 1` / `textOverflow: "ellipsis"` 截断保护；`hex=0`。
  - `nsh/packages/venire-ui/src/components/search_workspace/PtiloSearchBoardAdapters.tsx`（1079 行）：清除唯一残余硬编码红色 `#FF443B`（第 538 行「删除预设」），改为 `props.scheme().error`；`hex=0`。
  - `nsh/workbench/search/SearchFilterDialog.tsx`（134 行）：已使用 `nsh-m3` `Dialog` / `Button` / `Chip`，`hex=0`。
  - `nsh/packages/venire-ui/src/components/search_workspace/PtiloSearchTypeSwitcher.tsx`（207 行）：已接入 `nsh-m3`，`hex=0`。
- **待后续收口项（诚实保持 `PARTIAL`）**：
  - 非 `.gen.tsx` 的 `search_workspace/` 适配器（如 `PtiloSearchBar.tsx`、`PtiloSearchBoardAdapters.tsx`、`PtiloSearchHistoryAdapters.tsx`、`PtiloSearchSourceScopeStrip.tsx`、`PtiloSearchSourceScopeSheetAdapter.tsx`、`PtiloSearchControlsAdapters.tsx`、`SearchGroupingAdapters.tsx`）仍为手写 `View`/`Canvas`/`Overlay`，需按优先级分批复用 `nsh-m3@0.3.3` 原语。
  - 需在宿主机跑通 `nsh check` 与对应单测，并基于 `flutter_latest/ptilo/{desktop,mobile}/`（`tab-search.png`、`search-edit.png`、`search-filter.png`、`search-local.png`、`search-visibility.png`）补齐同尺寸 4-Panel `Match(<=12px) >= 95%` 验收。
- **交接记录**：`nsh/migration/handoffs/20261228-1552_group-page-me-to-coordinator_v28-core-nsh5-search-r18.md`

## V28-CORE-NSH5-SPLIT-R19 进展（2026-12-27，PARTIAL）

- **超限文件拆分（`PtiloSearchBoardAdapters.tsx` 1079 行 → 4 个 ≤700 行同目录子模块）**：
  - `PtiloSearchBoardGlyph.tsx`（54 行，`hex=0, rgba=0`）：共享矢量图标 `BoardGlyph`
  - `PtiloSearchPresetAdapters.tsx`（657 行，`hex=0, rgba=0`）：`PtiloSearchPresetItem`、`PtiloSearchPresetChipProps`、`PtiloSearchPresetChip`、`PtiloSearchPresetCardAdapterProps`、`PtiloSearchPresetCardAdapter`
  - `PtiloSearchFavoriteTagsCardAdapter.tsx`（196 行，`hex=0, rgba=0`）：`PtiloSearchFavoriteTagsCardAdapterProps`、`PtiloSearchFavoriteTagsCardAdapter`
  - `PtiloSearchBoardAdapters.tsx`（217 行，`hex=0, rgba=0`）：保留 `PtiloActiveFilterChipItem`、`PtiloActiveFilterChipsBarProps`、`PtiloActiveFilterChipsBar`、`PtiloSearchBarWidgetCardAdapterProps`、`PtiloSearchBarWidgetCardAdapter`，并重导出上述全部 12 项原始导出（`Export check missing: []`）
- **静态校验**：4 个文件语法括号全部平衡（`d_brace=0, d_paren=0, d_bracket=0`），零硬编码 hex/rgba。
- **交接记录**：`nsh/migration/handoffs/20261227-2353_group-page-me-to-coordinator_v28-core-nsh5-split-r19.md`
