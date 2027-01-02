---
from: group-realbooru-r242w
to: coordinator
date: 2027-01-01 18:12
scope: NSH-25
status: partial
---

# Handoff: [V29-R242W-HEL-SITE-NSH25] Realbooru 站点 UI 只读静态盘点、Rust Core 配置切片归属与可派发任务清单

- **任务唯一标记**: `V29-R242W-HEL-SITE-NSH25`
- **Task**: `NSH-25`（`backlog/tasks/nsh-25 - 多站点适配-Realbooru-UI-适配与基准截图验收.md`，`ordinal: 25000`，依赖 `NSH-13` / `NSH-14`，状态保持 `In Progress` / `PARTIAL`）
- **本轮约束**: **只读静态盘点**，不改代码、不触共享热点文件、严禁 Cargo/`nsh` 构建或截图采样
- **严格声明**: **未标 `VERIFIED`**；本轮未采集新截图、未生成四联图、未伪造 MAE/Match 指标。

## 1. 环境与磁盘门禁实测

| 检查项 | 命令 | 退出码 | 实测结果 |
| --- | --- | ---: | --- |
| 磁盘可用空间 | `df -h /Users/glow/Base/Code/Freya/Venire` | `0` | `/dev/disk3s5 460Gi Used:427Gi Avail:4.9Gi Capacity:99%`（`<5Gi`，触发禁构建/禁采样门禁） |
| Zeron CLI 状态 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 69143)`；**`IPC: not listening on 127.0.0.1:27654`** |

## 2. 基线与现有截图资产盘点

| 目录 / 文件 | 实测状态 | 备注 |
| --- | --- | --- |
| `nsh/migration/screenshots/flutter_latest/realbooru/desktop/` | **0 PNG（空）** | 缺真实 App 桌面端基线（目标 `1920×1209`） |
| `nsh/migration/screenshots/flutter_latest/realbooru/mobile/` | **0 PNG（空）** | 缺真实 App 移动端基线（目标 `585×1209`） |
| `nsh/migration/screenshots/group_multisite_realbooru_real/compare/` | **0 PNG（空）** | 缺同构 Flutter 基线，未产出四联图 |
| `nsh/migration/screenshots/group_multisite_realbooru_real/nsh/realbooru_desktop_dark_latest.png` | 559,344 B（2026-12-28） | 历史快照 `1920×1208`（比目标少 1px 高） |
| `nsh/migration/screenshots/group_multisite_realbooru_real/nsh/realbooru_desktop_dark_score.png` | 485,835 B（2026-12-28） | 历史快照 `1920×1208` |
| `nsh/migration/screenshots/group_multisite_realbooru_real/nsh/realbooru_desktop_light_score.png` | 488,416 B（2026-12-28） | 历史快照 `1920×1208` |
| `nsh/migration/screenshots/group_multisite_realbooru_real/nsh/realbooru_mobile_dark_latest.png` | 380,800 B（2026-12-28） | 历史快照 `780×1548`（与移动目标 `585×1209` 不一致） |

## 3. 原版 Realbooru 源码 vs NSH 现状：五维交互与视觉差异

真源依据：`vendor/ptilo/flutter/lib/workspace/ptilo_qjs_realbooru.dart`、`vendor/ptilo/flutter/sites/realbooru/index.ts`、`site_archetype_config.ts`、`PtiloSiteGlyph.tsx`、`PtiloSiteHomeView.tsx`、`RealbooruRealParity.tsx`。

| 维度 | 原版 Realbooru（Flutter / DAPI 源码真源） | NSH 现状（`venire-ui` / Harness） | 关键差异与风险 |
| --- | --- | --- | --- |
| **列表（List / Feed）** | `archetype: "booru"`、`contentTypes: ["illustration", "video"]`；列表项 `title: "#<id>"`、`authorName: ""`、`uploaderName: owner`、`isR18: explicit \| questionable`；支持 `reconstructPaths` 回退与 `Referer: base + "/"`；视频无缩略图时 `previewUrl: ""`、`pageUrls: []`；`booruTitleMode: "HIDDEN"` 时强制隐藏 `#id` | `PtiloSiteHomeView.tsx` 已修复 `HIDDEN` 模式不泄露 `fallbackTitle`（L199-203），已接入 `nsh-m3@0.3.3`（`Button`/`ButtonGroup`/`Card`/`Chip`） | ① 尚未区分 `primaryFileType === "video"` 的视频角标/占位；② 未处理空 `artistName` 时的作者行降级；③ 顶栏缺 `collect`（入池）与 `refresh`（刷新）操作；④ 移动端底栏为内联胶囊，未复用 `VenireEnergyFloatingDock`；⑤ `PtiloSiteGlyph.tsx` 与 `icons/siteGlyphs.ts` 双份维护 `realbooru` RB 折线图标 |
| **详情（Detail）** | `getDetail` 先查 DAPI JSON，再抓 HTML（`/index.php?page=post&s=view&id=<id>`）用 `extractHtmlTagGroups` 解析 `artist`/`copyright`/`character`/`general`/`meta` 分组并回填 `authorName`，失败静默降级为扁平 `tags`；展示 `uploader`/`width×height`/`primaryFileType`/`publishedAt`/`score`/`rating`/`MD5`/`originUrl`；**无 `getComments` 能力**，**不展示关注上传者按钮** | 仅完成首页 Harness（`PtiloSiteHomeView`）；详情侧 `ptilo_site_detail.gen.tsx` 等未接通 Realbooru 外站分组标签、元数据条及「无评论区/无上传者关注按钮」的条件门控 | 详情页与列表页能力差异未在 NSH 侧闭环，缺 HTML 分组降级契约测试 |
| **标签（Tags）** | `supportsAutocomplete: false`（区别于 Gelbooru/Safebooru/Rule34 的 `true`）；`kPtiloSharedBooruTagSites` 将 `realbooru` 合并进 `booru` 共享标签收藏/屏蔽桶；无匿名 2 标签限额 | `site_archetype_config.ts` 的 `REALBOORU_SITE_PRESET` 未显式声明 `supportsAutocomplete: false` 与共享标签桶标识 | 自动补全降级开关与 `booru` 共享桶规则未结构化下沉 |
| **搜索与评级（Search）** | 顶栏固定 2 Tab **`[最新 (latest), 最高分 (score)]`**（无 `popular` 日/周/月榜、无 `random`、无 `fav_desc`、`supportsDate: false`）；支持 `date_desc`、`date_asc`（`sort:id:asc`）、`score_desc`（`sort:score:desc`）、`updated_desc`（`sort:updated:desc`）；**仅 3 级评级（`safe`/`questionable`/`explicit`），不支持 `sensitive`**（`ptiloSupportsSensitiveRating('realbooru') == false`）；无可视化搜索生成器与语法引导条 | ① 2-Tab 契约已正确解析（无日/周/月榜/随机/日期按钮）；② **缺陷**：`REALBOORU_SITE_PRESET.defaultMaxRating` 写为 `"SENSITIVE"`（L187），与原版不支持 `sensitive` 冲突；③ `SITE_RATING_FILTER_OPTIONS` 含 `S`（敏感）芯片，未按站点能力过滤 | `defaultMaxRating` 语义冲突 + 搜索页未对 `realbooru` 隐藏 `S` 级筛选与自动补全请求 |
| **分页（Pagination）** | DAPI `pid = page - 1`、`limit` 1..100 默认 40；`hasNext = total != null ? page * limit < total : rows.length >= limit`；支持 `nextPage` | `PtiloSiteHomeView.tsx` 使用组件内 `const localPage = signal(1)` 夹逼在 `[1, totalPages]`（默认写死 `3`），未接 `booru.search` 的 `pid`/`limit`/`hasNext` | **违反 Crux 铁律**：分页/筛选/布局/Tab/收藏均在 TSX `signal(...)` 内维护平行状态 |

