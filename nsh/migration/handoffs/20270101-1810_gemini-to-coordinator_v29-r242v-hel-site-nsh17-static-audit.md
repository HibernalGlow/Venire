# Handoff: V29-R242V-HEL-SITE-NSH17 (`gemini` → `coordinator`)

- **Marker**: `[V29-R242V-HEL-SITE-NSH17]`
- **Date**: 2027-01-01 18:10 PST
- **Task**: `NSH-17` — `[多站点适配] Coomer UI 适配与 Flutter 基准截图验收`（`ordinal: 17000`, `priority: medium`, `dependencies: [NSH-13, NSH-14]`, Backlog 状态：`In Progress`）
- **Mode**: **只读静态盘点**（未改动任何源码、配置、任务卡或共享热点文件；未执行 Cargo/nsh 构建或截图采样）
- **Status**: **`PARTIAL` / `BLOCKED`**（盘点已完成；本机可用磁盘仅 `4.9Gi` `<5Gi` 且缺真实 `flutter_latest/coomer/` 基准截图，严禁标为 `VERIFIED`）

## 1. 环境与只读约束核验

1. **磁盘空间**（`df -h / /Users/glow/Base/Code/Freya/Venire`，exit `0`）：
   - `/dev/disk3s1s1` (`/`): `460Gi` 总量 / `13Gi` 已用 / **`4.9Gi` 可用**（73%）
   - `/dev/disk3s5` (`/System/Volumes/Data`): `460Gi` 总量 / `427Gi` 已用 / **`4.9Gi` 可用**（99%）
   - 严格遵守 `<5Gi` 保护阈值：**未执行任何 `cargo`、`nsh build`、`nsh test` 或截图采样命令**。
2. **Zeron CLI 状态**（`/Users/glow/.local/zeron-cli/zeron status`，exit `0`）：
   - `Data dir: /Users/glow/.zeron` / `Mode: synced` / `Engine: running (pid 69143)` / `IPC: not listening on 127.0.0.1:27654`
3. **真源提交时间戳**（`git -C vendor/ptilo log -1`）：
   - `2026-12-16 00:05:00 +0800 164ec88b9  feat(workspace): 工作空间管理增强与站点分类及外站注册`（覆盖 `flutter/sites/coomer` 与 `flutter/lib/workspace/ptilo_qjs_coomer.dart`）
4. **基线截图现状**：
   - `nsh/migration/screenshots/flutter_latest/coomer/`：**不存在**（真实 Coomer Flutter 桌面 `1920×1209` / 移动 `585×1209` 基线仍缺失）。
   - `nsh/migration/screenshots/group_coomer/nsh/`：现有 5 张 **2026-12-28 10:16** 旧版截图（均早于 R26/R37 代码拆分，缺 `SearchBar`、媒体类型 Chips、分页栏、`Switch` 渲染与 `coomer_desktop_dark_error.png`）：
     - `coomer_desktop_dark_day.png` (`238K`, `1920×1210`)
     - `coomer_desktop_dark_following.png` (`215K`, `1920×1210`)
     - `coomer_desktop_dark_latest.png` (`232K`, `1920×1210`)
     - `coomer_desktop_light_day.png` (`236K`, `1920×1210`)
     - `coomer_mobile_dark_latest.png` (`171K`, `586×1210`)
   - `nsh/migration/screenshots/group_coomer/compare/`：现有 3 张 **2026-12-31 07:21** 跨站点诊断对比图（对比对象为 Ptilo/Pixiv 参考图，非真实 Coomer 基线）：
     - `coomer_vs_ptilo_ref_desktop_latest_4panel.png` (`5.3M`，历史记录 `MAE=73.66, Match(<=12)=16.9%`)
     - `coomer_vs_ptilo_ref_desktop_following_4panel.png` (`4.6M`，历史记录 `MAE=60.73, Match(<=12)=23.5%`)
     - `coomer_vs_ptilo_ref_mobile_latest_4panel.png` (`1.6M`，历史记录 `MAE=65.31, Match(<=12)=17.4%`)

## 2. 原版 Coomer（Flutter）与 NSH 现状逐项差异

真源依据：`vendor/ptilo/flutter/lib/workspace/ptilo_qjs_coomer.dart`、`vendor/ptilo/flutter/sites/coomer/index.ts`、`vendor/ptilo/flutter/lib/shell/ptilo_site_archetype.dart`、`vendor/ptilo/flutter/lib/shell/ptilo_site_top_tabs.dart`、`vendor/ptilo/flutter/lib/features/library/ptilo_pawchive_creators_view.dart`。

