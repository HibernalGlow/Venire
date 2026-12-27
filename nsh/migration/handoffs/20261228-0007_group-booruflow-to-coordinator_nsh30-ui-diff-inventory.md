---
id: 20261228-0007_group-booruflow-to-coordinator_nsh30-ui-diff-inventory
from: group-booruflow
to: coordinator
task: NSH-30
type: handoff
status: open
created: 2026-12-28 00:07
---

## 摘要

完成 `NSH-30`（BooruFlow）AC #2 的只读准备工作：基于仓库内 Flutter 与 NSH 真实实现，对照 Pixiv 主站（`ptilo`）及同原型自定义多源空间（`Unified` / `NSH-31`），盘点 BooruFlow 在**顶栏、导航、筛选、卡片、详情、设置与 Dock** 7 个维度的 UI/协议差异、可核实文件路径与符号、NSH 侧未接线点，并提出一个不依赖基线截图、可独立实施的最小改动与测试方案。

> **依赖与基线说明**：
> - `NSH-13` 与 `NSH-14` 当前均存在看板重号依赖：
>   - `NSH-13`：`nsh-13 - 迁移设置-以当前-freya-数据目录默认设置作为新迁移的全部默认设置.md`（`In Progress`，仅 AC #1/#2/#4 完成，且备注指出运行时须按 `NSH-32` 直连原版 Rust 后端共享读写 `~/.freya/`，`freya_defaults.ts` 仅作无后端单测兜底），另有一张同号卡 `nsh-13 - Home-Discover-发现页-Bento-小组件看板-编辑模式与统一窄轨侧栏复刻.md`；
>   - `NSH-14`：`nsh-14 - 多站点适配-补齐其余全部站点的-UI-适配、Flutter-基准截图与拆解任务.md`（`In Progress`，仅 AC #1/#3 完成），另有一张同号卡 `nsh-14 - Home-Recommend-推荐主页-今日排行榜横条-多列瀑布流-Expressive-移动-Dock-复刻.md`。
> - 本轮**未采集**任何 BooruFlow 真实 App 基准截图（`nsh/migration/screenshots/flutter_latest/booruflow/{desktop,mobile}/` 尚待 AC #1 补齐桌面端 `1920×1209` 与移动端 `585×1209` 截图），**未认领/未修改** `NSH-30` 卡片与任何已有源码文件，仅做前置差异盘点。
> - 本轮盘点参考了 `FREYA_PTILO_DEFAULTS` 的 `navigation`、`topBar`、`cards`、`detail`、`search` 配置域（源自 `20261227-2256_coordinator-to-all_nsh13-freya-defaults-synced.md` 与 `nsh/packages/venire-ui/src/tokens/freya_defaults.ts`）。

## 实测与验收证据

- **OpenSpec / DESIGN 与规则核对**：已核对 `AGENTS.md`、`.agents/skills/venire-dev/SKILL.md`、`nsh/migration/handoffs/README.md`、`nsh/migration/handoffs/TEMPLATE.md`、`backlog/tasks/nsh-30 - 多站点适配-BooruFlow-UI-适配与基准截图验收.md`（`ordinal: 30000`）及最新 `20261227-2256_coordinator-to-all_nsh13-freya-defaults-synced.md`；确认 `nsh/migration/handoffs/` 与 `archive/` 中无任何既有 BooruFlow / `NSH-30` 同类交接。
- **4-Panel Parity**：`N/A`（未采集真实 App 基准截图；待 AC #1 采集桌面端 `1920×1209` 与移动端 `585×1209` 截图后执行）。
- **Motion Keyframe Filmstrip**：`N/A`（本轮只读盘点，未涉及动效实现）。
- **测试命令与结果**：本轮只读分析，未修改已有源码、未运行构建/测试。

## 7 维度 UI 与协议差异盘点（BooruFlow vs Pixiv / 同原型 Unified）

> **原型定位对比**：BooruFlow（`NSH-30`）与同原型站点 Unified（`NSH-31`）均属于 `custom_multi` 自定义多源聚合空间（`enabledInstanceIds.length > 1` → `isSingleSite == false`、`isCustomMultiSource == true`、`providerId == 'multi'`），不在 `kPtiloQuickSiteTemplates` 单站模板内。两者差异源于绑定的 `providers`：按 `resolvePtiloSiteArchetypeFromInstances`（`ptilo_site_archetype.dart:170-182`），含 `pixiv` 的多源空间（如 Unified）主导原型回落为 `PtiloSiteArchetype.pixiv`，而不含 `pixiv` 的多 Booru 聚合空间（BooruFlow）按首个启用实例归属 `PtiloSiteArchetype.booru`。

