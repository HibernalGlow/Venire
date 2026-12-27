---
id: 20261228-0005_group-anime-pictures-to-coordinator_nsh27-ui-diff-inventory
from: group-anime-pictures
to: coordinator
task: NSH-27
type: handoff
status: open
created: 2026-12-28 00:05
---

## 摘要

完成 `NSH-27`（Anime-Pictures）AC #2 的只读准备工作：基于仓库内 Flutter、Rust 与 NSH 真实源码，对照 Pixiv 主站及同原型 Booru 站点（Danbooru / Wallhaven / Gelbooru），盘点 Anime-Pictures 在**顶栏、导航、筛选、卡片、详情、设置与 Dock** 7 个维度的 UI/协议差异、可核实文件路径与符号、NSH 侧未接线点，并提出一个不依赖基线截图、可独立实施的最小改动与单测方案。

> **依赖与基线说明**：
> - `NSH-13` 与 `NSH-14` 当前均存在看板重号（`NSH-13`：`nsh-13 - 迁移设置-以当前-freya-数据目录默认设置作为新迁移的全部默认设置.md` `In Progress` 仅 AC #1/#2/#4 完成，另有一张 `nsh-13 - Home-Discover-...md` 同号卡；`NSH-14`：`nsh-14 - 多站点适配-补齐其余全部站点的-UI-适配、Flutter-基准截图与拆解任务.md` `In Progress` 仅 AC #1/#3 完成，另有一张 `nsh-14 - Home-Recommend-...md` 同号卡），且 `NSH-13` 备注指向 `NSH-32`（运行时应直连原版 Rust 后端共享读写 `~/.freya/`，`freya_defaults.ts` 仅作无后端单测兜底）。
> - 本轮**未采集**任何 Anime-Pictures 真实 App 基准截图（`nsh/migration/screenshots/flutter_latest/anime_pictures/{desktop,mobile}/` 目录尚未创建，待 AC #1 补齐桌面端 `1920×1209` 与移动端 `585×1209` 截图），**未认领/未修改** `NSH-27` 卡片与任何已有源码文件，仅做前置差异盘点。
> - 本轮盘点参考了 `FREYA_PTILO_DEFAULTS` 的 `navigation`、`topBar`、`cards`、`detail`、`search` 配置域（源自 `20261227-2256_coordinator-to-all_nsh13-freya-defaults-synced.md` 与 `nsh/packages/venire-ui/src/tokens/freya_defaults.ts`）。

## 实测与验收证据

- **OpenSpec / DESIGN 与规则核对**：已只读核对 `AGENTS.md`、`.agents/skills/venire-dev/SKILL.md`、`nsh/migration/handoffs/README.md`、`nsh/migration/handoffs/TEMPLATE.md`、`backlog/tasks/nsh-27 - 多站点适配-Anime-Pictures-UI-适配与基准截图验收.md`（`ordinal: 27000`）及最新 `20261227-2256_coordinator-to-all_nsh13-freya-defaults-synced.md`；确认 `nsh/migration/handoffs/` 与 `archive/` 中无任何既有 Anime-Pictures / `NSH-27` 同类交接。
- **4-Panel Parity**：`N/A`（未采集真实 App 基准截图；待 AC #1 采集桌面端 `1920×1209` 与移动端 `585×1209` 截图后执行）。
- **Motion Keyframe Filmstrip**：`N/A`（本轮只读盘点，未涉及动效实现）。
- **测试命令与结果**：本轮只读分析，未修改代码、未运行构建/测试。

## 7 维度 UI 与协议差异盘点（Anime-Pictures vs Pixiv / 同原型 Booru）

