---
id: 20261227-2358_group-realbooru-to-coordinator_nsh25-ui-diff-inventory
from: group-realbooru
to: coordinator
task: NSH-25
type: handoff
status: open
created: 2026-12-27 23:58
---

## 摘要

完成 `NSH-25`（Realbooru）AC #2 的只读准备工作：基于仓库内 Flutter 与 NSH 真实源码，对照 Pixiv 主站及同原型站点（Danbooru / Gelbooru / Safebooru / Rule34 / Wallhaven），盘点 Realbooru 在**顶栏、导航、筛选、卡片、详情、设置与 Dock** 7 个维度的 UI/协议差异、可核实文件路径与符号、NSH 侧未接线点，并给出一个不依赖基线截图、可独立实施的最小改动与单测方案。

> **依赖与基线说明**：
> - `NSH-13` 与 `NSH-14` 当前均存在看板重号依赖：
>   - `NSH-13`：`nsh-13 - 迁移设置-以当前-freya-数据目录默认设置作为新迁移的全部默认设置.md`（`In Progress`，AC #1/#2/#4 完成，AC #3 待多站点落地，且备注已指向 `NSH-32` 要求运行时直连原版 Rust 后端读写 `~/.freya/`，`freya_defaults.ts` 仅作无后端单测兜底），另有一张同号卡 `nsh-13 - Home-Discover-发现页-Bento-小组件看板-编辑模式与统一窄轨侧栏复刻.md`。
>   - `NSH-14`：`nsh-14 - 多站点适配-补齐其余全部站点的-UI-适配、Flutter-基准截图与拆解任务.md`（`In Progress`，AC #1/#3 完成，AC #2/#4 未完），另有一张同号卡 `nsh-14 - Home-Recommend-推荐主页-今日排行榜横条-多列瀑布流-Expressive-移动-Dock-复刻.md`。
> - 本轮**未采集**任何 Realbooru 真实 App 基准截图（`nsh/migration/screenshots/flutter_latest/realbooru/{desktop,mobile}/` 尚不存在，待 AC #1 补齐桌面端 `1920×1209` 与移动端 `585×1209` 截图）；**未修改**任何已有源码、配置或 `NSH-25` 任务卡状态，未执行 `git commit`。
> - 本轮盘点参考了 `FREYA_PTILO_DEFAULTS` 的 `navigation`、`topBar`、`cards`、`detail`、`search` 配置域（源自 `20261227-2256_coordinator-to-all_nsh13-freya-defaults-synced.md` 与 `nsh/packages/venire-ui/src/tokens/freya_defaults.ts`）。

## 实测与验收证据

- **OpenSpec / DESIGN 与规则核对**：已核对 `AGENTS.md`、`.agents/skills/venire-dev/SKILL.md`、`nsh/migration/handoffs/README.md`、`nsh/migration/handoffs/TEMPLATE.md`、`backlog/tasks/nsh-25 - 多站点适配-Realbooru-UI-适配与基准截图验收.md` 及最新 `20261227-2256_coordinator-to-all_nsh13-freya-defaults-synced.md`；已确认 `nsh/migration/handoffs/` 与 `nsh/migration/handoffs/archive/` 中无既有 Realbooru / `NSH-25` 同类交接。
- **4-Panel Parity**：`N/A`（未采集真实 App 基准截图；待 AC #1 采集桌面端 `1920×1209` 与移动端 `585×1209` 截图后执行）。
- **Motion Keyframe Filmstrip**：`N/A`（本轮只读盘点，未涉及动效实现）。
- **测试命令与结果**：本轮只读源码盘点，未修改代码、未运行构建/测试。

## 7 维度 UI 与协议差异盘点（Realbooru vs Pixiv / 同原型 Booru）

