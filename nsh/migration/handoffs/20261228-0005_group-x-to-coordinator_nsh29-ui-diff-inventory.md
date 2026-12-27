---
id: 20261228-0005_group-x-to-coordinator_nsh29-ui-diff-inventory
from: group-x
to: coordinator
task: NSH-29
type: handoff
status: open
created: 2026-12-28 00:05
---

## 摘要

完成 `NSH-29`（X）AC #2 的只读准备工作：基于仓库内 Flutter 与 NSH 真实源码，对照 **Pixiv 主站**（`PtiloSiteArchetype.pixiv`）及**同原型/同分类独立社交站点 Telegram**（`PtiloSiteArchetype.messaging`，同属 `categoryId: 'social'` 且 `isStandaloneSite == true`，共用 `PtiloStandaloneSiteShell`），盘点 X 在**顶栏、导航、筛选、卡片、详情、设置与 Dock** 7 个维度的 UI/协议差异、可核实文件路径与符号、NSH 侧未接线点，并提出一个不依赖基线截图、可独立实施的最小改动与单测方案。

> **依赖与基线说明**：
> - `NSH-13` 与 `NSH-14` 当前均存在看板重号依赖：
>   - `NSH-13`：`nsh-13 - 迁移设置-以当前-freya-数据目录默认设置作为新迁移的全部默认设置.md`（`In Progress`，AC #1/#2/#4 完成，AC #3 待各站点逐项落地；且其 Implementation Notes 指向 `NSH-32` 架构纠偏——运行时直连原版 Rust 后端共享读写 `~/.freya/`，`freya_defaults.ts` 仅作无后端单测兜底）与 `nsh-13 - Home-Discover-发现页-Bento-小组件看板-编辑模式与统一窄轨侧栏复刻.md` 重号；
>   - `NSH-14`：`nsh-14 - 多站点适配-补齐其余全部站点的-UI-适配、Flutter-基准截图与拆解任务.md`（`In Progress`，AC #1/#3 完成，AC #2/#4 未完成）与 `nsh-14 - Home-Recommend-推荐主页-今日排行榜横条-多列瀑布流-Expressive-移动-Dock-复刻.md` 重号。
> - 本轮**未采集**任何 X 真实 App 基准截图（`nsh/migration/screenshots/flutter_latest/` 下尚无 `x/` 目录，桌面端 `1920×1209` 与移动端 `585×1209` 基准截图待 AC #1 补齐）；**未修改**任何已有源码、配置或 `NSH-29` 任务卡状态，**未执行** git commit。
> - 本轮盘点对照了最新广播 `20261227-2256_coordinator-to-all_nsh13-freya-defaults-synced.md` 与 `nsh/packages/venire-ui/src/tokens/freya_defaults.ts` 中的 `navigation`、`topBar`、`cards`（含 `socialPostColumnMode: "DOUBLE"`、`socialFeedMinWidthDp: 460`、`socialMultiColumnThresholdDp: 600`）、`detail` 与 `download.saveWhileReading.x: true` 配置域（严格排除 `x-session.v1.json`、`x_browser_profile.json` 等敏感会话文件）。

## 实测与验收证据

- **OpenSpec / DESIGN 与规则核对**：已只读核对 `AGENTS.md`、`.agents/skills/venire-dev/SKILL.md`、`nsh/migration/handoffs/README.md`、`nsh/migration/handoffs/TEMPLATE.md`、`backlog/tasks/nsh-29 - 多站点适配-X-UI-适配与基准截图验收.md`（`ordinal: 29000`）、`backlog/tasks/nsh-13 - 迁移设置-*.md`、`backlog/tasks/nsh-14 - 多站点适配-*.md` 及 `20261227-2256_coordinator-to-all_nsh13-freya-defaults-synced.md`；确认 `nsh/migration/handoffs/` 与 `archive/` 中无既有 X / `NSH-29` 同类交接。
- **4-Panel Parity**：`N/A`（未采集 X 真实 App 基准截图；待 AC #1 补齐 `nsh/migration/screenshots/flutter_latest/x/{desktop,mobile}/` 后执行）。
- **Motion Keyframe Filmstrip**：`N/A`（本轮只读盘点，未涉及动效实现）。
- **测试命令与结果**：本轮只读分析，未修改已有代码、未运行构建/测试。