### 1. 顶栏（Top Bar）
- **Flutter 真源**：
  - `vendor/ptilo/flutter/lib/features/discover/ptilo_site_home.dart:244-331`：`PtiloSiteHome._buildHome` 通过 `PtiloTopBarPageIds.siteHomeForArchetype(PtiloSiteArchetype.booru)` 映射页 ID 为 `booruHome`（Pixiv 为 `recommend`），并向 `PtiloTopBarPageHost` 注入 `PtiloSiteTopBarTitle` 与 `pageActionSpecs`。
  - `vendor/ptilo/flutter/lib/workspace/ptilo_qjs_anime_pictures.dart:3`（`animePicturesQjsManifest`）：声明 `navigation: [{"id":"home","views":[{"id":"latest","method":"search"}]}]`（**无热门榜 `day`/`week`/`month`**）、`sorts: ["date_desc","date_asc","score_desc"]`（**无 `random`、无 `fav_desc`**）。
  - `vendor/ptilo/flutter/lib/shell/ptilo_site_top_tabs.dart:73-170`（`resolvePtiloSiteHomeTabs`）：注释明确将 Anime-Pictures 归为「无热门榜但支持排序」站点；解析出的顶栏专属 Tab 精确为 **2 项 `[最新, 最高分]`**（对比 Pixiv 为推荐/发现/动态/榜单；Danbooru 与 Wallhaven 为 5 项 `[最新, 日榜, 周榜, 月榜, 随机]`；Gelbooru 为 3 项 `[最新, 最高分, 随机]`）。
  - 2 个 Tab 中 `latest`（`usesRankingLayout: false`）与 `score`（`sort: 'score_desc'`, `usesRankingLayout: true`）均无 `popularRange`，即 **`supportsDate == false`**，因此 `pageActionSpecs` **不显示 `date` 日期按钮**，仅保留 `search`、`layout`、`collect`、`refresh`。
- **NSH 现状与未接线点**：
  - `nsh/packages/venire-ui/src/components/sites/site_archetype_config.ts` 已 1:1 移植 `resolveSiteHomeTabs`，但仅内置 `DANBOORU_SITE_PRESET`，**缺失 `ANIME_PICTURES_SITE_PRESET`**。
  - `nsh/packages/venire-ui/src/components/sites/PtiloSiteHomeView.tsx` 已实现 `site-top-bar` 与 `site-home-tabs`（可按 `supportsDate` 自动隐藏 `date` 按钮），但页头操作栏仅渲染 `search`/`date`/`layout`，**未接线 `collect`（入池）与 `refresh`（刷新）动作**，也未读取 `FREYA_PTILO_DEFAULTS.topBar` 的 `tabDisplayMode` / `showSearchBox`。
  - `nsh/packages/site-shell/src/shell/ptilo_site_top_tabs.gen.tsx` 仍为生成桩。

### 2. 导航与站点标识（Sidebar & Site Identity）
- **Flutter & Rust 真源**：
  - `vendor/ptilo/flutter/lib/shell/ptilo_site_archetype.dart`：`resolvePtiloSiteArchetypeForInstance('booru.anime_pictures')` 返回 `PtiloSiteArchetype.booru`（L137-163）。**关键差异**：`anime_pictures` **不在 `kPtiloQuickSiteTemplates`（L243-345）的 11 个单站快捷模板内**（对比 Danbooru / Wallhaven 均在快捷模板中），而是由 `buildPtiloDirectSiteCatalog` 第 3 步（`vendor/ptilo/flutter/lib/shell/ptilo_direct_site_catalog.dart:236-267`）从 `sourceRegistry.enabledSources` 动态补全，经 `ptiloResolveRustEngineForSource('booru.anime_pictures') == 'anime_pictures'` 与 `ptiloCanonicalSiteKey` 归一化为 `'anime_pictures'`（`vendor/ptilo/flutter/lib/workspace/ptilo_external_engine_resolver.dart:29-31, 69-82`）；同时在 Rust 预设中登记为 `booru_preset_sites()` 第 8 项及默认 `booruflow` 多源空间图源（`vendor/ptilo/rust/crates/ptilo-engine/src/workspace_and_query.rs:359, 599`）。
  - `PtiloSiteArchetype.booru.allowsTabName`（L108-109）与 `isSiteBrowseTab`（L135-136）：站点浏览区仅放行 `SEARCH`（兼容 `DISCOVER`）与外站插件首页（`RECOMMEND` 语义改名为「首页」），屏蔽 Pixiv 专属的 `FOLLOWING`、`RANKING`；全局脊柱（`LIBRARY`/`QUICKREVIEW`/`STATS`/`ME`/`DOWNLOADS`/`SETTINGS`/`BROWSER`）保持跨站一致。
  - `vendor/ptilo/flutter/lib/shell/ptilo_site_glyphs.dart:20, 58, 309-325`：内置规范键 `'anime_pictures'` 与专属 24×24 矢量图标 `_gSiteAnimePictures`（9 顶点闭合猫耳妹妹外轮廓 + 一对弯弯笑眼 `GlyphArc(9.0, 13.6, 1.6, math.pi * 1.1, math.pi * 0.8)` 与 `GlyphArc(15.0, 13.6, 1.6, ...)`），原图标资源位于 `vendor/ptilo/flutter/lib/site_icons/anime_pictures.png`（`vendor/ptilo/flutter/lib/shell/ptilo_site_logo.dart:42`）。
