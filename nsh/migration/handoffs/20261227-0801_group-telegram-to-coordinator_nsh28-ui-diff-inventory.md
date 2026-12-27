---
id: 20261227-0801_group-telegram-to-coordinator_nsh28-ui-diff-inventory
from: group-telegram
to: coordinator
task: NSH-28
type: handoff
status: open
created: 2026-12-27 08:01
---

## 摘要

完成 `NSH-28`（Telegram）AC #2 的只读前置差异盘点：基于仓库内 Flutter 与 NSH 真实源码，对照 Pixiv 主站及同属独立站点外壳（`PtiloStandaloneSiteShell` / `categoryId: 'social'`）的兄弟站点 `X`（`social` 原型），盘点 Telegram（`messaging` 独立消息原型，仓库内唯一 `messaging` 站点）在**顶栏、导航、筛选、卡片、详情、设置与 Dock** 7 个维度的 UI/协议差异、可核实文件路径与符号、NSH 侧既有组件与未接线点，并提出一个不依赖基线截图、可独立落地的最小改动与单测方案。

> **依赖与基线说明**：
> - `NSH-13` 与 `NSH-14` 当前均存在看板重号：`NSH-13` 同时存在 `nsh-13 - 迁移设置-以当前-freya-数据目录默认设置作为新迁移的全部默认设置.md`（`In Progress`，AC #1/#2/#4 已完成，且备注已指向 `NSH-32` 要求运行时直连原版 Rust 后端共享读写 `~/.freya/`，`freya_defaults.ts` 仅作无后端单测兜底）与 `nsh-13 - Home-Discover-发现页-Bento-小组件看板-编辑模式与统一窄轨侧栏复刻.md`；`NSH-14` 同时存在 `nsh-14 - 多站点适配-补齐其余全部站点的-UI-适配、Flutter-基准截图与拆解任务.md`（`In Progress`，AC #1/#3 已完成）与 `nsh-14 - Home-Recommend-推荐主页-今日排行榜横条-多列瀑布流-Expressive-移动-Dock-复刻.md`。
> - 本轮**未采集**任何 Telegram 真实 App 基准截图（经核查 `nsh/migration/screenshots/flutter_latest/` 下尚无 `telegram/` 目录，桌面端 `1920×1209` 与移动端 `585×1209` 截图待 AC #1 补齐）。
> - 本轮**未修改**任何已有源码/配置/任务卡、未更改 `NSH-28` 状态、未执行提交，也未访问项目外目录。
> - 本轮盘点参考了 `FREYA_PTILO_DEFAULTS` 的 `navigation`、`topBar`、`cards`、`detail`、`download.saveWhileReading.telegram`（`true`）配置域（源自 `20261227-2256_coordinator-to-all_nsh13-freya-defaults-synced.md` 与 `nsh/packages/venire-ui/src/tokens/freya_defaults.ts`）。

## 实测与验收证据

- **OpenSpec / DESIGN 与规则核对**：已核对 `AGENTS.md`、`.agents/skills/venire-dev/SKILL.md`、`nsh/migration/handoffs/README.md`、`nsh/migration/handoffs/TEMPLATE.md`、`backlog/tasks/nsh-28 - 多站点适配-Telegram-UI-适配与基准截图验收.md`（`ordinal: 28000`）及最新 `20261227-2256_coordinator-to-all_nsh13-freya-defaults-synced.md`；确认 `nsh/migration/handoffs/` 与 `nsh/migration/handoffs/archive/` 中无任何既有 Telegram / `NSH-28` 同类交接。
- **4-Panel Parity**：`N/A`（未采集真实 App 基准截图；待 AC #1 采集桌面端 `1920×1209` 与移动端 `585×1209` 截图后执行）。
- **Motion Keyframe Filmstrip**：`N/A`（本轮只读盘点，未涉及动效实现）。
- **测试命令与结果**：本轮只读分析，未修改已有代码、未运行构建/测试。

## 7 维度 UI 与协议差异盘点（Telegram vs Pixiv 主站 / 兄弟独立站点 X）

