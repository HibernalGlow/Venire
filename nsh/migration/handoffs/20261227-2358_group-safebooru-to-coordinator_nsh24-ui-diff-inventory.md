---
id: 20261227-2358_group-safebooru-to-coordinator_nsh24-ui-diff-inventory
from: group-safebooru
to: coordinator
task: NSH-24
type: handoff
status: open
created: 2026-12-27 23:58
---

## 摘要

完成 `NSH-24`（Safebooru）AC #2 的只读准备工作：基于仓库内 Flutter 与 NSH 真实源码，对照 Pixiv 主站及同原型 Booru 站点（Danbooru / Gelbooru / Wallhaven），盘点 Safebooru 在**顶栏、导航、筛选、卡片、详情、设置与 Dock** 7 个维度的 UI/协议差异、可核实文件路径与符号、NSH 侧未接线点，并提出一个不依赖基线截图、可独立落地的最小改动与单测方案。

> **依赖与基线说明**：
> - `NSH-13` 与 `NSH-14` 当前均存在看板重号（`NSH-13`：`迁移设置` `In Progress` 仅 AC #1/#2/#4 完成，另有一张同号 `Home-Discover` 卡；`NSH-14`：`多站点适配总追踪` `In Progress` 仅 AC #1/#3 完成，另有一张同号 `Home-Recommend` 卡），且 `NSH-13` 备注指向 `NSH-32`（运行时应直连原版 Rust 后端共享读写 `~/.freya/`，`freya_defaults.ts` 仅作无后端单测兜底）。
> - 本轮**未采集**任何 Safebooru 真实 App 基准截图（`nsh/migration/screenshots/flutter_latest/safebooru/{desktop,mobile}/` 目录尚不存在，待 AC #1 补齐桌面端 `1920×1209` 与移动端 `585×1209` 截图），**未认领/未修改** `NSH-24` 任务卡与任何已有源码文件，仅做前置差异盘点。
> - 本轮盘点参考了 `FREYA_PTILO_DEFAULTS` 的 `navigation`、`topBar`、`cards`、`detail`、`search` 配置域（源自 `20261227-2256_coordinator-to-all_nsh13-freya-defaults-synced.md` 与 `nsh/packages/venire-ui/src/tokens/freya_defaults.ts`）。

## 实测与验收证据

- **OpenSpec / DESIGN 与规则核对**：已核对 `AGENTS.md`、`.agents/skills/venire-dev/SKILL.md`、`nsh/migration/handoffs/README.md`、`nsh/migration/handoffs/TEMPLATE.md`、`backlog/tasks/nsh-24 - 多站点适配-Safebooru-UI-适配与基准截图验收.md`、`backlog/tasks/nsh-13 - 迁移设置-以当前-freya-数据目录默认设置作为新迁移的全部默认设置.md`、`backlog/tasks/nsh-14 - 多站点适配-补齐其余全部站点的-UI-适配、Flutter-基准截图与拆解任务.md` 及最新 `20261227-2256_coordinator-to-all_nsh13-freya-defaults-synced.md`；确认 `nsh/migration/handoffs/` 与 `archive/` 中无既有 Safebooru / `NSH-24` 同类交接。
- **4-Panel Parity**：`N/A`（未采集真实 App 基准截图；待 AC #1 采集桌面端 `1920×1209` 与移动端 `585×1209` 截图后执行）。
- **Motion Keyframe Filmstrip**：`N/A`（本轮只读盘点，未涉及动效实现）。
- **测试命令与结果**：本轮只读分析，未修改代码、未运行构建/测试。

## 7 维度 UI 与协议差异盘点（Safebooru vs Pixiv / 同原型 Booru）