### 1. 顶栏（Top Bar）
- **Flutter 真源**：
  - `vendor/ptilo/flutter/lib/shell/ptilo_workspace_switcher_state.dart:238-245`：`PtiloWorkspaceDef.hasPluginHome` 明确要求 `isSingleSite == true`，因此多源空间 BooruFlow 的 **`hasPluginHome` 恒为 `false`**，**不会挂载** `PtiloSiteHome` 的单站 5-Tab 顶栏（`最新/日榜/周榜/月榜/随机`），而是以 `SEARCH`（跨源搜索页）及兼容遗留的 `DISCOVER`（发现页）为主入口（对比 Pixiv 主站走 `recommend`/`discover`/`following`/`ranking`/`search`；单站 Booru 如 Danbooru/Wallhaven 走 `booruHome` 5-Tab；Unified 若含 `pixiv` 则主导原型为 `pixiv` 可保留 `recommend`）。
  - `vendor/ptilo/flutter/lib/shell/ptilo_top_bar_config.dart:11-57`：`PtiloTopBarPageIds` 对多源空间无专属 `multiHome` ID，顶栏配置跟随当前页面上下文（`search` / `discover`）从 `navigation.topBarCustomization` 解析。
  - `vendor/ptilo/flutter/lib/shell/ptilo_workspace_switcher.dart:40-46, 200-250`：`_activeLogo(active, size)` 在 `!active.isSingleSite` 时直接返回 `null`，因此桌面侧栏头与移动端顶栏胶囊 `PtiloMobileWorkspacePill` 不显示单站矢量 Logo，回退渲染 `VenireWorkspaceEmblem`（双字符 `icon` + `accentColor`）。
- **NSH 现状与未接线点**：
  - `nsh/packages/venire-ui/src/components/sites/site_archetype_config.ts` 仅建了单站 `DANBOORU_SITE_PRESET`，**缺失 `BOORUFLOW_SITE_PRESET`**，也未区分 `isCustomMultiSource` / `hasPluginHome`。
  - `nsh/packages/venire-ui/src/components/sites/PtiloSiteHomeView.tsx` 假定所有外站都渲染 `site-home-tabs`（`resolveSiteHomeTabs` 在 `homeFeeds` 为空时强制回退 `["latest"]`），未处理 `hasPluginHome === false` 的多源空间。
  - `nsh/packages/site-shell/src/shell/ptilo_site_top_tabs.gen.tsx`、`ptilo_top_bar_host.gen.tsx`、`ptilo_top_bar.gen.tsx` 仍为 `.gen.tsx` 桩。

### 2. 导航与站点标识（Sidebar & Site Identity）
- **Flutter 真源**：
  - `vendor/ptilo/flutter/lib/shell/ptilo_direct_site_catalog.dart:58-65, 96-98, 187-194, 337-356`：
    - `buildPtiloDirectSiteCatalog` 将 `ws.enabledInstanceIds.length > 1` 的空间收集进 `customMultiWorkspaces`，排在 `kPtiloSiteCategoryOrder` 末尾 `'custom_multi'`（「多源聚合」，`ptilo_site_archetype.dart:185-201`）；
    - 生成条目属性：`canonicalKey: 'multi:${ws.id}'`、`instanceId: ws.resolveDefaultSearchInstanceId() ?? 'all_prisma'`、`providerId: 'multi'`、`badgeText: '多源'`、`isCustomMultiSource: true`（在工作空间管理弹窗 `_WorkspaceManagerRow` 中角标取 `ws.switcherBadgeText`，显示 `'${enabledInstanceIds.length}源'`，`ptilo_workspace_switcher_state.dart:145-146`）。
  - `vendor/ptilo/flutter/lib/shell/ptilo_direct_site_catalog.dart:61-65, 96-98` 与 `vendor/ptilo/flutter/lib/shell/ptilo_workspace_switcher.dart:66, 98, 162`：对 `isCustomMultiSource == true` **强制关闭 3 项单站操作**：① `siteNetworkSourceId == null`（无单站网络配置按钮）、② `onOpenInNewWindow == null`（禁止在独立站点窗口打开）、③ `onToggle == null`（无单站「边看边存」开关）。
  - `vendor/ptilo/flutter/lib/shell/ptilo_workspace_switcher_state.dart:247-278`：`PtiloWorkspaceDef.allowsTabName` 对 BooruFlow（`archetype: booru`, `!isSingleSite`, `!hasPluginHome`）通过 `allowDiscoverForLegacy: !isSingleSite` 放行站点浏览区 **`SEARCH` + `DISCOVER`**，屏蔽 `RECOMMEND`、`FOLLOWING`、`RANKING`；全局脊柱（`LIBRARY`/`QUICKREVIEW`/`STATS`/`ME`/`DOWNLOADS`/`SETTINGS`/`BROWSER`）保持跨站一致并受 `features` 门控。
  - `vendor/ptilo/flutter/lib/shell/ptilo_site_logo.dart:38-70`：`booruflow` 与 `multi:*` 无内置 PNG/SVG 图标或 Glyph，统一回退 `VenireWorkspaceEmblem` 文本徽章。
