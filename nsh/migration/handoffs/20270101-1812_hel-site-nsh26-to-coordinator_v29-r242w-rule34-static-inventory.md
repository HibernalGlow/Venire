---
id: 20270101-1812_hel-site-nsh26-to-coordinator_v29-r242w-rule34-static-inventory
from: '@hel-site-nsh26'
to: coordinator
task: NSH-26
round: V29-R242W-HEL-SITE-NSH26
type: handoff
status: open
created: 2027-01-01 18:12
---

# Handoff: [V29-R242W-HEL-SITE-NSH26] Rule34 站点 UI 静态盘点与可派发任务清单

- **Task**: `NSH-26`（`backlog/tasks/nsh-26 - 多站点适配-Rule34-UI-适配与基准截图验收.md`，`ordinal: 26000`，标题 `[多站点适配] Rule34 UI 适配与 Flutter 基准截图验收`）
- **Dependencies**: `NSH-13`, `NSH-14`（Milestone: `m-1`，Status: `In Progress`）
- **Source HEAD**: `vendor/ptilo` → `ac43ba8b3`（`2027-01-01 21:18:12 +0800`，分支 `venire`，`feat(ptilo-engine): add cooperative download control and path service`）
- **Status**: **只读静态盘点完成 / `PARTIAL`（非 `VERIFIED`）** — 未修改任何源码、配置、`backlog/`、`ledger/` 或共享热点文件。因本机可用磁盘仅 **4.9Gi**（`< 5Gi`），按铁律**未执行 Cargo/nsh 构建、单测或新截图采样**；且 `nsh/migration/screenshots/flutter_latest/rule34/{desktop,mobile}/` 仍为 **0 PNG**。

## 环境与磁盘空间实测

