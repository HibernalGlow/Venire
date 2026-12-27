---
id: 20261227-2359_group-rule34-to-coordinator_nsh26-ui-diff-inventory
from: group-rule34
to: coordinator
task: NSH-26
type: handoff
status: open
created: 2026-12-27 23:59
---

## 摘要

完成 `NSH-26`（Rule34）AC #2 的只读差异盘点：基于仓库内 Flutter 与 NSH 真实源码，对照 Pixiv 主站及同原型/同引擎 Booru 站点（Danbooru / Gelbooru / Safebooru / Realbooru / Wallhaven），梳理 Rule34 在**顶栏、导航、筛选、卡片、详情、设置与 Dock** 7 个维度的 UI/协议差异、可核实文件路径与符号、NSH 侧未接线点，并给出一个不依赖基线截图、可独立落地的最小改动与测试方案。

> **依赖与基线说明**：
> - **`NSH-13` / `NSH-14` 重号依赖**：`backlog/tasks/` 中 `NSH-13` 与 `NSH-14` 当前均存在双卡重号——`NSH-13` 同时存在 `nsh-13 - 迁移设置-...`（`In Progress`，AC #1/#2/#4 完成，AC #3 未完，且备注指向 `NSH-32` 架构纠偏：运行时直连原版 Rust 后端实时读写 `~/.freya/`，`freya_defaults.ts` 仅作无后端单测兜底）与 `nsh-13 - Home-Discover-...`；`NSH-14` 同时存在 `nsh-14 - 多站点适配-...`（`In Progress`，AC #1/#3 完成，AC #2/#4 未完）与 `nsh-14 - Home-Recommend-...`。
> - **未采集截图**：本轮**未采集**任何 Rule34 真实 App 基准截图（`nsh/migration/screenshots/flutter_latest/` 下尚无 `rule34/{desktop,mobile}/` 目录，AC #1 桌面端 `1920×1209` 与移动端 `585×1209` 截图待补齐）。
> - **只读边界**：本轮未修改任何已有源码、配置或任务卡，未变更 `NSH-26` 状态，未执行 git commit，未访问项目外目录。
> - **依据的配置域**：本轮盘点参考了 `FREYA_PTILO_DEFAULTS`（源自 `20261227-2256_coordinator-to-all_nsh13-freya-defaults-synced.md` 与 `nsh/packages/venire-ui/src/tokens/freya_defaults.ts`）的 `navigation`、`topBar`、`cards`、`detail`、`search` 配置域。

## 实测与验收证据

- **OpenSpec / DESIGN 与规则核对**：已只读核对 `AGENTS.md`、`.agents/skills/venire-dev/SKILL.md`、`nsh/migration/handoffs/README.md`、`nsh/migration/handoffs/TEMPLATE.md`、`backlog/tasks/nsh-26 - 多站点适配-Rule34-UI-适配与基准截图验收.md`（`ordinal: 26000`）及最新 `20261227-2256_coordinator-to-all_nsh13-freya-defaults-synced.md`；已核查 `nsh/migration/handoffs/` 与 `nsh/migration/handoffs/archive/`，确认无既有 Rule34 / `NSH-26` 同类交接。
- **4-Panel Parity**：`N/A`（未采集真实 App 基准截图；待 AC #1 落盘 `nsh/migration/screenshots/flutter_latest/rule34/{desktop,mobile}/` 后执行）。
- **Motion Keyframe Filmstrip**：`N/A`（本轮只读盘点，未涉及动效实现）。
- **测试命令与结果**：本轮只读盘点，未修改源码、未运行构建/测试。

## 7 维度 UI 与协议差异盘点（Rule34 vs Pixiv / 同原型 Booru）

