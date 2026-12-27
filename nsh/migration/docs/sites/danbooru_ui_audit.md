# Danbooru UI 差异盘点与适配规范（`NSH-18`）

> 依据：`vendor/ptilo/flutter/lib/shell/ptilo_site_archetype.dart`、`ptilo_direct_site_catalog.dart`、`ptilo_site_top_tabs.dart`、`ptilo_top_bar_config.dart`、`ptilo_floating_bottom_dock.dart`、`ptilo_site_glyphs.dart`、`vendor/ptilo/flutter/lib/features/discover/ptilo_site_home.dart`、`vendor/ptilo/flutter/lib/workspace/ptilo_qjs_danbooru.dart`、`ptilo_card_settings_scope.dart`、`nsh/packages/venire-ui/src/tokens/freya_defaults.ts`（`NSH-13`）及 `~/.freya/projects/ptilo/database/ptilo_rust.db`（`navigation.siteDockLayouts`、`__workspace_session__:danbooru`、`ptiloExtensions.booru`）。

## 1. 站点基础元数据
| 字段 | 值 |
| :--- | :--- |
| 规范站点键 (`canonicalKey`) | `danbooru` |
| 实例 / 引擎 ID | `instanceId: "booru.danbooru"`, `providerId: "danbooru_v2"`, `pluginId: "ptilo.site.danbooru"` |
| 原型 (`PtiloSiteArchetype`) | `booru`（`booru`，徽标 `Booru`） |
| 展示名称 / 简写 | `Danbooru` / `DB` |
| 主题强调色 | `#2B6CB0`（`0xFF2B6CB0`） |
| 站点图标 | `vendor/ptilo/flutter/lib/site_icons/danbooru.svg` / `ptilo_site_glyphs.dart` `_gSiteDanbooru`（三层叠放圆角卡片轮廓） |
| 副标题 | `高精度标签 · 图集池` |
| 内容类型 | `illustration`, `video`（`mp4 / webm / mov`） |
| 插件能力 (`capabilities`) | `getNavigation`, `search`, `popular`, `getDetail`, `autocomplete`, `buildWebLinks` |
| 协议排序 (`sorts`) | `date_desc`, `date_asc`, `score_desc`, `updated_desc`, `fav_desc`, `random` |

## 2. 相对 Pixiv 主站及同原型站点的 UI / 导航差异

### 2.1 侧栏与底栏导航（含 `~/.freya/` 实测独立配置）
1. **原型默认首页 Tab**：Pixiv 为 `RECOMMEND`；Danbooru（`booru` 原型）协议默认为 **`SEARCH`**（`__workspace_session__:danbooru` 实测 `activeTab: "search"`, `activeSearchSourceId: "danbooru"`, `activeExternalFeedMode: 0`）。
2. **原型允许的站点浏览区 Tab（`allowsTabName`）**：
   - **保留**：`SEARCH`（语义文案 `搜索`）；兼容旧版时可选 `DISCOVER`。
   - **隐藏**：`RECOMMEND`、`RANKING`、`FOLLOWING`（Pixiv 专属算法流与关注动态）。
   - **全局脊柱区照常放行**：`LIBRARY`、`QUICKREVIEW`、`STATS`、`ME`、`DOWNLOADS`、`SETTINGS`、`BROWSER`。
   - 注：在 `PtiloFloatingBottomDock` 中，`booru` 原型若保留 `recommend` 槽位作为站点首页入口，其标签重写为 `siteStrings(context).home`（`首页`），默认候选序列为 `[recommend, search, library, downloads, me]`。
3. **`~/.freya/` 实测独立 Dock 覆盖（`navigation.siteDockLayouts.danbooru`）**：
   - 桌面端 `dockTabOrder`: `["recommend", "search", "me", "settings"]`
   - 桌面端 `dockHiddenTabs`: `["library", "quickReview", "stats", "downloads"]`
   - 移动端 `mobileDockTabOrder`: `["recommend", "me"]`
   - 移动端 `mobileDockHiddenTabs`: `["search", "library", "quickReview", "stats", "downloads", "settings"]`
   - `desktopActionIds: []`、`mobileActionIds: []`、`tabLayers: {}`