### 1. 顶栏（Top Bar）
- **Flutter 真源**：
  - `vendor/ptilo/flutter/lib/features/discover/ptilo_site_home.dart:293`：`PtiloTopBarPageIds.siteHomeForArchetype(PtiloSiteArchetype.booru)` 返回 `booruHome`（Pixiv 为 `recommend`）。
  - `vendor/ptilo/flutter/lib/workspace/ptilo_qjs_safebooru.dart:3`：`safebooruQjsManifest` 声明 `navigation: [{"id":"home","views":[{"id":"latest","method":"search"}]}]`（无 `day`/`week`/`month` 热门榜）、`sorts: ["date_desc", "date_asc", "score_desc", "updated_desc"]`（**无 `random`**）。
  - `vendor/ptilo/flutter/lib/shell/ptilo_site_top_tabs.dart:73-157`：`resolvePtiloSiteHomeTabs` 按协议解析 Safebooru 仅返回 **2 项顶栏 Tab**：**`[最新 (latest, sort: date_desc), 最高分 (score, sort: score_desc, usesRankingLayout: true)]`**（对比同引擎 Gelbooru 含 `random` 返回 3 项 `[最新, 最高分, 随机]`，见 `ptilo_qjs_gelbooru.dart:3`；对比 Danbooru / Wallhaven 返回 5 项 `[最新, 日榜, 周榜, 月榜, 随机]`）。且两项的 `supportsDate` 均为 **`false`**，页头**不展示**日期选择按钮与日期筛选芯片。
  - `vendor/ptilo/flutter/lib/features/discover/ptilo_site_home.dart:302-360`：`PtiloSiteHome._buildHome` 向 `PtiloTopBarPageHost` 注入 `PtiloSiteTopBarTitle` 与 `pageActionSpecs`（`search`、`layout`、`collect`、`refresh`；无 `date`）。
- **NSH 现状与未接线点**：
  - `nsh/packages/venire-ui/src/components/sites/site_archetype_config.ts` 已 1:1 移植 `resolveSiteHomeTabs`，但仅定义了 `DANBOORU_SITE_PRESET`，**缺失 `SAFEBOORU_SITE_PRESET`**。
  - `nsh/packages/venire-ui/src/components/sites/PtiloSiteHomeView.tsx` 顶栏动作条仅渲染 `search`/`date`/`layout`，**未接线 `collect`（入池）与 `refresh`（刷新）动作**，也未读取 `FREYA_PTILO_DEFAULTS.topBar` 的 `tabDisplayMode` / `showSearchBox`。
  - `nsh/packages/site-shell/src/shell/ptilo_site_top_tabs.gen.tsx` 仍为 `.gen.tsx` 生成桩。

### 2. 导航与站点标识（Sidebar & Site Identity）
- **Flutter 真源**：
  - **目录注册方式差异（对比 Danbooru / Gelbooru / Wallhaven）**：`vendor/ptilo/flutter/lib/shell/ptilo_site_archetype.dart:244-339` 的 `kPtiloQuickSiteTemplates` **未收录 Safebooru**；Safebooru 在 `vendor/ptilo/flutter/lib/workspace/ptilo_rust_external_sources.dart:96-102`（`ptiloRustExternalDescriptors`：`id: 'safebooru'`, `name: 'Safebooru'`, `baseUrl: 'https://safebooru.org'`, `description: 'Safebooru DAPI'`, `accent: 0xFF4F9D69`, `defaultNsfw: false`）与 `vendor/ptilo/flutter/lib/workspace/ptilo_qjs_site_plugins.dart:233-254`（`kPtiloSafebooruQjsPlugin`，`aliases: ['safebooru', 'booru.safebooru', 'tbib', 'booru.tbib']`）注册后，由 `vendor/ptilo/flutter/lib/shell/ptilo_direct_site_catalog.dart:268-307` 第 3 步自动补全到直达站点目录；默认字母缩写由 `_initialsForSite('Safebooru', 'safebooru')` 生成 `'SA'`，引擎经 `vendor/ptilo/flutter/lib/workspace/ptilo_external_engine_resolver.dart:17-26`（`ptiloResolveRustEngineForSource`）映射至 `'gelbooru'`，原型为 `PtiloSiteArchetype.booru`。
  - `PtiloSiteArchetype.booru.allowsTabName`（`ptilo_site_archetype.dart:108-109`）与 `isSiteBrowseTab`（L135-136）：站点浏览区仅放行 `SEARCH`（兼容 `DISCOVER`）与外站插件首页（`RECOMMEND` 语义改名为「首页」，见 `ptilo_dock_customization_dialog.dart:54-65`），屏蔽 Pixiv 专属的 `FOLLOWING`、`RANKING`；全局脊柱（`LIBRARY`/`QUICKREVIEW`/`STATS`/`ME`/`DOWNLOADS`/`SETTINGS`/`BROWSER`）跨站一致。
  - `vendor/ptilo/flutter/lib/shell/ptilo_site_glyphs.dart:15, 52, 177-194`：定义 `_gSiteSafebooru`（柔和六边形盾徽封闭折线 + 中心 S 安全印记 `GlyphRole.detail`），并配备原始位图图标 `vendor/ptilo/flutter/lib/site_icons/safebooru.png`（`vendor/ptilo/flutter/lib/shell/ptilo_site_logo.dart:56`）。