## 7 维度 UI 与协议差异盘点（X vs Pixiv 主站 / 同分类独立站点 Telegram）

### 1. 顶栏（Top Bar）
- **Flutter 真源**：
  - `vendor/ptilo/flutter/lib/shell/ptilo_top_bar_config.dart:30, 61, 86`：`PtiloTopBarPageIds.siteHomeForArchetype(PtiloSiteArchetype.social)` 返回独立页面上下文 ID **`x`**（Pixiv 为 `recommend`；Telegram 为 `telegram`），拥有独立的顶栏自定义覆盖槽位。
  - `vendor/ptilo/flutter/lib/features/x/ptilo_x_flare_home.dart:322-462`（`_buildUnifiedTopBar`）：接入统一宿主 `PtiloTopBarPageHost<String>(pageId: PtiloTopBarPageIds.x)`，但内容与 Pixiv / Telegram 显著不同：
    - **主页多标签（`showHomeTabs`）**：在 `PtiloXSection.home` 且 `_hasSession && _available` 时，由 `XHomeTimelineTabsPresenter`（`vendor/ptilo/flutter/lib/features/x/presenter/x_home_timeline_tabs_presenter.dart:54-65`）提供 **6 个默认内置主页子标签**——`forYou`（推荐）、`following`（正在关注）、`popular`（热门）、`bookmarks`（书签）、`likes`（喜欢）、`deviceFollow`（特别关注），并支持用户动态固定 `list` / `tag`（持久化键 `x.home.pinnedTabs.v1`）。对比 Pixiv 主站为固定媒体分栏、Telegram 为会话列表无多时间线子标签。
    - **页面专属动作组（`pageActionSpecs`，`maxVisibleActions: 5`）**：`layout`（信息流/瀑布流切换 + 长按锚定密度弹层）、`history`（推荐历史快照 `XRecommendHistorySheet`）、`discover`（发现与趋势 `XDiscoverPanel`）、`compose`（发帖 `XComposeSheet`）、`manageTabs`（管理主页标签 `XPinnableTabsSheet`，默认 `overflow`）、`density`（形态与显示样式，默认 `overflow`）、`refresh`（刷新上下文）。
    - **移动端顶栏滚动折叠**：`vendor/ptilo/flutter/lib/features/x/ptilo_x_page.dart:851-901` 在紧凑视口（非 `dm` 分区）向下滚动时通过 `AnimatedAlign` + `AnimatedOpacity` 折叠顶部 Chrome；当无外部 `sidebar`/`shellBuilder` 时还会渲染水平 `ConnectedButtonGroup`（`_buildMobileSectionSwitch`，含通知/私信未读计数）。
- **NSH 现状与未接线点**：
  - `nsh/packages/venire-ui/src/components/x/ptilo_x_page.gen.tsx`、`ptilo_x_flare_home.gen.tsx` 与 `nsh/packages/site-shell/src/shell/ptilo_top_bar_host.gen.tsx` 均为 `bulk_emit.py` 生成的空 `<View />` 桩。
  - `nsh/packages/venire-ui/src/components/sites/site_archetype_config.ts` 仅支持图库站点的 `homeFeeds`（`latest/day/week/month`），**缺失 `X_SITE_PRESET` 以及 X 主页 6 个默认时间线子标签（`forYou/following/popular/bookmarks/likes/deviceFollow`）的模型定义**。