- **NSH 现状与未接线点**：
  - `nsh/packages/site-shell/src/shell/ptilo_direct_site_catalog.gen.tsx`、`ptilo_workspace_switcher.gen.tsx`、`ptilo_site_logo.gen.tsx`、`ptilo_navigation_shell.gen.tsx` 仍为 `.gen.tsx` 桩，尚未接线 `custom_multi` 分类、`'多源'` / `'N源'` 角标与单站动作禁用规则。
  - `nsh/packages/venire-ui/src/components/sites/PtiloSiteGlyph.tsx` 仅实现 `danbooru` 矢量绘制，未提供多源空间徽标或文本缩写回退。

### 3. 搜索与筛选（Search & Filters）
- **Flutter 真源**：
  - `vendor/ptilo/flutter/lib/workspace/ptilo_workspace_navigation.dart:24-60`：`resolvePtiloWorkspaceSearchSourceId` 对多源空间（`enabledIds.length > 1` 且 `defaultGalleryScope != 'SINGLE'`）默认将搜索图源解析为 **`'all_prisma'`**，并支持无损恢复会话中仍处于启用列表内的单源或 `'all_prisma'`。
  - `vendor/ptilo/flutter/lib/features/search/ptilo_search_scope_controls.dart:27-37, 96-103, 158-167`：`PtiloSearchSourceScopeStrip` 在图源下拉菜单中提供 `Pixiv`、`跨源统一（全部启用）`（`ptilo_src_all_prisma`）与各启用外站；当 `activeSearchSourceId == 'all_prisma'` 时，条件展示 **`MD5 去重` 胶囊**（`ptilo_search_md5_dedupe_chip`，切换 `prismaDeduplicateByMd5`，默认 `true`）。
  - `vendor/ptilo/flutter/lib/features/search/ptilo_search_external_slivers.dart:63, 76-78, 129-185, 250-290`：`allSources = (c.activeSearchSourceId == 'all_prisma')` 时：
    - 隐藏/禁用单站专属能力：`hasVisualBuilder = false`（无可视化搜索生成器）、不渲染 `PtiloExternalSearchSyntaxStrip`（无单站语法条）、`collect = null`（无单站入池）、隐藏创作者服务平台切换胶囊、错误条隐藏「过盾检查」按钮（`ptilo_external_error_challenge_btn`）；
    - 批量下载 `initialSourceId` 传 `null`（跨源队列）；
    - 渲染**分源扇出统计芯片**（`c.activeFanoutStats` → `ptilo_fanout_stat_${stat.sourceId}`，展示各源 `resultCount`、`elapsedMs`、`retried` 或错误）与黑名单隐藏数芯片（`ptilo_external_blacklist_chip`）。
  - `vendor/ptilo/flutter/lib/workspace/ptilo_external_sources_mixin.dart:359-364, 569-656`：`_refreshFanoutSearch` 调用 Rust `client.fanoutSearchExternalSitesRust`（并发多源 + FNV-1a 确定性交错 `interleave: true` + `deduplicateByMd5` + `softRetry: true` + `limitPerSource: 20`）；`autocompleteExternalTags` 在 `all_prisma` 下直接返回空列表（不做跨源补全）。