### 1. 顶栏（Top Bar）
- **Flutter 真源**：
  - `vendor/ptilo/flutter/lib/shell/ptilo_site_top_tabs.dart`（`resolvePtiloSiteHomeTabs`，L73-155）结合 `vendor/ptilo/flutter/lib/workspace/ptilo_site_protocol.dart`（`PtiloSiteProtocol.forSource('rule34')`）解析顶栏专属 Tab。
  - `vendor/ptilo/flutter/lib/workspace/ptilo_qjs_rule34.dart:3`（`rule34QjsManifest`）声明：`navigation: [{"id":"home","views":[{"id":"latest","method":"search"}]}]`、`sorts: ["date_desc","date_asc","score_desc","updated_desc"]`、`capabilities: ["getNavigation","search","getDetail","buildWebLinks","autocomplete"]`（**无 `popular` 热门榜、无 `random` 排序**）。
  - 因此 Rule34 顶栏专属 Tab 精确为 **2 项 `[最新 (latest), 最高分 (score)]`**（其中 `score` 的 `sort = 'score_desc'`、`usesRankingLayout = true`，且两项的 `supportsDate` 均为 `false`，页头**不展示**日期选择按钮）：
    - 对比 Pixiv 主站（`recommend` / 发现 / 动态 / 榜单）与 Danbooru / Wallhaven（5 项 `[最新, 日榜, 周榜, 月榜, 随机]`）差异明显；
    - 对比同为 `gelbooru` 引擎的 Gelbooru（`ptilo_qjs_gelbooru.dart:3` 声明含 `random` → 3 项 `[最新, 最高分, 随机]`），Rule34 少了「随机」Tab。
- **NSH 现状与未接线点**：
  - `nsh/packages/venire-ui/src/components/sites/site_archetype_config.ts` 已 1:1 移植 `resolveSiteHomeTabs`，但仅内置 `DANBOORU_SITE_PRESET`，**缺失 `RULE34_SITE_PRESET`**。
  - `nsh/packages/venire-ui/src/components/sites/PtiloSiteHomeView.tsx` 已实现 `site-top-bar` 与 `site-home-tabs`，但页头操作栏仅渲染 `search`/`date`/`layout`，**未接线 `collect`（入池）与 `refresh`（刷新）动作**，也未消费 `FREYA_PTILO_DEFAULTS.topBar` 的 `tabDisplayMode`/`showSearchBox`。
  - `nsh/packages/site-shell/src/shell/ptilo_site_top_tabs.gen.tsx` 仍为自动生成占位桩。

### 2. 导航与站点标识（Sidebar & Site Identity）
- **Flutter 真源**：
  - `vendor/ptilo/flutter/lib/shell/ptilo_site_archetype.dart`：`PtiloSiteArchetype.booru.allowsTabName`（L108-109）与 `isSiteBrowseTab`（L135-136）仅在站点浏览区放行 `SEARCH`（兼容 `DISCOVER`）与外站插件首页（`RECOMMEND` 语义改名为「首页」，见 `ptilo_dock_customization_dialog.dart:54-65`），屏蔽 Pixiv 专属的 `FOLLOWING`、`RANKING`；全局资产脊柱（`LIBRARY`/`QUICKREVIEW`/`STATS`/`ME`/`DOWNLOADS`/`SETTINGS`/`BROWSER`）跨站一致。
  - **注册与目录入口差异**：与 Danbooru / Gelbooru / Wallhaven 不同，Rule34 **不在** `kPtiloQuickSiteTemplates`（`ptilo_site_archetype.dart:216-337`）快捷模板列表中，也不在 `ptiloRustExternalDescriptors`（`ptilo_rust_external_sources.dart:80-177`）里；它由 `registerPtiloRustSources`（`ptilo_rust_external_sources.dart:181-194`）从 `kPtiloRule34QjsPlugin`（`ptilo_qjs_site_plugins.dart:257-279`）自动补全注册，再由 `buildPtiloDirectSiteCatalog`（`ptilo_direct_site_catalog.dart:262-292`）第 3 步按 `ptiloResolveRustEngineForSource('rule34') == 'gelbooru'` 动态加入直达站点目录。
  - `kPtiloRule34QjsPlugin.descriptor` 中 `id: 'rule34'`、`displayName: 'Rule34'`、`description: 'Rule34 DAPI QuickJS 站点适配器'`，未指定 `accentColorHex`（默认 `0`）；`_initialsForSite('Rule34', 'rule34')`（`ptilo_direct_site_catalog.dart:118-127`）生成的文字兜底为 `'RU'`。
  - `vendor/ptilo/flutter/lib/shell/ptilo_site_glyphs.dart:16, 54, 218-238`：`kPtiloBuiltInSiteKeys` 包含 `'rule34'`，定义 `_gSiteRule34`（经典 `34` 数字徽章，3 条 `GlyphPolyline`，均为 `GlyphRole.line`）；原图资源为 `vendor/ptilo/flutter/lib/site_icons/rule34.png`（`ptilo_site_logo.dart:55`）。