### 2. 导航与站点标识（Sidebar & Site Identity）
- **Flutter 真源**：
  - `vendor/ptilo/flutter/lib/shell/ptilo_site_archetype.dart:53-62, 102, 131, 146, 279-287`：
    - 枚举 `PtiloSiteArchetype.social`：`id: 'social'`, `categoryId: 'social'`, `label: 'X'`, `shortBadge: '社交'`, `defaultHomeTabName: 'FEED'`，`isStandaloneSite == true`。
    - `kPtiloQuickSiteTemplates` 第 6 项：`id: 'x'`, `name: 'X'`, `icon: 'X'`, `providerId: 'x'`, `instanceId: 'x'`, `accentColorArgb: 0`, `archetype: PtiloSiteArchetype.social`。
    - 与 Pixiv/Booru/Archive 的核心架构分水岭：`allowsTabName` **不放行全局图库脊柱**（`!isStandaloneSite && globalSpineTabNames` 为 `false`），`isSiteBrowseTab` 恒为 `false`；页面主体由 `PtiloInteractiveWorkspace._xSite`（`vendor/ptilo/flutter/lib/workspace/ptilo_workspace_sites.dart:626-731`）挂载到独立外壳 **`PtiloStandaloneSiteShell`**（与 Telegram 共用，区别于 Pixiv 的 `PtiloNavigationShell`），并参与 `PtiloRetainedSurface` 后台保活与 LRU 墓碑回收（`site:x` 预估 14MB，对比 `site:telegram` 12MB）。
  - **独立分区列表（`PtiloXSection`，`ptilo_x_page.dart:61-70` & `ptilo_dock_customization_dialog.dart:76-85, 162-255`）**：
    - X 拥有 **8 个默认桌面主导航分区 + 1 个默认隐藏的 `browser`**：`home`（首页）、`following`（正在关注）、`search`（搜索）、`notifications`（通知）、`lists`（列表）、`dm`（私信）、`overview`（账号/概览）、`settings`（设置），加上可选 `browser`。
    - 对比同分类独立站点 Telegram（`kDefaultTelegramPageIds` 仅 4 项：`chats`、`messages`、`account`、`settings` + 可选 `browser`），X 的社交分区数量翻倍且含独立通知/列表/私信子视图。
  - **站点图标**：`vendor/ptilo/flutter/lib/shell/ptilo_site_glyphs.dart:76, 589-603` 定义 `_gSiteX`（闭合双线斜带平行四边形 `(3.8,4.6)->(8.8,4.6)->(20.2,19.4)->(15.2,19.4)` + 两段贯穿反斜杠 `(4.4,19.4)->(10.6,13.4)` 与 `(13.4,10.6)->(19.6,4.6)`），静态资源对应 `vendor/ptilo/flutter/lib/site_icons/x.svg`（`ptilo_site_logo.dart:41`）。
- **NSH 现状与未接线点**：
  - `nsh/packages/venire-ui/src/components/sites/PtiloSiteGlyph.tsx` 仅实现 `drawDanbooruGlyph`，**`siteKey === "x"` 回退到空白圆角框，未移植 `_gSiteX`**。
  - `nsh/packages/site-shell/src/shell/ptilo_standalone_site_shell.gen.tsx` 与 `ptilo_workspace_sites.gen.tsx` 仍为空桩，未接线 X/Telegram 独立导航外壳。

### 3. 搜索与筛选（Search & Filters）
- **Flutter 真源**：
  - `vendor/ptilo/flutter/lib/features/x/ptilo_x_sections.dart:382-562`（`_buildSearchTab`）与 `ptilo_x_page.dart:83`（`_XSearchMode`）：
    - **三模式切换（`SegmentedButton<_XSearchMode>`）**：`posts`（搜帖子）、`users`（搜用户）、`timeline`（按用户 ID 拉取时间线）。
    - **帖子子筛选（`ChoiceChip`）**：仅在 `posts` 模式下提供 **`Top`（热门）/ `Latest`（最新）/ `Media`（媒体）** 三档 `product` 切换；无 Pixiv 的收藏数/AI/R-18/分辨率/长宽比筛选，也无 Booru 的可视化标签语法构造器（`ptilo_visual_search_builder.dart` 不含 `x`）。
    - **搜索历史与发现面板**：接入 `XSearchDiscoverPresenter` 展示历史 `InputChip`（可单项删除或清空）以及顶栏触发的 `XDiscoverPanel`（趋势点击直接回填并执行检索）；`posts`/`timeline` 模式右上角带 `_buildViewModeBar`（信息流/瀑布流切换）。
    - **会话与能力门控**：未登录或引擎降级时展示 `_buildDegradedBanner` / 登录提示卡，并按 `capabilities()`（`searchPosts`/`searchUsers`/`userTimeline`）逐项门控提交按钮。
    - 对比同分类 Telegram：Telegram 的 `messages` 搜索为跨会话消息检索并默认自动在 Workspace Bubble 中打开结果（`autoOpenSearchResultsInBubble: true`，`ptilo_workspace_sites.dart:548`），而 X 搜索在主内容区直接渲染卡片流或用户列表。