| 维度 | 原版 Coomer / Flutter 真源行为 | NSH 现状（`group_coomer` harness + 共享 `venire-ui`） | 交互/视觉差异与风险 |
| --- | --- | --- | --- |
| **列表与顶栏 (`home`)** | `ptilo_site_top_tabs.dart:71` 解析为 `[最新, 日榜, 周榜, 月榜]`（`popular` 接受 `period=day\|week\|month` 与可选 `date`）；支持榜单布局与普通瀑布流切换。`ptilo_site_logo.dart:46` 图标仍回退 `kemono.png`，而 `ptilo_site_glyphs.dart:348` 定义独立 `_gSiteCoomer`。 | `CoomerRealParity.tsx` 用 `ButtonGroup` 实现 `[最新, 日榜, 周榜, 月榜]` + 排名徽标 `#1`；但**缺少日期选择器（`date` 参数）与布局模式切换（瀑布流/单列流）**。旧版截图顶部显示工程键 `archiveHome`/`archiveFollowing`，且无 `SearchBar` 与媒体类型 Chips。 | 需补齐 `supportsDate` 日期筛选入口、布局切换与中文/语义化副标；移除顶栏裸露的内部 `pageId` 文本。 |
| **关注创作者列表 (`following`)** | `ptilo_pawchive_creators_view.dart:192-215` 使用响应式多列网格：`width >= 1040 ? 3 : width >= 600 ? 2 : 1`（`mainAxisExtent: 214`, spacing `12`）。卡片含 `VenireCreatorAvatar(size: 34)`（`${baseUrl}/icons/${service}/${id}`）、来源 `VenireBadge`、`chevronForward`、最多 `6` 张预览图（`take(6)`）；顶栏含计数徽标 `${creators.length}` 与「同步关注」按钮。 | `CoomerRealParity.tsx` 在桌面端 `1920px` 仍为**单列垂直堆叠**（目视 `coomer_desktop_dark_following.png` 确认）；卡片**无头像、无 `chevronForward`、预览图仅 2–3 张**；顶栏**缺计数徽标与「同步关注」按钮**。 | 高可见度视觉差异：桌面宽屏利用率低，交互缺点击跳转创作者主页（`openArtistBubble`）与同步触发入口。 |
| **详情页 (`detail`)** | `coomerQjsManifest` 声明 `contentTypes: ["article", "gallery", "video", "attachment"]`；`getDetail` 返回 `caption`（去 HTML）、`attachments`（含 `sizeBytes`/`previewOnly`/`kind`）、`authorAvatarUrl`、`sourceUrl`；并支持 `getComments`（树状 `parentId`）、`getRevisions`、`getRelated`（同创作者最多 12 篇）、`toggleFavorite`、`toggleFollow`、`buildWebLinks`。 | `group_coomer` **无详情抽屉/页面**，点击 `CoomerPostCard` 无交互；共享 `PtiloSiteHomeView.tsx` 亦未针对 `creator_archive` 渲染附件列表/修订记录/评论区。 | **功能缺口（P1）**：无法验收 Coomer 特有的多附件、文章正文、评论与修订记录展示。 |
| **标签与来源筛选 (`tags` / `service`)** | `resolvePtiloCreatorServiceTabs` 仅在来源数 `>= 2` 时生成 `['all', ...sorted.take(4)]`（按字母排序，最多展示 4 个来源）；`formatPtiloCreatorServiceLabel` 映射 `onlyfans`/`fansly`/`candfans` 等；`creatorTags` 返回创作者标签列表；帖子支持多标签 `tags`。 | `CoomerData.tsx` 固定写死 `COOMER_SERVICE_TABS = [all, onlyfans, fansly, candfans]`（未按实际数据动态生成与排序），`SAMPLE_POSTS` 含 `tags` 但卡片与筛选区**均未渲染标签 Chip**，也无 `creatorTags` 面板。 | 若账号关注来源超过 4 个或仅 1 个，硬编码 Tab 与 Flutter 行为不一致；缺标签点击反查交互。 |
| **搜索 (`search`)** | `parseSearchQuery`（`ptilo_qjs_coomer.dart:54-75`）支持混合语法：自由文本 `q` + `tag:<value>`（可多个）+ `service:<id>`；并支持 `searchHash`（64 位十六进制 SHA-256 哈希反查）。 | `CoomerRealParity.tsx` 仅做客户端 `.toLowerCase().includes(q)` 子串匹配；**未解析 `tag:` / `service:` 语法**，也**无 SHA-256 `searchHash` 入口**。 | 与原版搜索语义存在功能差异；业务解析逻辑应下沉 Rust Core，禁止在 TSX 手写正则。 |
| **分页 (`paging`)** | `paging(a)`（`ptilo_qjs_coomer.dart:38-42`）采用偏移量分页：**`pageSize = 50`、`o = (page - 1) * 50`**，返回 `hasNext` / `nextPage` / `nextOffset`。 | `CoomerData.tsx` 硬编码 `PAGE_SIZE = 4` 做本地 slice 演示；`CoomerRealParity.tsx` 虽有 `page-prev`/`page-next`（R26 新增），但 2026-12-28 截图未包含分页栏，且无 `offset` 语义。 | 测试演示数据量小可保留本地页大小配置，但状态契约必须显式包含 `page`、`page_size`（默认 50）、`offset` 与 `has_next`。 |
| **目录与快捷模板** | `ptilo_site_archetype.dart` 的 `kPtiloQuickSiteTemplates` **未列出 `coomer`**（仅列 `pawchive`、`kemono`）；`coomer` 通过 `ptilo_direct_site_catalog.dart:268` 自动补全注册。 | `nsh/packages/venire-ui/src/components/icons/siteGlyphs.ts:360,657-658` **已合入 `gSiteCoomer`（`case "coomer"`）**；`freya_defaults.ts:232` 已有 `saveWhileReading.coomer: true`；`ptilo_artist_platform_identities.tsx:18` 已有 `coomer: "Coomer"`。**但 `site_archetype_config.ts` 缺 `COOMER_SITE_PRESET`**。 | 修正旧 handoff 过期结论：`_gSiteCoomer` 无需再请求合入；真正缺口是 `COOMER_SITE_PRESET` 与共享 `creator_archive` 视图复用。 |