### 2.2 顶栏与站点首页（`PtiloSiteHome` + `PtiloTopBarPageIds.booruHome`）
1. **顶栏上下文 ID**：归属 `booruHome`（所有 Booru 原型站点共享同一顶栏覆盖配置），标题为 `PtiloSiteTopBarTitle(pageId: "booruHome", title: "Danbooru")`，桌面端包裹在 `PtiloWorkspaceTitleAnchor` 中，移动端开启 `showBrandBar`。
2. **专属顶部 Tab（`resolvePtiloSiteHomeTabs`，上限 5 个）**：
   依据 `danbooruQjsManifest`（`home: [latest, day, week, month]` + `sorts` 含 `random`），固定生成 5 个分段 Tab：
   - `latest`（最新，`schedule_rounded`，走 `search` + 常规瀑布流布局）
   - `day`（日榜，`today_rounded`，走 `popular(scale=day)` + 榜单卡片布局 + 支持日期选择）
   - `week`（周榜，`date_range_rounded`，走 `popular(scale=week)` + 榜单卡片布局 + 支持日期选择）
   - `month`（月榜，`calendar_month_rounded`，走 `popular(scale=month)` + 榜单卡片布局 + 支持日期选择）
   - `random`（随机，`shuffle_rounded`，走 `search(sort=random)` + 常规瀑布流布局）
3. **页面操作按钮（`pageActionSpecs`）**：
   - `search`（搜索入口）
   - `date`（仅在 `day/week/month` 且 `supportsDate == true` 时显示；选定日期后在顶栏下方展示可删除的 `InputChip`）
   - `layout`（切换 `masonry` / `stream`，紧凑端默认收进 `overflow`）
   - `collect`（批量收入图池，紧凑端默认收进 `overflow`）
   - `refresh`（刷新当前流，紧凑端默认收进 `overflow`）

### 2.3 卡片元信息、标签与详情页字段差异
1. **语义标题策略（`PtiloBooruTitleMode`）**：
   - 默认 `SEMANTIC`：由 `booruSemanticTitle(character, copyright)` 拼接（最多 2 角色 + ` · ` + 首个原作名）；无语义标题时自动隐藏标题行。
   - 若设置为 `HIDDEN`：Booru 原型卡片始终隐藏标题行。
2. **5 类结构化标签分组（`tagGroups`）**：`artist`、`copyright`、`character`、`general`、`meta`（共享 Danbooru/Booru 英文下划线标签词典）。
3. **分级与预览图**：分级映射 `g -> general`、`s -> sensitive`、`q -> questionable`、`e -> explicit`（`isR18 = rating === "explicit"`）；列表默认优先 `720x720` / `360x360` WebP `previewUrl`，携带站点 `Referer`。
4. **Danbooru 专属交互/提示**：
   - 匿名查询最多 2 个非免费元标签（超出返回 `errorCode: "tag_limit"`，提示减少标签或改用最新排序）；
   - 标签长按/详情菜单提供「查询 Danbooru Wiki」「写入 Danbooru 保存搜索（需配置账号与 API Key）」。

### 2.4 站点专属网络配置（`~/.freya/` 非敏感字段）
来源于 `ptiloExtensions.booru.sites` 中 `id: "booru.danbooru"`（已严格脱敏，零凭据/零 Cookie）：
- `engineType`: `"DANBOORU_V2"`
- `maxRating`: `"SENSITIVE"`
- `minRequestIntervalMs`: `250`
- `connectTimeoutSeconds`: `15`、`readTimeoutSeconds`: `20`
- `proxy.mode`: `"FOLLOW_GLOBAL"`

## 3. 复用 `@venire/ui` 与默认设置要求（`NSH-13`）
- 外观：`FREYA_PTILO_DEFAULTS.appearance`（`calm_m3e` Dark、`CLOVER_4_LEAF`、`transparentTitleBar: true`、`shapeMorphEnabled: true`）
- 导航：`FREYA_PTILO_DEFAULTS.navigation` 叠加 `siteDockLayouts.danbooru` 覆盖与 `booru` 原型门控
- 顶栏：`FREYA_PTILO_DEFAULTS.topBar`（`mergeHeaderRows: true`, `tabDisplayMode: "compact"`）
- 卡片与详情：`FREYA_PTILO_DEFAULTS.cards`（`masonry`, `cardCornerRadiusDp: 8`, `cardGridSpacingDp: 12`, `cardInfoStyle: "overlay"`）+ `FREYA_PTILO_DEFAULTS.detail`（`floating_center`, `sidebarWidthDp: 444`）
- **零单站硬编码原则**：全部由 `SiteArchetype` + `SiteHomeTabSpec` + `SiteDockLayoutOverride` 配置驱动，不在公共 `@venire/ui` 组件内写 `if (site === 'danbooru')` 特判。

## 4. 源码新鲜度核验
- `vendor/ptilo` 当前分支：`venire`（`HEAD = 27bc6bf9c`, `2026-12-26 13:16:31 +0800`）
- 目标 Dart 源码最近提交：`97efe322f`（`2026-12-21 14:19:41 +0800`）