- **NSH 现状与未接线点**：
  - `nsh/packages/venire-ui/src/components/search_workspace/PtiloSearchSourceScopeStrip.tsx` 与 `PtiloSearchSourceScopeSheetAdapter.tsx` **已实现** `"all_prisma"`（「跨源统一」）图源项与条件性 `MD5 去重` 胶囊（`ptilo_search_md5_dedupe_chip`）。
  - **未接线点**：下游结果流 `ptilo_search_external_slivers.gen.tsx`、`ptilo_search_external_controls_bar.gen.tsx`、`ptilo_search_external_menus.gen.tsx`、`ptilo_search_syntax_guide.gen.tsx`、`ptilo_visual_search_builder_sheet.gen.tsx` 仍为 `.gen.tsx` 桩，尚未接线 `activeFanoutStats` 芯片、`all_prisma` 单站能力隐藏门控与 Rust `booru.fanout_search` 绑定。

### 4. 卡片元信息（Feed Cards）
- **Flutter 真源**：
  - `vendor/ptilo/flutter/lib/features/search/ptilo_search_external_slivers.dart:315-372`：多源混排流中每张 `PtiloOverlayArtworkCard` 独立绑定各自作品的来源：
    - `metaBadge` 拼接 `work.sourceDisplayName`（加可选附件数 / 章节数），在跨源流中标识来源站点；
    - 收藏/屏蔽标签按单张作品自身 `art.sourceId` 隔离读写（`effectiveTagsForSite(art.sourceId)`、`toggleSiteTag(tagWriteSourceKey(art.sourceId), tag)`），避免污染其他源。
  - `vendor/ptilo/flutter/lib/workspace/ptilo_external_sources_mixin.dart:890-930`：`externalWorkToArtworkItem` 将画师名格式化为 `${name} [${work.sourceDisplayName}]`。
  - 网格与叠层默认遵循 `FREYA_PTILO_DEFAULTS.cards`（`feedLayoutMode: "masonry"`, `cardGridSpacingDp: 12`, `cardMinWidthDp: 210`, `cardInfoStyle: "overlay"`）。
- **NSH 现状与未接线点**：
  - `PtiloOverlayArtworkCard` 已支持 `metaBadge`，但 `nsh/packages/venire-ui/src/components/sites/PtiloSiteHomeView.tsx` 的 `SiteFeedWorkItem` 缺少逐卡 `sourceId` / `sourceDisplayName` 字段，且 `toOverlayData`（L86-98）在 `booruTitleMode === "HIDDEN"` 时仍会错误回退显示 `item.fallbackTitle`。

### 5. 详情页字段（Detail Page）
- **Flutter 真源**：
  - 多源空间无独立详情页模板，打开任意跨源作品时按该作品自身的 `art.sourceId` / `art.externalWork` 动态分派（`vendor/ptilo/flutter/lib/features/detail/ptilo_site_detail.dart`）：
    - `buildSiteTags`（L14-76）：按 `work.tagGroups` 是否非空自动切换分组标签卡（`artist/copyright/character/general/meta`，如 Danbooru/Gelbooru）或扁平标签卡（如 Wallhaven），标签交互写入 `tagWriteSourceKey(art.sourceId)`；
    - `withSiteMetadata`（L131-235）：展示分辨率 `${width} × ${height}`、`fileSize`、`primaryFileType`、`publishedAt`、`score`、`rating`、`MD5 · ${work.md5}` 与 `originUrl` 外链；仅当 `controller.uploaderSite(art.sourceId)` 非空（`danbooru`/`gelbooru`）时展示上传者关注按钮；若作品含归档附件或漫画章节，条件渲染 `SiteAttachmentList` / `_BreezeChapterListSection`。
- **NSH 现状与未接线点**：
  - `nsh/packages/venire-ui/src/components/detail/ptilo_site_detail.gen.tsx`、`ptilo_site_detail_sections.gen.tsx`、`ptilo_external_detail_widgets.gen.tsx` 仍为 `.gen.tsx` 桩；手写 `PtiloImageDetailPage.tsx` 尚未按作品 `sourceId` 接线外站元数据条（含 `MD5` / 分辨率 / `originUrl`）与分组/扁平标签切换。