### 1. 顶栏（Top Bar）
- **Flutter 真源**：
  - `vendor/ptilo/flutter/lib/shell/ptilo_top_bar_config.dart:29, 60, 83`：`PtiloTopBarPageIds.telegram = 'telegram'`，`siteHomeForArchetype(PtiloSiteArchetype.messaging)` 返回 `telegram`（Pixiv 为 `recommend`，X 为 `x`）。
  - `vendor/ptilo/flutter/lib/shell/ptilo_top_bar_host.dart:91-93`：`PtiloTopBarContextRegistry` 注册 `PtiloTopBarPageIds.telegram`（`supportsMergeRows: true`, `includeBubbleSlot: true`）。
  - **无图库 Home Feed Tab，改为会话内三视图分段 Tab**：
    - 未选会话空态（`vendor/ptilo/flutter/lib/features/telegram/telegram_chat_layout.dart:236-308`）：`PtiloTopBarPageHost<void>` 展示 `AppGlyphs.comment` + 标题，并在全局消息搜索有媒体结果时额外提供 `handoff_search_results`（移交阅读器）动作。
    - 会话线程顶栏（`vendor/ptilo/flutter/lib/features/telegram/telegram_thread.dart:519-708`，`_buildUnifiedTopBar`）：`PtiloTopBarPageHost<TelegramConversationViewMode>` 左侧渲染 `chatIdentity`（34px `VenireExpressiveAvatar` + 会话标题/副标题，可点开 Profile 气泡），中间提供 3 个视图模式分段 Tab **`[chat(对话), waterfall(瀑布流), feed(信息流)]`**，右侧 `pageActionSpecs` 按条件提供 `save_search_bubble`、`handoff_search_results`、`profile`、`search`（会话内搜索切换）、`layoutDensity`（非 `chat` 模式）、`refresh`。
    - 账户与站点设置页（`vendor/ptilo/flutter/lib/features/telegram/telegram_account.dart:72-120`）：复用 `PtiloTopBarPageHost<void>(pageId: PtiloTopBarPageIds.telegram)`，提供 `refresh` 与 `settings` 动作。
    - 用户/群组/频道 Profile 气泡页（`telegram_account.dart:610-635`，`PtiloTelegramProfilePage`）：复用 `PtiloTopBarPageHost<_TelegramProfileTab>(pageId: PtiloTopBarPageIds.artist)`，提供 **`[媒体 (N), 最近消息 (N)]`** 2 个 Tab 与 `search`/`refresh`/`minimize`/`close` 动作。
- **NSH 现状与未接线点**：
  - `nsh/packages/venire-ui/src/components/sites/site_archetype_config.ts` 的 `resolveSiteHomeTabs` 面向 Booru/Archive 的 `latest/day/week/month/random`，不适用于 Telegram 的会话三视图切换（`chat`/`waterfall`/`feed`）；且缺少 `TELEGRAM_SITE_PRESET`。
  - `nsh/packages/venire-ui/src/components/telegram/telegram_thread.gen.tsx`、`telegram_chat_layout.gen.tsx`、`telegram_account.gen.tsx` 均为 `bulk_emit.py` 生成的空壳，**未接线 `PtiloTopBarPageHost` 的会话身份区、三视图分段 Tab 与 `handoff_search_results`/`save_search_bubble` 动作**。

