---
id: 20270101-1818_gemini-to-coordinator_v29-r242y-hel-site-nsh27-anime-pictures-audit
from: gemini-site-nsh27
to: coordinator
task: NSH-27
round: V29-R242Y-HEL-SITE-NSH27
type: handoff
status: partial
created: 2027-01-01 18:18
---

# [V29-R242Y-HEL-SITE-NSH27] Anime-Pictures（NSH-27）站点 UI 静态盘点与 Rust Core 核对交接

> **只读盘点声明**：本轮未修改任何源码、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`backlog/tasks/`、`vendor/`、`flutter/`，未执行 `git commit`。
> **构建与采图拦截**：本机 `/System/Volumes/Data` 仅余 **`4.9Gi`（99% 已用，< 5Gi）**，且 `/Users/glow/.local/zeron-cli/zeron status` 显示 **`IPC: not listening on 127.0.0.1:27654`**。按本轮约束**严禁执行 Cargo / nsh 构建与截图采样**，保持 **`PARTIAL` / `BLOCKED`**（严禁标为 `VERIFIED`）。

## 1. 任务卡、依赖与环境核对

- **任务卡**：`backlog/tasks/nsh-27 - 多站点适配-Anime-Pictures-UI-适配与基准截图验收.md`
  - 标题：`[多站点适配] Anime-Pictures UI 适配与 Flutter 基准截图验收`
  - 状态：`In Progress` | `ordinal: 27000` | `milestone: m-1` | `priority: low` | 负责组：`@group-anime-pictures`
  - 依赖：`NSH-13`、`NSH-14`
  - AC 现状：`#1` 未完成（空目录）、`#2` 已完成（`20261228-0005`）、`#3` 未完成（共享组件与 Rust Bridge 接线待收口）、`#4` 未完成（缺真实 Flutter 基线与 4-Panel `>= 95%`）。
- **环境实测（只读命令）**：
  - `df -h / /Users/glow`（exit 0）：
    - `/`：`460Gi` total / `13Gi` used / **`4.9Gi` avail** / `73%`
    - `/System/Volumes/Data`：`460Gi` total / `427Gi` used / **`4.9Gi` avail** / `99%`
  - `/Users/glow/.local/zeron-cli/zeron status`（exit 0）：
    - `Engine: running (pid 69143)`
    - **`IPC: not listening on 127.0.0.1:27654`**
- **基线与现有截图盘点**：
  - `nsh/migration/screenshots/flutter_latest/anime_pictures/desktop/`：**空目录（0 PNG）**
  - `nsh/migration/screenshots/flutter_latest/anime_pictures/mobile/`：**空目录（0 PNG）**
  - `nsh/migration/screenshots/group_multisite_anime_pictures_real/nsh/`：**7 PNG**（`anime_pictures_desktop_dark_latest.png`、`anime_pictures_desktop_dark_score.png`、`anime_pictures_desktop_light_score.png`、`anime_pictures_desktop_energy_score.png`、`anime_pictures_mobile_dark_latest.png`、`anime_pictures_mobile_light_latest.png`、`anime_pictures_mobile_energy_latest.png`）
  - `nsh/migration/screenshots/group_multisite_anime_pictures_real/compare/`：**3 PNG**（`ref_pixiv_vs_anime_pictures_desktop_latest_4panel.png`、`ref_pixiv_vs_anime_pictures_desktop_score_4panel.png`、`ref_pixiv_vs_anime_pictures_mobile_latest_4panel.png`）——均属非同构 Pixiv 参考图，**不可作为 AC #4 同构验收证据**。
  - Harness 规模：`AnimePicturesRealParity.tsx` **916 行**、`AnimePicturesRealParity.test.tsx` **119 行**。
  - **`nsh.json` 现状纠偏**：`group_multisite_anime_pictures_real/nsh.json` 当前通过 `resolve.alias` 将 `nsh-m3` 与 `nsh-m3/icons/rounded` 指向本地 `./nsh-m3.shim.tsx` 与 `./nsh-m3-icons.shim.ts`（**无 `"dependencies": { "nsh-m3": "0.3.3" }` 字段**，与 `R30` 交接描述存在偏差，后续验收需确认是否改为锁定真实 `nsh-m3@0.3.3` 包）。