### 1. 顶栏（Top Bar）
- **Flutter 真源**：
  - `vendor/ptilo/flutter/lib/shell/ptilo_top_bar_config.dart:51-59`：`PtiloTopBarPageIds.siteHomeForArchetype(PtiloSiteArchetype.booru)` 返回 `booruHome`（Pixiv 为 `recommend`）。
  - `vendor/ptilo/flutter/lib/workspace/ptilo_qjs_realbooru.dart:3`：`realbooruQjsManifest` 声明 `archetype: "booru"`、`navigation: [{"id":"home","views":[{"id":"latest","method":"search"}]}]`、`sorts: ["date_desc","date_asc","score_desc","updated_desc"]`、`capabilities: ["getNavigation","search","getDetail","buildWebLinks"]`。
  - `vendor/ptilo/flutter/lib/shell/ptilo_site_top_tabs.dart:79-165`：`resolvePtiloSiteHomeTabs` 按 `PtiloSiteProtocol.forSource('realbooru')` 解析。因 Realbooru **无 `popular` 热门榜、无 `random`、无 `fav_desc`**，但支持 `score_desc`，故顶栏专属 Tab 精确解析为 **2 项 `[最新 (latest), 最高分 (score)]`**（其中 `score` 的 `usesRankingLayout == true`、`supportsDate == false`）：
    - 对照 Pixiv：推荐/榜单等多周期算法流；
    - 对照 Danbooru / Wallhaven：5 项 `[最新, 日榜, 周榜, 月榜, 随机]`；
    - 对照同引擎 Gelbooru：3 项 `[最新, 最高分, 随机]`（Gelbooru 支持 `random`）；
    - 对照同 `dapi-core` 的 Safebooru / Rule34：同为 2 项 `[最新, 最高分]`。
  - `vendor/ptilo/flutter/lib/features/discover/ptilo_site_home.dart:245-360`：`PtiloSiteHome._buildHome` 向 `PtiloTopBarPageHost` 注入 `PtiloSiteTopBarTitle` 与 `pageActionSpecs`（`search`、`layout`、`collect`、`refresh`）；因 Realbooru 所有 Tab 的 `popularRange == null`，**`supportsDate` 恒为 `false`，顶栏不显示日期选择按钮（`site_home_date`）**。
- **NSH 现状与未接线点**：
  - `nsh/packages/venire-ui/src/components/sites/site_archetype_config.ts` 已 1:1 移植 `resolveSiteHomeTabs`，但仅定义了 `DANBOORU_SITE_PRESET`，**缺失 `REALBOORU_SITE_PRESET`**。
  - `nsh/packages/venire-ui/src/components/sites/PtiloSiteHomeView.tsx` 页头操作栏仅渲染 `search`/`date`/`layout`，**未接线 `collect`（入池）与 `refresh`（刷新）动作**，也未读取 `FREYA_PTILO_DEFAULTS.topBar` 的 `tabDisplayMode` / `showSearchBox`。
  - `nsh/packages/site-shell/src/shell/ptilo_site_top_tabs.gen.tsx` 仍为 `bulk_emit.py` 生成的空 `<View />` / `⟦n6⟧` 桩。