### 2. 导航与站点标识（Sidebar & Site Identity）
- **Flutter 真源**：
  - `vendor/ptilo/flutter/lib/shell/ptilo_site_archetype.dart:41-48, 58, 101, 130, 145, 268-277`：
    - `PtiloSiteArchetype.messaging`：`id: 'messaging'`, `categoryId: 'social'`, `label: 'Telegram'`, `shortBadge: '社交'`, `defaultHomeTabName: 'CHATS'`，`isStandaloneSite == true`。
    - `kPtiloQuickSiteTemplates`（L268-277）：`id: 'telegram'`, `name: 'Telegram'`, `icon: 'TG'`, `providerId: 'telegram'`, `instanceId: 'telegram'`, `accentColorArgb: 0`, `archetype: PtiloSiteArchetype.messaging`。
    - `allowsTabName` 与 `isSiteBrowseTab`：**屏蔽 Pixiv/图库全局脊柱 Tab**（`LIBRARY`/`QUICKREVIEW`/`STATS`/`ME`/`DOWNLOADS` 均不出现在 Telegram 侧栏），仅放行自身独立页面入口。
  - `vendor/ptilo/flutter/lib/features/telegram/ptilo_telegram_page.dart:73` 与 `vendor/ptilo/flutter/lib/workspace/ptilo_workspace_sites.dart:658-755`：
    - 顶层 4 入口 `PtiloTelegramSection { chats, messages, account, settings }` + 可选 `browser`（默认隐藏），对比兄弟独立站点 X 的 8 入口 `kDefaultXPageIds = ['home', 'following', 'search', 'notifications', 'lists', 'dm', 'overview', 'settings']`。
    - 未登录时渲染全屏 `TelegramAuthPane`（`status -> phone -> code -> password -> chats` 状态机，见 `ptilo_telegram_page.dart:231-428`），仍允许切换 `settings`。
    - 登录后采用宽屏双栏可拖拽分栏（`contentWidth >= 760` 阈值，`minListWidth = 260`，默认 `36%` 宽度，拖拽把手 `telegram-split-divider` 双击重置，窄屏退化为列表/会话单页栈切换，见 `telegram_chat_layout.dart:65-234`）。
  - 矢量图标与资源：`vendor/ptilo/flutter/lib/shell/ptilo_site_glyphs.dart:36, 75, 574-585` 定义 `_gSiteTelegram`（斜飞纸飞机外轮廓 + 中轴折痕）；`ptilo_site_logo.dart:40` 映射 `vendor/ptilo/flutter/lib/site_icons/telegram.svg`；`ptilo_page_badge.dart:18-20` 使用 `Icons.telegram`。
- **NSH 现状与未接线点**：
  - `nsh/packages/venire-ui/src/components/sites/PtiloSiteGlyph.tsx` 仅实现 `drawDanbooruGlyph`，**`telegram` 回退到空白圆角框，未移植 `_gSiteTelegram`**。
  - `nsh/packages/site-shell/src/shell/ptilo_standalone_site_shell.gen.tsx` 与 `nsh/packages/site-shell/src/workspace/ptilo_workspace_sites.gen.tsx` 仍为 `.gen.tsx` 占位壳，**未接线独立站点外壳、登录态状态机（`TelegramAuthPane`）与宽窄屏双栏分栏逻辑**。

### 3. 搜索与筛选（Search & Filters）
- **Flutter 真源**：
  - `flutter/packages/venire_telegram_ui/lib/src/telegram_ui_models.dart:32`：`TelegramChatFilter { all, direct, groups, channels }`（4 档悬浮文件夹筛选条，对比 Pixiv/Booru 的 R18/AI/比例/分辨率/Tag 语法筛选）。
  - `vendor/ptilo/flutter/lib/features/telegram/telegram_chats.dart:322-417`（`_ChatsState._load`）：
    - `chats` 模式：空查询调用 `client.socialCacheTelegramChats()` 本地缓存预热 + `client.telegramChats()`；有查询调用 `client.telegramSearchChats(query)`。
    - `messages` 模式：全局消息搜索调用 `client.telegramSearchMessages(query)`，结果经 `groupTelegramMediaMessages` 合并多图/多视频相册；支持 `autoOpenSearchResultsInBubble` 自动存为 `telegram_search` 工作区气泡（`ptilo_workspace_sites.dart:677`）。
  - `vendor/ptilo/flutter/lib/features/telegram/telegram_thread.dart:143-244`（`_ThreadState._load`）：会话内搜索调用 `client.telegramSearchMessages(_query, chatId: id)`，支持 `#tag` 点击直接带入会话内搜索（L1083-1088），并支持将搜索结果保存为气泡或批量移交 Rossi 阅读器。