- **NSH 现状与未接线点**：
  - `nsh/packages/venire-ui/src/components/sites/PtiloSiteGlyph.tsx` 仅实现 `drawDanbooruGlyph`（`props.siteKey === "danbooru"`），**`anime_pictures` 回退到空白圆角框，未移植 `_gSiteAnimePictures`**。
  - `nsh/packages/site-shell/src/shell/ptilo_site_logo.gen.tsx` 与 `ptilo_direct_site_catalog.gen.tsx` 仍为 `.gen.tsx` 桩，未接线动态注册站点目录与 Glyph/PNG 切换。

### 3. 搜索与筛选（Search & Filters）
- **Flutter & Rust 真源**：
  - `vendor/ptilo/flutter/lib/workspace/ptilo_qjs_anime_pictures.dart:3, 37-49, 117-138`、`vendor/ptilo/flutter/lib/workspace/ptilo_qjs_site_plugins.dart:354-374`、`vendor/ptilo/rust/crates/ptilo-engine/src/external_sites/booruflow_adapters.rs:402-411, 554-631`：
    - **0-based 分页与查询参数**：调用 `/api/v3/posts` 传入 `page: page - 1`、`lang: "en"`、`ldate: 0`、`search_tag: q` 与 `order_by`（`date_asc/oldest -> date_r`、`score_desc/popular_desc -> rating`、`views -> views`；Rust `anime_pictures_order_by` 另支持 `file_size -> size`、`tag_count -> tag_num`）。
    - **能力边界**：`kPtiloAnimePicturesQjsPlugin` 声明 `tagAutocomplete: CapabilitySupport.unsupported`（无标签自动补全）、`supportsPopular: false`，但原生支持 `md5Deduplication: CapabilitySupport.native`；**无 Danbooru 匿名 2 标签限额**，也无 Wallhaven 的 `X-API-Key` `purity` 门控。
    - **媒体类型筛选差异**：`vendor/ptilo/rust/crates/ptilo-engine/src/source_and_search.rs:249-256`（`translate_media_filter`）对 `anime_pictures` 在筛选 `video` 时返回 `supportedBySite: false` 并提示「仅收录图片与动图，不支持视频筛选」（对比 Wallhaven 同时屏蔽动图与视频、Danbooru 原生支持 `filetype:mp4,webm`）。
  - `vendor/ptilo/flutter/lib/features/search/ptilo_visual_search_builder.dart:226-346` 与 `vendor/ptilo/flutter/lib/features/search/ptilo_search_syntax_guide.dart:56-254`：仅内置 5 站（`danbooru`、`aibooru`、`gelbooru`、`pawchive`、`kemono`），**对 `anime_pictures` 返回 `null`**（因此搜索页**不展示**可视化搜索生成器按钮与语法方向条）。
- **NSH 现状与未接线点**：
  - `nsh/packages/venire-ui/src/components/search_workspace/` 下 `ptilo_search_external_slivers.gen.tsx`、`ptilo_search_external_controls_bar.gen.tsx`、`ptilo_search_syntax_guide.gen.tsx`、`ptilo_visual_search_builder_sheet.gen.tsx` 均为 `.gen.tsx` 桩，**未接线 Anime-Pictures 外部搜索结果流、0-based `search_tag` 查询及视频筛选不支持提示**。

