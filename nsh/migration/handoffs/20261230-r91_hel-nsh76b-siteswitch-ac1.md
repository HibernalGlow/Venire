---
id: 20261230-r91_hel-nsh76b-siteswitch-ac1
from: helium-r91
to: neon-coordinator
task: NSH-76 (重号 NSH-76B 站点切换联动 P0 — AC #1)
type: handoff
status: open
created: 2026-12-29 08:05
---

## 摘要

已完成 Flutter 原版站点架构与 NSH 现状的只读逐行对照，整理出完整「站点切换联动清单」（6 大维度：侧边栏结构、默认落地页、各导航项对应页面、搜索方言/筛选项、数据源上下文、持久化字段），并逐行标出 NSH 断链位置，供 `00:57` 后 `Neon` 一刀闭环 AC #2/#3/#4。本轮未修改任何源码、未执行 `git commit`、未触碰 `vendor/` 及共享热点文件。

## 对照基线文件（均已只读通读）

- **Flutter 原版**：
  - `vendor/ptilo/flutter/lib/shell/ptilo_site_archetype.dart`（350 行）
  - `vendor/ptilo/flutter/lib/shell/ptilo_direct_site_catalog.dart`（461 行）
  - `vendor/ptilo/flutter/lib/workspace/ptilo_external_engine_resolver.dart`（96 行）
  - 辅助对照：`vendor/ptilo/flutter/lib/shell/ptilo_active_site_scope.dart`、`vendor/ptilo/flutter/lib/shell/ptilo_workspace_switcher_state.dart`
- **NSH 现状**：
  - `nsh/packages/venire-ui/src/components/sidebar/VenireSidebar.tsx`（289 行）
  - `nsh/workbench/src/AppWorkspacePages.tsx`（239 行）
  - `nsh/workbench/App.tsx`（~391 行，严格遵守 `<= 600` 行红线）
  - `nsh/workbench/src/freyaSharedStore.ts`（486 行）
  - 辅助对照：`nsh/workbench/src/freyaSharedStoreHelpers.ts`、`nsh/workbench/src/freyaSharedStorePersistence.ts`、`nsh/workbench/src/freyaSharedStoreTypes.ts`、`nsh/workbench/src/appNavHelpers.ts`、`nsh/workbench/src/appBackendController.ts`、`nsh/workbench/src/ptiloBackend.ts`、`nsh/workbench/PtiloSearchBoardView.tsx`、`nsh/workbench/search/searchBackend.ts`

---

## 一、完整「站点切换联动清单」与 NSH 逐行断链对照

### 1. 站点原型与规范键（`PtiloSiteArchetype` / `ptiloCanonicalSiteKey` / `ptiloResolveRustEngineForSource`）

| 能力维度 | Flutter 原版真源 | NSH 现状 | 断链等级 |
|---|---|---|---|
| 6 类站点原型枚举 | `ptilo_site_archetype.dart:8-53`：`pixiv` / `creatorArchive` / `booru` / `comic` / `messaging` (`telegram`) / `social` (`x`) | `nsh/workbench/src` 全目录搜索 `archetype` 0 命中；`WorkspaceDefRecord`（`ptiloBackend.ts:46-66`）无 `archetype` / `categoryId` / `providerId` 字段 | **P0 断链** |
| `ptiloCanonicalSiteKey` | `ptilo_external_engine_resolver.dart:80-95`：去 `booru.` / `prisma.` 前缀、`ptilo→pixiv`、`danbooru_v2→danbooru`、`gelbooru_dapi/v02→gelbooru`、`pawarchive→pawchive` | `nsh/workbench/src` 搜索 `canonicalSiteKey` 0 命中；`ptiloBackend.ts:624-663` `normalizeWorkspaceRecord` 未做规范键归一 | **P0 断链** |
| `ptiloResolveRustEngineForSource` | `ptilo_external_engine_resolver.dart:3-77`：支持 20+ 引擎（`danbooru` / `moebooru` / `gelbooru` / `e621` / `wallhaven` / `anime_pictures` / `pawchive` / `creator_archive` / `zerochan` / `sankaku` / `philomena` / `szurubooru` / `hydrus` / `shimmie2` / `eshuushuu` / `nozomi` / `hybooru` / `rule34us` / `paheal` / `arena` / `fapello`） | `ptiloBackend.ts:496-501` 与 `searchBackend.ts:127-137` 均只硬编码 5 个源（`Pixiv` / `Danbooru` / `Gelbooru` / `Yande.re` / `Konachan`） | **P0 断链** |
| 直达站点目录与自动物化 | `ptilo_direct_site_catalog.dart:166-399`：`buildPtiloDirectSiteCatalog`（模板 + 启用外部源 + 自定义多源空间，按 `categoryOrder` 排序、过滤 `hiddenSiteKeys`）+ `site:<key>` 点击即自动 `upsert` 物化（`ensurePtiloWorkspaceForTarget`） | `freyaSharedStore.ts:404-423` `sidebarWorkspaces()` / `popoverWorkspaces()` 直接映射 `orderedWorkspaces()`，无 `kPtiloQuickSiteTemplates`（11 个模板）、无 `site:<key>` 虚拟直达条目、无自动物化 | **P1 断链** |

### 2. 侧边栏结构（分组 / 门控 / 标签文案）

| 联动项 | Flutter 原版真源 | NSH 现状与精确断链行 | 断链等级 |
|---|---|---|---|
| 全局资产脊柱 Tab | `ptilo_site_archetype.dart:73-87`：`globalSpineTabNames = { LIBRARY, QUICKREVIEW, STATS, ME, DOWNLOADS, SETTINGS, BROWSER }`；独立站点（`messaging`/`social`）**不放行**全局脊柱 | `freyaSharedStoreHelpers.ts:276-291` `workspaceAllowsTab()` 无 `globalSpineTabNames` 概念，也未区分 `isStandaloneSite` | **P0 断链** |
| 按原型门控站点浏览 Tab | `ptilo_site_archetype.dart:91-110`：<br>- `pixiv`: 全部放行<br>- `creatorArchive`: `FOLLOWING` / `SEARCH`（+ legacy `DISCOVER`）<br>- `booru`: `SEARCH`（+ legacy `DISCOVER`）<br>- `comic`: `RECOMMEND` / `SEARCH`<br>- `messaging`: 仅 `CHATS`<br>- `social`: 仅 `FEED` | `freyaSharedStoreHelpers.ts:276-291` 仅靠 `visibleTabNames` 或 `features` 粗放过滤（`RANKING`/`FOLLOWING`/`SEARCH`/`LIBRARY`/`DOWNLOADS`）；当 `visibleTabNames` 为空且 `features` 未含阻断项时，`recommend`/`discover` 在 `booru`/`creatorArchive` 下**仍然放行** | **P0 断链** |
| 上下文语义标签（`tabLabel`） | `ptilo_site_archetype.dart:113-121`：`creatorArchive` 下 `FOLLOWING` 显示为「关注创作者」；其余按原型返回 `tab.labelT` | `freyaSharedStore.ts:310-318` 直接使用静态 `TAB_BY_ID[id].label`（`freyaSharedStoreHelpers.ts:74-90`），切换站点后侧栏文案不会随原型变化 | **P1 断链** |
| 侧栏上半区归属（`isSiteBrowseTab`） | `ptilo_site_archetype.dart:124-136`：动态决定哪些 Tab 属于「站点浏览」分组 | `freyaSharedStoreHelpers.ts:74-90` 分组名静态写死在 `TAB_CATALOG`（`探索` / `个人资产` / `工具`），且 `VenireSidebar.tsx:168-174` 仅按 `d.group` 聚合渲染 | **P1 断链** |
| 侧栏空工作区保护 & badge | `ptilo_workspace_switcher_state.dart:144-146`：`switcherBadgeText` 单站返回 `archetype.shortBadge`（`Pixiv`/`归档`/`Booru`/`Breeze`/`社交`），多源返回 `${n}源` | `ptiloBackend.ts:642-644` 将所有非 `ptilo`/非独立站单站硬编码为 `"单站"`，未区分 `归档`/`Booru`/`Breeze`/`社交` | **P1 断链** |
| 桌面侧栏选中态与独立站切换 | `ptilo_site_archetype.dart:54` `isStandaloneSite`（`telegram`/`x` 仅保留单一 Tab） | `App.tsx:266-278` `VenireSidebar` 传入 `desktopDestinations()`，但 `freyaSharedStore.ts:260-319` 无 `CHATS`/`FEED` 两个 Tab ID 定义，无法渲染独立站侧栏 | **P1 断链** |

### 3. 默认落地页（`homeTabName` / `resolveStartupTab` / `normalizeNavId`）

| 联动项 | Flutter 原版真源 | NSH 现状与精确断链行 | 断链等级 |
|---|---|---|---|
| 各原型默认落地 Tab | `ptilo_site_archetype.dart:8-53`：<br>- `pixiv`: `RECOMMEND`<br>- `creatorArchive`: `SEARCH`（模板默认；预设 `pawchive` 在 `ptilo_workspace_switcher_state.dart:414` 为 `RECOMMEND`）<br>- `booru`: `SEARCH`（预设 `danbooru` 在 `:442` 为 `RECOMMEND`、`yandere` 在 `:470` 为 `SEARCH`）<br>- `comic`: `RECOMMEND`<br>- `messaging`: `CHATS`<br>- `social`: `FEED` | `appNavHelpers.ts:28-55` `normalizeNavId()` 将**所有未知/非枚举值（包括 `CHATS`/`FEED`/`ranking`/`keep`/`watchLater`/`stats`/`downloads`/`browser`）全部静默折叠回 `"recommend"`**！<br>后果：`App.tsx:149` 切站时 `normalizeNavId(res.targetTab, skwirEnabled())` 会把后端或会话返回的合法落地页强行重置回 `"recommend"` | **P0 断链** |
| 切站时未刷新对应数据流 | 切站后按目标站点和目标 `targetTab` 重载对应源的数据流 | `App.tsx:144-156` `handleSwitchWorkspace()` **只更新了 `selectedNav` / `selectedTab`，没有调用 `backend.triggerTabFeed(...)`！** 切站后页面内容仍停留在上一个站点的作品列表 | **P0 断链** |
| 切站时未同步关闭详情/清空旧源缓存 | 切站后详情侧栏与缓存 pool 需按站点隔离 | `App.tsx:144-156` 未调用 `backend.closeDetail()`，也未通知 `AppWorkspacePages.tsx` / `PtiloSearchBoardView.tsx` 切换当前源 | **P0 断链** |

### 4. 各导航项对应页面（`AppWorkspacePages.tsx`）

| Nav ID | `TAB_CATALOG`（`freyaSharedStoreHelpers.ts:74-90`） | `AppWorkspacePages.tsx` 渲染分支 | 断链位置 |
|---|---|---|---|
| `recommend` | ✅ 存在（探索） | `:209-236` `PtiloRecommendPage` | **未按站点原型/源上下文区分**（直接传 `props.artworks()`，无 `site` prop；Booru/CreatorArchive 切入仍渲染 Pixiv 推荐壳） |
| `discover` | ✅ 存在（探索） | `:119-138` `PtiloDiscoverPage` | 同上，未传站点上下文 |
| `ranking` | ✅ 存在（探索） | **缺失分支** → 掉入 `else`（`:209` `PtiloRecommendPage`），且 `appNavHelpers.ts:50-54` 把 `ranking` 强行规范化为 `recommend` | **P0 断链** |
| `following` | ✅ 存在（个人资产） | `:139-156` `PtiloFollowingPage` | 未按 `creatorArchive` 切换为「关注创作者」视图与外部数据源 |
| `search` | ✅ 存在（探索） | `:103-118` `PtiloSearchBoardView` | **未接收 `activeWorkspace` / `activeSite` / `defaultSearchInstanceId`**，初始源永远是 `sourceIdx = 0`（`Pixiv`） |
| `library` | ✅ 存在（个人资产） | `:157-177` `PtiloLibraryPage` | 无站点作用域过滤（`仅看当前站点 / 全部站点` 锁） |
| `keep` | ✅ 存在（个人资产） | **缺失分支** → `normalizeNavId` 折回 `recommend` | **P1 断链** |
| `watchLater` | ✅ 存在（个人资产） | **缺失分支** → `normalizeNavId` 折回 `recommend` | **P1 断链** |
| `quickReview` | ✅ 存在（个人资产） | `:193-203` `PtiloQuickReviewShellPage` | 无站点作用域过滤 |
| `stats` | ✅ 存在（个人资产） | **缺失分支** → `normalizeNavId` 折回 `recommend` | **P1 断链** |
| `me` | ✅ 存在（个人资产） | `:178-192` `PtiloMePage` | 收藏/历史/下载/关注数均为全局未过滤（`props.artworks()` / `downloadSnapshot()`），无 `site` 作用域 |
| `downloads` | ✅ 存在（工具） | **缺失分支** → `normalizeNavId` 折回 `recommend`（下载仅内嵌在 `me`） | **P1 断链** |
| `settings` | ✅ 存在（工具） | `:190-192` `PtiloSettingsPage` | 无当前站点快捷设置区 |
| `browser` | ✅ 存在（默认隐藏） | **缺失分支** → `normalizeNavId` 折回 `recommend` | **P2 断链** |
| `wulfperl` | ✅ 存在（条件显示） | `:204-208` `WulfperlSkwirTabView` | 正常 |
| `chats` / `feed` | **缺失定义** | **缺失分支** | **P1 断链**（Telegram / X 独立站无法落地） |

### 5. 搜索方言 / 筛选项（`PtiloSearchBoardView.tsx` & `searchBackend.ts`）

| 联动项 | Flutter 原版真源 | NSH 现状与精确断链行 | 断链等级 |
|---|---|---|---|
| 初始/联动搜索源 | 随当前工作空间 `defaultSearchInstanceId` / `session.activeSearchSourceId` 自动切换 | `PtiloSearchBoardView.tsx:68` 硬编码 `const sourceIdx = signal(0)`（即永远从 `Pixiv` 启动）；`PtiloSearchBoardViewProps`（`:40-57`）无 `activeSource` / `workspaceId` / `onSourceChange` prop | **P0 断链** |
| 支持源列表扩展 | `ptilo_external_engine_resolver.dart:3-77`（20+ 外部引擎，含 `pawchive`/`kemono`/`coomer`/`e621`/`wallhaven`/`zerochan`/`sankaku` 等） | `searchBackend.ts:119-125` `SOURCE_OPTIONS` 写死 5 项（`Pixiv`/`Danbooru`/`Gelbooru`/`Yande.re`/`Konachan`）；缺 `Pawchive`/`Kemono`/`Coomer`/`AIBooru`/`Wallhaven` 等模板站点 | **P0 断链** |
| 按源门控媒体筛选项 & 分类 Tab | Booru/CreatorArchive 无 Pixiv `ugoira`/`novel` 方言；`creatorArchive` 以创作者+投稿为主 | `PtiloSearchBoardView.tsx:59-72` 静态写死 `MEDIA_PILLS`（含 `动图`/`小说`）与 `CATEGORY_TABS`（`作品`/`画师`/`小说`），切到 Booru 时未隐藏/禁用不适用项（仅在提交后返回 `unsupported` 文案，见 `searchBackend.ts:361-370` & `:403-412`） | **P1 断链** |
| 按源门控 `inputMode` & `usersTier` | Pixiv 支持 `users入り`、`exact_match_for_tags`、`partial_match_for_tags`；Booru 为空格分隔标签语法 + `rating:` / `score:` | `PtiloSearchBoardView.tsx:73` 静态 `INPUT_MODES = ["智能", "精确", "画师", "ID"]`，`searchBackend.ts:261` 仅 Pixiv 处理 `usersTier`/`aiMode`/`r18Mode`，Booru 分支（`:319-346`）直接透传 `tags: rawQuery`，忽略 `filters.aiMode`、`filters.r18Mode`、`filters.sortLabel`、`inputMode` | **P1 断链** |
| `searchWorks`（`ptiloBackend.ts`）与 `executeWorksSearch`（`searchBackend.ts`）重复实现 | 单一真源引擎解析 | `ptiloBackend.ts:496-501` 另有一份硬编码 4 个 Booru 的 `sourceMap`，与 `searchBackend.ts:127-137` 重复且不共享 `ptiloResolveRustEngineForSource` | **P1 断链** |

### 6. 数据源上下文 & 持久化字段

| 联动项 | Flutter 原版真源 | NSH 现状与精确断链行 | 断链等级 |
|---|---|---|---|
| 站点作用域上下文（`PtiloActiveSiteContext`） | `ptilo_active_site_scope.dart:11-237`：挂载 `PtiloActiveSiteScope`（`workspaceId`/`sourceId`/`engine`/`displayName`/`archetype`/`hasCredentials`/`isMultiSource`），并提供 `bookmarksForSite` / `keptWorksForSite` / `historyForSite` / `downloadsForSite` / `followedArtistsForSite` / `quickReviewPoolForSite` | NSH **无统一站点上下文对象或 Provider**；`appBackendController.ts:116-162` `loadFeed()` 不接收 `workspaceId` / `sourceId` / `engine`，`fetchFeed()`（`ptiloBackend.ts:403-453`）只调 Pixiv RPC（`ranking.feed` / `bookmark.list` / `feed.following` / `recommendation_history.feed` / `feed.new_illusts` / `feed.walkthrough`） | **P0 断链** |
| 工作空间定义持久化字段 | `ptilo_workspace_switcher_state.dart:335-384` `toJson()`：`id`, `name`, `icon`, `subtitle`, `providers[]`, `features[]`, `navigation.{visibleTabNames, homeTabName}`, `preferences.{defaultGalleryScope, defaultSearchInstanceId, accentColorArgb}`, `builtIn`, `pinned`, `lastUsedAt` | `ptiloBackend.ts:624-663` `normalizeWorkspaceRecord` 已完整读取上述字段；但**缺少 `categoryOrder` / `hiddenSiteKeys` 在 `freyaSharedStore.ts` 的暴露**（`ptiloBackend.ts:681-682` 已返回但 store 未存 signal） | **P1 断链** |
| 会话快照持久化字段（`WorkspaceSessionSnapshot`） | `workspace.session.get/save`：`activeTab`, `searchQuery`, `activeSearchSourceId`, `activeExternalFeedMode` | `ptiloBackend.ts:76-81` 已定义这 4 个字段；但 `App.tsx:131-135` 只写 `activeTab`，**未读写 `searchQuery`、`activeSearchSourceId`、`activeExternalFeedMode`** | **P0 断链** |
| `navigation.siteDockLayouts` 按站 Dock 布局 | 按 `ws.id` 读写 `dockTabOrder` / `dockHiddenTabs` / `mobileDockTabOrder` / `mobileDockHiddenTabs` | `freyaSharedStore.ts:107-118` 已实现读取 `siteDockLayoutFor(ws)`，但仅在 `ws.id !== "ptilo"` 时生效；**需确认切站后 `desktopDestinations()` / `mobileDockTabs()` 在 `App.tsx` 正常响应式重算**（依赖 `activeWorkspace()` signal，已就绪） | **已就绪（待单测覆盖）** |
| 切站时 `triggerTabFeed` 参数传错问题 | 应按当前站点的 `sourceId` + `engine` 拉取 | `appBackendController.ts:164-179` `triggerTabFeed()` 对非 Pixiv 站点仍调用 Pixiv `fetchFeed()` 与 `fetchAuxiliaryRecommendations("artist")` | **P0 断链** |

---

## 二、供 `00:57` 后 `Neon` 一刀闭环 AC #2/#3/#4 的最小改动方案

> 严守 `AGENTS.md`：`App.tsx <= 600` 行（逻辑下沉到独立 helper/store）、不动 `vendor/`、不碰 `theme.json`/`venire-ui/src/index.ts`/`ledger/`、单测禁 `node:*` 只用 `nsh/test`（`test`/`expect`）。

1. **AC #2（站点原型与规范键单真源 + Store 联动）**
   - 新增 `nsh/workbench/src/ptiloSiteArchetype.ts`（纯 TS，零 DOM/Node 依赖），1:1 移植：
     - `PtiloSiteArchetype`（6 原型 + `globalSpineTabNames` + `allowsTabName` + `tabLabel` + `isSiteBrowseTab`）
     - `ptiloCanonicalSiteKey` / `ptiloResolveRustEngineForSource`
     - `resolveActiveSiteContext(ws)`（对齐 `PtiloActiveSiteContext`）
   - 更新 `freyaSharedStoreHelpers.ts`：`workspaceAllowsTab(ws, tabId)` 接入原型门控；`TAB_CATALOG` 保留现有并导出原型语义标签 helper。
   - 更新 `ptiloBackend.ts`：`normalizeWorkspaceRecord` 补充 `archetype` / `canonicalKey` / `badgeText` 对齐原版 `shortBadge`。
   - 更新 `freyaSharedStore.ts`：暴露 `activeSiteContext()`、`categoryOrder`、`hiddenSiteKeys`；`resolveDesktopDestinations` / `resolveMobileDockTabs` 调用原型门控 + `tabLabel`。

2. **AC #3（切站联动闭环：落地页 + 数据源重载 + 搜索方言同步 + 会话保存/恢复）**
   - 更新 `appNavHelpers.ts`：`normalizeNavId()` 保留 `ranking` / `keep` / `watchLater` / `stats` / `downloads` 等合法 ID 或明确 fallback 规则，避免切站落地页被强制折回 `recommend`。
   - 更新 `App.tsx`（保持 `<= 600` 行）：`handleSwitchWorkspace()` 补齐：
     1. 保存旧站 `{ activeTab, activeSearchSourceId }`；
     2. `backend.closeDetail()`；
     3. 更新 `selectedNav` / `selectedTab`；
     4. 调用 `backend.triggerTabFeed(normalizedTab, { restore: true, onEnter: true })`（或切到外部站点时拉取外部 feed）。
   - 更新 `appBackendController.ts`：`loadFeed()` / `fetchFeed()` 读取 `activeSiteContext()`，外部 Booru/CreatorArchive 走 `booru.popular` / `booru.search` 而不误打 Pixiv RPC。
   - 更新 `PtiloSearchBoardView.tsx` & `searchBackend.ts`：
     - 接收可选 `activeSourceId` / `siteArchetype` prop，切站自动联动初始源与恢复 `session.searchQuery`；
     - 扩展 `SOURCE_OPTIONS` 对齐核心模板站点（至少补 `Pawchive`、`Kemono`、`AIBooru`、`Wallhaven`），统一复用 `ptiloResolveRustEngineForSource`；
     - 在 Booru / CreatorArchive 下按原型收敛不适用筛选项（`动图`/`小说`、`画师`/`小说` tab）。

3. **AC #4（无 `node:*` 单测）**
   - 新增 `nsh/workbench/PtiloSiteSwitch.test.tsx`（仅使用 `nsh/test` 的 `test`/`expect`）：
     - 验证 6 类原型 `allowsTabName` / `tabLabel` / `ptiloCanonicalSiteKey` / `ptiloResolveRustEngineForSource`；
     - 验证从 `ptilo`(Pixiv) 切到 `danbooru`(Booru) / `pawchive`(CreatorArchive) 时：侧边栏可见项、标签文案、默认落地页、`activeSiteContext`、会话字段（`activeTab` + `activeSearchSourceId`）全部联动；
     - 验证切回 `ptilo` 恢复旧会话。

## 涉及改动文件

- 本轮仅新增本 handoff 文件：`nsh/migration/handoffs/20261230-r91_hel-nsh76b-siteswitch-ac1.md`
- 源码零改动。

## 需要对方处理的事项

- [ ] `00:57` Neon 额度恢复后，按本清单一次性闭环 AC #2/#3/#4（无需再做只读摸底）。
- [ ] 确认 `AppWorkspacePages.tsx` 中缺失分支（`ranking`/`downloads`/`keep`/`stats`/`watchLater`）在本轮是否先保底路由到既有组件并由 `backlog` 另开卡补独立页，或在本轮一并接线。