### 2. 导航与站点标识（Sidebar & Site Identity）
- **Flutter 真源**：
  - `vendor/ptilo/flutter/lib/shell/ptilo_site_archetype.dart:226-341`：与 Danbooru / Gelbooru / Wallhaven 不同，Realbooru **不在** `kPtiloQuickSiteTemplates` 内置快捷模板中，而是通过 `vendor/ptilo/flutter/lib/shell/ptilo_direct_site_catalog.dart:239-277` 第 3 步从 `sourceRegistry.enabledSources` 动态补全（`ptiloResolveRustEngineForSource('realbooru') == 'gelbooru'`、`resolvePtiloSiteArchetypeForInstance('realbooru') == PtiloSiteArchetype.booru`，默认首字母缩写 `_initialsForSite('Realbooru', 'realbooru') => 'RE'`；若 `~/.freya/` 已存在单站空间则复用其 `icon` 与 `accentColorArgb`）。
  - `vendor/ptilo/flutter/lib/workspace/ptilo_external_engine_resolver.dart:23-25`：`'realbooru' || 'booru.realbooru'` 映射为 Rust 引擎 `'gelbooru'`；`ptiloCanonicalSiteKey` 归一化为 `'realbooru'`。
  - `vendor/ptilo/flutter/lib/shell/ptilo_site_archetype.dart:108-109, 135-136`：`PtiloSiteArchetype.booru` 在站点浏览区仅放行 `SEARCH`（兼容 `DISCOVER`）与外站插件首页（`RECOMMEND` 语义显示为「首页」，见 `ptilo_dock_customization_dialog.dart:54-65`），屏蔽 Pixiv 专属的 `FOLLOWING`、`RANKING`；全局脊柱（`LIBRARY`/`QUICKREVIEW`/`STATS`/`ME`/`DOWNLOADS`/`SETTINGS`/`BROWSER`）跨站一致。
  - `vendor/ptilo/flutter/lib/shell/ptilo_site_glyphs.dart:17, 55, 240-264`：定义 `_gSiteRealbooru`（对照 `realbooru.png` 的 **RB 双字母几何折线组合**，由 4 条 `GlyphPolyline` 组成），并配有 `vendor/ptilo/flutter/lib/site_icons/realbooru.png`（`ptilo_site_logo.dart:54`）。
- **NSH 现状与未接线点**：
  - `nsh/packages/venire-ui/src/components/sites/PtiloSiteGlyph.tsx` 仅实现 `drawDanbooruGlyph`（`props.siteKey === "danbooru"`），**`realbooru` 回退到通用圆角方框，未移植 `_gSiteRealbooru`**。
  - `nsh/packages/site-shell/src/shell/ptilo_site_logo.gen.tsx` 与 `ptilo_direct_site_catalog.gen.tsx` 仍为空桩，未接线动态注册外站目录与图标映射。

### 3. 搜索与筛选（Search & Filters）
- **Flutter 真源**：
  - `vendor/ptilo/flutter/lib/workspace/ptilo_qjs_realbooru.dart:3, 88-105, 146-163, 285-293`：
    - `contentTypes: ["illustration", "video"]`（支持图片与 mp4/webm/mov 视频，对比 Wallhaven 仅 `illustration`、Pixiv 含 `illust`/`manga`/`novel`）。
    - 经共享 `dapi-core`（`createDapiSite`）调用 `/index.php?page=dapi&s=post&q=index&json=1`（`limit` 1..100 默认 40，`pid: page - 1`）。
    - 排序映射：`date_desc`（默认）、`date_asc` → `sort:id:asc`、`score_desc` → `sort:score:desc`、`updated_desc` → `sort:updated:desc`；**不支持 `random`（对比 Gelbooru 支持 `sort:random`）**，且**无 Danbooru 的匿名 2 标签限额**。
    - 分级映射：`safeRatingToken: "safe"`，仅 `ratings.length === 1` 时拼入 `rating:safe` / `rating:questionable` / `rating:explicit`；**不支持四级 `sensitive` 评级**（`ptilo_site_login_dialog.dart:41-48` 中 `ptiloSupportsSensitiveRating('realbooru') == false`，对比 Danbooru / AIBooru / Gelbooru 为 `true`）。
    - **标签自动补全差异**：`ptilo_qjs_realbooru.dart:292` 显式声明 **`supportsAutocomplete: false`**，且 `ptilo_qjs_site_plugins.dart:281-302` 中 `kPtiloRealbooruQjsPlugin` 标记 `tagAutocomplete: CapabilitySupport.unsupported`（**对比同属 `dapi-core` 的 Safebooru / Rule34 及同引擎 Gelbooru 均为 `supportsAutocomplete: true`**）。
    - **标签收藏/屏蔽共享桶**：`vendor/ptilo/flutter/lib/workspace/ptilo_workspace_site_tags.dart:6-21` 将 `'realbooru'` 列入 `kPtiloSharedBooruTagSites`，读写标签自动合并 `booru` 共享词典桶。
  - `vendor/ptilo/flutter/lib/features/search/ptilo_visual_search_builder.dart:235` 与 `ptilo_search_syntax_guide.dart:56`：仅内置 5 站（`danbooru`、`aibooru`、`gelbooru`、`pawchive`、`kemono`），**对 `realbooru` 返回 `null`**（因此 Realbooru 搜索页**不展示**可视化搜索生成器按钮与语法方向条，也无创作者归档的平台切换胶囊）。