### 4. 卡片元信息（Feed Cards）
- **Flutter & Rust 真源**：
  - `vendor/ptilo/flutter/lib/workspace/ptilo_qjs_anime_pictures.dart:78-115`（`mapPost`）& `vendor/ptilo/rust/crates/ptilo-engine/src/external_sites/booruflow_adapters.rs:443-551`（`parse_anime_pictures_post`）：
    - **AVIF 预览 + Referer 鉴权**：基于 32 位 `md5` 构造 `https://opreviews.anime-pictures.net/<md5[0..3]>/<md5>_cp.avif`（卡片缩略图）与 `_bp.avif`（样图），并附带 `mediaHeaders: { Referer: "https://anime-pictures.net/" }`；原图走 `/pictures/download_image/<encoded segments>`。
    - **无分组标签、无画师字段**：`authorName: ""`、`authorNativeId: ""`，仅提供 `uploaderName`（`p.user?.name || p.user_name`）；**无 `tagGroups`**，仅有扁平 `tags: string[]`；`title` 兜底为前 3 个 tag 拼接或 `"Anime-Pictures #<nativeId>"`。
    - **4 级 `erotics` 评级**：`0 -> general`、`1 -> sensitive`、`2 -> questionable`、`>=3 -> explicit`，`isR18` 为 `rating === "explicit" || rating === "questionable"`；单图为主（`pageUrls` 长度 1，无多页角标）；默认画幅偏二次元竖图（Rust 缺省 `900×1200`，对比 Wallhaven 缺省 `1920×1080` 横屏壁纸）。
  - Booru 标题隐藏模式：当 `booruTitleMode == HIDDEN` 时应对所有 Booru 站点强制隐藏标题（与 `PtiloCardInformation.shouldShowTitleForArtwork` 一致）。
- **NSH 现状与未接线点**：
  - `nsh/packages/venire-ui/src/components/sites/PtiloSiteHomeView.tsx:86-98` 存在与 Flutter 不一致的缺陷：当 `preset.archetype === "booru"` 且 `booruTitleMode === "HIDDEN"` 时，`resolveBooruCardTitle` 返回 `""`，但后续 `title: semanticTitle || item.fallbackTitle || ""` **仍会错误回退显示 `item.fallbackTitle`**（对 Anime-Pictures 这类无 `characters`/`copyrights` 但有前 3 tag 拼接 `fallbackTitle` 的站点会破坏 `HIDDEN` 模式）。
  - 卡片渲染尚未接线 `mediaHeaders`（`Referer`）透传与 `artistName` 为空时的隐藏/降级逻辑。

### 5. 详情页字段（Detail Page）
- **Flutter 真源**：
  - `vendor/ptilo/flutter/lib/features/detail/ptilo_site_detail.dart`：
    - `buildSiteTags`（L14-76）：因 Anime-Pictures `work.tagGroups` 为空，回退渲染**单一扁平标签卡片**（不按 `artist/copyright/character/general/meta` 分组，对比 Danbooru 分组展示）。
    - `withSiteMetadata`（L131-235）：拼接展示 `uploader · <name>`、分辨率 `${width} × ${height}`、`primaryFileType`（`image`）、`publishedAt`（`pubtime`）、`score · <score>`、`rating · <general/sensitive/questionable/explicit>` 以及 **`MD5 · <md5>`**；因 `mapPost` 中 `originUrl: ""` 且不返回 `fileSize`，**不渲染**外链来源按钮与文件体积（对比 Wallhaven 无 `md5` 但有 `fileSize` 与 `originUrl`）。
    - `vendor/ptilo/flutter/lib/workspace/ptilo_workspace_user_actions.dart:557-561`：`uploaderSite(sourceId)` 仅对 `'gelbooru' || 'danbooru'` 返回非空，因此 Anime-Pictures 详情页**不展示**「关注上传者 / 查看上传者帖子」按钮，上传者名仅以纯文本写入 `metadata` 字符串（`ptilo_site_detail.dart:154`）。
    - 无 `chapters`（Breeze 漫画章节）、无 `attachments`（归档附件）、无 Pixiv 评论/相关推荐。
- **NSH 现状与未接线点**：
  - `nsh/packages/venire-ui/src/components/detail/ptilo_site_detail.gen.tsx` 与 `ptilo_external_detail_widgets.gen.tsx` 仍为 `.gen.tsx` 桩；手写详情页 `PtiloImageDetailPage.tsx` **尚未接线外站元数据条（含 `MD5` / 分辨率 / `uploader` / `rating`）与无分组标签降级路径**。