## 2. 原版 Anime-Pictures 源码 vs NSH 现状逐项差异

真源：`vendor/ptilo/flutter/lib/workspace/ptilo_qjs_anime_pictures.dart`、`core/venire_state_core/src/domain/anime_pictures_site.rs`、`core/venire_source_core/src/prisma/mod.rs:47,259`。

| 维度 | 原版 Anime-Pictures / Flutter 真源行为 | NSH 现状（`venire-ui` / `workbench` / `harness`） | 差异与缺口 |
| --- | --- | --- | --- |
| **列表与顶栏 Tab** | `navigation: [latest(search)]`（无热门榜 `day`/`week`/`month`）；`sorts: ["date_desc","date_asc","score_desc"]`（`order_by` 映射 `""`/`"date_r"`/`"rating"`，另有 `views`）。`resolveSiteHomeTabs` 精确输出 **2 项 `[最新, 最高分]`**，且 **`supportsDate == false`**（无日期选择按钮） | `site_archetype_config.ts` 的 `resolveSiteHomeTabs` 逻辑已对齐，但**缺失 `ANIME_PICTURES_SITE_PRESET`**；`PtiloSiteHomeView.tsx` 页头仅渲染 `search`/`date`/`layout`（缺 `collect`/`refresh`） | 1) 共享 `site_archetype_config.ts` 缺 `ANIME_PICTURES_SITE_PRESET`；2) 页头缺 `collect`（入池）与 `refresh`（刷新）接线 |
| **卡片元信息与标题** | 基于 32 位 `md5` 构造 `https://opreviews.anime-pictures.net/<md5[0..3]>/<md5>_cp.avif`（卡片）/ `_bp.avif`（样图），需附带 `mediaHeaders: { Referer: "https://anime-pictures.net/" }`；`authorName: ""`、`authorNativeId: ""`，仅 `uploaderName`；**4 级 `erotics` 评级**（`0→general`/`1→sensitive`/`2→questionable`/`>=3→explicit`）；`isR18 = explicit \|\| questionable`；`title` 兜底为前 3 个 tag 拼接或 `Anime-Pictures #<id>` | `PtiloSiteHomeView.tsx:195-198` **已修复** `booruTitleMode === "HIDDEN"` 时强制清空 `title`（不回退 `fallbackTitle`）；`workbench` 的 `directSiteCatalog.ts` 与 `siteArchetypeMeta.ts` 已包含 `anime_pictures` 归一化 | 1) 卡片未透传 `mediaHeaders.Referer`；2) `artistName` 为空时的隐藏/降级与 `uploaderName` 呈现尚未接线 |
| **详情页字段** | `getDetail` 调 `/posts/<id>` 返回扁平 `tags`（**无 `tagGroups`**）、`width × height`、`primaryFileType: "image"`、`publishedAt`、`score`、`rating`、`md5`、`uploaderName`；`originUrl: ""` 且无 `fileSize`（无外链来源按钮、无上传者关注按钮、无漫画章节） | `nsh/packages/venire-ui/src/components/detail/ptilo_site_detail.gen.tsx` 等仍为 `.gen.tsx` 桩 | 缺外站详情元数据条（分辨率 / `MD5` / `uploader` 纯文本 / `rating`）与无 `tagGroups` 扁平标签卡片降级 |
| **标签与搜索筛选** | **0-based API 分页**（`/api/v3/posts?page=page-1&lang=en&ldate=0&search_tag=...`）；无标签自动补全；无 Danbooru 匿名 2 标签限额；无 Wallhaven `X-API-Key` `purity` 门控；仅支持图片与动图（不支持视频筛选）；不支持可视化搜索生成器 | `PtiloSiteHomeView.tsx` 仅提供前端 `SITE_RATING_FILTER_OPTIONS`（`ALL/G/S/Q/E`）；`search_workspace` 外部搜索控件仍为 `.gen.tsx` 桩 | 缺 `search_tag` 外部流、视频筛选不支持提示及 `cookie` 同步设置入口 |
| **分页交互** | API 返回 `max_pages` / `pages`，`hasNext = items.length > 0 && (!maxPages \|\| page < maxPages)` | `PtiloSiteHomeView.tsx` 已有 `site-pagination-bar`，但 `pageTotal` 缺省硬编码为 `3`；`AnimePicturesRealParity.tsx` 为本地 `PAGE_SIZE=4` 切片（`8` 项示例） | 需由 Rust Core 驱动真实 `page` / `max_pages` / `has_next` 状态机，而非 TS 本地写死 |
| **站点图标与 Dock** | 内置 `gSiteAnimePictures`（24×24 猫耳轮廓 + 弯笑眼弧线）；无单站覆盖时移动 Dock 默认 `[recommend("首页"), search("搜索"), library("收藏"), downloads("下载"), me("我的")]` | `site_archetype_config.ts:318-325` **已修复** Booru/Comic 默认移动 Dock 回退；`icons/siteGlyphs.ts:321-337,652` **已 1:1 移植 `gSiteAnimePictures`**；`site-shell/src/shell/ptilo_site_logo.tsx:66` 已注册 `anime_pictures`；但 **`sites/PtiloSiteGlyph.tsx` 仍未分发 `anime_pictures`**（回退空白圆角框） | 1) `PtiloSiteGlyph.tsx` 需补齐 `anime_pictures` 绘制（优先复用 `icons/siteGlyphs.ts` 的 `gSiteAnimePictures`，避免双份几何坐标）；2) `PtiloSiteHomeView.tsx` 移动端底栏仍为内联胶囊，未复用 `VenireEnergyFloatingDock` |