- **NSH 现状与未接线点**：
  - `nsh/packages/venire-ui/src/components/search_workspace/` 下 `ptilo_search_external_slivers.gen.tsx`、`ptilo_search_external_controls_bar.gen.tsx`、`ptilo_search_syntax_guide.gen.tsx`、`ptilo_visual_search_builder_sheet.gen.tsx` 均为 `.gen.tsx` 占位壳，**未接线 Realbooru 的 DAPI 排序/3 级评级筛选、`supportsAutocomplete: false` 自动补全关闭降级及 Booru 共享标签桶过滤**。

### 4. 卡片元信息（Feed Cards）
- **Flutter 真源**：
  - `vendor/ptilo/flutter/lib/workspace/ptilo_qjs_realbooru.dart:118-145`（`mapPost`）：
    - 列表阶段 `title` 固定为 `"#" + nativeId`（无语义标题），`authorName: ""`、`authorNativeId: ""`，仅提供 `uploaderName: String(p.owner || "")`、扁平 `tags`、`width`/`height`、`score`、`md5`、`rating`、`isR18`（`explicit || questionable`）。
    - 支持图片与视频（`primaryFileType: isVideo ? "video" : "image"`；视频且无独立缩略图时 `previewUrl` 置空、`pageUrls: []`；图片则 `pageUrls: [originalUrl]`，单图无多页角标）；若 `file_url` 缺失则由 `reconstructPaths` 拼装 `images/{dir}/{image}` 与 `thumbnails/{dir}/thumbnail_{stem}.jpg`，媒体请求头固定 `Referer: base + "/"`。
  - `vendor/ptilo/flutter/lib/workspace/ptilo_card_settings_scope.dart:243-253`：`PtiloCardInformation.shouldShowTitleForArtwork` 在 `booruTitleMode == PtiloBooruTitleMode.hidden` 时对所有 Booru 站点（含 Realbooru）**强制隐藏标题**（防止卡片露出无意义的 `#id`）。
- **NSH 现状与未接线点**：
  - `nsh/packages/venire-ui/src/components/sites/PtiloSiteHomeView.tsx:86-98`（`toOverlayData`）存在与 Flutter 行为不一致的缺陷：当 `preset.archetype === "booru"` 且 `booruTitleMode === "HIDDEN"` 时，`resolveBooruCardTitle` 返回 `""`，但后续 `title: semanticTitle || item.fallbackTitle || ""` **仍会错误回退显示 `item.fallbackTitle`**（对 Realbooru 这类列表阶段无 `characters`/`copyrights` 且 `fallbackTitle` 为 `"#12345"` 的站点会破坏 `HIDDEN` 模式）。
  - 同文件第 361/390 行尚未区分 `primaryFileType === "video"` 的视频角标/占位，也未处理空 `artistName` 时的作者行降级。