### 6. 站点专属设置项（Site-Specific Settings）
- **Flutter & Rust 真源**：
  - `vendor/ptilo/rust/crates/ptilo-engine/src/workspace_and_query.rs:359`：预置条目为 `{ id: "booru.anime_pictures", displayName: "Anime-Pictures", engineType: "ANIME_PICTURES", baseUrl: "https://anime-pictures.net", minRequestIntervalMs: 400, maxRating: "GENERAL" }`。
  - `vendor/ptilo/rust/crates/ptilo-engine/src/booru_download_and_diag.rs:164, 553`：连接诊断探针请求 `{base}/api/v3/posts?page=0&posts_per_page=1&lang=en`。
  - 归属 `PtiloSettingSection.booruSources` 面板：支持启用开关、站点编辑器（`baseUrl` 镜像覆盖）、过盾 Cookie 同步（`ptilo_qjs_anime_pictures.dart:64` 仅消费 `a.cookie`，**无 `X-API-Key` 依赖**，对比 Wallhaven 需 `X-API-Key` 解锁 `nsfw`）、站点独立网络设置（因 `ptiloResolveRustEngineForSource('booru.anime_pictures') == 'anime_pictures'` 非空）、以及 QuickJS 脚本覆盖（内置 `ptilo.site.anime_pictures` v1.0.0）。
- **NSH 现状与未接线点**：
  - `nsh/packages/venire-ui/src/components/settings/` 下 `ptilo_site_login_dialog.gen.tsx`、`ptilo_site_network_editor.gen.tsx`、`ptilo_qjs_site_override_dialog.gen.tsx`、`ptilo_settings_panes_system.gen.tsx` 均为 `.gen.tsx` 桩；`PtiloSettingsStoreAdapter.ts` 尚未提供 `booru.anime_pictures` 站点级设置的 UI 编辑入口。

### 7. Dock 定制（Desktop Rail & Mobile Floating Dock）
- **Flutter 真源**：
  - `vendor/ptilo/flutter/lib/shell/ptilo_floating_bottom_dock.dart:56-62`：Booru 原型默认移动端 Dock 序列为 `[recommend("首页"), search("搜索"), library("收藏"), downloads("下载"), me("我的")]`（对比 Pixiv 为 `[recommend("推荐"), discover, following, me]`）。
  - 非 `ptilo` 站点独立读写 `navigation.siteDockLayouts[<workspaceId>]`，避免 Pixiv 定制污染 Anime-Pictures。
- **NSH 现状与未接线点**：
  - `nsh/packages/venire-ui/src/components/sites/site_archetype_config.ts:199-243`（`resolveSiteDockLayout`）：当 `canonicalKey`（`"anime_pictures"`）不在 `FREYA_SITE_DOCK_LAYOUTS`（目前仅有 `danbooru`）时，直接回退读取 Pixiv 的 `FREYA_PTILO_DEFAULTS.navigation.mobileDockTabOrder`（`["recommend", "discover", "following", "me"]`），经 `allowsTab` 过滤后得到 `["recommend", "discover", "me"]`，**丢失了 Booru 原型默认移动 Dock 的 `search`/`library`/`downloads`**。
  - `nsh/packages/venire-ui/src/components/sites/PtiloSiteHomeView.tsx:383-427` 移动端底栏为内联简化胶囊，**未复用原子组件 `nsh/packages/venire-ui/src/components/mobile/VenireEnergyFloatingDock.tsx`**。

## 推荐的一个不依赖基线截图的最小改动与测试

在不依赖 Anime-Pictures 真实截图基线、也不触碰共享热点文件（`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`）的前提下，最小可独立落地改动聚焦于 `nsh/packages/venire-ui/src/components/sites/`：