- **NSH 现状与未接线点**：
  - `nsh/packages/venire-ui/src/components/x/ptilo_x_sections.gen.tsx` 与 `ui/x_discover_and_tabs_sheet.gen.tsx` 均为 `.gen.tsx` 占位壳，**未接线 X 三模式搜索、Top/Latest/Media 筛选与历史 Chip**。

### 4. 卡片元信息（Feed Cards）
- **Flutter 真源**：
  - X 具有**双布局模式 + 三种卡片形态**（与 Pixiv 单一作品网格 / Telegram 聊天气泡流均不同）：
    1. **信息流模式（`PtiloFeedLayoutMode.stream`）**：`vendor/ptilo/flutter/lib/features/x/ptilo_x_feed.dart:200-239, 307-440` 通过 `buildPtiloSocialFeedSliver` 消费 `cards.socialPostColumnMode`（`FREYA_PTILO_DEFAULTS.cards.socialPostColumnMode == "DOUBLE"`、`socialFeedMinWidthDp: 460`、`socialMultiColumnThresholdDp: 600`），使用共享 **`PtiloSocialIllustPost(flareStyle: true)`** 渲染（通过 `_xPostToArtwork` 适配），并注入 X 专属 `extraContent`：**X 长文章胶囊（`isArticle`）**、**嵌套引用推文卡片（`quotedPost`）**、**社区注释（`birdwatchNote`）**，以及互动栏（回复 / 转推 / 引用 / 喜欢 / 书签 / 关注作者）。
    2. **瀑布流模式（`PtiloFeedLayoutMode.masonry`）**：`ptilo_x_feed.dart:442-634`（`_buildWaterfallPostCard`）使用 `PtiloSliverMasonryGrid`，单卡展示首图/视频播放遮罩 + 左下角 `GIF` / 时长 / `VIDEO` 胶囊 + 右上角 `${slots.length}P` 多图角标 + 最多 2 行（无图时 6 行）正文 + 底部作者头像/`@handle` + 点赞按钮 + **`PtiloFlareActionWheelButton`** 快捷操作轮盘。
    3. **扩展时间线独立推文卡（`XPostCard`）**：`vendor/ptilo/flutter/lib/features/x/ui/x_post_card.dart:15-400` 完整呈现转推头（`retweetedBy`）、作者认证标（`verified`）、回复对象（`inReplyToHandle`）、正文、长文章预览卡、媒体画廊、**内联可交互投票（`poll`）**、嵌套引用、社区注释、**语音空间 Chip（`audioSpaceId`）** 与 5 项底栏（回复/转推+引用菜单/喜欢/书签/更多菜单含复制 `x.com` 链接、不感兴趣、删除自有帖）。
- **NSH 现状与未接线点**：
  - `nsh/packages/venire-ui/src/components/x/` 下已有 6 个手写基础子件/工具（`XActionButton.tsx`、`XDmMessageRow.tsx`、`XNotificationRow.tsx`、`XPostMediaGalleryPlaceholder.tsx`、`x_formatters.ts`、`x_tokens.ts`），但核心卡片与流容器（`ptilo_x_feed.gen.tsx`、`ui/x_post_card.gen.tsx`、`ui/x_post_media_gallery.gen.tsx`）仍为 `.gen.tsx` 空桩；`PtiloSiteHomeView.tsx` 仅支持 `PtiloOverlayArtworkCard`，尚未对接社交双列信息流或 X 推文元信息。