- **NSH 现状与未接线点**：
  - `nsh/packages/venire-ui/src/components/sites/PtiloSiteGlyph.tsx` 仅实现 `drawDanbooruGlyph`（`props.siteKey === "danbooru"`），**`rule34` 回退为空白圆角框，未移植 `_gSiteRule34`**。
  - `nsh/packages/site-shell/src/shell/ptilo_site_logo.gen.tsx` 与 `ptilo_direct_site_catalog.gen.tsx` 仍为 `.gen.tsx` 桩，未接线内置站点图标映射与非快捷模板站点的动态目录补全。

### 3. 搜索与筛选（Search & Filters）
- **Flutter 真源**：
  - `vendor/ptilo/flutter/lib/workspace/ptilo_qjs_rule34.dart:3, 89-105, 165-182, 232-243`（`createDapiSite`）：
    - `contentTypes: ["illustration", "video"]`（同时支持图片与 `.mp4/.webm/.mov` 视频，对比 Wallhaven 仅 `illustration`、Pixiv 含 `illust`/`manga`/`novel`）。
    - **原生标签自动补全**：`supportsAutocomplete: true`，请求 `/autocomplete.php?q=...`（对比 Realbooru / Wallhaven 不支持补全；同引擎 Gelbooru 走 `/index.php?page=autocomplete2&type=tag_query&term=...`）。
    - **共享 Booru 标签词典桶**：`vendor/ptilo/flutter/lib/workspace/ptilo_workspace_site_tags.dart:14` 将 `'rule34'` 列入 `kPtiloSharedBooruTagSites`，收藏/屏蔽标签统一读写 `booru` 共享桶。
    - **排序与分级映射**（`buildTags`，L91-104）：`score_desc` → `sort:score:desc`、`date_asc` → `sort:id:asc`、`updated_desc` → `sort:updated:desc`（不支持 `random`）；单选分级时 `safe`/`general` 映射为 `rating:safe`（`safeRatingToken: "safe"`，对比 Gelbooru 映射为 `rating:general`），`questionable`/`explicit` 直传 `rating:<r>`；**无 Danbooru 匿名 2 标签限额**。
  - **可视化搜索与语法条缺口**：`vendor/ptilo/flutter/lib/features/search/ptilo_visual_search_builder.dart:102-111, 211-313` 与 `vendor/ptilo/flutter/lib/features/search/ptilo_search_syntax_guide.dart:41-52, 55-204` 仅硬编码匹配 5 站（`danbooru`、`aibooru`、`gelbooru`、`pawchive`、`kemono`），**对 `rule34` 均返回 `null`**——尽管引擎映射到 `gelbooru`，Rule34 搜索页当前**不展示**可视化搜索生成器按钮与语法方向条。
- **NSH 现状与未接线点**：
  - `nsh/packages/venire-ui/src/components/search_workspace/` 下 `ptilo_search_external_slivers.gen.tsx`、`ptilo_search_external_controls_bar.gen.tsx`、`ptilo_search_syntax_guide.gen.tsx`、`ptilo_visual_search_builder_sheet.gen.tsx` 均为 `.gen.tsx` 占位壳，**未接线 Rule34/DAPI 外部搜索结果流、`/autocomplete.php` 自动补全、视频/图片媒体筛选与 `booru` 共享标签桶**。

### 4. 卡片元信息（Feed Cards）
- **Flutter 真源**：
  - `vendor/ptilo/flutter/lib/workspace/ptilo_qjs_rule34.dart:128-163`（`mapPost`）：
    - 列表页（`search`）中 `authorName: ""`、`authorNativeId: ""`，**无 `tagGroups`**（仅有扁平 `tags: string[]`），`title` 固定为 `"#<nativeId>"`，`uploaderName` 取自 `p.owner`。
    - `isVideo` 按 `originalUrl` 后缀（`.mp4/.webm/.mov`）判定，`primaryFileType` 为 `"video"` 或 `"image"`；视频帖子 `pageUrls: []`，图片帖子 `pageUrls: [originalUrl]`（单图为主，无多页角标）；无 `file_url` 时通过 `reconstructPaths` 拼装 `images/<dir>/<image>` 与 `thumbnails/<dir>/thumbnail_<stem>.jpg`。
    - `score` 取自 `p.score`（**无 `totalBookmarks` / `fav_count`**）；`isR18` 为 `rating === "explicit" || rating === "questionable"`；`mediaHeaders: { Referer: base + "/" }`。
  - `vendor/ptilo/flutter/lib/workspace/ptilo_card_settings_scope.dart`：`booruTitleMode == PtiloBooruTitleMode.hidden` 时对所有 Booru 站点（含 Rule34）强制隐藏标题。
