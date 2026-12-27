---
id: 20261227-2345_group-wallhaven-to-coordinator_nsh23-ui-diff-inventory
from: group-wallhaven
to: coordinator
task: NSH-23
type: handoff
status: open
created: 2026-12-27 23:45
---

## 摘要

完成 `NSH-23`（Wallhaven）AC #2 的只读准备工作：基于仓库内 Flutter 与 NSH 真实源码，对照 Pixiv 主站及同原型站点（Danbooru / Gelbooru 等），盘点 Wallhaven 在**顶栏、导航、筛选、卡片、详情、设置与 Dock** 7 个维度的 UI/协议差异、可核实文件路径与符号、NSH 侧未接线点，并提出一个不依赖基线截图、可独立实施的最小改动与单测方案。

> **依赖与基线说明**：
> - `NSH-13` 与 `NSH-14` 当前均存在看板重号（`NSH-13`：`迁移设置` `In Progress` 仅 AC #1/#2/#4 完成，另有一张 `Home-Discover` 同号卡；`NSH-14`：`多站点适配总追踪` `In Progress` 仅 AC #1/#3 完成，另有一张 `Home-Recommend` 同号卡），且 `NSH-13` 备注指向 `NSH-32`（运行时应直连原版 Rust 后端共享读写 `~/.freya/`，`freya_defaults.ts` 仅作无后端单测兜底）。
> - 本轮**未采集**任何 Wallhaven 真实 App 基准截图（`nsh/migration/screenshots/flutter_latest/wallhaven/{desktop,mobile}/` 尚待 AC #1 补齐），**未认领/未修改** `NSH-23` 卡片与任何已有源码文件，仅做前置差异盘点。
> - 本轮盘点参考了 `FREYA_PTILO_DEFAULTS` 的 `navigation`、`topBar`、`cards`、`detail`、`search` 配置域（源自 `20261227-2256_coordinator-to-all_nsh13-freya-defaults-synced.md` 与 `nsh/packages/venire-ui/src/tokens/freya_defaults.ts`）。

## 实测与验收证据

- **OpenSpec / DESIGN 与规则核对**：已核对 `AGENTS.md`、`.agents/skills/venire-dev/SKILL.md`、`nsh/migration/handoffs/README.md`、`backlog/tasks/nsh-23 - 多站点适配-Wallhaven-UI-适配与基准截图验收.md` 及最新 `20261227-2256_coordinator-to-all_nsh13-freya-defaults-synced.md`；确认 `nsh/migration/handoffs/` 与 `archive/` 中无任何既有 Wallhaven / `NSH-23` 同类交接。
- **4-Panel Parity**：`N/A`（未采集真实 App 基准截图；待 AC #1 采集桌面端 `1920×1209` 与移动端 `585×1209` 截图后执行）。
- **Motion Keyframe Filmstrip**：`N/A`（本轮只读盘点，未涉及动效实现）。
- **测试命令与结果**：本轮只读分析，未修改代码、未运行构建/测试。

## 7 维度 UI 与协议差异盘点（Wallhaven vs Pixiv / 同原型 Booru）

### 1. 顶栏（Top Bar）
- **Flutter 真源**：
  - `vendor/ptilo/flutter/lib/shell/ptilo_top_bar_config.dart`：`PtiloTopBarPageIds.siteHomeForArchetype(PtiloSiteArchetype.booru)` 返回 `booruHome`（Pixiv 为 `recommend`）。
  - `vendor/ptilo/flutter/lib/shell/ptilo_site_top_tabs.dart`：`resolvePtiloSiteHomeTabs` 按 `PtiloSiteProtocol.forSource('wallhaven')` 解析；Wallhaven manifest（`vendor/ptilo/flutter/lib/workspace/ptilo_qjs_wallhaven.dart:3`）声明 `navigation: [latest, day, week, month]`、`sorts: ["date_desc", "date_asc", "score_desc", "random"]`，故顶栏专属 Tab 为 5 项 **`[最新, 日榜, 周榜, 月榜, 随机]`**（上限 5 个，与 Danbooru 一致；而 Gelbooru 无热门榜仅 `[最新, 最高分, 随机]`）。
  - `vendor/ptilo/flutter/lib/features/discover/ptilo_site_home.dart`：`PtiloSiteHome._buildHome` 向 `PtiloTopBarPageHost` 注入 `PtiloSiteTopBarTitle` 与 `pageActionSpecs`（`search`、`date`[仅 `day/week/month` 支持]、`layout`、`collect`、`refresh`）。注意 Wallhaven 的 `popular` 接口使用 `sorting=toplist` + `topRange`（`1d`/`1w`/`1M`），实际并不消费 `popularDate` 参数（`ptilo_qjs_wallhaven.dart:152-167`），但 `PtiloSiteHomeTabSpec.supportsDate` 对所有 `popularRange != null` 均返回 `true`。