### 5. 详情页字段（Detail Page）
- **Flutter 真源**：
  - X 存在**两条并行详情路径**（Pixiv 仅图库详情，Telegram 仅媒体详情面板）：
    1. **多标签媒体/作品详情宿主（`_wrapWithWorkDetail`，`vendor/ptilo/flutter/lib/features/x/ptilo_x_work.dart:580-725`）**：点击媒体/瀑布流卡时打开，与 Telegram 共用同一套多标签侧栏/浮层框架（`PtiloLiveDetailHost` + `PtiloDetailContextIds.other` + `VenireSideDetailTabStrip`），支持左右切换同池帖子、视频内嵌 `VideoPageSurface` 播放、以及 `_handoffXWorkToRossi` 移交 Rossi 全屏阅读器（并在启用 `saveWhileReading.x` 时自动边看边存）。无 `workspaceController` 时降级为独立 `_XWorkDetailPane`（`DetailBentoSurface` 展示头像/作者/`@handle`/关注按钮/`createdAt`/回复+转发+喜欢+页码 `DetailMiniPill`/可选中正文/喜欢按钮）。
    2. **推文会话详情页（`XPostDetailView`，`vendor/ptilo/flutter/lib/features/x/ui/x_post_detail_view.dart:10-320`）**：点击推文会话/引用时推入，展示上游对话链路（`ancestors`）、焦点推文卡（含 `viewCount` 浏览数、投票、社区注释、回复/引用按钮）、长文正文（`article.bodyMarkdown`）、语音空间卡（`audioSpace` 状态与听众数）、回复排序菜单（`Relevance` / `Recency` / `Likes`）以及 3 栏 `SegmentedButton`（**回复 / 引用 / 转发者**）。
    3. 此外还包含独立子页 `XUserProfileView`（用户主页含媒体流移交 Rossi）、`XArticleReaderSheet`（长文阅读）、`XComposeSheet`（发帖/回复/引用）。
- **NSH 现状与未接线点**：
  - `nsh/packages/venire-ui/src/components/x/ptilo_x_work.gen.tsx`、`ui/x_post_detail_view.gen.tsx`、`ui/x_user_profile_view.gen.tsx`、`ui/x_article_sheet.gen.tsx`、`ui/x_compose_sheet.gen.tsx` 均为 `.gen.tsx` 桩，手写 `PtiloImageDetailPage.tsx` 尚未接线 X 的 `PtiloDetailContextIds.other` 媒体宿主与对话流详情视图。

### 6. 站点专属设置项（Site-Specific Settings）
- **Flutter 真源**：
  - X **不归属** `PtiloSettingSection.booruSources`（无 Booru API Key / QuickJS 覆盖面板），其专属配置分布在 4 处：
    1. **账号与会话管理页（`PtiloXSection.account` → `_buildOverviewTab`，`ptilo_x_sections.dart:80-380`）**：认证状态与传输层 Chip（`_transport`）、5 项能力探针 Chip（`searchPosts`/`searchUsers`/`userTimeline`/`like`/`follow`）、多账号槽位切换（`XAccountsPresenter`）、桌面端浏览器登录与 Profile 自动提取（`openLoginInBrowser` / `importFromBrowser`）、手动粘贴 Cookie JSON 导入（`importBrowserJson`）、云端推送/拉取/注销会话（`push`/`pull`/`revoke`）。（注：凭据存储于 `x-session.v1.json` / `x_browser_profile.json`，严禁写入仓库。）
    2. **主页固定标签配置**：`x.home.pinnedTabs.v1`（`x_home_timeline_tabs_presenter.dart:41`），通过顶栏 `manageTabs` 弹窗管理。
    3. **社交信息流列数与密度**：`cards.socialPostColumnMode`（`SINGLE` / `DOUBLE`，在 `ptilo_feed_density_popover.dart:87, 125, 339-343` 与 `ptilo_social_feed_layout.dart:31` 读写；`FREYA_PTILO_DEFAULTS.cards.socialPostColumnMode == "DOUBLE"`）。
    4. **边看边存（Save While Reading）**：`download.saveWhileReading.x`（`ptilo_settings_download_live_stage.dart:69-105`；`FREYA_PTILO_DEFAULTS.download.saveWhileReading.x == true`）。
    5. **独立站点设置入口**：点击 `settings` 分区时由 `_buildStandaloneSettingsView`（`ptilo_workspace_sites.dart:445-477`）渲染通用 `PtiloSettingsView` 并按侧栏是否包含 `settings` 决定是否显示返回键与 `_StandaloneSettingsBackGuard`。