- **NSH 现状与未接线点**：
  - `nsh/packages/venire-ui/src/components/telegram/` 尚无 `TelegramChatListPane`、`TelegramChatFilter` 筛选条与搜索栏实现（`telegram_chats.gen.tsx` 为空桩），**未接线 4 档会话筛选、全局消息搜索与 `#tag` 会话内搜索联动**。

### 4. 卡片元信息（Feed Cards / Chat & Media Rows）
- **Flutter 真源**：
  - **会话列表行**（`flutter/packages/venire_telegram_ui/lib/src/telegram_ui_models.dart:48-115`，`TelegramChatItem`）：展示 `VenireExpressiveAvatar`（按 `saved`/`user`/`group`/`channel`/`forum` 区分）、标题、最后消息预览与媒体类型指示（`photo`/`video`/`file`/`link`/`voice`）、时间、未读数/`@` 提及数、置顶/静音/在线/认证/草稿状态，以及滑动/菜单操作（标记已读、置顶、静音）。
  - **会话内 3 种卡片形态**（`vendor/ptilo/flutter/lib/features/telegram/telegram_thread.dart`）：
    1. **对话气泡（`chat`）**：由 `flutter/packages/venire_telegram_ui/lib/src/ui/telegram_conversation_pane.dart` 渲染，含回复引用、转发来源、富文本实体（`TelegramTextEntityKind` 17 种）、链接预览、Emoji 回应、编辑/删除/转发与已读回执。
    2. **媒体瀑布流卡片（`waterfall`，L710-817）**：使用 `PtiloSliverMasonryGrid`（读取 `resolvePtiloGridSpacing` 与 `resolvePtiloWaterfallColumns`），仅展示 `isMediaWork` 消息；多图/多视频相册渲染 2/3/4 宫格拼接 + 右上角黑色胶囊角标 **`${count}P`**（`_wrapGroupBadge`，L431-457）；卡片底部显示首行 caption（最多 2 行）、发送者/会话名、视频播放图标（无 Pixiv 收藏爱心/画师关注状态/AI 徽标）。
    3. **社交信息流卡片（`feed`，L819-997）**：读取 `resolvePtiloSocialArrangement`（对应 `FREYA_PTILO_DEFAULTS.cards.socialPostColumnMode: "DOUBLE"`，宽屏 `>= 720` 双列 Masonry，窄屏单列最大宽度 `kPtiloSocialFeedMaxWidth`），头部显示头像/发送者/时间/转发来源/`详情`按钮，中部媒体，底部富文本 + `#tag` `ActionChip`。
  - **媒体合并规则**（`telegram_ui_models.dart:401-485`，`groupTelegramMediaMessages`）：支持 MTProto `groupedId` 合并及 2 秒内同转发来源批量合并。
- **NSH 现状与未接线点**：
  - `nsh/packages/venire-ui/src/components/telegram/` **已有 6 个独立手写适配文件**（Group H 产出，但尚未在 `nsh/packages/venire-ui/src/index.ts` 导出）：
    - `telegram_tokens.ts`（`getTelegramUiScheme`）
    - `telegram_formatters.ts`（`formatTelegramDuration`, `formatTelegramByteSize`, `formatTelegramMediaGroupBadge`, `clampTelegramAspectRatio`, `formatTelegramMessageTime`, `telegramErrorForCode`）
    - `TelegramMediaGroupBadge.tsx`（`${count}P` 角标）
    - `TelegramMessageImagePlaceholder.tsx`（`loading`/`ready`/`error`/`spoiler` 四态占位）
    - `TelegramVideoPreviewPlaceholder.tsx`（剧透与时长播放按钮）
    - `TelegramFeedMessageRow.tsx`（`TelegramFeedMessageRow` 与 `TelegramFeedStatePane`，对应 `feed` 模式卡片）
  - **未接线点**：缺失对话气泡视图（`chat`）、瀑布流卡片视图（`waterfall` + 2/3/4 宫格拼接）、会话列表行（`TelegramChatItem`）、双列 `socialPostColumnMode: "DOUBLE"` 布局响应，以及 `TelegramFeedMessageRow` 与真实图片/视频预览的组合接线。