## 3. 站点差异参数应归属的 Rust Core 配置切片

遵循【架构铁律】：业务状态、过滤、排序、搜索词解析、分页偏移、句柄解析、响应式列数与站点能力参数全部下沉 `core/venire_state_core`，TSX 仅消费不可变 `revision` 快照。

- **现有已就绪切片（复用，不重复造轮子）**：
  - `core/venire_state_core/src/domain/site_switch.rs`：已将 `"coomer" | "prisma.coomer"` 映射为 `SiteArchetype::CreatorArchive`（含 `allows_tab`、`tab_label`、`classify_sidebar_section`）。
  - `core/venire_state_core/src/domain/detail_panel/translation.rs:98`：已将 `"kemono" | "coomer"` 映射为 `"creator_archive"`。
  - `core/venire_state_core/src/domain/pawchive_site.rs`：已提供 `creator_archive` 完整 Crux 切片范本（`PawchiveSitePreset`、`parse_creator_handle`、`resolve_creator_grid_columns`、`PawchiveEvent`、`PawchiveViewModel`、`revision` 递增）。
- **建议新增/演进切片（不直接复制第三份孤立文件）**：
  - **方案（推荐）**：将 `pawchive_site.rs` 的通用创作者归档逻辑抽为参数化配置切片（如 `core/venire_state_core/src/domain/creator_archive_site.rs` + 站点预设 `CreatorArchiveSiteConfig`），至少覆盖：
    1. **身份与展示配置**：`canonical_key`（`"coomer"`）、`instance_id`、`provider_id`、`display_name`（`"Coomer"`）、`archetype`（`CreatorArchive`）、`handle_prefix`（`"booru:coomer:"`）、`default_home_tab`（`"search"`）、`save_while_reading`（读取 `~/.freya` 默认值 `true`）。
    2. **导航与来源配置**：`home_tabs`（`latest/day/week/month`、`supports_date`、`uses_ranking_layout`）、`allowed_services`（`onlyfans/fansly/candfans/...`）、动态来源 Tab 推导规则（来源数 `>= 2` 时取 `['all', ...sorted.take(4)]`）。
    3. **内容与筛选配置**：`content_types`（`article/gallery/video/attachment`）、`tag:` / `service:` 搜索词解析器、SHA-256 `search_hash` 校验器。
    4. **分页与布局配置**：`page_size`（默认 `50`，支持测试注入覆盖）、`offset = (page - 1) * page_size`、`has_next`、`creator_grid_columns(width)`（`>=1040→3, >=600→2, else 1`）、`creator_preview_limit`（`6`）。
    5. **账号与错误态状态机**：`logged_in` / `busy` / `sync_follows` / `favorites` / `data_state (ready|empty|error)` / `RetryLoad` / `ResetFilters`。