- **NSH 现状与未接线点**：
  - `nsh/packages/venire-ui/src/components/sites/PtiloSiteHomeView.tsx:86-98` 存在行为缺陷：当 `preset.archetype === "booru"` 且 `booruTitleMode === "HIDDEN"` 时，`resolveBooruCardTitle` 返回 `""`，但 `title: semanticTitle || item.fallbackTitle || ""` **仍会错误回退显示 `item.fallbackTitle`（如 `"#12345"`）**。
  - `PtiloSiteHomeView.tsx` 尚未渲染 `primaryFileType === "video"` 的视频角标/时长提示，也未区分 Booru `score` 与 Pixiv `bookmarkCount` 语义。

### 5. 详情页字段（Detail Page）
- **Flutter 真源**：
  - `vendor/ptilo/flutter/lib/workspace/ptilo_qjs_rule34.dart:183-220`（`getDetail`）：先查 DAPI JSON，再**二次抓取详情页 HTML**（`/index.php?page=post&s=view&id=<id>`），经 `extractHtmlTagGroups` 解析 `<li class="tag-type-*">` 生成分组标签（`artist`/`copyright`/`character`/`general`/`meta`，将 `metadata` 归一为 `meta`），并从 `tagGroups.artist` 提取 `authorName`/`authorNativeId`；HTML 抓取失败时静默降级为扁平 `tags`。
  - `vendor/ptilo/flutter/lib/features/detail/ptilo_site_detail.dart`：
    - `buildSiteTags`（L14-76）：当 `tagGroups` 非空时，按 `artist / copyright / character / general / meta` 分组卡片渲染（多画师时顶部提供画师跳转按钮 `booru:rule34:<name>`）；失败时回退单一扁平标签卡片（对比 Wallhaven 始终扁平）。
    - `withSiteMetadata`（L131-235）：拼接展示 `uploader · <owner>`、分辨率 `${width} × ${height}`、`primaryFileType`（`image`/`video`）、`publishedAt`、`score · <score>`、`rating · <rating>`、`MD5 · <md5>` 与外链 `${origin} · ${origin.host}`（无 `fileSize`；对比 Gelbooru 额外具备 `fileSize` 与 `getComments` 评论区，Rule34 **无 `getComments`**、无 `chapters`、无 `attachments`）。
    - **上传者操作门控差异**：`vendor/ptilo/flutter/lib/workspace/ptilo_workspace_user_actions.dart:557-561` 中 `uploaderSite(sourceId)` 仅对 `'gelbooru' || 'danbooru'` 返回非空，对 `'rule34'` 返回 **`null`**——因此 Rule34 详情页**不展示**「关注上传者 / 查看上传者帖子」按钮（与同引擎的 Gelbooru 不同），上传者名仅以纯文本写入 `metadata` 字符串（`ptilo_site_detail.dart:154`）。
- **NSH 现状与未接线点**：
  - `nsh/packages/venire-ui/src/components/detail/ptilo_site_detail.gen.tsx`、`ptilo_site_detail_sections.gen.tsx`、`ptilo_external_detail_widgets.gen.tsx` 仍为 `.gen.tsx` 桩；手写 `PtiloImageDetailPage.tsx` **尚未接线 `tagGroups` 分组标签卡片与扁平降级、外站元数据条（`MD5`/`primaryFileType`/`uploader`/`originUrl`）以及视频帖子播放承接**。