### 5. 详情页字段（Detail Page）
- **Flutter 真源**：
  - `vendor/ptilo/flutter/lib/features/telegram/telegram_work.dart:61-118`（`_telegramWorkToArtwork`）与 `telegram_chat_layout.dart:398-470`：
    - 有 `workspaceController` 时复用 Pixiv 共享详情宿主 `PtiloLiveDetailHost`（`detailContextId: PtiloDetailContextIds.other`，支持多标签侧栏详情条 `telegram_detail_tabs`、固定/浮动样式切换、上一条/下一条切换）；`sourceId: 'telegram'`，`id: '$chatId:$messageId'`，`bookmarkCount`/`totalViews` 均映射自 `item['views']`。
    - 无 `workspaceController` 时回退 `_WorkDetailPane`（`telegram_work.dart:495-747`）：Bento Hero 卡片展示发送者名、时间戳、转发来源（`forwardedFromName`/`forwardedFromId`），以及迷你胶囊 **`消息 #id` / `${members.length}P` / `width × height` / `views` / `回复 #replyToId`**；内置「阅读器包含讨论区媒体」开关（`telegram.reader.includeDiscussionMedia`）；下方为可选正文卡片与扁平 `#tag` 芯片组；多图/多视频相册支持页码切换（`1/N`）与移交 Rossi 阅读器全屏查看（`_handoffTelegramWorkToRossi`，含 `saveWhileReading` 自动留存）。
    - 对比 Pixiv 详情页：无 Pixiv 收藏/点赞计数、无画师关注/更多作品/相关推荐模块、无 Pixiv 评论区（改为可选讨论区媒体拉取）。
- **NSH 现状与未接线点**：
  - `nsh/packages/venire-ui/src/components/telegram/telegram_work.gen.tsx` 为空桩；现有 `PtiloImageDetailPage.tsx` **未接线 Telegram 专属详情字段（转发来源、`消息 #id`、`回复 #replyToId`、`views` 胶囊、`telegram.reader.includeDiscussionMedia` 开关）与相册多页预览切换**。

### 6. 站点专属设置项（Site-Specific Settings）
- **Flutter 真源**：
  - Telegram **不归属** `PtiloSettingSection.booruSources`（无 Booru API Key / baseUrl / QuickJS 脚本覆盖），其专属设置内置于独立页面 `_TelegramAccountPane`（`vendor/ptilo/flutter/lib/features/telegram/telegram_account.dart:145-417`）及详情面板内，共 **7 项**独立持久化的 `telegram.*` KV 键（见 `telegram_chats.dart:152-227` 与 `telegram_work.dart:576-589`）：
    1. `telegram.defaultViewMode`：`chat` / `waterfall` / `feed`（默认 `chat`）
    2. `telegram.defaultFilter`：`all` / `direct` / `groups` / `channels`（默认 `all`）
    3. `telegram.listPaneWidth`：宽屏会话列表宽度（`240..640 dp`，支持拖拽保存与一键重置）
    4. `telegram.linkStyle`：`underline` / `pill` / `bold` / `subtle`（默认 `underline`）
    5. `telegram.linkPreviewStyle`：`card` / `compact` / `hidden`（默认 `card`）
    6. `telegram.confirmExternalLink`：打开外部链接前二次确认开关（默认 `false`）
    7. `telegram.reader.includeDiscussionMedia`：阅读器自动拉取讨论区媒体开关（默认 `false`）
  - 另含账户操作（刷新会话、退出登录弹窗 `telegramLogout`）、气泡侧栏展开记忆键 `navigation.telegramSearchBubbleSidebarExpanded`（`ptilo_workspace_sites.dart:621`）以及全局设置中的 `download.saveWhileReading.telegram`（`FREYA_PTILO_DEFAULTS` 实测为 `true`）。
- **NSH 现状与未接线点**：
  - `nsh/packages/venire-ui/src/components/telegram/telegram_account.gen.tsx` 仍为空桩；`FREYA_PTILO_DEFAULTS` 与 `PtiloSettingsStoreAdapter.ts` **尚未定义上述 7 个 `telegram.*` 站点偏好键的默认模型与 UI 控件**。