## 4. 站点差异参数应归属的 Rust Core 配置切片（`core/venire_state_core`）

现状核查（`grep` + `list_dir` 实测）：
- `core/venire_state_core/src/domain/detail_panel/translation.rs:94` 已有 `"safebooru" | "rule34" | "realbooru" | "tbib" => "gelbooru"` 映射。
- `core/venire_state_core/src/domain/site_switch.rs` 已覆盖 `canonical_site_key`（`"booru.realbooru"` → `"realbooru"`）及 `SiteArchetype::Booru` 路由门控。
- `core/venire_state_core/src/domain/search_workspace.rs` 的 `SearchSource` 枚举目前仅含 `Pixiv / Danbooru / Gelbooru / Yandere / Konachan`，**缺少 `Realbooru`**。
- `core/venire_state_core/src/domain/` 已有站点专属 Crux 切片 `anime_pictures_site.rs`、`booruflow_site.rs`、`pawchive_site.rs`，**尚无 `realbooru_site.rs`（或通用 `dapi_booru_site.rs`）切片**。

建议按「参数声明 → 纯 Rust 切片 → ViewModel 快照」归属如下：

| 差异参数 / 状态 | 归属 Rust Core 切片 | 下沉内容（纯 Rust Crux，无 UI 依赖） |
| --- | --- | --- |
| 站点身份、引擎映射、原型路由、Dock 默认序列 | `domain/site_switch.rs`（复用扩展） | `realbooru` → `provider_id: "gelbooru"`、`SiteArchetype::Booru`、`booruHome`、默认移动 Dock `["recommend", "search", "library", "downloads", "me"]` |
| DAPI 协议能力矩阵（排序、评级、自动补全、评论、上传者关注、内容类型、分页规则、HTML 标签分组降级、共享标签桶） | **建议新增** `domain/realbooru_site.rs`（或 `domain/dapi_booru_site.rs` 供 `realbooru`/`safebooru`/`rule34` 复用） | `api_version: 1`、`safe_rating_token: "safe"`、`supported_ratings: [General, Questionable, Explicit]`（禁 `Sensitive`）、`supports_autocomplete: false`、`supports_comments: false`、`supports_uploader_follow: false`、`shared_tag_bucket: "booru"`、`sorts: [date_desc, date_asc, score_desc, updated_desc]`、`pid = page - 1`、`limit = 40`、`has_next` 与 `revision` 单调递增 `ViewModel` |
| 搜索方言与请求构造 | `domain/search_workspace.rs`（最小扩展） | `SearchSource::Realbooru`（`engine() => "gelbooru"`、`preset_group_label() => "Realbooru 预设"`），屏蔽 `sensitive` 过滤与自动补全请求 |
| 顶栏作用域与按钮编排 | `domain/top_bar_config.rs`（已有） | 复用 `booruHome` 作用域，配置 `collect` / `refresh` / `search` / `layout` 动作及禁用 `date` 选择器 |
| 认证与站点专属设置项 | `domain/settings_schema.rs`（已有，待补键） | `booru.site.realbooru.{baseUrl,userId,apiKey,cookie}`、`authStyle: apiKeyUserId`、`officialLoginUrl: null`、`authHint: null` |