### 6. 站点专属设置项（Site-Specific Settings）
- **Flutter 真源**：
  - `vendor/ptilo/flutter/lib/features/dialogs/ptilo_booru_and_filter_dialogs.dart:17-120` 与 `ptilo_settings_panes_system.dart`：Rule34 归属 `PtiloSettingSection.booruSources` 面板，支持启用/禁用、站点编辑弹窗（`showPtiloBooruSiteEditorDialog` 读写 `booru.site.rule34.{baseUrl,username,apiKey}`）、过盾 Cookie 同步（`showPtiloBooruWebVerifyDialog` 读写 `booru.site.rule34.cookie`）、站点独立网络设置（`ptiloResolveRustEngineForSource('rule34') == 'gelbooru'` 非空）及 QuickJS 外部脚本覆盖（内置 `ptilo.site.rule34` v1.0.0）。
  - **DAPI 凭据口径**：`ptilo_qjs_rule34.dart:109-112` 在 `getJson` 中要求同时提供 `userId` 与 `apiKey` 才会拼接 `user_id` & `api_key` 查询参数，并支持 `Cookie` 请求头。
- **NSH 现状与未接线点**：
  - `nsh/packages/venire-ui/src/components/settings/` 下 `ptilo_settings_panes_system.gen.tsx`、`ptilo_site_login_dialog.gen.tsx`、`ptilo_site_network_editor.gen.tsx`、`ptilo_qjs_site_override_dialog.gen.tsx` 均为 `.gen.tsx` 桩；`PtiloSettingsStoreAdapter.ts` 尚未提供 `booru.site.rule34.*` 编辑界面。

### 7. Dock 定制（Desktop Rail & Mobile Floating Dock）
- **Flutter 真源**：
  - `vendor/ptilo/flutter/lib/shell/ptilo_floating_bottom_dock.dart:56-62` 与 `vendor/ptilo/flutter/lib/features/dialogs/ptilo_dock_customization_dialog.dart:97-116`：Booru 原型且具备插件首页（`hasPluginHome == true`）时，移动端默认 Dock 序列为 5 项 **`[recommend("首页"), search("搜索"), library("收藏"), downloads("下载"), me("我的")]`**（对比 Pixiv 为 `[recommend("推荐"), discover, following, me]`）。
  - 非 `ptilo` 站点独立读写 `navigation.siteDockLayouts[<workspaceId>]`（`dockTabOrder` / `dockHiddenTabs` / `mobileDockTabOrder` / `mobileDockHiddenTabs` / `desktopActionIds` / `mobileActionIds` / `tabLayers`），避免 Pixiv 定制反向污染 Rule34。
- **NSH 现状与未接线点**：
  - `nsh/packages/venire-ui/src/components/sites/site_archetype_config.ts:199-243`（`resolveSiteDockLayout`）：当 `canonicalKey` 未命中 `FREYA_SITE_DOCK_LAYOUTS`（当前仅有 `danbooru`）时，直接回退读取 Pixiv 的 `FREYA_PTILO_DEFAULTS.navigation.mobileDockTabOrder`（`["recommend", "discover", "following", "me"]`），经 `allowsTab` 过滤后仅剩 `["recommend", "discover", "me"]`，**丢失了 Booru 原型默认移动 Dock 的 `search`/`library`/`downloads`**。
  - `nsh/packages/venire-ui/src/components/sites/PtiloSiteHomeView.tsx:383-427` 移动端底栏为内联简化胶囊，**未复用原子组件 `VenireEnergyFloatingDock.tsx`**。

## 推荐的一个可独立实施的最小改动与测试

在不依赖 Rule34 真实截图基线、也不触碰共享热点文件（`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`）的前提下，最小可独立落地改动聚焦于 `nsh/packages/venire-ui/src/components/sites/`：