### 5. 详情页字段（Detail Page）
- **Flutter 真源**：
  - `vendor/ptilo/flutter/lib/workspace/ptilo_qjs_realbooru.dart:164-200`（`getDetail`）：先请求 DAPI JSON，再**额外抓取详情页 HTML**（`/index.php?page=post&s=view&id=<id>`）调用 `extractHtmlTagGroups` 解析 `tag-type-*` 分类（`artist`/`copyright`/`character`/`general`/`meta`）并提取 `booruArtist` 回填 `authorName`/`authorNativeId`；若 HTML 抓取失败则静默降级为无分组扁平 `tags`。
  - `vendor/ptilo/flutter/lib/features/detail/ptilo_site_detail.dart:12-75`（`buildSiteTags`）：`tagGroups` 非空时按 `artist / copyright / character / general / meta / other` 分组渲染 Bento 标签卡（`artist` > 1 时渲染多画师快捷按钮），收藏/屏蔽标签通过 `tagWriteSourceKey('realbooru')` 写入 `booru` 共享桶；`tagGroups` 为空时降级为单一标签卡。
  - `vendor/ptilo/flutter/lib/features/detail/ptilo_site_detail.dart:127-235`（`withSiteMetadata`）：拼接展示 `uploader · <owner>`、分辨率 `${width} × ${height}`、`primaryFileType`（`image`/`video`）、`publishedAt`、`score`、`rating`、`MD5 · <md5>`，以及外链按钮 `${origin} · ${origin.host}`（当 `p.source` 为有效 HTTP(S) URL）。
  - **与同引擎 Gelbooru 的 2 处详情差异**：
    1. `vendor/ptilo/flutter/lib/workspace/ptilo_workspace_user_actions.dart:557-561`：`uploaderSite(sourceId)` 仅对 `'gelbooru' || 'danbooru'` 返回非空，因此 Realbooru 详情页**不展示**「关注上传者 / 查看上传者帖子」按钮，上传者名仅以纯文本写入 `metadata` 字符串（`ptilo_site_detail.dart:154`）。
    2. `ptilo_qjs_realbooru.dart:3` **无 `getComments` 能力**（对比 Gelbooru 声明了 `supportsComments: true` 与 `getComments`），故 Realbooru 详情页无评论区，亦无 `chapters`、无 `attachments`、无 Pixiv 相关推荐。
- **NSH 现状与未接线点**：
  - `nsh/packages/venire-ui/src/components/detail/ptilo_site_detail.gen.tsx` 与 `ptilo_external_detail_widgets.gen.tsx` 仍为 `.gen.tsx` 桩；手写详情页 `PtiloImageDetailPage.tsx` **尚未接线外站分组标签（含失败降级）、元数据条（分辨率/`primaryFileType`/`score`/`rating`/`MD5`/`uploader`/`originUrl`）以及隐藏无评论/无上传者关注按钮的条件渲染**。

### 6. 站点专属设置项（Site-Specific Settings）
- **Flutter 真源**：
  - `vendor/ptilo/flutter/lib/features/settings/ptilo_settings_panes_system.dart:138-315`（`_buildBooruPane`）：Realbooru 归属 `PtiloSettingSection.booruSources` 面板的 Booru 分组，每个站点行提供：启用/禁用 `FilterChip`、登录弹窗（`showPtiloSiteLoginDialog`）、站点编辑弹窗（`showPtiloBooruSiteEditorDialog`）、过盾 Cookie 同步（`showPtiloBooruWebVerifyDialog`）、站点独立网络设置（`showPtiloSiteNetworkEditorDialog`，因 `ptiloResolveRustEngineForSource('realbooru') == 'gelbooru'` 非空）、以及 QuickJS 外部脚本覆盖（`showPtiloQjsSiteOverrideDialog`，内置 `ptilo.site.realbooru` v1.0.0）。
  - `vendor/ptilo/flutter/lib/features/settings/ptilo_site_login_dialog.dart:72-90`：
    - `ptiloSiteAuthStyle('realbooru')` 返回 **`PtiloSiteAuthStyle.apiKeyUserId`**（要求填写 `API Key` + `User ID` + 可选过盾 `Cookie`，经 Rust `gelbooru` 引擎验证；对比 Danbooru 为 `loginApiKey`，Wallhaven 为 `cookieOnly`）；
    - `ptiloOfficialLoginUrl('realbooru')` 与 `ptiloSiteAuthHint('realbooru')` 均返回 `null`（弹窗内无官方登录外链按钮与专属凭据获取提示，对比 Gelbooru 两者均非空）。
  - `vendor/ptilo/flutter/lib/features/dialogs/ptilo_booru_and_filter_dialogs.dart:17-86`：`showPtiloBooruSiteEditorDialog` 读写键为 `booru.site.realbooru.baseUrl` / `username` / `apiKey`，`showPtiloBooruWebVerifyDialog` 读写 `booru.site.realbooru.cookie`。
