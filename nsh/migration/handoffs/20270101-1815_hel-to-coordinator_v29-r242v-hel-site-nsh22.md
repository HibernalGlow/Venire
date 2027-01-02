# NSH-22 站点 UI 静态盘点交接（V29-R242V-HEL-SITE-NSH22）

- **唯一任务标记**：`V29-R242V-HEL-SITE-NSH22`
- **关联 Backlog 卡片**：`NSH-22`（`backlog/tasks/nsh-22 - 多站点适配-Konachan-UI-适配与基准截图验收.md`，`ordinal: 22000`，`milestone: m-1`，`priority: medium`，`dependencies: ['NSH-13', 'NSH-14']`，当前卡片状态 `In Progress`，assignee `@group-konachan`）
- **交接方向**：`hel -> coordinator`
- **执行模式**：严格只读静态盘点（未修改任何源码、`backlog/`、`nsh/theme.json`、`App.tsx`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`；未执行 `git commit`）
- **当前结论状态**：**`PARTIAL / BLOCKED`（严禁标记 `VERIFIED`）**
- **磁盘与环境实测**：
  - `df -h /` → `/dev/disk3s1s1 460Gi 13Gi 4.9Gi 73% /`（可用 **`4.9Gi` < 5Gi**，按铁律严禁执行 Cargo / `nsh` 构建与截图采样）
  - `/Users/glow/.local/zeron-cli/zeron status` → `Mode: synced`，`Engine: running (pid 69143)`，`IPC: not listening on 127.0.0.1:27654`（本轮纯静态盘点不依赖 IPC）
  - 本轮未触碰用户原生 Telegram 对话及其远程浏览器/Quill 会话

---

## 1. 源码新鲜度与基准截图现状

- **原版源码基线**：`vendor/ptilo` 分支 `venire`，`HEAD = 27bc6bf9c`（`2026-12-26 13:16:31 +0800`）；Konachan 目标 Dart 文件最后提交 `97efe322f`（`2026-12-21 14:19:41 +0800`）。
- **核心已读原版源码**：
  - `vendor/ptilo/flutter/lib/shell/ptilo_site_archetype.dart:308-317`
  - `vendor/ptilo/flutter/lib/workspace/ptilo_qjs_konachan.dart`
  - `vendor/ptilo/flutter/lib/shell/ptilo_site_glyphs.dart:163-174`
  - `vendor/ptilo/flutter/lib/shell/ptilo_site_top_tabs.dart:68-163`
  - `vendor/ptilo/flutter/lib/shell/ptilo_site_logo.dart:47`
- **Flutter 原版基准截图（缺失 · 硬阻塞）**：
  - `nsh/migration/screenshots/flutter_latest/konachan/{desktop,mobile}/` **不存在**。
  - 仅存在 `nsh/migration/screenshots/flutter_latest/ptilo/{desktop,mobile}/`（Pixiv 主站）及 `flutter_latest/safebooru/{desktop,mobile}/safebooru_dark_latest.png`（Safebooru 参考）。
- **既有 NSH 截图与诊断四联图（来自前序 R240C 交接 `20270102-0540_worker-to-coordinator_v29-r240c-hel-site-konachan.md`，本轮未重采）**：
  - NSH 截图（10 张，位于 `nsh/migration/screenshots/group_konachan_r240c/nsh/`）：
    - `konachan_desktop_dark_latest.png` (274,161 B)
    - `konachan_desktop_dark_day_dated.png` (242,189 B)
    - `konachan_desktop_dark_detail_contract.png` (258,082 B)
    - `konachan_desktop_dark_empty.png` (148,816 B)
    - `konachan_desktop_dark_error.png` (154,666 B)
    - `konachan_desktop_light_day.png` (234,068 B)
    - `konachan_desktop_energy_dark.png` (234,538 B)
    - `konachan_desktop_energy_light.png` (234,535 B)
    - `konachan_mobile_dark_latest.png` (104,525 B)
    - `konachan_mobile_light_latest.png` (104,525 B)
  - **诊断性四联图（对比 Safebooru 参考，非真实 Konachan Flutter 基线，不构成验收依据）**：
    - `nsh/migration/screenshots/group_konachan_r240c/compare/konachan_vs_safebooru_ref_desktop_dark.png`：`MAE = 35.33`，`Match(<=12) = 46.7%`
    - `nsh/migration/screenshots/group_konachan_r240c/compare/konachan_vs_safebooru_ref_mobile_dark.png`：`MAE = 52.84`，`Match(<=12) = 34.0%`
  - **已知 R240C 视觉缺陷**：
    1. `konachan_desktop_light_day.png` 徽章显示 `常规 · 亮`，但页面背景/文字色板未在 shim `ThemeProvider` 下重绘。
    2. `konachan_mobile_dark_latest.png` 仍保留桌面 `NavigationRail`（已确认是 R240C shim 包装器首帧静态求值 `const compact = props.isCompact()` 所致；而 `PtiloSiteHomeView.tsx:135` 本身是响应式的 `() => (props.isCompact ? props.isCompact() : false)`）。

---

## 2. 逐项 UI 与交互差异矩阵（Konachan / Moebooru vs Pixiv vs Danbooru）

| 维度 | Konachan (Moebooru，原版 Dart 事实) | Pixiv 主站 | Danbooru (`danbooru_v2`) | UI / 交互差异与 NSH 影响 |
|---|---|---|---|---|
| **站点标识与图标** | `id: 'konachan'`, `icon: 'KC'`, `subtitle: '高清壁纸 · Moebooru'`, `instanceId: 'booru.konachan'`, `accentColorArgb: 0xFF8B4F9E`, `_gSiteKonachan` 几何 `K` + `(17.8,12.0,r=1.3)` 圆点 | 品牌 P 标 + `pixiv` 原型 | `DB` + `danbooru` 标 | `siteGlyphs.ts` 已有 `gSiteKonachan`，但 `PtiloSiteGlyph.tsx` 缺少 `konachan`/`konachan_com` 分支，`search_tokens.ts:154` 错用 `"globe"` |
| **列表（List）顶部 Tab** | `navigation[0].views`: `[latest, day, week, month]`，经 `resolvePtiloSiteHomeTabs` 最多 5 项：`[最新, 日榜, 周榜, 月榜, 随机]`；`day/week/month` 开启 `usesRankingLayout: true` 与 `supportsDate: true` | 推荐 / 关注 / 排行榜 / 发现 | `latest, day, week, month` + `random`（结构一致，但 `DANBOORU_SITE_PRESET` 有 `anonymousTagLimit: 2`） | `site_archetype_config.ts` 缺少 `KONACHAN_SITE_PRESET`；`popular` 无日期时走 `/post/popular_recent.json?period=1d\|1w\|1m`，有日期时走 `/post/popular_by_{day\|week\|month}.json?year=&month=&day=` |
| **列表评级筛选** | 3 档 token：`safe/general -> "s"`, `sensitive/questionable -> "q"`, `explicit -> "e"`；`isR18 = (explicit \|\| questionable)` | 全年龄 / R-18 / R-18G | 4 档：`G / S / Q / E` | 当前 `SITE_RATING_FILTER_OPTIONS` 硬编码 4 档 `ALL/G/S/Q/E`，Konachan 需映射为 3 档语义或隐藏独立 `S` 档以免误导 |
| **详情（Detail）字段** | 先 `GET /post.json?tags=id:{id}&limit=1`，再可选 `api_version=2&include_tags=1` 取 `v2.tags`；`post.author` 映射为 **`uploaderName`**（非 `authorName`）；真实画师从 `tagGroups.artist` 提取并过滤 `unknown_artist` / `artist_unknown` / `artist_request` / `anonymous_artist` | 标题、画师、收藏数、作品说明、多页 P 数 | 标准 `tag_string_artist` / `character` / `copyright` | 详情面板必须区分 `uploaderName` 与真实画师 `authorName`；保留 `sourceUrl` (`/post/show/{id}`)、`originUrl` (`p.source`)、`md5`、`fileSize`、`width×height`、`score` 及 `mediaHeaders: { Referer: base + "/" }` |
| **标签（Tags）分类与补全** | `v2.tags` 的 `"faults"` 与 `"style"` 折叠进 `"meta"`；自动补全 `GET /tag.json?name={q}*&order=count&limit=1..30`（默认 `20`），返回 `{ name, label, category: t.type, postCount: t.count }` | 中日双语自由标签 + 百科 | 完整 `general / artist / copyright / character / meta` + Wiki | 需在标签分类映射中保留 Moebooru 的 `faults/style -> meta` 折叠规则；自动补全需走前缀通配 `name={q}*` |
| **搜索（Search）排序与限制** | `sorts`: `["date_desc", "date_asc", "score_desc", "random"]`（内部映射 `date_desc: ""`, `date_asc: "id"`, `score_desc: "score"`, `random: "random"`）；**无匿名 2 标签上限** | 关键字、排序、时间窗、热度区间 | `date_desc/asc, score_desc, updated_desc, fav_desc, random`；匿名 **2 标签限制** | Konachan 不能复用 Danbooru 的 `anonymousTagLimit: 2`；`rating:` 与 `order:` 需由 Rust Core 统一拼接至空格分隔 `tags` 参数 |
| **分页（Pagination）** | **1-based** (`booruPage`, `page>=1`)，`limit` 钳位 `1..100`（默认 `40`）；普通搜索 `hasNext = rows.length >= limit`, `nextPage = page + 1`；**榜单（`popular`）在 `page > 1` 强制返回空且 `hasNext: false`** | 游标 / `offset` | 1-based 或 `b<id>/a<id>` 游标 | `PtiloSiteHomeView.tsx:148` 当前写死 fallback `totalPages = 3`，未区分普通搜索（无精确总页数，仅 `hasNext`）与榜单单页限制 |
| **鉴权与外链** | `cookie` 请求头或 `login` + `password_hash` (`apiKey`) 查询参数；`homeUrl` / `postUrl` (`/post/show/{id}`) / `tagUrl` (`/post?tags={q}`) / `artistUrl` | OAuth / RefreshToken | `login` + `api_key` | 鉴权与请求头（含图片防盗链 `Referer`）须全部由 Rust Source/Core 管理，TSX 仅消费签名后 URI |

---

## 3. 站点差异参数归属 Rust Core 配置切片映射（架构铁律）

所有业务状态、过滤、排序、分页、别名归一化与协议参数必须下沉纯 Rust Crux（`core/venire_state_core`，`Event → Model → Effect → ViewModel`，单调递增 `revision` 不可变快照）；TSX 仅做绘制与临时 UI 交互态。

| 参数 / 逻辑类别 | 归属 Rust Core 切片 | 当前状态与具体缺口 |
|---|---|---|
| **站点别名与规范化键** | `core/venire_state_core/src/domain/site_switch.rs` + `core/venire_source_core/src/prisma/mod.rs` | **跨切片冲突**：`site_switch.rs` 将 `konachan.net` 与 `konachan.com` 均折叠为 `"konachan"`；而 `search_workspace.rs` 与 `prisma/mod.rs` 保留 `"konachan_com"`（区分 `.net` / `.com`）。需统一权威归一化策略并明确两站是否共享原型但区分 `instanceId`/`baseUrl` |
| **搜索源解析与排序枚举** | `core/venire_state_core/src/domain/search_workspace.rs` | `SearchSource::parse` 仅认 `"konachan" \| "konachan.net"`，**缺** `"konachan.com" \| "konachan_com" \| "booru.konachan"`；`sort_label` 仅支持 `popular_desc / date_asc / date_desc`，**缺** `"random"` |
| **榜单请求构造（popular）** | `core/venire_state_core/src/domain/search_workspace.rs` (`build_booru_search_request`) | 当前硬编码 `range: "day"`，**缺** `week` / `month` 与可选 `date` (`YYYY-MM-DD`)，也未区分 `popular_recent` 与 `popular_by_{day\|week\|month}` 及 `page > 1 => empty` 规则 |
| **站点方言与能力配置（建议新切片/扩展）** | `core/venire_state_core/src/domain/site_profile.rs`（或复用现有 `site_switch.rs` + `prisma/mod.rs` `default_site_catalog`） | 声明式承载：`dialect: MoebooruJson`、`zero_based_pagination: false`、`limit_range: (1, 100)`、`default_limit: 40`、`rating_tokens: 3-tier (s/q/e)`、`anonymous_tag_limit: None`、`supports_popular_date: true`、`popular_single_page_only: true`、`tag_kind_fold: { faults: meta, style: meta }`、`artist_exclude_tokens`、`uploader_vs_artist_split: true` |
| **详情与标签翻译映射** | `core/venire_state_core/src/domain/detail_panel/translation.rs:93` | 已有 `"yandere" \| "konachan" \| "konachan_com" => "moebooru"`，需补全 Moebooru `faults/style -> meta` 归一化与 `uploaderName` 字段透传 |
| **媒体防盗链与鉴权** | `core/venire_source_core/src/prisma/mod.rs` | 已注册 `id: "konachan"`, `dialect: MoebooruJson`, `engine_key: "moebooru"`, `rust_engine_backed: true`；须保持 `Referer: <base>/` 与 `login`+`password_hash`/`cookie` 仅在 Rust 侧注入 |

---

## 4. NSH 现状缺口清单（实时核验）

1. **`nsh/packages/venire-ui/src/components/sites/PtiloSiteGlyph.tsx`**：仅处理 `danbooru` / `x` / `twitter` / `aibooru` / `realbooru`，**缺失 `konachan` / `konachan_com` 分支**（回退通用圆角方块），而同目录 `icons/siteGlyphs.ts:152-162` 已有 1:1 移植的 `gSiteKonachan`。
2. **`nsh/packages/venire-ui/src/components/sites/site_archetype_config.ts`**：
   - 缺失 `KONACHAN_SITE_PRESET`（及可选 `KONACHAN_COM_SITE_PRESET`），当前仅定义 `DANBOORU_SITE_PRESET`、`X_SITE_PRESET`、`REALBOORU_SITE_PRESET`。
   - `SITE_RATING_FILTER_OPTIONS` 为固定 4 档（`ALL/G/S/Q/E`），未按站点方言配置裁剪 Konachan 3 档评级。
   - `FREYA_SITE_DOCK_LAYOUTS` 仅含 `danbooru`，Konachan 回退全局 `booru` 默认移动 Dock 顺序。
3. **`nsh/packages/venire-ui/src/components/sites/PtiloSiteHomeView.tsx`**：
   - 第 148 行硬编码 `totalPages` 默认值 `3`；第 369 行硬编码日期切换 `"2026-12-27"`。
   - 业务筛选与分页态（`selectedTabId` / `selectedDate` / `ratingFilter` / `localPage` / `bookmarkedIds`）在未传外部 Crux prop 时依赖组件内本地 `signal`，需收口至 Crux ViewModel。
   - 未表达 Moebooru 榜单 `page > 1` 禁翻页/空态语义及 `hasNext` 未知总页数分页条。
4. **`nsh/packages/venire-ui/src/components/search_workspace/search_tokens.ts:154`**：`konachan` 条目使用 `glyph: "globe"`，未接入 `gSiteKonachan`。
5. **`nsh/packages/venire-ui/src/components/settings/ptilo_settings_panes_system.tsx:110`**：Konachan 设置项仍为 `enabled: false`。
6. **R240C 截图 harness 缺陷**：shim `ThemeProvider` 浅色模式未重绘底色/文字；移动端包装器首帧静态求值 `compact`，导致 `NavigationRail` 未切换为移动 Dock。
7. **基准证据硬缺口**：缺失 `flutter_latest/konachan/{desktop,mobile}/` 真实原版 Flutter 截图，无法产出真实 MAE/Match 验收。

---

## 5. 可派发任务清单（按归属与依赖排序）

| 任务 ID（建议） | 归属 | 范围与改动边界 | 依赖 / 验收条件 |
|---|---|---|---|
| **K-1 · Core 归一化与搜索请求对齐** | Rust Core 组 | 修复 `site_switch.rs` 与 `search_workspace.rs` 的 `konachan_com` 冲突；补齐 `SearchSource::parse` 别名、`random` 排序、`build_booru_search_request` 的 `week/month/date` 与 `popular` 单页限制；新增/补齐 Moebooru 方言配置切片 | 不碰共享 UI；附 `cargo test` 单测（磁盘 >=5Gi 后运行） |
| **K-2 · `site_archetype_config` 与 `PtiloSiteGlyph` 补齐** | UI 组（`venire-ui`） | 在 `site_archetype_config.ts` 新增 `KONACHAN_SITE_PRESET`（`anonymousTagLimit` 留空、支持 3 档评级配置）；`PtiloSiteGlyph.tsx` 接入 `gSiteKonachan`；`search_tokens.ts:154` 替换 `"globe"` | 严格复用 `nsh-m3@0.3.3`，零硬编码 hex；不改动 `index.ts`（交协调器合入） |
| **K-3 · `PtiloSiteHomeView` 分页/日期与 Crux 契约收口** | UI 组（`venire-ui`） | 移除写死 `totalPages = 3` 与 `"2026-12-27"`；支持 `hasNext` 驱动分页按钮禁用态及榜单单页态；将筛选/分页/收藏态回调直连 Crux ViewModel | 保持 `App.tsx <= 600` 行；`nsh test` 覆盖桌面+移动态 |
| **K-4 · 热点入口合入与设置开关** | Coordinator | 统一合并 `nsh/packages/venire-ui/src/index.ts` 导出、必要时更新 `ptilo_settings_panes_system.tsx` 启用开关与 `backlog/tasks/nsh-22` 状态 | 等 K-1/K-2/K-3 完成 |
| **K-5 · R240C Harness 修复 + 真实 Konachan 基准采样与四联图验收** | 验证组 | 磁盘清理至 >=5Gi 后：修复 shim `ThemeProvider` 浅色重绘与响应式 `isCompact`；采集 `flutter_latest/konachan/{desktop,mobile}/` 真实原版基线 + 同尺寸/同主题/同状态 NSH 截图；运行 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py` 产出桌面+移动四联图，迭代至 `Match(<=12) >= 95%` | 磁盘 >=5Gi 且 Zeron/Paseo 可用；在此之前严禁标 `VERIFIED` |

---

## 6. 交付与文件路径汇总

- **本次新建交接文件**：`nsh/migration/handoffs/20270101-1815_hel-to-coordinator_v29-r242v-hel-site-nsh22.md`
- **本轮修改的源码/热点文件**：无（严格只读）
- **本轮新增构建/截图**：无（本机可用磁盘 `4.9Gi < 5Gi`，按铁律跳过）
- **引用既有截图目录**：
  - `nsh/migration/screenshots/group_konachan_r240c/nsh/`（10 张 NSH 截图）
  - `nsh/migration/screenshots/group_konachan_r240c/compare/`（2 张 Safebooru 参考诊断四联图，非真实 Konachan 基线）
  - `nsh/migration/screenshots/flutter_latest/konachan/`（缺失）

**唯一任务标记**：`V29-R242V-HEL-SITE-NSH22`