- **NSH 现状与未接线点**：
  - `nsh/packages/venire-ui/src/components/sites/PtiloSiteGlyph.tsx` 仅实现 `drawDanbooruGlyph`（`props.siteKey === "danbooru"`），**`safebooru` 回退到通用空白圆角框，未移植 `_gSiteSafebooru`**。
  - `nsh/packages/site-shell/src/shell/ptilo_site_logo.gen.tsx` 与 `ptilo_direct_site_catalog.gen.tsx` 仍为 `.gen.tsx` 生成桩，未接线自动补全外站目录与图标映射。

### 3. 搜索与筛选（Search & Filters）
- **Flutter 真源**：
  - `vendor/ptilo/flutter/lib/workspace/ptilo_qjs_safebooru.dart:3, 96-112, 240-255`：
    - `contentTypes: ["illustration", "video"]`（与 Gelbooru / Danbooru 一致，对比 Wallhaven 仅 `illustration`、Pixiv 含 `illust`/`manga`/`novel`）；支持 `/autocomplete.php` 标签自动补全（`supportsAutocomplete: true`）。
    - 基于 `createDapiSite`（`/index.php?page=dapi&s=post&q=index&json=1`），使用 `safeRatingToken: "safe"`（对比 Gelbooru 需将 `rating:safe` 重写为 `rating:general`，见 `ptilo_qjs_gelbooru.dart:146`）；排序映射 `sort:score:desc` / `sort:id:asc` / `sort:updated:desc`，**不支持 `random`，无 Danbooru 匿名 2 标签限额**。
  - **全年龄分级锁定差异**：
    - `ptilo_rust_external_sources.dart:96-102` 默认 `defaultNsfw: false`；`vendor/ptilo/flutter/lib/workspace/ptilo_external_sources_mixin.dart:277-288` 中 `safeBooruSearch` 对 `resolveRustEngineForSource('safebooru') == 'gelbooru'` 且 `!allowNsfw` 时，**强制将 `_resolvedExternalRatings` 锁定为 `['safe']`**；`vendor/ptilo/flutter/lib/features/search/ptilo_search_external_menus.dart:104-129`（`_ratingMenu`）在 `safeBooruSearch == true` 时下拉菜单**仅展示 `safe` 一项**（隐藏 `all`/`questionable`/`explicit`）。
    - `vendor/ptilo/flutter/lib/features/settings/ptilo_site_login_dialog.dart:41-49`：`ptiloSupportsSensitiveRating('safebooru')` 返回 **`false`**（仅 `danbooru`/`aibooru`/`gelbooru` 支持四级中的 `sensitive`）。
  - `vendor/ptilo/flutter/lib/features/search/ptilo_visual_search_builder.dart:111-120, 235` 与 `vendor/ptilo/flutter/lib/features/search/ptilo_search_syntax_guide.dart:45-58`：仅内置 5 站（`danbooru`/`aibooru`/`gelbooru`/`pawchive`/`kemono`），**对 `safebooru` 返回 `null`**（故 Safebooru 搜索页**不展示**可视化搜索生成器按钮与语法方向条）。