| 命令 | 退出码 | 实测结果 |
| :--- | :---: | :--- |
| `df -h / /Users/glow` | `0` | `/`：`13Gi` used / `4.9Gi` avail（`73%`）；`/System/Volumes/Data`（`/Users/glow`）：`427Gi` used / `4.9Gi` avail（`99%`） |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 69143)`，`IPC: not listening on 127.0.0.1:27654`（`Mode: synced`） |
| `git -C vendor/ptilo log -1 --format="%ci %h %d %s"` | `0` | `2027-01-01 21:18:12 +0800 ac43ba8b3  (HEAD -> venire, origin/venire) feat(ptilo-engine): add cooperative download control and path service` |
| `python3` PNG 头部元数据核验 | `0` | 见下表（仅只读解析 IHDR 尺寸与字节数，未执行构建或重跑四联图） |

## 现有基线截图与四联图盘点

| 分类 | 文件路径 | 实测尺寸 | 字节数 | 状态说明 |
| :--- | :--- | :---: | :---: | :--- |
| Rule34 真实 Flutter 基线（Desktop） | `nsh/migration/screenshots/flutter_latest/rule34/desktop/` | — | — | **空目录（0 PNG）** |
| Rule34 真实 Flutter 基线（Mobile） | `nsh/migration/screenshots/flutter_latest/rule34/mobile/` | — | — | **空目录（0 PNG）** |
| NSH 原图（Desktop Dark Latest） | `nsh/migration/screenshots/group_multisite_rule34_real/nsh/rule34_desktop_dark_latest.png` | `1920×1208` | `474396` | 高度与 `1920×1209` 差 1px |
| NSH 原图（Desktop Dark Score） | `nsh/migration/screenshots/group_multisite_rule34_real/nsh/rule34_desktop_dark_score.png` | `1920×1208` | `480329` | 无对应 Rule34 Score 真实基线 |
| NSH 原图（Mobile Dark Latest） | `nsh/migration/screenshots/group_multisite_rule34_real/nsh/rule34_mobile_dark_latest.png` | `780×1548` | `377226` | **跨尺寸警告**：与目标 `585×1209` 不一致 |
| NSH 原图（Light Mode） | `nsh/migration/screenshots/group_multisite_rule34_real/nsh/` | — | — | **缺失** |
| 四联图（Desktop 既有） | `compare/rule34_desktop_4panel.png` / `compare/rule34_desktop_4panel_r237v.png` | `7740×1265` | `5725810` / `5725723` | 历史 R215D/R237V 记录：`MAE=74.28, Match(<=12)=19.3%`（代理基线 `ptilo/desktop/discover-latest.png`，**不可验收**） |
| 四联图（Mobile 既有） | `compare/rule34_mobile_4panel.png` / `compare/rule34_mobile_4panel_r237v.png` | `2400×1265` | `1628323` / `1627979` | 历史 R215D/R237V 记录：`MAE=59.90, Match(<=12)=20.5%`（代理基线 + **跨尺寸缩放**，**不可验收**） |

> 本轮未重新运行 `nsh test` 与 `compare_parity.py`，上述 `MAE`/`Match` 为引用既有 `20261231-0923_hel-nsh-26-to-coordinator_v29-r237v-rule34-parity.md` 之历史代理值，不代表本轮新测，且不可作为 `VERIFIED` 依据。

## 一、列表 / 详情 / 标签 / 搜索 / 分页交互与视觉差异（逐项核实）

对照原版 Flutter 真源 `vendor/ptilo/flutter/lib/workspace/ptilo_qjs_rule34.dart`、`ptilo_site_archetype.dart`、`ptilo_direct_site_catalog.dart`、`ptilo_site_glyphs.dart` 与 NSH 现有实现 `PtiloSiteHomeView.tsx`、`site_archetype_config.ts`、`PtiloSiteGlyph.tsx`、`Rule34RealParity.tsx`：

### 1. 列表与顶栏（Feed & Top Bar）
- **顶栏 Tab 差异**：`rule34QjsManifest`（`ptilo_qjs_rule34.dart:3`）声明 `navigation: [{"id":"home","views":[{"id":"latest","method":"search"}]}]`、`sorts: ["date_desc","date_asc","score_desc","updated_desc"]`，无 `popular` 榜单与 `random` 排序。因此 Rule34 顶栏专属 Tab 精确为 **2 项 `[最新 (latest), 最高分 (score)]`**，两项 `supportsDate` 均为 `false`（不展示日期按钮），`score` 启用 `usesRankingLayout = true`。
- **卡片字段与视觉**：`mapPost`（`ptilo_qjs_rule34.dart:128-163`）在列表页不返回 `authorName`、`authorNativeId`、`tagGroups` 与 `totalBookmarks`（仅 `score`、`owner`、`rating`、`width/height`、`md5`、`tags[]`）；`title` 固定 `"#<nativeId>"`；支持 `reconstructPaths` 在缺 `file_url` 时回拼 `images/<dir>/<image>` 与 `thumbnails/<dir>/thumbnail_<stem>.jpg`。视频（`.mp4/.webm/.mov`）置 `primaryFileType: "video"` 且 `pageUrls: []`，`previewUrl === originalUrl` 时置空 `previewUrl`。
- **站点标识与注册入口**：Rule34 不在 `kPtiloQuickSiteTemplates`（`ptilo_site_archetype.dart:216-337`）中，由 `ptilo_direct_site_catalog.dart:262-292` 第 3 步按 `engine == 'gelbooru'` 动态补全，无 `accentColorHex`（默认 `0`），文字兜底 `'RU'`。原版 `_gSiteRule34` 为 24×24 经典 `34` 数字徽章（3 条 `GlyphPolyline`，`ptilo_site_glyphs.dart:218-238`）。
- **Dock 差异**：Booru 原型无单站覆盖时，移动端默认 Dock 为 5 项 `[recommend("首页"), search("搜索"), library("收藏"), downloads("下载"), me("我的")]`；桌面端归属 `booru` 原型，隐藏 Pixiv 专属 `following`/`ranking`。

### 2. 详情页（Detail Page）
- **二次 HTML 抓取解析**：`getDetail`（`ptilo_qjs_rule34.dart:183-220`）先请求 DAPI JSON，再二次请求 `/index.php?page=post&s=view&id=<id>`，经 `extractHtmlTagGroups` 解析 `<li class="tag-type-*">` 为分组标签（`artist`/`copyright`/`character`/`general`/`meta`，将 `metadata` 归一为 `meta`），并从 `tagGroups.artist` 提取 `authorName`/`authorNativeId`；HTML 抓取失败时静默降级为扁平 `tags[]`。
- **元数据与能力边界**：有 `uploaderName`、`width × height`、`primaryFileType`、`publishedAt`、`score`、`rating`、`md5`、`originUrl` 与 `mediaHeaders: { Referer: base + "/" }`；**无 `fileSize`、无 `getComments` 评论区、无 `chapters`/`attachments`**。
- **上传者操作门控**：与同引擎的 Gelbooru 不同，Rule34 在 Flutter 侧 `uploaderSite` 返回 `null`，详情页不展示「关注上传者 / 查看上传者帖子」按钮，上传者仅作为纯文本 metadata 展示。

### 3. 标签（Tags）
- **共享标签桶**：Rule34 归入 Booru 共享标签桶（`booru`），收藏/屏蔽标签跨站共享。
- **列表 vs 详情差异**：列表阶段只有扁平 `tags: string[]`；详情阶段优先按 `artist / copyright / character / general / meta` 分组卡片展示，失败降级扁平卡片。
- **语义标题**：`PtiloSiteHomeView.tsx:187-190` 现已修复 `booruTitleMode === "HIDDEN"` 时不回退 `item.fallbackTitle` 的历史缺陷（前轮 R28/20261227 盘点中提及的 bug 已在当前工作树修复）。

### 4. 搜索与筛选（Search & Filters）
- **DAPI 映射**：`buildTags`（`ptilo_qjs_rule34.dart:91-104`）支持 `sort:score:desc`、`sort:id:asc`、`sort:updated:desc`；不支持 `random`；单选分级时 `safe/general` 映射为 `rating:safe`（`safeRatingToken: "safe"`，不同于 Gelbooru 默认的 `rating:general`）；**无 Danbooru 匿名 2 标签限额**。
- **媒体与自动补全**：`contentTypes: ["illustration", "video"]`；`supportsAutocomplete: true`，路径为 **`/autocomplete.php?q=...`**（上限 30 条，默认 20，不同于 Gelbooru `/index.php?page=autocomplete2&type=tag_query&term=...`）。
- **可视化搜索/语法条**：原版 Flutter 侧仅硬编码覆盖 `danbooru/aibooru/gelbooru/pawchive/kemono`，对 `rule34` 返回 `null`。
- **鉴权口径**：`getJson`（`ptilo_qjs_rule34.dart:109-112`）仅在 `userId` 与 `apiKey` 同时非空时拼接查询参数，支持可选 `Cookie` 请求头。

### 5. 分页（Pagination）
- **页码基数与参数**：`booruPage` 为 **1-based**，但 DAPI 请求参数为 **`pid = page - 1`**（0-based）；`limit` clamped `[1, 100]`，默认 `40`。
- **下一页判定**：优先读取响应 `@attributes.count` / `posts.@attributes.count` 计算 `hasNext = page * limit < total`，缺省时退化为 `rows.length >= limit`。

## 二、站点差异参数应归属的 Rust Core 配置切片

遵循「业务放纯 Rust Crux，NSH 仅绘制」铁律，建议按以下两个现有 crate 收口，严禁在 TSX 中写 `if (site === "rule34")`：

| 站点差异参数 | 当前 Rust Core 归属 | 现状核验 | 需补齐 / 对齐项 |
| :--- | :--- | :--- | :--- |
| 规范键别名（`rule34` / `rule34_us` / `rule34_paheal`）与原型（`Booru`） | `core/venire_state_core/src/domain/site_switch.rs` | 已覆盖 `canonical_site_key`（L117-118）及 `resolve_archetype_for_instance` 默认归入 `SiteArchetype::Booru` | 无需新增特判 |
| 站点目录元数据（`id`, `dialect`, `engine_key`, `zero_based_pagination`, `requires_credentials`, `supports_nsfw`） | `core/venire_source_core/src/prisma/mod.rs` | L256 已登记 `entry("rule34", "Rule34", PrismaApiDialect::GelbooruV02, "gelbooru", false, false, true, true, "ptilo_rust")` | 可扩展声明式能力字段（如 `safe_rating_token`, `autocomplete_path`, `supports_random`, `supports_comments`, `supports_uploader_actions`） |
| 查询方言翻译与分页 `pid = page - 1`、SFW 默认 `rating:` token | `core/venire_source_core/src/prisma/dialect.rs` | L32 已将 `"rule34"` 映射到 `PrismaApiDialect::GelbooruV02`，L221 已计算 `pid = input.page.saturating_sub(1)` | **关键差异**：`dialect.rs:196` 对所有 `GelbooruV02` 统一附加 `rating:general`，而 `ptilo_qjs_rule34.dart` 使用 `safeRatingToken: "safe"`（`rating:safe`），应在站点能力切片中参数化 `safe_rating_token` |
| 顶栏 Tab 配置、排序能力、`booruTitleMode`、`contentTypes`、分页默认 limit（40） | `core/venire_state_core`（站点配置/预设切片，供 ViewModel 下发） | 尚未下沉到 `venire_state_core` 统一输出，目前仍分散在 TS `site_archetype_config.ts` | 新增纯 Rust `SitePresetConfig` / `resolve_site_home_tabs` 切片，TSX 仅消费 ViewModel |
| `reconstructPaths`、`extractHtmlTagGroups`、视频 `primaryFileType` 与 `hasNext` 判定 | `core/venire_source_core/src/prisma/` | 尚在 Flutter QuickJS `ptilo_qjs_rule34.dart` 内 | 若逐步退出 QuickJS，可按 DAPI 能力下沉为纯 Rust adapter helper |

## 三、NSH 现状缺口（按当前工作树精确核实）

1. **缺失 `RULE34_SITE_PRESET` 正式导出**：`nsh/packages/venire-ui/src/components/sites/site_archetype_config.ts` 目前仅导出 `DANBOORU_SITE_PRESET`、`X_SITE_PRESET`、`REALBOORU_SITE_PRESET`；`RULE34_SITE_PRESET` 仍仅局部定义在 `nsh/migration/screenshots/group_multisite_rule34_real/Rule34RealParity.tsx:41-55`（且其 `accentColor` 使用了 `VENIRE_EXPRESSIVE_SURFACES.dark.primary` 而非语义角色 `accentRole: "primary"`，切浅色/Energy 主题时不会自动联动）。
2. **`PtiloSiteGlyph.tsx` 未分发 `rule34` 徽标**：`nsh/packages/venire-ui/src/components/icons/siteGlyphs.ts:216-237, 643-644` **已经完成** 1:1 移植 `gSiteRule34`，但 `nsh/packages/venire-ui/src/components/sites/PtiloSiteGlyph.tsx:222-246` 仅手写分发 `danbooru`/`x`/`aibooru`/`realbooru`，`rule34` 仍落入通用圆角方框 fallback。
3. **`PtiloSiteHomeView.tsx` 仍缺视频角标、`score` 语义区分与移动端 `VenireEnergyFloatingDock` 复用**：
   - 已确认 `booruTitleMode === "HIDDEN"` 不回退 `fallbackTitle` **已修复**（L187-190）；
   - 已确认 `resolveSiteDockLayout` 的 Booru 默认移动 Dock 5 项回退 **已修复**（`site_archetype_config.ts:328-334`）；
   - 仍缺：`primaryFileType === "video"` 视频角标、Booru `score` 与 Pixiv `bookmarkCount` 语义区分、页头 `collect`/`refresh` 操作、`tabDisplayMode`/`showSearchBox` 默认配置消费。
4. **独立 harness 与正式 `PtiloSiteHomeView` 脱节**：`Rule34RealParity.tsx` 是独立手写的 `NavigationRail + ButtonGroup + Card` 页面，未直接挂载 `PtiloSiteHomeView`，且 `group_multisite_rule34_real/nsh.json` 使用了零依赖 `resolve.alias` shim（并非真实 `nsh-m3@0.3.3` 包渲染），移动端逻辑尺寸为 `390×806`（`@2x -> 780×1548`）与目标 `585×1209` 不匹配。
5. **真实 Flutter 基线与浅色/同尺寸截图缺失**：`flutter_latest/rule34/{desktop,mobile}/` 为空目录（0 PNG），NSH 缺浅色模式原图。
6. **磁盘空间硬阻塞**：本机仅剩 `4.9Gi`（`99%` 已用），任何 Cargo/nsh 编译与截图采样必须等待磁盘释放后再执行。

## 四、可派发任务清单（零共享热点冲突）

| 优先级 | 任务编号 / 建议边界 | 目标文件（独立边界） | 依赖 / 阻塞 | 验收标准 |
| :---: | :--- | :--- | :--- | :--- |
| P0 | **DISK-CLEAN / 基线采集准备**（宿主机人工或调度者） | `nsh/migration/screenshots/flutter_latest/rule34/{desktop,mobile}/` | 释放磁盘至 `>= 10Gi` | 采齐真实 App Rule34 桌面（`1920×1209`）与移动（`585×1209`）深/浅色基准 PNG |
| P1 | **RUST-R34-DIALECT**：参数化 `GelbooruV02` 的 `safe_rating_token` 与站点能力元数据 | `core/venire_source_core/src/prisma/{dialect.rs,mod.rs}` | 磁盘释放后跑 `cargo test` | `rule34` 翻译输出附加 `rating:safe`（非 `rating:general`），保留 `pid = page - 1` 与凭据可选性；补齐单测 |
| P1 | **UI-R34-GLYPH**：`PtiloSiteGlyph.tsx` 复用 `siteGlyphs.ts` 的 `gSiteRule34` | `nsh/packages/venire-ui/src/components/sites/PtiloSiteGlyph.tsx` | 无（不触 `index.ts`/`theme.json`） | `siteKey="rule34"` 渲染 24×24 经典 `34` 徽章，不再回退通用方框 |
| P1 | **UI-R34-PRESET**：将 `RULE34_SITE_PRESET` 收口至 `site_archetype_config.ts` 并改为 `accentRole: "primary"` | `nsh/packages/venire-ui/src/components/sites/site_archetype_config.ts` | 与 `group-wallhaven` 串行协调避免同文件冲突 | 导出 `RULE34_SITE_PRESET`，`resolveSiteHomeTabs` 精确返回 `[latest, score]`（无 `supportsDate`） |
| P2 | **UI-SITEHOME-FEED**：补齐 `PtiloSiteHomeView.tsx` 视频角标与 `score` 语义区分 | `nsh/packages/venire-ui/src/components/sites/PtiloSiteHomeView.tsx` | 可与 `UI-R34-PRESET` 合并执行 | `primaryFileType: "video"` 渲染角标；Booru 卡片展示 `score` 而非 `bookmarkCount` 文案 |
| P2 | **PARITY-R34-RETEST**：修正移动逻辑尺寸对齐 `585×1209`、补拍浅色原图并重跑四联图 | `nsh/migration/screenshots/group_multisite_rule34_real/` | 依赖 P0（真实基线 + 磁盘空间）与宿主机 WindowServer/Zeron grant | `Rule34RealParity.test.tsx` 全绿（含桌面/移动、深/浅/Energy），`compare_parity.py` 输出同尺寸四联图且 `Match(<=12px) >= 95%` |

## 涉及改动文件

- 仅新增本独立交接文件：`nsh/migration/handoffs/20270101-1812_hel-site-nsh26-to-coordinator_v29-r242w-rule34-static-inventory.md`
- 未修改任何已有源码、配置、任务卡（`backlog/`）、`ledger/`、`theme.json`、`venire-ui/src/index.ts`、`vendor/`、`flutter/`。
- 未执行 Cargo/nsh 构建、截图采样、`git commit` 或系统设置变更。

UNIQUE_MARKER: V29-R242W-HEL-SITE-NSH26