## 5. NSH 现状缺口汇总（按优先级）

1. **P0（基线与环境阻塞）**：
   - `flutter_latest/realbooru/{desktop,mobile}/` 仍为 0 PNG，无法执行同构 4-Panel 像素比对（`Match(<=12px) >= 95%`）。
   - 本机磁盘 `4.9Gi`（`<5Gi`）且 `zeron` IPC `127.0.0.1:27654` 未监听，禁止构建与截图采样。
2. **P1（配置语义冲突与架构债）**：
   - `REALBOORU_SITE_PRESET.defaultMaxRating` 为 `"SENSITIVE"`，与原版 `ptiloSupportsSensitiveRating('realbooru') == false` 冲突；`SITE_RATING_FILTER_OPTIONS` 未屏蔽 `S`。
   - `PtiloSiteHomeView.tsx` 仍持有 `selectedTabId`/`selectedDate`/`ratingFilter`/`localPage`/`layoutMode`/`bookmarkedIds` 等 TSX 并行业务状态，未切到纯 Rust Crux `ViewModel`。
   - 缺少 `realbooru_site.rs`（或通用 `dapi_booru_site.rs`）及 `SearchSource::Realbooru`。
3. **P2（UI 细节与组件复用缺口）**：
   - `PtiloSiteHomeView.tsx` 缺少 `collect`/`refresh` 顶栏动作、`video` 角标与空 `artistName` 降级、未复用 `VenireEnergyFloatingDock`。
   - 详情页未闭环外站 HTML 标签分组降级、元数据条、隐藏评论区与上传者关注按钮。
   - `RealbooruRealParity.test.tsx` 移动视口为 `390×806`（历史 PNG `780×1548`），需对齐移动基准 `585×1209`（DPR 明确）。
   - `PtiloSiteGlyph.tsx` 与 `icons/siteGlyphs.ts` 双份维护 `realbooru` 图标，建议收敛单一真源。