- **NSH 现状与未接线点**：
  - `nsh/packages/venire-ui/src/components/search_workspace/` 下 `ptilo_search_external_slivers.gen.tsx`、`ptilo_search_external_controls_bar.gen.tsx`、`ptilo_search_external_menus.gen.tsx`、`ptilo_search_syntax_guide.gen.tsx`、`ptilo_visual_search_builder_sheet.gen.tsx` 均为 `.gen.tsx` 生成桩，**未接线 Safebooru/Booru 外部搜索结果流、`safeBooruSearch` 全年龄分级锁与 `/autocomplete.php` 补全**。

### 4. 卡片元信息（Feed Cards）
- **Flutter 真源**：
  - `vendor/ptilo/flutter/lib/workspace/ptilo_qjs_safebooru.dart:129-165`（`mapPost`）：
    - 列表阶段（`search`）仅返回扁平 `tags`、**`authorName: ""`、`authorNativeId: ""`**、无 `tagGroups`、`title: "#<nativeId>"`、`uploaderName: String(p.owner || "")`、`score` 来自 `p.score`、`rating` 经 `normalizeRating` 归一（Safebooru 以 `general` 全年龄为主）、`isR18` 为 `rating === "explicit" || rating === "questionable"`、`pageUrls` 为单图（视频时 `pageUrls: []`, `primaryFileType: "video"`）；缺失 `file_url` 时通过 `reconstructPaths(p)` 从 `directory`/`image` 兜底拼接媒体与缩略图路径。
  - `vendor/ptilo/flutter/lib/workspace/ptilo_card_settings_scope.dart:243-253`：`PtiloCardInformation.shouldShowTitleForArtwork` 在 `booruTitleMode == PtiloBooruTitleMode.hidden` 时对所有 Booru 站点（含 Safebooru）**强制隐藏标题**。
- **NSH 现状与未接线点**：
  - `nsh/packages/venire-ui/src/components/sites/PtiloSiteHomeView.tsx:86-102` 存在 `toOverlayData` 缺陷：当 `preset.archetype === "booru"` 且 `booruTitleMode === "HIDDEN"` 时，`resolveBooruCardTitle` 返回 `""`，但后续 `title: semanticTitle || item.fallbackTitle || ""` **仍会错误回退显示 `item.fallbackTitle`**（对 Safebooru 列表项 `"#<id>"` 会破坏 `HIDDEN` 模式）。
  - Safebooru 列表项 `authorName` 为空，NSH `PtiloOverlayArtworkCard` 在空 `artistName` 时的隐藏/折叠行为与 `primaryFileType === "video"` 视频角标尚未接线。