### 7. Dock 定制（Desktop Rail & Mobile Floating Dock）
- **Flutter 真源**：
  - `vendor/ptilo/flutter/lib/shell/ptilo_standalone_site_shell.dart`：Telegram 与 X 共享 `PtiloStandaloneSiteShell`，桌面端复用 `VenireSidebar`（含窗口标题栏融合、气泡插槽、侧栏材质、底部快捷动作），移动端复用 `VenireFloatingNavigation`（支持滚动自动隐藏、键盘弹起隐藏、`PtiloBottomDockSuppressionScope` 抑制与右侧站点切换球）。
  - `vendor/ptilo/flutter/lib/features/dialogs/ptilo_dock_customization_dialog.dart:80-85, 108-109, 250-303`：
    - 桌面与移动默认入口均为 **`kDefaultTelegramPageIds = ['chats', 'messages', 'account', 'settings']`**（4 项，外加默认隐藏的 `browser`；对比 X 为 8 项桌面 / 5 项移动，对比 Pixiv 为 `recommend/discover/following/me`）。
    - 独立持久化于 `navigation.siteDockLayouts['telegram']`（`dockTabOrder`/`dockHiddenTabs`/`mobileDockTabOrder`/`mobileDockHiddenTabs`/`desktopActionIds`/`mobileActionIds`/`tabLayers`），与 Pixiv 及其他站点完全隔离。
  - `vendor/ptilo/flutter/lib/shell/ptilo_floating_bottom_dock.dart:46-47`：主图库 `_PtiloFloatingBottomDock` 对 `messaging`/`social` 返回空列表，由 `PtiloStandaloneSiteShell` 专属接管。
- **NSH 现状与未接线点**：
  - `nsh/packages/venire-ui/src/components/sites/site_archetype_config.ts:199-243`（`resolveSiteDockLayout`）存在**关键缺陷**：
    1. 当 `canonicalKey === "telegram"`（不在 `FREYA_SITE_DOCK_LAYOUTS` 中）时，回退读取 Pixiv 的 `dockTabOrder`（`["recommend", "discover", "following", "search", "me", "settings"]`）和 `mobileDockTabOrder`（`["recommend", "discover", "following", "me"]`）。
    2. `allowsTab` 对 `messaging` 放行了 `GLOBAL_SPINE_TABS`（`me`/`settings`）与非 `recommend` 的 `discover`/`following`/`search`，**完全违背 Flutter `PtiloSiteArchetype.messaging` 屏蔽图库脊柱、仅使用 `['chats', 'messages', 'account', 'settings']` 的规则**，导致 Telegram 桌面与移动 Dock 解析出错误的 Pixiv Tab。
  - `nsh/packages/site-shell/src/shell/ptilo_standalone_site_shell.gen.tsx` 仍为空桩，未复用 `VenireSidebar` 与 `VenireEnergyFloatingDock`。

## 推荐的一个可独立实施的最小改动与测试

在不依赖 Telegram 真实截图基线、也不触碰共享热点文件（`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`）的前提下，最小可独立落地改动聚焦于 `nsh/packages/venire-ui/src/components/sites/`：