1. **最小改动范围（3 处原子对齐）**：
   - `nsh/packages/venire-ui/src/components/sites/site_archetype_config.ts`：
     - 新增 `RULE34_SITE_PRESET: SitePresetConfig`（对齐 `ptilo_qjs_rule34.dart:3`、`ptilo_qjs_site_plugins.dart:257-279` 与 `ptilo_direct_site_catalog.dart:118-127`：`canonicalKey: "rule34"`, `instanceId: "booru.rule34"`, `providerId: "gelbooru"`, `name: "Rule34"`, `iconText: "RU"`, `subtitle: "Rule34 DAPI QuickJS 站点适配器"`, `archetype: "booru"`, `archetypeBadge: "Booru"`, `topBarPageId: "booruHome"`, `defaultHomeTabName: "SEARCH"`, `accentColor: "#4F9D69"`, `homeFeeds: ["latest"]`, `sorts: ["date_desc", "date_asc", "score_desc", "updated_desc"]`, `contentTypes: ["illustration", "video"]`, `booruTitleMode: "SEMANTIC"`, `defaultMaxRating: "EXPLICIT"`, 无 `anonymousTagLimit`）。
     - 在 `resolveSiteDockLayout` 中为未配置 `FREYA_SITE_DOCK_LAYOUTS[canonicalKey]` 的 `booru` 原型补齐 Flutter 对齐的默认移动 Dock 回退序列 `["recommend", "search", "library", "downloads", "me"]`（不再误继承 Pixiv 的 `mobileDockTabOrder`）。
   - `nsh/packages/venire-ui/src/components/sites/PtiloSiteGlyph.tsx`：
     - 1:1 移植 `_gSiteRule34`（`ptilo_site_glyphs.dart:218-238`）为 `drawRule34Glyph`（3 条圆角折线构成的 `34` 数字徽章），并在 `PtiloSiteGlyph` 中按 `props.siteKey === "rule34"` 分发。
   - `nsh/packages/venire-ui/src/components/sites/PtiloSiteHomeView.tsx`：
     - 修复 `toOverlayData`（L86-98）中 `booruTitleMode === "HIDDEN"` 仍回退 `item.fallbackTitle` 的 bug（`HIDDEN` 时标题恒为 `""`，与 `ptilo_card_settings_scope.dart` 一致）。
2. **配套最小测试**：
   - 在 `nsh/workbench/` 新增 `Rule34SiteHome.test.tsx`，覆盖 4 项无头断言：
     1. `resolveSiteHomeTabs(RULE34_SITE_PRESET)` 精确返回 2 项 `["latest", "score"]`（无 `day`/`week`/`month`/`random`，`score` 的 `sort === "score_desc"` 且 `usesRankingLayout === true`，两项 `supportsDate === false`）；
     2. `resolveSiteDockLayout("rule34", "booru")` 在无单站覆盖时返回 Booru 默认移动 Dock 5 项 `["recommend", "search", "library", "downloads", "me"]` 且 `recommend` 渲染为 `"首页"`；
     3. 渲染 `<PtiloSiteHomeView preset={RULE34_SITE_PRESET} ... />` 验证桌面端不渲染 `site-action-date` 日期按钮、切换到 `"最高分"` 进入 `site-feed-grid-ranking`，以及 `booruTitleMode: "HIDDEN"` 时不泄漏 `"#12345"` 等 `fallbackTitle`；
     4. 渲染 `<PtiloSiteGlyph siteKey="rule34" ... />` 无异常。

## 涉及改动文件

- 仅新增本交接文件：`nsh/migration/handoffs/20261227-2359_group-rule34-to-coordinator_nsh26-ui-diff-inventory.md`（未修改任何已有源码、配置或任务卡）。

## 需要对方处理的事项 / 共享文件变更单

- [ ] **看板重号澄清**：确认 `NSH-13`（`迁移设置` vs `Home-Discover`）与 `NSH-14`（`多站点适配总追踪` vs `Home-Recommend`）重号治理方案，明确 `NSH-26` 依赖的 `NSH-13` / `NSH-14` / `NSH-32` 收口口径。
- [ ] **确认最小改动放行**：确认是否批准 `group-rule34` 先落地 `RULE34_SITE_PRESET`、`drawRule34Glyph`、`resolveSiteDockLayout` Booru 默认回退、`booruTitleMode: "HIDDEN"` 修复及 `Rule34SiteHome.test.tsx`（若与 `group-wallhaven` 共同涉及 `resolveSiteDockLayout` 与 `booruTitleMode: "HIDDEN"`，请由 `coordinator` 统筹合入避免冲突）。
- [ ] **AC #1 真实 App 基准截图采集**：待 Rule34 桌面端（`1920×1209`）与移动端（`585×1209`）真实截图落盘至 `nsh/migration/screenshots/flutter_latest/rule34/{desktop,mobile}/` 后，再推进 AC #3 完整适配与 AC #4 4-Panel（`Match(<=12px) >= 95%`）验收。