1. **最小改动范围（3 处原子对齐）**：
   - `nsh/packages/venire-ui/src/components/sites/site_archetype_config.ts`：
     - 新增 `ANIME_PICTURES_SITE_PRESET: SitePresetConfig`（对齐 `ptilo_qjs_anime_pictures.dart:3`、`ptilo_qjs_site_plugins.dart:354-374`、`workspace_and_query.rs:359`：`canonicalKey: "anime_pictures"`, `instanceId: "booru.anime_pictures"`, `providerId: "anime_pictures"`, `name: "Anime-Pictures"`, `iconText: "AP"`, `subtitle: "Anime-Pictures API v3"`, `archetype: "booru"`, `archetypeBadge: "Booru"`, `topBarPageId: "booruHome"`, `defaultHomeTabName: "SEARCH"`, `homeFeeds: ["latest"]`, `sorts: ["date_desc", "date_asc", "score_desc"]`, `contentTypes: ["illustration"]`, `booruTitleMode: "SEMANTIC"`, `defaultMaxRating: "GENERAL"`, 无 `anonymousTagLimit`）。
     - 在 `resolveSiteDockLayout` 中为未配置 `FREYA_SITE_DOCK_LAYOUTS[canonicalKey]` 的 `booru` 原型补齐 Flutter 对齐的默认移动 Dock 回退序列 `["recommend", "search", "library", "downloads", "me"]`（不再误继承 Pixiv 的 `mobileDockTabOrder`）。
   - `nsh/packages/venire-ui/src/components/sites/PtiloSiteGlyph.tsx`：
     - 1:1 移植 `_gSiteAnimePictures`（`ptilo_site_glyphs.dart:309-325`）为 `drawAnimePicturesGlyph`（9 顶点闭合猫耳轮廓 + 一对弯弯笑眼弧线），并按 `props.siteKey === "anime_pictures" || props.siteKey === "anime-pictures"` 分发。
   - `nsh/packages/venire-ui/src/components/sites/PtiloSiteHomeView.tsx`：
     - 修复 `toOverlayData` 中 `booruTitleMode === "HIDDEN"` 仍回退 `item.fallbackTitle` 的 bug（`HIDDEN` 时标题恒为 `""`）。
2. **配套最小测试**：
   - 在 `nsh/workbench/` 新增 `AnimePicturesSiteHome.test.tsx`，覆盖 4 项无头断言：
     1. `resolveSiteHomeTabs(ANIME_PICTURES_SITE_PRESET)` 精确返回 2 项 `["latest", "score"]`（`latest` 的 `usesRankingLayout === false`、`score` 的 `usesRankingLayout === true`，且两项 `supportsDate === false`）；
     2. `resolveSiteDockLayout("anime_pictures", "booru")` 在无单站覆盖时返回 Booru 原型移动 Dock 5 项且 `recommend` 标签渲染为 `"首页"`（非 `"推荐"`）；
     3. 渲染 `<PtiloSiteHomeView preset={ANIME_PICTURES_SITE_PRESET} ... />` 验证顶栏仅渲染 2 个 Tab、不渲染 `site-action-date` 日期按钮、以及 `booruTitleMode: "HIDDEN"` 时不泄漏 `fallbackTitle`；
     4. 渲染 `<PtiloSiteGlyph siteKey="anime_pictures" ... />` 无异常。

## 涉及改动文件

- 仅新增本交接文件：`nsh/migration/handoffs/20261228-0005_group-anime-pictures-to-coordinator_nsh27-ui-diff-inventory.md`（未修改任何已有源码、配置或任务卡，未提交）。

## 需要对方处理的事项 / 共享文件变更单

- [ ] **看板重号澄清**：确认 `NSH-13`（`迁移设置` vs `Home-Discover`）与 `NSH-14`（`多站点适配总追踪` vs `Home-Recommend`）重号治理方案，明确 `NSH-27` 依赖的 `NSH-13` / `NSH-14` / `NSH-32` 收口口径。
- [ ] **确认最小改动放行**：确认是否批准 `group-anime-pictures` 按上述最小改动方案落地 `ANIME_PICTURES_SITE_PRESET`、`drawAnimePicturesGlyph`、`resolveSiteDockLayout` Booru 默认回退、`booruTitleMode: "HIDDEN"` 修复及 `AnimePicturesSiteHome.test.tsx`（若与 `group-wallhaven` 共享的 `resolveSiteDockLayout` / `HIDDEN` 修复并行推进，请由 `coordinator` 协调合并顺序）。
- [ ] **AC #1 真实 App 基准截图采集**：待 Anime-Pictures 桌面端（`1920×1209`）与移动端（`585×1209`）真实截图落盘至 `nsh/migration/screenshots/flutter_latest/anime_pictures/{desktop,mobile}/` 后，再推进 AC #3 完整适配与 AC #4 4-Panel（`Match(<=12px) >= 95%`）验收。