- **NSH 现状与未接线点**：
  - `nsh/packages/venire-ui/src/components/sites/site_archetype_config.ts` 已 1:1 移植 `resolveSiteHomeTabs`，但仅定义了 `DANBOORU_SITE_PRESET`，**缺失 `WALLHAVEN_SITE_PRESET`**。
  - `nsh/packages/venire-ui/src/components/sites/PtiloSiteHomeView.tsx` 已实现 `site-top-bar` 与 `site-home-tabs`，但页头操作栏仅渲染 `search`/`date`/`layout`，**未接线 `collect`（入池）与 `refresh`（刷新）动作**，也未读取 `FREYA_PTILO_DEFAULTS.topBar` 的 `tabDisplayMode` / `showSearchBox`。
  - `nsh/packages/site-shell/src/shell/ptilo_site_top_tabs.gen.tsx` 仍为 `bulk_emit.py` 生成的空 `<View />` 桩。

### 2. 导航与站点标识（Sidebar & Site Identity）
- **Flutter 真源**：
  - `vendor/ptilo/flutter/lib/shell/ptilo_site_archetype.dart`：`kPtiloQuickSiteTemplates` 第 10 项（L318-327）：`id: 'wallhaven'`, `name: 'Wallhaven'`, `icon: 'WH'`, `subtitle: '高分辨率桌面壁纸'`, `providerId: 'wallhaven'`, `instanceId: 'booru.wallhaven'`, `accentColorArgb: 0xFF2B6CB0`, `archetype: PtiloSiteArchetype.booru`。
  - `PtiloSiteArchetype.booru.allowsTabName`（L108-109）与 `isSiteBrowseTab`（L135-136）：站点浏览区仅放行 `SEARCH`（兼容 `DISCOVER`）与外站插件首页（`RECOMMEND` 语义改名为「首页」，见 `ptilo_dock_customization_dialog.dart:54-65`），屏蔽 Pixiv 专属的 `FOLLOWING`、`RANKING`；全局脊柱（`LIBRARY`/`QUICKREVIEW`/`STATS`/`ME`/`DOWNLOADS`/`SETTINGS`/`BROWSER`）保持跨站一致。
  - `vendor/ptilo/flutter/lib/shell/ptilo_site_glyphs.dart:297-306`：定义 `_gSiteWallhaven`（圆角壁纸画框 `GlyphBox(3.4, 3.8, 20.6, 20.2, 3.4)` + W/H 折线徽记），并有 `vendor/ptilo/flutter/lib/site_icons/wallhaven.png`（`ptilo_site_logo.dart:59`）。
- **NSH 现状与未接线点**：
  - `nsh/packages/venire-ui/src/components/sites/PtiloSiteGlyph.tsx` 仅实现 `drawDanbooruGlyph`（`props.siteKey === "danbooru"`），**`wallhaven` 回退到空白圆角框，未移植 `_gSiteWallhaven`**。
  - `nsh/packages/site-shell/src/shell/ptilo_site_logo.gen.tsx` 与 `ptilo_direct_site_catalog.gen.tsx` 仍为空桩，未接线多站点目录与图标映射。

### 3. 搜索与筛选（Search & Filters）
- **Flutter 真源**：
  - `vendor/ptilo/flutter/lib/workspace/ptilo_qjs_wallhaven.dart:37-65, 130-150`：
    - 仅支持 `contentTypes: ["illustration"]`（无视频/动图/小说，对比 Danbooru 含 `video`、Pixiv 含 `illust`/`manga`/`novel`）。
    - 固定 `categories: "010"`（Anime 分类）；分级用 3 位 `purity` 掩码（`sfw`/`sketchy`/`nsfw` → `110` 无 Key / `111` 有 `X-API-Key`，**无 API Key 时强制屏蔽 `nsfw` 位**）。
    - 排序映射：`date_desc`/`date_asc` → `date_added`，`score_desc`/`fav_desc` → `favorites`，还支持 `views`、`hot`、`random`；**无 Danbooru 的匿名 2 标签限额**。
  - `vendor/ptilo/flutter/lib/features/search/ptilo_search_external_slivers.dart`：调用 `PtiloExternalCapabilityControlBar`、`PtiloExternalSearchSyntaxStrip` 与 `ptiloVisualSearchSchemaFor(sourceId)`。
  - `vendor/ptilo/flutter/lib/features/search/ptilo_visual_search_builder.dart:235` 与 `ptilo_search_syntax_guide.dart:56`：仅内置 5 站（`danbooru`、`aibooru`、`gelbooru`、`pawchive`、`kemono`），**对 `wallhaven` 返回 `null`**（因此 Wallhaven 搜索页**不展示**可视化搜索生成器按钮与语法方向条，也不显示 `supportedServices` 平台切换胶囊）。