### 5. 详情页字段（Detail Page）
- **Flutter 真源**：
  - `vendor/ptilo/flutter/lib/workspace/ptilo_qjs_safebooru.dart:183-227`（`getDetail`）：**与 Wallhaven 及 Gelbooru 的双重差异**：Safebooru 详情页在 DAPI 查询后额外抓取 HTML `/index.php?page=post&s=view&id=<id>`，经 `extractHtmlTagGroups(html)` 解析 `<li class="tag-type-*">` 补齐结构化 **`tagGroups`**（`artist`/`copyright`/`character`/`general`/`meta`）并提取 `authorName`/`authorNativeId`（对比 Wallhaven 始终无分组）；但 manifest **不含 `getComments`**（对比 Gelbooru 支持 `getComments`、Pixiv 支持评论与相关推荐）。
  - `vendor/ptilo/flutter/lib/features/detail/ptilo_site_detail.dart:14-76, 131-235`：
    - `buildSiteTags`：有 `tagGroups` 时按 `artist / copyright / character / general / meta` 分组展示（多画师时顶部渲染 `TextButton`），HTML 抓取失败时回退为单一扁平标签卡片。
    - `withSiteMetadata`：拼接 `uploader · <owner>`（因 `vendor/ptilo/flutter/lib/workspace/ptilo_workspace_user_actions.dart:557-561` 中 `uploaderSite(sourceId)` 仅对 `'gelbooru' || 'danbooru'` 返回非空，Safebooru 返回 `null`，故**不展示**「关注上传者 / 查看上传者帖子」按钮，仅以纯文本展示 `uploader`）、分辨率 `${width} × ${height}`、`primaryFileType`（`image`/`video`）、`publishedAt`、`score`、`rating`、`MD5 · <md5>`，以及外链按钮 `${origin} · ${origin.host}`（无 `fileSize`，因 DAPI `mapPost` 未映射 `file_size`；无 `chapters`/`attachments`）。
- **NSH 现状与未接线点**：
  - `nsh/packages/venire-ui/src/components/detail/ptilo_site_detail.gen.tsx` 与 `ptilo_external_detail_widgets.gen.tsx` 仍为 `.gen.tsx` 生成桩；手写 `PtiloImageDetailPage.tsx` **尚未接线 `tagGroups` 分组标签渲染（含扁平回退）与外站元数据条（分辨率 / `MD5` / `uploader` / `originUrl`）**。

### 6. 站点专属设置项（Site-Specific Settings）
- **Flutter 真源**：
  - `vendor/ptilo/flutter/lib/features/settings/ptilo_settings_panes_system.dart:138-315`（`_buildBooruPane`）：Safebooru 归属 `PtiloSettingSection.booruSources` 的 Booru 分组，提供启用/禁用 `FilterChip`、登录弹窗（`showPtiloSiteLoginDialog`）、站点编辑弹窗（`showPtiloBooruSiteEditorDialog`）、过盾 Cookie 同步（`showPtiloBooruWebVerifyDialog`）、站点独立网络设置（`showPtiloSiteNetworkEditorDialog`，因 `ptiloResolveRustEngineForSource('safebooru') == 'gelbooru'` 非空）、以及 QuickJS 外部脚本覆盖（`showPtiloQjsSiteOverrideDialog`，内置 `ptilo.site.safebooru` v1.0.0）。
  - `vendor/ptilo/flutter/lib/features/settings/ptilo_site_login_dialog.dart:16-93`：
    - `ptiloSiteAuthStyle('safebooru')` 返回 **`PtiloSiteAuthStyle.apiKeyUserId`**（`API Key` + `User ID` + 可选 `Cookie`，与 Gelbooru/Rule34/Realbooru 同构，对比 Danbooru 为 `loginApiKey`、Wallhaven 为 `cookieOnly`）；
    - `ptiloOfficialLoginUrl('safebooru')` 与 `ptiloSiteAuthHint('safebooru')` 均返回 **`null`**（对比 Gelbooru 两者均非空），登录弹窗不显示官方登录外链与凭据提示。
  - `vendor/ptilo/flutter/lib/features/dialogs/ptilo_booru_and_filter_dialogs.dart:17-86`：`showPtiloBooruSiteEditorDialog` 读写 `booru.site.safebooru.baseUrl` / `username` / `apiKey`、`booru.site.safebooru.cookie`。