- **NSH 现状与未接线点**：
  - `nsh/packages/venire-ui/src/components/x/ptilo_x_sections.gen.tsx` 仍为空桩；`nsh/packages/venire-ui/src/components/settings/` 尚未提供 X 会话状态面板、`cards.socialPostColumnMode` 切换与 `download.saveWhileReading.x` 开关的 UI 接线。

### 7. Dock 定制（Desktop Rail & Mobile Floating Dock）
- **Flutter 真源**：
  - `vendor/ptilo/flutter/lib/shell/ptilo_floating_bottom_dock.dart:46-47`：在图库壳的 `_PtiloFloatingBottomDock` 中，`PtiloSiteArchetype.social` 与 `messaging` 均返回空列表 `const <PtiloTab>[]`，因为独立站点不走 `PtiloNavigationShell`，而是走 **`PtiloStandaloneSiteShell`**（`vendor/ptilo/flutter/lib/shell/ptilo_standalone_site_shell.dart:19-415`）。
  - `vendor/ptilo/flutter/lib/features/dialogs/ptilo_dock_customization_dialog.dart:76-85, 108-120, 412-462`：
    - 桌面端默认主导航（`kDefaultXPageIds`）：**`['home', 'following', 'search', 'notifications', 'lists', 'dm', 'overview', 'settings']`**（8 项，另有默认隐藏的 `'browser'`；对比 Telegram 为 4 项 `['chats', 'messages', 'account', 'settings']`）。
    - 移动端默认浮动 Dock（`_defaultMobileTabIdsForWorkspace`）：**`['home', 'following', 'search', 'notifications', 'overview']`**（5 项上限；对比 Telegram 为 4 项 `['chats', 'messages', 'account', 'settings']`，Pixiv 为 `['recommend', 'discover', 'following', 'me']`）。
    - 独立持久化：非 `ptilo` 站点独立读写 `navigation.siteDockLayouts['x']`（`dockTabOrder`/`dockHiddenTabs`/`mobileDockTabOrder`/`mobileDockHiddenTabs`/`desktopActionIds`/`mobileActionIds`/`tabLayers`），与 Pixiv / Telegram 互不污染；移动端 `PtiloStandaloneSiteShell` 支持滚动自动隐藏底栏、右侧站点切换球（`VenireMobileWorkspaceDockButton`）及底部气泡芯片。
- **NSH 现状与未接线点**：
  - `nsh/packages/venire-ui/src/components/sites/site_archetype_config.ts:199-243`（`resolveSiteDockLayout`）**存在独立社交站点回退缺陷**：当 `canonicalKey === "x"` 且不在 `FREYA_SITE_DOCK_LAYOUTS` 时，错误回退到 Pixiv 的 `FREYA_PTILO_DEFAULTS.navigation.dockTabOrder` / `mobileDockTabOrder`（且 `allowsTab` 对 `GLOBAL_SPINE_TABS` 与默认分支均返回 `true`），导致 X 误拿到 `["discover", "following", "search", "me", "settings"]` 等图库 Tab，**完全丢失 `home`/`notifications`/`lists`/`dm`/`overview` 独立入口**（同原型 `messaging`/Telegram 亦存在同类缺陷）。
  - `nsh/packages/site-shell/src/shell/ptilo_standalone_site_shell.gen.tsx` 仍为生成桩，未复用 `VenireSidebar` 与 `VenireEnergyFloatingDock`。

## 推荐的一个可独立实施的最小改动与测试

在不依赖 X 真实截图基线、也不触碰共享热点文件（`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`）的前提下，最小可独立落地改动聚焦于 `nsh/packages/venire-ui/src/components/sites/`：