- **NSH 现状与未接线点**：
  - `nsh/packages/venire-ui/src/components/search_workspace/` 下 `ptilo_search_external_slivers.gen.tsx`、`ptilo_search_external_controls_bar.gen.tsx`、`ptilo_search_syntax_guide.gen.tsx`、`ptilo_visual_search_builder_sheet.gen.tsx` 均为 `.gen.tsx` 占位壳，**未接线 Wallhaven/Booru 外部搜索结果流、`purity`（API Key 门控）筛选或来源切换**。

### 4. 卡片元信息（Feed Cards）
- **Flutter 真源**：
  - `vendor/ptilo/flutter/lib/workspace/ptilo_qjs_wallhaven.dart:89-125`（`mapPost`）：
    - `authorName: ""`、`authorNativeId: ""`，仅提供 `uploaderName`；**无 `tagGroups`（无 character/copyright/artist 分类）**，仅有扁平 `tags: string[]`。
    - `title` 兜底为前 3 个 tag 拼接或 `"Wallhaven #<nativeId>"`；`score` 与 `totalBookmarks` 均取自 `p.favorites`；单图为主（`pageUrls` 长度 1，无多页角标）；`isR18` 为 `purity === "nsfw" || purity === "sketchy"`。
    - 桌面壁纸比例以横屏高分辨率为主（`dimension_x × dimension_y`）。
  - `vendor/ptilo/flutter/lib/workspace/ptilo_card_settings_scope.dart:243-253`：`PtiloCardInformation.shouldShowTitleForArtwork` 在 `booruTitleMode == PtiloBooruTitleMode.hidden` 时对所有 Booru 站点（含 Wallhaven）**强制隐藏标题**。
  - `vendor/ptilo/flutter/lib/features/search/ptilo_search_external_slivers.dart:288-298`：外站搜索卡片 `metaBadge` 显示 `work.sourceDisplayName`（`"Wallhaven"`）。
- **NSH 现状与未接线点**：
  - `nsh/packages/venire-ui/src/components/sites/PtiloSiteHomeView.tsx:86-98` 存在与 Flutter 行为不一致的缺陷：当 `preset.archetype === "booru"` 且 `booruTitleMode === "HIDDEN"` 时，`resolveBooruCardTitle` 返回 `""`，但后续 `title: semanticTitle || item.fallbackTitle || ""` **仍会错误回退显示 `item.fallbackTitle`**（对 Wallhaven 这种无 `characters`/`copyrights` 但有 `fallbackTitle` 的站点会破坏 `HIDDEN` 模式）。
  - 同文件第 361 行默认 `aspectRatio ?? 0.75`（竖图），Wallhaven 横屏壁纸在无 `aspectRatio` 传入时需依赖真实 `width / height`；且尚未展示 `uploaderName` 空 `artistName` 时的隐藏/降级逻辑。

### 5. 详情页字段（Detail Page）
- **Flutter 真源**：
  - `vendor/ptilo/flutter/lib/features/detail/ptilo_site_detail.dart`：
    - `buildSiteTags`（L14-76）：因 Wallhaven `work.tagGroups` 为空，回退渲染**单一扁平标签卡片**（不按 `artist/copyright/character/general/meta` 分组，对比 Danbooru 分组展示）。
    - `withSiteMetadata`（L131-235）：拼接展示 `uploader · <name>`、分辨率 `${width} × ${height}`、文件体积 `${fileSize} B`、`primaryFileType`（`image`）、`publishedAt`、`score · <favorites>`、`rating · <general/questionable/explicit>`，以及外链按钮 `${origin} · ${origin.host}`（当 `p.source` 为有效 HTTP(S) URL）。
    - `vendor/ptilo/flutter/lib/workspace/ptilo_workspace_user_actions.dart:557-561`：`uploaderSite(sourceId)` 仅对 `'gelbooru' || 'danbooru'` 返回非空，因此 Wallhaven 详情页**不展示**「关注上传者 / 查看上传者帖子」按钮，上传者名仅以纯文本写入 `metadata` 字符串（`ptilo_site_detail.dart:154`）。
    - Wallhaven 无 `chapters`（Breeze 漫画章节）、无 `attachments`（归档附件）、无 Pixiv 评论/相关推荐。