- **NSH 现状与未接线点**：
  - `nsh/packages/venire-ui/src/components/settings/` 下 `ptilo_settings_panes_system.gen.tsx`、`ptilo_site_login_dialog.gen.tsx`、`ptilo_site_network_editor.gen.tsx`、`ptilo_qjs_site_override_dialog.gen.tsx` 均为 `.gen.tsx` 生成桩；`PtiloSettingsStoreAdapter.ts` 尚未提供 Booru 站点级设置（`booru.site.safebooru.*`）与 `apiKeyUserId` 登录表单入口。

### 7. Dock 定制（Desktop Rail & Mobile Floating Dock）
- **Flutter 真源**：
  - `vendor/ptilo/flutter/lib/shell/ptilo_floating_bottom_dock.dart:56-62` 与 `vendor/ptilo/flutter/lib/features/dialogs/ptilo_dock_customization_dialog.dart:110-115`：Booru 原型（含 `hasPluginHome == true` 的 Safebooru）默认移动端 Dock 为 5 项 **`[recommend("首页"), search("搜索"), library("收藏"), downloads("下载"), me("我的")]`**（对比 Pixiv 为 `[recommend("推荐"), discover, following, me]`）。
  - `vendor/ptilo/flutter/lib/features/dialogs/ptilo_dock_customization_dialog.dart:20, 41-44, 122-127, 466-499`：非 `ptilo` 站点独立读写 `navigation.siteDockLayouts[<workspaceId>]`（`dockTabOrder`/`dockHiddenTabs`/`mobileDockTabOrder`/`mobileDockHiddenTabs`/`desktopActionIds`/`mobileActionIds`/`tabLayers`），避免 Pixiv 定制污染 Safebooru。
- **NSH 现状与未接线点**：
  - `nsh/packages/venire-ui/src/components/sites/site_archetype_config.ts:199-243`（`resolveSiteDockLayout`）：当 `canonicalKey` 不在 `FREYA_SITE_DOCK_LAYOUTS`（目前仅有 `danbooru`）时，直接回退读取 Pixiv 的 `FREYA_PTILO_DEFAULTS.navigation.mobileDockTabOrder`（`["recommend", "discover", "following", "me"]`），经 `allowsTab` 过滤后只剩 `["recommend", "discover", "me"]`，**丢失了 Booru 原型默认移动 Dock 的 `search`/`library`/`downloads`**。
  - `nsh/packages/venire-ui/src/components/sites/PtiloSiteHomeView.tsx:383-427` 移动端底栏为内联简化胶囊，**未复用原子组件 `nsh/packages/venire-ui/src/components/mobile/VenireEnergyFloatingDock.tsx`**。

## 推荐的一个不依赖基线截图的最小改动与测试

在不依赖 Safebooru 真实截图基线、也不触碰共享热点文件（`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`）的前提下，最小可独立落地改动聚焦于 `nsh/packages/venire-ui/src/components/sites/`：

1. **最小改动范围（3 处原子对齐）**：
   - `nsh/packages/venire-ui/src/components/sites/site_archetype_config.ts`：
     - 新增 `SAFEBOORU_SITE_PRESET: SitePresetConfig`（对齐 `ptilo_rust_external_sources.dart:96-102`、`ptilo_qjs_safebooru.dart:3` 与 `ptilo_external_engine_resolver.dart:19-26`：`canonicalKey: "safebooru"`, `instanceId: "booru.safebooru"`, `providerId: "gelbooru"`, `name: "Safebooru"`, `iconText: "SA"`, `subtitle: "Safebooru DAPI"`, `archetype: "booru"`, `archetypeBadge: "Booru"`, `topBarPageId: "booruHome"`, `defaultHomeTabName: "SEARCH"`, `accentColor: "#4F9D69"`, `homeFeeds: ["latest"]`, `sorts: ["date_desc", "date_asc", "score_desc", "updated_desc"]`, `contentTypes: ["illustration", "video"]`, `booruTitleMode: "SEMANTIC"`, `defaultMaxRating: "GENERAL"`, 无 `anonymousTagLimit`）。
     - 在 `resolveSiteDockLayout` 中为未配置 `FREYA_SITE_DOCK_LAYOUTS[canonicalKey]` 的 `booru` 原型补齐 Flutter 对齐的默认移动 Dock 回退序列 `["recommend", "search", "library", "downloads", "me"]`（不再误继承 Pixiv 的 `mobileDockTabOrder`）。
   - `nsh/packages/venire-ui/src/components/sites/PtiloSiteGlyph.tsx`：
     - 1:1 移植 `_gSiteSafebooru`（`ptilo_site_glyphs.dart:177-194`）为 `drawSafebooruGlyph`（六边形柔和盾徽封闭轮廓 + 中心 S 安全印记），并按 `props.siteKey === "safebooru"` 分发。
   - `nsh/packages/venire-ui/src/components/sites/PtiloSiteHomeView.tsx`：
     - 修复 `toOverlayData` 中 `booruTitleMode === "HIDDEN"` 仍回退 `item.fallbackTitle` 的 bug（`HIDDEN` 时标题恒为 `""`，与 `ptilo_card_settings_scope.dart:243-253` 一致）。