1. **最小改动范围（3 处原子对齐）**：
   - `nsh/packages/venire-ui/src/components/sites/site_archetype_config.ts`：
     - 新增 `TELEGRAM_SITE_PRESET: SitePresetConfig`（对齐 `ptilo_site_archetype.dart:41-48, 268-277` 与 `ptilo_top_bar_config.dart:29, 60`：`canonicalKey: "telegram"`, `instanceId: "telegram"`, `providerId: "telegram"`, `name: "Telegram"`, `iconText: "TG"`, `subtitle: ""`, `archetype: "messaging"`, `archetypeBadge: "社交"`, `topBarPageId: "telegram"`, `defaultHomeTabName: "CHATS"`, `accentColor: "#229ED9"`, `homeFeeds: []`, `sorts: []`, `contentTypes: ["illustration", "video"]`）。
     - 修复 `resolveSiteDockLayout` 对独立消息原型（`archetype === "messaging"`）的回退逻辑：未配置 `FREYA_SITE_DOCK_LAYOUTS[canonicalKey]` 时，桌面与移动均回退到 Flutter `kDefaultTelegramPageIds = ["chats", "messages", "account", "settings"]`（中文标签 `对话`/`搜索`/`我的`/`设置`），不再误继承 Pixiv 的 `dockTabOrder`/`mobileDockTabOrder` 与图库全局脊柱 Tab。
   - `nsh/packages/venire-ui/src/components/sites/PtiloSiteGlyph.tsx`：
     - 1:1 移植 `_gSiteTelegram`（`vendor/ptilo/flutter/lib/shell/ptilo_site_glyphs.dart:574-585`）为 `drawTelegramGlyph`（闭合斜飞纸飞机轮廓 `(3.0,11.4)->(20.6,4.6)->(17.6,19.4)->(10.2,14.0)` + 中轴折痕 `(10.2,14.0)->(16.0,8.6)`），并在 `props.siteKey === "telegram" || props.siteKey === "tg"` 时分发绘制。
2. **配套最小测试**：
   - 在 `nsh/workbench/` 新增 `TelegramSiteConfig.test.tsx`（参照现有 `nsh/workbench/FeedCardsShowcase.test.tsx` / `TopBarShowcase.test.tsx` 风格），覆盖 4 项无头断言（同时复用已有 Group H 适配器验证集成契约）：
     1. `TELEGRAM_SITE_PRESET` 元数据校验（`canonicalKey === "telegram"`, `archetype === "messaging"`, `topBarPageId === "telegram"`, `defaultHomeTabName === "CHATS"`）；
     2. `resolveSiteDockLayout("telegram", "messaging")` 桌面端与移动端均精确返回 `["chats", "messages", "account", "settings"]` 4 项，不含 `recommend`/`discover`/`following`/`library` 等 Pixiv/图库 Tab；
     3. 渲染 `<PtiloSiteGlyph siteKey="telegram" ... />` 与 `<PtiloSiteGlyph siteKey="tg" ... />` 无异常；
     4. 渲染既有 `<TelegramFeedStatePane />`（含多图 `mediaCount: 3` 触发 `3P` `TelegramMediaGroupBadge`、转发来源、`#tag` 回调与错误重试态），验证 NSH 既有 Telegram 卡片原子组件与 `telegram_formatters`（`formatTelegramMediaGroupBadge`/`formatTelegramDuration`/`telegramErrorForCode`）无回归。

## 涉及改动文件

- 仅新增本交接文件：`nsh/migration/handoffs/20261227-0801_group-telegram-to-coordinator_nsh28-ui-diff-inventory.md`（未修改任何已有源码、配置或任务卡）。

## 需要对方处理的事项 / 共享文件变更单

- [ ] **看板重号澄清**：确认 `NSH-13`（`迁移设置` vs `Home-Discover`）与 `NSH-14`（`多站点适配总追踪` vs `Home-Recommend`）重号治理方案，明确 `NSH-28` 依赖的 `NSH-13` / `NSH-14` / `NSH-32` 收口口径。
- [ ] **确认最小改动放行**：确认是否批准 `group-telegram` 按上述最小改动方案先落地 `TELEGRAM_SITE_PRESET`、`resolveSiteDockLayout` 的 `messaging` 独立站点默认回退、`drawTelegramGlyph` 与 `TelegramSiteConfig.test.tsx`；若后续需从 `nsh/packages/venire-ui/src/index.ts` 导出 `telegram/` 与 `sites/` 模块，将另提共享文件变更单由 `coordinator` 统一合入。
- [ ] **AC #1 真实 App 基准截图采集**：待 Telegram 桌面端（`1920×1209`）与移动端（`585×1209`）真实截图落盘至 `nsh/migration/screenshots/flutter_latest/telegram/{desktop,mobile}/` 后，再推进 AC #3 完整适配（含 `PtiloStandaloneSiteShell`、会话列表/筛选、三视图切换、7 项 `telegram.*` 站点设置与详情字段接线）及 AC #4 4-Panel（`Match(<=12px) >= 95%`）验收。