- **NSH 现状与未接线点**：
  - `nsh/packages/venire-ui/src/components/detail/ptilo_site_detail.gen.tsx` 与 `ptilo_external_detail_widgets.gen.tsx` 仍为 `.gen.tsx` 桩，手写详情页 `PtiloImageDetailPage.tsx` **尚未接线外站元数据条（分辨率 / `fileSize` / `uploader` / `originUrl`）与无分组标签降级路径**。

### 6. 站点专属设置项（Site-Specific Settings）
- **Flutter 真源**：
  - `vendor/ptilo/flutter/lib/features/settings/ptilo_settings_panes_system.dart:138-315`（`_buildBooruPane`）：Wallhaven 归属 `PtiloSettingSection.booruSources` 面板，每个站点行提供：启用/禁用 `FilterChip`、登录弹窗（`showPtiloSiteLoginDialog`）、站点编辑弹窗（`showPtiloBooruSiteEditorDialog`）、过盾 Cookie 同步（`showPtiloBooruWebVerifyDialog`）、站点独立网络设置（`showPtiloSiteNetworkEditorDialog`，因 `ptiloResolveRustEngineForSource('booru.wallhaven') == 'wallhaven'` 非空）、以及 QuickJS 外部脚本覆盖（`showPtiloQjsSiteOverrideDialog`，内置 `ptilo.site.wallhaven` v1.0.0）。
  - `vendor/ptilo/flutter/lib/features/dialogs/ptilo_booru_and_filter_dialogs.dart:17-86`：`showPtiloBooruSiteEditorDialog` 读写键为 `booru.site.<siteId>.baseUrl`、`booru.site.<siteId>.username`、`booru.site.<siteId>.apiKey`（Wallhaven 靠 `X-API-Key` 解锁 `nsfw` purity 位与提高速率限制）。
- **NSH 现状与未接线点**：
  - `nsh/packages/venire-ui/src/components/settings/` 下 `ptilo_site_login_dialog.gen.tsx`、`ptilo_site_network_editor.gen.tsx`、`ptilo_qjs_site_override_dialog.gen.tsx` 均为 `.gen.tsx` 桩；`PtiloSettingsStoreAdapter.ts` 尚未提供 Booru 站点级设置（`booru.site.wallhaven.*`）的 UI 编辑入口。

### 7. Dock 定制（Desktop Rail & Mobile Floating Dock）
- **Flutter 真源**：
  - `vendor/ptilo/flutter/lib/shell/ptilo_floating_bottom_dock.dart:56-62`：Booru 原型默认移动端 Dock 序列为 `[recommend("首页"), search("搜索"), library("收藏"), downloads("下载"), me("我的")]`（对比 Pixiv 为 `[recommend("推荐"), discover, following, me]`）。
  - `vendor/ptilo/flutter/lib/features/dialogs/ptilo_dock_customization_dialog.dart:20, 41-44, 122-127`：非 `ptilo` 站点独立读写 `navigation.siteDockLayouts[<workspaceId>]`（`dockTabOrder`/`dockHiddenTabs`/`mobileDockTabOrder`/`mobileDockHiddenTabs`/`desktopActionIds`/`mobileActionIds`/`tabLayers`），避免 Pixiv 定制污染 Wallhaven。
- **NSH 现状与未接线点**：
  - `nsh/packages/venire-ui/src/components/sites/site_archetype_config.ts:199-243`（`resolveSiteDockLayout`）：当 `canonicalKey` 不在 `FREYA_SITE_DOCK_LAYOUTS`（目前仅有 `danbooru`）时，直接回退读取 Pixiv 的 `FREYA_PTILO_DEFAULTS.navigation.mobileDockTabOrder`（`["recommend", "discover", "following", "me"]`），经 `allowsTab` 过滤后得到 `["recommend", "discover", "me"]`，**丢失了 Booru 原型默认移动 Dock 的 `search`/`library`/`downloads`（且无 `hasPluginHome` 区分）**。
  - `nsh/packages/venire-ui/src/components/sites/PtiloSiteHomeView.tsx:383-427` 移动端底栏为内联简化胶囊，**未复用原子组件 `nsh/packages/venire-ui/src/components/mobile/VenireEnergyFloatingDock.tsx`**（含 `64px` 悬浮胶囊与右侧 `56×56` 站点切换球）。

## 推荐的一个可独立实施的最小改动与测试

在不依赖 Wallhaven 真实截图基线、也不触碰热点文件（`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`）的前提下，最小可独立落地改动聚焦于 `nsh/packages/venire-ui/src/components/sites/`：