## 6. 可派发任务清单（待磁盘释放 `>=5Gi` 后执行）

1. **`[Core-1]` 新增 `domain/dapi_booru_site.rs` 或 `domain/realbooru_site.rs`（纯 Rust Crux 切片 + 单测）**
   - 归属：`core/venire_state_core/src/domain/`（独立新文件 + `mod.rs` 登记需 coordinator）。
   - 验收：覆盖 `Realbooru` 3 级评级、2 Tab、4 排序、`supports_autocomplete = false`、`supports_comments = false`、`supports_uploader_follow = false`、`pid = page - 1` 分页边界与 `revision` 单调递增单测。
2. **`[Core-2]` 扩展 `SearchSource::Realbooru`（`domain/search_workspace.rs`）**
   - 验收：`provider_id == "realbooru"`、`engine == "gelbooru"`，搜索请求拼装过滤 `sensitive` 与无自动补全。
3. **`[UI-1]` 修正 `REALBOORU_SITE_PRESET` 与 `SITE_RATING_FILTER_OPTIONS` 按站点能力过滤**
   - 归属：`nsh/packages/venire-ui/src/components/sites/site_archetype_config.ts`、`PtiloSiteHomeView.tsx`。
   - 验收：`defaultMaxRating` 修正为 `"GENERAL"`（或基于 `supportedRatings` 约束为 `G/Q/E`），`realbooru` 不显示 `S` 级筛选芯片，收敛 `PtiloSiteGlyph.tsx` 与 `icons/siteGlyphs.ts` 双份图标。
4. **`[UI-2]` `PtiloSiteHomeView` 瘦身并接线 Rust Core ViewModel + 补齐缺口**
   - 验收：移除并行 `localPage`/`ratingFilter` 业务状态，改由 Rust Core 快照驱动；补 `collect`/`refresh`、`video` 标记、空 `artistName` 降级、复用 `VenireEnergyFloatingDock`。
5. **`[Verify-1]` 采集真实 App 基线并完成 4-Panel 验收（解锁条件：磁盘可用 `>=5Gi` 且宿主 GUI / Zeron IPC 恢复）**
   - 采集桌面 `1920×1209` 与移动 `585×1209` 真实 Flutter 截图落盘至 `flutter_latest/realbooru/{desktop,mobile}/`。
   - 复跑 `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline RealbooruRealParity.test.tsx`。
   - 使用 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py "<flutter>" "<nsh>" "<out>" "<title>"` 产出四联图并记录实测 MAE / Match(<=12)。

## 7. 边界确认

- 仅新增本交接文件：`nsh/migration/handoffs/20270101-1812_group-realbooru-to-coordinator_v29-r242w-hel-site-nsh25.md`。
- 未修改任何源码、配置、任务卡或共享热点文件（`App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`）。
- 未执行 Cargo/`nsh` 构建或截图采样；未修改系统设置、未重启应用、未打开新标签、未触碰 Telegram/浏览器/Quill 会话。