> **相较旧交接（2026-12-28）的现状纠偏**：
> 1. `core/venire_state_core/src/domain/anime_pictures_site.rs` **已存在完整 Crux 切片与 2 个单测**，不再需要从零新建。
> 2. `site_archetype_config.ts` 的 Booru 默认移动 Dock 回退与 `PtiloSiteHomeView.tsx` 的 `booruTitleMode === "HIDDEN"` 标题泄漏**均已在当前仓库修复**。
> 3. `icons/siteGlyphs.ts` 已包含 `gSiteAnimePictures`，缺的只是 `sites/PtiloSiteGlyph.tsx` 的分发/复用。
> 4. `group_multisite_anime_pictures_real/nsh.json` 当前走本地 `nsh-m3.shim.tsx` alias，而非真实 `nsh-m3@0.3.3` 依赖声明。

## 3. Rust Core 站点配置切片归属与细微缺口

- **已存在切片**：`core/venire_state_core/src/domain/anime_pictures_site.rs`（已在 `domain/mod.rs` 注册）
  - 已收口：`AnimePicturesSort`（`date_desc`/`date_asc`/`score_desc`）、`AnimePicturesHomeTab`（`latest`/`score`、`supports_date() == false`）、`AnimePicturesRating`（`from_erotics(0..3)`）、`AnimePicturesLayoutMode`、`AnimePicturesFeedState`、`AnimePicturesSitePreset`、`AnimePicturesWorkItem`（含 `semantic_title()`、`_cp.avif`/`_bp.avif` 路径）、`AnimePicturesEvent`、`AnimePicturesViewModel`、`AnimePicturesState`（含单调递增 `revision` 与幂等判定）。