1. **最小改动范围（3 处原子对齐）**：
   - `nsh/packages/venire-ui/src/components/sites/site_archetype_config.ts`：
     - 新增 `WALLHAVEN_SITE_PRESET: SitePresetConfig`（对齐 `ptilo_site_archetype.dart:318-327` 与 `ptilo_qjs_wallhaven.dart:3`：`canonicalKey: "wallhaven"`, `instanceId: "booru.wallhaven"`, `providerId: "wallhaven"`, `iconText: "WH"`, `accentColor: "#2B6CB0"`, `homeFeeds: ["latest", "day", "week", "month"]`, `sorts: ["date_desc", "date_asc", "score_desc", "random"]`, `contentTypes: ["illustration"]`, 无 `anonymousTagLimit`）。
     - 在 `resolveSiteDockLayout` 中为未配置 `FREYA_SITE_DOCK_LAYOUTS[canonicalKey]` 的 `booru` 原型补齐 Flutter 对齐的默认移动 Dock 回退序列 `["recommend", "search", "library", "downloads", "me"]`（不再误继承 Pixiv 的 `mobileDockTabOrder`）。
   - `nsh/packages/venire-ui/src/components/sites/PtiloSiteGlyph.tsx`：
     - 1:1 移植 `_gSiteWallhaven`（`ptilo_site_glyphs.dart:297-306`）为 `drawWallhavenGlyph`（圆角画框 + W/H 折线徽记），并按 `props.siteKey === "wallhaven"` 分发。
   - `nsh/packages/venire-ui/src/components/sites/PtiloSiteHomeView.tsx`：
     - 修复 `toOverlayData` 中 `booruTitleMode === "HIDDEN"` 仍回退 `item.fallbackTitle` 的 bug（`HIDDEN` 时标题恒为 `""`，与 `ptilo_card_settings_scope.dart:243-253` 一致）。
2. **配套最小测试**：
   - 在 `nsh/workbench/` 新增 `WallhavenSiteHome.test.tsx`（参照现有 `nsh/workbench/FeedCardsShowcase.test.tsx` / `TopBarShowcase.test.tsx` 风格），覆盖 4 项无头断言：
     1. `resolveSiteHomeTabs(WALLHAVEN_SITE_PRESET)` 精确返回 `["latest", "day", "week", "month", "random"]`（5 项，且仅 `day`/`week`/`month` 的 `usesRankingLayout === true`）；
     2. `resolveSiteDockLayout("wallhaven", "booru")` 在无单站覆盖时返回 Booru 原型移动 Dock 5 项且 `recommend` 标签渲染为 `"首页"`（非 `"推荐"`）；
     3. 渲染 `<PtiloSiteHomeView preset={WALLHAVEN_SITE_PRESET} ... />` 验证桌面端/移动端切换、日期芯片显隐与 `booruTitleMode: "HIDDEN"` 时不泄漏 `fallbackTitle`；
     4. 渲染 `<PtiloSiteGlyph siteKey="wallhaven" ... />` 无异常。

## 涉及改动文件

- 仅新增本交接文件：`nsh/migration/handoffs/20261227-2345_group-wallhaven-to-coordinator_nsh23-ui-diff-inventory.md`（未修改任何已有源码、配置或任务卡）。

## 需要对方处理的事项 / 共享文件变更单

- [ ] **看板重号澄清**：确认 `NSH-13`（`迁移设置` vs `Home-Discover`）与 `NSH-14`（`多站点适配总追踪` vs `Home-Recommend`）重号治理方案，明确 `NSH-23` 依赖的 `NSH-13` / `NSH-14` / `NSH-32` 收口口径。
- [ ] **确认最小改动放行**：确认是否批准 `group-wallhaven` 按上述最小改动方案先落地 `WALLHAVEN_SITE_PRESET`、`drawWallhavenGlyph`、`resolveSiteDockLayout` Booru 默认回退、`booruTitleMode: "HIDDEN"` 修复及 `WallhavenSiteHome.test.tsx`；若后续需从 `nsh/packages/venire-ui/src/index.ts` 导出 `sites` 模块，将另提共享文件变更单由 `coordinator` 统一合入。
- [ ] **AC #1 真实 App 基准截图采集**：待 Wallhaven 桌面端（`1920×1209`）与移动端（`585×1209`）真实截图落盘至 `nsh/migration/screenshots/flutter_latest/wallhaven/{desktop,mobile}/` 后，再推进 AC #3 完整适配与 AC #4 4-Panel（`Match(<=12px) >= 95%`）验收。