## 4. NSH 现状缺口汇总

1. **架构缺口（P0）**：`CoomerRealParity.tsx` 仍使用 TSX `signal()` 承担全部过滤、排序、搜索、分页与错误态逻辑，未接入 `core/venire_state_core` Crux ViewModel。
2. **共享配置缺口（P1）**：`nsh/packages/venire-ui/src/components/sites/site_archetype_config.ts` 缺 `COOMER_SITE_PRESET`；`PtiloSiteHomeView.tsx` 仅面向 `booru`（G/S/Q/E 评级条），未支持 `creator_archive` 的来源/媒体筛选与创作者目录视图。
3. **UI 与交互缺口（P1）**：
   - `following` 页缺少 1/2/3 列响应式网格、创作者头像、预览图上限 6、计数徽标与「同步关注」按钮；
   - `home` 页缺少日期筛选（`day/week/month`）与布局切换，顶栏误露内部键名 `archiveHome`/`archiveFollowing`；
   - 缺少投稿详情页/抽屉（正文/附件/评论/修订/相关作品）及 `tag:`/`service:`/`searchHash` 搜索入口；
   - 现有 `group_coomer/nsh/*.png` 为 **2026-12-28** 过期截图（缺少 R26/R37 新增的 `SearchBar`、媒体 Chips、分页栏、`Switch` 和错误态截图）。
4. **验收证据缺口（阻塞 `VERIFIED`）**：
   - 真实 `nsh/migration/screenshots/flutter_latest/coomer/{desktop,mobile}/` 缺失；
   - 本机可用磁盘 `4.9Gi` `<5Gi`，本轮严禁构建与采样。

## 5. 可派发任务清单（按依赖与解阻顺序）

| 序号 | 建议任务 / 负责人 | 改动范围 | 核心交付 | 依赖 / 门禁 |
| :---: | --- | --- | --- | --- |
| **T1** | `group-core`：抽离通用 `creator_archive` 配置切片并注册 `coomer` | `core/venire_state_core/src/domain/` | 参数化 `CreatorArchiveSiteConfig`（含 `coomer` 预设）、`parse_search_query`、`search_hash` 校验、offset=50 分页、`resolve_creator_service_tabs` 及 Rust 单测 | 可先行（纯代码，磁盘释放 `>=5Gi` 后跑 `cargo test`） |
| **T2** | `coordinator`：补齐共享 `site_archetype_config.ts` 中 `COOMER_SITE_PRESET` | `nsh/packages/venire-ui/src/components/sites/site_archetype_config.ts` | 声明式 `COOMER_SITE_PRESET`（`coomer` 预设、默认 `saveWhileReading: true`、来源与内容类型配置）；复用已合入的 `siteGlyphs.ts` `gSiteCoomer` | 热点文件由 `coordinator` 独占合入 |
| **T3** | `group-coomer`：NSH 视图改接 Crux ViewModel 并补齐 UI 差异 | `nsh/migration/screenshots/group_coomer/` 或共享 `creator_archive` 视图 | 移除 TSX 平行业务状态；补齐 `following` 1/2/3 列网格+头像+同步关注+计数徽标、`home` 日期选择/去裸 `pageId`、详情抽屉（正文/附件/评论/修订）与 `tag:`/`service:` 搜索提示 | 依赖 T1/T2；磁盘 `>=5Gi` 后执行 `nsh test --target macos --offline` |
| **T4** | `coordinator` / 真机采样：采集真实 Coomer Flutter 基准图 | `nsh/migration/screenshots/flutter_latest/coomer/{desktop,mobile}/` | 真实 App 同尺寸（`1920×1209` / `585×1209`）、同主题、同状态截图落盘 | 需磁盘释放 `>=5Gi` + 可用 Coomer 数据源/夹具 |
| **T5** | `group-coomer`：重采 NSH 全状态截图并执行四联对比 | `nsh/migration/screenshots/group_coomer/{nsh,compare}/` | 补齐最新 `home`/`day`/`light`/`following`/`mobile`/`error` 截图，跑 `compare_parity.py` 产出真实 Coomer 四联图并记录 `MAE` 与 `Match(<=12)>=95%` | 依赖 T3/T4，完成后才可申请 `VERIFIED` |