- **已核查的 3 处缺口**：
  1. **Bridge 未接线**：`grep_search("AnimePictures")` 在 `nsh/workbench/ext/` 为 **0 命中**，Crux 切片尚未暴露给 NSH TSX 宿主。
  2. **Prisma 注册元数据偏差**：`core/venire_source_core/src/prisma/mod.rs:259` 将 `anime_pictures` 登记为 `zero_based_pagination: false` 且 `dialect: DanbooruV2`，但原版 `ptilo_qjs_anime_pictures.dart:119` 在请求层实传 **`page: page - 1`（0-based API）**；建议在 Rust Core 显式注释区分「UI/域层 1-based」与「API 线缆 0-based」，避免接入真实请求时漏减 1。
  3. **切片能力补齐点**：`AnimePicturesSort` 缺 `Views`（`"views"`）；`AnimePicturesWorkItem` 缺 `original_url`（`/pictures/download_image/<encoded>`）与 `media_headers`（`Referer`）；分页缺服务端 `max_pages` 驱动字段。

## 4. 可派发任务清单（按依赖与写域隔离）

| 序号 | 任务内容 | 写域 / 负责人建议 | 前置条件 |
| --- | --- | --- | --- |
| 1 | 完善 `core/venire_state_core/src/domain/anime_pictures_site.rs`（补 `Views` 排序、服务端 `max_pages`、`download_image` URL 与 `Referer` 头），核对 `prisma/mod.rs:259` 的 `zero_based_pagination` 语义并在 `nsh/workbench/ext/` 接入 Bridge | Rust Core / Bridge 组 | 磁盘恢复 `>= 5Gi` 后跑 `cargo test` |
| 2 | 共享热点文件合入 `ANIME_PICTURES_SITE_PRESET` 至 `site_archetype_config.ts`，并在 `sites/PtiloSiteGlyph.tsx` 复用 `icons/siteGlyphs.ts` 的 `gSiteAnimePictures`（禁止复制两份几何坐标） | `coordinator`（热点）+ `group-anime-pictures` | 可先于截图采集完成 |
| 3 | 拆解 `AnimePicturesRealParity.tsx`（当前 916 行接近 1000 行上限），并决定其 `nsh.json` 是继续走 shim 还是切换真实 `nsh-m3@0.3.3`；同时补齐 `PtiloSiteHomeView` 页头 `collect`/`refresh` 与 `VenireEnergyFloatingDock` 复用 | `group-anime-pictures` | 任务 1、任务 2 |
| 4 | 采集 Anime-Pictures 真实 Flutter 桌面（`1920×1209`）与移动（`585×1209`）基线截图落盘至 `nsh/migration/screenshots/flutter_latest/anime_pictures/{desktop,mobile}/` | 宿主采图组 | **磁盘空间清理释放至充足** + 真实 App 可启动 |
| 5 | 恢复 Zeron IPC（或 Paseo 终端），补跑 `nsh test --target macos --offline` 与同构 `compare_parity.py` 四联图，核验 `Match(<=12px) >= 95%` 后再评估 `VERIFIED` | `group-anime-pictures` / 验证组 | 任务 4 + 磁盘 `>= 5Gi` + Zeron IPC 恢复 |

## 5. 未验证项与阻塞说明

- **未执行项**（因本机可用磁盘 `4.9Gi < 5Gi` 且任务明确严禁 Cargo/nsh 构建与截图采样）：
  - 未运行 `cargo test` / `nsh check` / `nsh test --target macos --offline`
  - 未采集 `flutter_latest/anime_pictures/{desktop,mobile}/` 真实基线截图
  - 未生成新的 NSH 截图与同构 `compare_parity.py` 四联图（`MAE` / `Match(<=12px)` 暂无同构实测值）
- **状态结论**：**`PARTIAL` / `BLOCKED`**（严禁标为 `VERIFIED`）。

## 6. 变更 / 交接 / 截图路径

- **新增交接文件**：`nsh/migration/handoffs/20270101-1818_gemini-to-coordinator_v29-r242y-hel-site-nsh27-anime-pictures-audit.md`
- **代码变更**：无（只读盘点）
- **新增截图**：无（磁盘 `4.9Gi < 5Gi`，严禁构建与采图）