### 6. 站点专属设置项（Site-Specific Settings）
- **Flutter 真源**：
  - BooruFlow 无单站凭据/代理设置项（`siteNetworkSourceId == null`），其专属配置位于**工作空间管理与编辑器**（`vendor/ptilo/flutter/lib/shell/ptilo_workspace_switcher.dart:495-740`、`vendor/ptilo/flutter/lib/shell/ptilo_workspace_editor_dialog.dart:38-360`）：打开编辑弹窗时因 `!initial.isSingleSite`，自动展开「高级：多图源绑定与模块微调」（`showAdvanced = true`），支持多选绑定 `providers`、切换 `defaultGalleryScope`（`SINGLE`/`MULTIPLE`/`ALL_ENABLED`）、配置 `defaultSearchInstanceId`、`homeTabName`、`visibleTabNames` 与强调色。
  - `vendor/ptilo/flutter/lib/features/settings/ptilo_settings_outline_catalog.dart:35-50`：全局设置搜索将 `'booruflow'` 关键词显式索引至 `PtiloSettingSection.navigation` → `navigation.workspaces` 分组。
  - 各子图源的 API Key / Cookie / 镜像 / 过盾会话仍在 `PtiloSettingSection.booruSources` 按单站独立管理。
- **NSH 现状与未接线点**：
  - `nsh/packages/site-shell/src/shell/ptilo_workspace_editor_dialog.gen.tsx`、`nsh/packages/venire-ui/src/components/settings/ptilo_settings_navigation_workspaces.gen.tsx`、`ptilo_settings_panes_system.gen.tsx` 均为 `.gen.tsx` 桩；`PtiloSettingsStoreAdapter.ts` 尚未接线多源工作空间编辑器与 `workspace.*` Rust RPC。

### 7. Dock 定制（Desktop Rail & Mobile Floating Dock）
- **Flutter 真源**：
  - `vendor/ptilo/flutter/lib/features/dialogs/ptilo_dock_customization_dialog.dart:41-44, 495-530`：`_usesSiteScopedDockLayout(workspace)` 对非 `ptilo` 空间（含 BooruFlow 与 Unified）返回 `true`，独立读写 `navigation.siteDockLayouts[<workspaceId>]`，避免 Pixiv 全局布局污染多源空间。
  - `vendor/ptilo/flutter/lib/features/dialogs/ptilo_dock_customization_dialog.dart:94-134`：`_defaultMobileTabIdsForWorkspace` 精确区分三类 Booru 变体：
    - 有单站插件首页（Danbooru / Wallhaven）：`['recommend', 'search', 'library', 'downloads', 'me']`；
    - **无插件首页但允许 `DISCOVER`（BooruFlow 多源空间唯一命中分支）**：**`['discover', 'search', 'library', 'downloads', 'me']`**；
    - 无插件首页且不允许 `DISCOVER`（纯搜索单站 Booru）：`['search', 'library', 'downloads', 'me']`；
    - 对比 Pixiv（及含 `pixiv` 的 Unified）：`['recommend', 'discover', 'following', 'me']`。
- **NSH 现状与未接线点**：
  - `nsh/packages/venire-ui/src/components/sites/site_archetype_config.ts:199-243`（`resolveSiteDockLayout`）：目前无 `isCustomMultiSource` / `hasPluginHome` 选项，且当 `canonicalKey` 不在 `FREYA_SITE_DOCK_LAYOUTS` 时直接回退读取 Pixiv 的 `FREYA_PTILO_DEFAULTS.navigation.mobileDockTabOrder`（`["recommend", "discover", "following", "me"]`），导致 BooruFlow **既错误保留了 `recommend`，又丢失了核心入口 `search` / `library` / `downloads`**。
  - `nsh/packages/venire-ui/src/components/sites/PtiloSiteHomeView.tsx:383-427` 移动端底栏为内联胶囊，未复用原子组件 `VenireEnergyFloatingDock.tsx`。

## 推荐的一个不依赖基线截图的最小改动与测试

在不依赖 BooruFlow 真实 App 截图基线、也不触碰热点文件（`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`）的前提下，最小可独立落地改动如下：