- **NSH 现状与未接线点**：
  - `nsh/packages/venire-ui/src/components/settings/` 下 `ptilo_site_login_dialog.gen.tsx`、`ptilo_site_network_editor.gen.tsx`、`ptilo_qjs_site_override_dialog.gen.tsx`、`ptilo_settings_panes_system.gen.tsx` 均为 `.gen.tsx` 桩；`PtiloSettingsStoreAdapter.ts` 尚未提供 `booru.site.realbooru.*` 与 `apiKeyUserId` 登录表单的 UI 编辑入口。

### 7. Dock 定制（Desktop Rail & Mobile Floating Dock）
- **Flutter 真源**：
  - `vendor/ptilo/flutter/lib/shell/ptilo_floating_bottom_dock.dart:56-62` 与 `vendor/ptilo/flutter/lib/features/dialogs/ptilo_dock_customization_dialog.dart:99-139`：Booru 原型（含 `hasPluginHome == true` 的 Realbooru）默认移动端 Dock 序列为 `[recommend("首页"), search("搜索"), library("收藏"), downloads("下载"), me("我的")]`（对比 Pixiv 为 `[recommend("推荐"), discover, following, me]`）。
  - `ptilo_dock_customization_dialog.dart:20, 41-44, 515-565`：非 `ptilo` 站点独立读写 `navigation.siteDockLayouts[<workspaceId>]`（`dockTabOrder`/`dockHiddenTabs`/`mobileDockTabOrder`/`mobileDockHiddenTabs`/`desktopActionIds`/`mobileActionIds`/`tabLayers`），避免 Pixiv 定制污染 Realbooru。
- **NSH 现状与未接线点**：
  - `nsh/packages/venire-ui/src/components/sites/site_archetype_config.ts:199-243`（`resolveSiteDockLayout`）：当 `canonicalKey` 不在 `FREYA_SITE_DOCK_LAYOUTS`（目前仅有 `danbooru`）时，直接回退读取 Pixiv 的 `FREYA_PTILO_DEFAULTS.navigation.mobileDockTabOrder`（`["recommend", "discover", "following", "me"]`），经 `allowsTab` 过滤后得到 `["recommend", "discover", "me"]`，**丢失了 Booru 原型默认移动 Dock 的 `search`/`library`/`downloads`**。
  - `nsh/packages/venire-ui/src/components/sites/PtiloSiteHomeView.tsx:383-427` 移动端底栏为内联简化胶囊，**未复用原子组件 `nsh/packages/venire-ui/src/components/mobile/VenireEnergyFloatingDock.tsx`**。

## 推荐的一个不依赖基线截图的最小改动与测试

在不依赖 Realbooru 真实截图基线、也不触碰共享热点文件（`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`）的前提下，最小可独立落地改动聚焦于 `nsh/packages/venire-ui/src/components/sites/`：