1. **最小改动范围（2 个已有文件 + 1 个新单测，零硬编码污染公共组件）**：
   - `nsh/packages/venire-ui/src/components/sites/site_archetype_config.ts`：
     - 新增 `X_SITE_PRESET: SitePresetConfig`（对齐 `ptilo_site_archetype.dart:53-62, 279-287` 与 `ptilo_top_bar_config.dart:61`：`canonicalKey: "x"`, `instanceId: "x"`, `providerId: "x"`, `name: "X"`, `iconText: "X"`, `archetype: "social"`, `archetypeBadge: "社交"`, `topBarPageId: "x"`, `defaultHomeTabName: "FEED"`, `homeFeeds: []`, `sorts: []`, `contentTypes: ["illustration", "video"]`）以及 `X_DEFAULT_HOME_TIMELINE_TABS` 常量（6 项：`forYou/following/popular/bookmarks/likes/deviceFollow`，对齐 `x_home_timeline_tabs_presenter.dart:54-65`）。
     - 在 `resolveSiteDockLayout` 中为 `archetype === "social"` 补齐 Flutter 对齐的独立站点默认回退（桌面端 8 项 `["home", "following", "search", "notifications", "lists", "dm", "overview", "settings"]`、移动端 5 项 `["home", "following", "search", "notifications", "overview"]`）及中文标签映射（`home: "首页"`, `following: "正在关注"`, `search: "搜索"`, `notifications: "通知"`, `lists: "列表"`, `dm: "私信"`, `overview: "账号"`, `settings: "设置"`），不再误继承 Pixiv 图库 Tab。
   - `nsh/packages/venire-ui/src/components/sites/PtiloSiteGlyph.tsx`：
     - 1:1 移植 `_gSiteX`（`ptilo_site_glyphs.dart:589-603`）为 `drawXGlyph`（闭合双线斜带 + 两段反斜杠），并按 `props.siteKey === "x" || props.siteKey === "twitter"` 分发。
2. **配套最小测试**：
   - 在 `nsh/workbench/` 新增 `XSiteConfig.test.tsx`（参照 `nsh/workbench/GlyphShowcase.test.tsx` / `TopBarShowcase.test.tsx` 风格），覆盖 4 项无头断言：
     1. `X_SITE_PRESET.archetype === "social"` 且 `topBarPageId === "x"`、`defaultHomeTabName === "FEED"`；
     2. `resolveSiteDockLayout("x", "social")` 在无单站覆盖时精确返回桌面端 8 项与移动端 5 项独立社交入口（不含 Pixiv 的 `recommend`/`discover`/`me`）；
     3. `X_DEFAULT_HOME_TIMELINE_TABS` 精确包含 6 个默认主页时间线标签（`forYou`..`deviceFollow`），与 `x_home_timeline_tabs_presenter.dart` 一致；
     4. 渲染 `<PtiloSiteGlyph siteKey="x" color={() => "#FFFFFF"} />` 与 `siteKey="twitter"` 均无异常。

## 涉及改动文件

- 仅新增本交接文件：`nsh/migration/handoffs/20261228-0005_group-x-to-coordinator_nsh29-ui-diff-inventory.md`（未修改任何已有源码、配置或任务卡，未执行 git commit）。

## 需要对方处理的事项 / 共享文件变更单

- [ ] **看板重号澄清**：确认 `NSH-13`（`迁移设置` vs `Home-Discover`）与 `NSH-14`（`多站点适配总追踪` vs `Home-Recommend`）重号治理口径，并明确 `NSH-29` 对 `NSH-13` / `NSH-14` / `NSH-32` 的最终依赖收口方式。
- [ ] **确认最小改动放行**：确认是否批准 `group-x` 按上述最小改动方案落地 `X_SITE_PRESET`、`X_DEFAULT_HOME_TIMELINE_TABS`、`resolveSiteDockLayout("x", "social")` 独立社交入口修正、`drawXGlyph` 及 `XSiteConfig.test.tsx`；若后续需从 `nsh/packages/venire-ui/src/index.ts` 导出新符号，将另提共享文件变更单由 `coordinator` 统一合入。
- [ ] **独立站点外壳统筹（X & Telegram 共用）**：X 与 `NSH-28`（Telegram）在 Flutter 侧共用 `PtiloStandaloneSiteShell`，建议由 `coordinator` 协调 `group-x`、`group-telegram` 或 `group-shell` 统一落地 NSH 侧 `PtiloStandaloneSiteShell` 复用组件，避免双组重复实现。
- [ ] **AC #1 真实 App 基准截图采集**：待 X 桌面端（`1920×1209`）与移动端（`585×1209`）真实截图落盘至 `nsh/migration/screenshots/flutter_latest/x/{desktop,mobile}/` 后，再推进 AC #3 完整适配与 AC #4 4-Panel（`Match(<=12px) >= 95%`）验收。