2. **配套最小测试**：
   - 在 `nsh/workbench/` 新增 `SafebooruSiteHome.test.tsx`，覆盖 4 项无头断言：
     1. `resolveSiteHomeTabs(SAFEBOORU_SITE_PRESET)` 精确返回 2 项 `["latest", "score"]`（仅 `score` 的 `usesRankingLayout === true`，两项 `supportsDate === false`，无 `day`/`week`/`month`/`random`）；
     2. `resolveSiteDockLayout("safebooru", "booru")` 在无单站覆盖时返回 Booru 原型默认移动 Dock 5 项且 `recommend` 标签渲染为 `"首页"`（非 `"推荐"`）；
     3. 渲染 `<PtiloSiteHomeView preset={SAFEBOORU_SITE_PRESET} ... />` 验证页头不渲染 `site-action-date`、切换 `score` 渲染 `site-feed-grid-ranking`，且 `booruTitleMode: "HIDDEN"` 时不泄漏 `fallbackTitle`（`#<id>`）；
     4. 渲染 `<PtiloSiteGlyph siteKey="safebooru" ... />` 无异常。

## 涉及改动文件

- 仅新增本交接文件：`nsh/migration/handoffs/20261227-2358_group-safebooru-to-coordinator_nsh24-ui-diff-inventory.md`（未修改任何已有源码、配置或任务卡）。

## 需要对方处理的事项 / 共享文件变更单

- [ ] **看板重号澄清**：确认 `NSH-13`（`迁移设置` vs `Home-Discover`）与 `NSH-14`（`多站点适配总追踪` vs `Home-Recommend`）重号治理方案，明确 `NSH-24` 依赖的 `NSH-13` / `NSH-14` / `NSH-32` 收口口径。
- [ ] **确认最小改动放行**：确认是否批准 `group-safebooru` 按上述最小改动方案落地 `SAFEBOORU_SITE_PRESET`、`drawSafebooruGlyph`、`resolveSiteDockLayout` Booru 默认回退、`booruTitleMode: "HIDDEN"` 修复及 `SafebooruSiteHome.test.tsx`（注意 `resolveSiteDockLayout` 与 `PtiloSiteHomeView.tsx` 修复与 `NSH-23` 最小改动存在重叠，建议由 `coordinator` 统筹合并顺序，避免冲突）；若后续需从 `nsh/packages/venire-ui/src/index.ts` 导出，将另提共享文件变更单。
- [ ] **AC #1 真实 App 基准截图采集**：待 Safebooru 桌面端（`1920×1209`）与移动端（`585×1209`）真实截图落盘至 `nsh/migration/screenshots/flutter_latest/safebooru/{desktop,mobile}/` 后，再推进 AC #3 完整适配与 AC #4 4-Panel（`Match(<=12px) >= 95%`）验收。