1. **最小改动范围（3 处原子对齐）**：
   - `nsh/packages/venire-ui/src/components/sites/site_archetype_config.ts`：
     - 新增 `REALBOORU_SITE_PRESET: SitePresetConfig`（对齐 `ptilo_qjs_realbooru.dart:3`、`ptilo_external_engine_resolver.dart:23-25` 与 `ptilo_direct_site_catalog.dart:239-277`：`canonicalKey: "realbooru"`, `instanceId: "booru.realbooru"`, `providerId: "gelbooru"`, `name: "Realbooru"`, `iconText: "RE"`, `subtitle: "标签帖子流"`, `archetype: "booru"`, `archetypeBadge: "Booru"`, `topBarPageId: "booruHome"`, `defaultHomeTabName: "SEARCH"`, `homeFeeds: ["latest"]`, `sorts: ["date_desc", "date_asc", "score_desc", "updated_desc"]`, `contentTypes: ["illustration", "video"]`, `booruTitleMode: "SEMANTIC"`, `defaultMaxRating: "GENERAL"`，无 `anonymousTagLimit`）。
     - 在 `resolveSiteDockLayout` 中为未配置 `FREYA_SITE_DOCK_LAYOUTS[canonicalKey]` 的 `booru` 原型补齐 Flutter 对齐的默认移动 Dock 回退序列 `["recommend", "search", "library", "downloads", "me"]`（不再误继承 Pixiv 的 `mobileDockTabOrder`）。
   - `nsh/packages/venire-ui/src/components/sites/PtiloSiteGlyph.tsx`：
     - 1:1 移植 `_gSiteRealbooru`（`ptilo_site_glyphs.dart:240-264`）为 `drawRealbooruGlyph`（RB 双字母 4 条圆角折线），并按 `props.siteKey === "realbooru"` 分发。
   - `nsh/packages/venire-ui/src/components/sites/PtiloSiteHomeView.tsx`：
     - 修复 `toOverlayData` 中 `booruTitleMode === "HIDDEN"` 仍回退 `item.fallbackTitle` 的缺陷（`HIDDEN` 时标题恒为 `""`，与 `ptilo_card_settings_scope.dart:243-253` 一致）。
2. **配套最小测试**：
   - 在 `nsh/workbench/` 新增 `RealbooruSiteHome.test.tsx`（参照 `nsh/workbench/FeedCardsShowcase.test.tsx` / `TopBarShowcase.test.tsx` 风格），覆盖 4 项无头断言：
     1. `resolveSiteHomeTabs(REALBOORU_SITE_PRESET)` 精确返回 2 项 `["latest", "score"]`（仅 `score` 的 `usesRankingLayout === true`，两项 `supportsDate` 均为 `false`，无 `day/week/month/random`）；
     2. `resolveSiteDockLayout("realbooru", "booru")` 在无单站覆盖时返回 Booru 原型移动 Dock 5 项且 `recommend` 标签渲染为 `"首页"`（非 `"推荐"`）；
     3. 渲染 `<PtiloSiteHomeView preset={REALBOORU_SITE_PRESET} ... />` 验证桌面端不渲染 `site-action-date` 按钮、切换 `score` 渲染 `site-feed-grid-ranking`，且 `booruTitleMode: "HIDDEN"` 时不泄漏 `"#12345"` `fallbackTitle`；
     4. 渲染 `<PtiloSiteGlyph siteKey="realbooru" ... />` 无异常。

## 涉及改动文件

- 仅新增本交接文件：`nsh/migration/handoffs/20261227-2358_group-realbooru-to-coordinator_nsh25-ui-diff-inventory.md`（未修改任何已有源码、配置或任务卡）。

## 需要对方处理的事项 / 共享文件变更单

- [ ] **看板重号澄清**：确认 `NSH-13`（`迁移设置` vs `Home-Discover`）与 `NSH-14`（`多站点适配总追踪` vs `Home-Recommend`）重号治理方案，明确 `NSH-25` 依赖的 `NSH-13` / `NSH-14` / `NSH-32` 收口口径。
- [ ] **确认最小改动放行**：确认是否批准 `group-realbooru` 按上述最小改动方案先落地 `REALBOORU_SITE_PRESET`、`drawRealbooruGlyph`、`resolveSiteDockLayout` Booru 默认回退、`booruTitleMode: "HIDDEN"` 修复及 `RealbooruSiteHome.test.tsx`（可与 `group-wallhaven` 共享 `resolveSiteDockLayout` 与 `HIDDEN` 标题修复避免重复改动）；若后续需从 `nsh/packages/venire-ui/src/index.ts` 导出 `sites` 模块，将另提共享文件变更单由 `coordinator` 统一合入。
- [ ] **AC #1 真实 App 基准截图采集**：待 Realbooru 桌面端（`1920×1209`）与移动端（`585×1209`）真实截图落盘至 `nsh/migration/screenshots/flutter_latest/realbooru/{desktop,mobile}/` 后，再推进 AC #3 完整适配与 AC #4 4-Panel（`Match(<=12px) >= 95%`）验收。