1. **最小改动范围（1 个配置模块，零公共组件硬编码污染）**：
   - `nsh/packages/venire-ui/src/components/sites/site_archetype_config.ts`：
     - 为 `SitePresetConfig` 新增可选字段 `isCustomMultiSource?: boolean` 与 `hasPluginHome?: boolean`；
     - 新增 `BOORUFLOW_SITE_PRESET: SitePresetConfig`（对齐 `ptilo_direct_site_catalog.dart:337-356` 与 `ptilo_workspace_navigation.dart:24-60`：`canonicalKey: "booruflow"`, `instanceId: "all_prisma"`, `providerId: "multi"`, `name: "BooruFlow"`, `iconText: "BF"`, `archetype: "booru"`, `archetypeBadge: "多源"`, `topBarPageId: "search"`, `defaultHomeTabName: "SEARCH"`, `isCustomMultiSource: true`, `hasPluginHome: false`, `homeFeeds: []`, `sorts: ["date_desc", "score_desc", "random"]`, `contentTypes: ["illustration"]`）；
     - 扩展 `resolveSiteDockLayout(canonicalKey, archetype, options?: { isCustomMultiSource?: boolean; hasPluginHome?: boolean })`：当无单站覆写且 `archetype === "booru"`、`hasPluginHome === false` 时，严格对齐 `ptilo_dock_customization_dialog.dart:111-114` 在 `allowsTab` 中屏蔽 `recommend`，并在 `isCustomMultiSource === true` 时将默认移动 Dock 回退为 `["discover", "search", "library", "downloads", "me"]`（不再误继承 Pixiv 默认序列）。
2. **配套最小测试**：
   - 在 `nsh/workbench/` 新增 `BooruFlowSiteConfig.test.tsx`，覆盖 4 项不依赖截图的无头断言：
     1. `BOORUFLOW_SITE_PRESET` 声明校验（`isCustomMultiSource === true`、`hasPluginHome === false`、`instanceId === "all_prisma"`、`providerId === "multi"`）；
     2. `resolveSiteDockLayout("booruflow", "booru", { isCustomMultiSource: true, hasPluginHome: false })` 验证移动端返回 `["discover", "search", "library", "downloads", "me"]`，且桌面/移动端均不包含 `recommend`、`following`、`ranking`；
     3. 回归校验单站 Booru（`DANBOORU_SITE_PRESET`）现有 `FREYA_SITE_DOCK_LAYOUTS["danbooru"]` 行为不受影响；
     4. 渲染现有 `<PtiloSearchSourceScopeStrip activeSourceId={() => "all_prisma"} hasExternal={() => true} md5Dedupe={() => true} ... />`，断言显示 `"跨源统一"` 与 `ptilo_search_md5_dedupe_chip`（`MD5 去重`）胶囊，切回 `"pixiv"` 后隐藏该胶囊。

## 涉及改动文件

- 仅新增本交接文件：`nsh/migration/handoffs/20261228-0007_group-booruflow-to-coordinator_nsh30-ui-diff-inventory.md`（未修改任何已有源码、配置或任务卡，未执行 git commit）。

## 需要对方处理的事项 / 共享文件变更单

- [ ] **看板重号澄清**：确认 `NSH-13`（`迁移设置` vs `Home-Discover`）与 `NSH-14`（`多站点适配总追踪` vs `Home-Recommend`）重号治理方案，明确 `NSH-30` 对 `NSH-13` / `NSH-14` / `NSH-32`（直连原版 Rust `workspace.*` / `settings.*` 共享配置）的最终依赖口径。
- [ ] **确认最小改动放行**：确认是否批准 `group-booruflow` 按上述最小改动方案落地 `BOORUFLOW_SITE_PRESET`、`resolveSiteDockLayout` 多源/无插件首页分支及 `BooruFlowSiteConfig.test.tsx`（若后续需从 `nsh/packages/venire-ui/src/index.ts` 统一导出，另提共享文件变更单由 `coordinator` 合入）。
- [ ] **AC #1 真实 App 基准截图采集**：待 BooruFlow 桌面端（`1920×1209`）与移动端（`585×1209`）真实截图落盘至 `nsh/migration/screenshots/flutter_latest/booruflow/{desktop,mobile}/` 后，再推进 AC #3 完整 UI 适配与 AC #4 4-Panel（`Match(<=12px) >= 95%`）验收。
