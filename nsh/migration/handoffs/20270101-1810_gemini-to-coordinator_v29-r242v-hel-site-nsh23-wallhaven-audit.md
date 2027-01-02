---
id: 20270101-1810_gemini-to-coordinator_v29-r242v-hel-site-nsh23-wallhaven-audit
from: gemini-site-nsh23
to: coordinator
task: NSH-23
round: V29-R242V-HEL-SITE-NSH23
type: handoff
status: partial
created: 2027-01-01 18:10
---

# [V29-R242V-HEL-SITE-NSH23] Wallhaven（NSH-23）站点 UI 静态盘点与 Rust Core 下沉交接

> **只读盘点声明**：本轮未修改任何源码、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`backlog/tasks/`、`vendor/`、`flutter/`，未执行 `git commit`。
> **构建与采图拦截**：本机 `/System/Volumes/Data` 仅余 **`4.9Gi`（99% 已用，< 5Gi）**，且 `/Users/glow/.local/zeron-cli/zeron status` 显示 **`IPC: not listening on 127.0.0.1:27654`**，按本轮约束**严禁执行 Cargo / nsh 构建与截图采样**，保持 **`PARTIAL` / `BLOCKED`**（未标 `VERIFIED`）。

## 1. 任务卡、依赖与基线核对

- **任务卡**：`backlog/tasks/nsh-23 - 多站点适配-Wallhaven-UI-适配与基准截图验收.md`
  - 标题：`[多站点适配] Wallhaven UI 适配与 Flutter 基准截图验收`
  - 状态：`In Progress` | `ordinal: 23000` | `milestone: m-1` | `priority: medium`
  - 依赖：`NSH-13`、`NSH-14`
  - AC 现状：`#1` 未完成（空目录）、`#2` 已完成（R17）、`#3` 未完成（待合入共享 `site_archetype_config.ts` 与 Rust Core 下沉）、`#4` 未完成（缺同构 Flutter 基线与 4-Panel `>= 95%`）。
- **环境检查（只读命令实测）**：
  - `df -h / /Users/glow/Base/Code/Freya/Venire`（exit 0）：
    - `/`：`460Gi` total / `13Gi` used / **`4.9Gi` avail** / `73%`
    - `/System/Volumes/Data`：`460Gi` total / `427Gi` used / **`4.9Gi` avail** / `99%`
  - `/Users/glow/.local/zeron-cli/zeron status`（exit 0）：
    - `Engine: running (pid 69143)`
    - **`IPC: not listening on 127.0.0.1:27654`**
- **基线与现有截图盘点**：
  - `nsh/migration/screenshots/flutter_latest/wallhaven/desktop/`：**空目录（0 PNG）**
  - `nsh/migration/screenshots/flutter_latest/wallhaven/mobile/`：**空目录（0 PNG）**
  - `nsh/migration/screenshots/group_multisite_wallhaven_real/nsh/`：**4 PNG**（`wallhaven_desktop_dark_day_dated.png`、`wallhaven_desktop_dark_latest.png`、`wallhaven_desktop_light_day.png`、`wallhaven_mobile_dark_latest.png`）；同级 `compare/ref_pixiv_vs_wallhaven_{desktop,mobile}_4panel.png` 为非同构 Pixiv 对比图，**不可作为 `NSH-23` 同构验收证据**。
  - `nsh/migration/screenshots/group_wallhaven/`：含 `WallhavenM3SiteHome.tsx`、`WallhavenWallpaperCard.tsx`、`WallhavenM3Data.ts`、`WallhavenM3Parity.test.tsx`，`nsh/` 无实采输出（且 `nsh.json` 仍依赖 `nsh-m3@0.3.3`）。

## 2. 原版 Wallhaven 源码 vs NSH 现状逐项差异（列表 / 详情 / 标签 / 搜索 / 分页）

真源：`vendor/ptilo/flutter/sites/wallhaven/index.ts`、`vendor/ptilo/flutter/lib/workspace/ptilo_qjs_wallhaven.dart`、`vendor/ptilo/flutter/lib/shell/ptilo_site_archetype.dart`（L318–327）。

| 维度 | 原版 Wallhaven / Flutter 真源行为 | NSH 现状（`PtiloSiteHomeView.tsx` / `site_archetype_config.ts` / `PtiloSiteGlyph.tsx`） | 差异与缺口 |
| --- | --- | --- | --- |
| **列表与顶栏 Tab** | `navigation: [latest(search), day(popular), week(popular), month(popular)]`；`sorts: ["date_desc","date_asc","score_desc","random"]`；`popular` 接口走 `sorting=toplist` + `topRange=1d|1w|1M`，**不消费 `popularDate` 参数** | `resolveSiteHomeTabs` 可解析出 `[latest, day, week, month, random]` 5 项，但对所有 `popularRange` 一律置 `supportsDate: true`；共享文件 `site_archetype_config.ts` **缺失 `WALLHAVEN_SITE_PRESET`** | 1) 缺 `WALLHAVEN_SITE_PRESET`；2) `day/week/month` 榜单需按真实能力关闭无意义的日期选择器（`supportsDate: false`）或显式声明 `usesPopularDate: false`；3) `PtiloSiteHomeView` 页头缺 `collect`（入池）与 `refresh` 操作接线 |
| **卡片与横屏比例** | 高分辨率桌面壁纸以横屏为主（`dimension_x × dimension_y`）；`authorName: ""`、`authorNativeId: ""`，仅 `uploaderName`；`score` 与 `totalBookmarks` 均取 `p.favorites`；`isR18 = rating === 'explicit' \|\| 'questionable'` | `PtiloSiteHomeView.tsx` 已修复 `booruTitleMode === "HIDDEN"` 不回退 `fallbackTitle`（L195–198）；默认 `aspectRatio ?? 0.75`（竖图） | 无 `aspectRatio` 传入时默认 0.75 竖图不符合 Wallhaven 壁纸比例；`WallhavenM3SiteHome.tsx` 的分辨率/比例角标与色板筛选仍仅存在独立 harness 中，未沉淀至 `venire-ui` |
| **详情页字段** | `getDetail` 调 `/w/<id>`，返回 `originUrl`（校验 HTTP(S) `p.source`）、`fileSize`（字节）、`width × height`、`primaryFileType: "image"`、`publishedAt`、`uploaderName`、`mediaHeaders: { Referer: web + "/" }`；无漫画章节、无上传者关注按钮 | `ptilo_site_detail.gen.tsx` / `ptilo_external_detail_widgets.gen.tsx` 仍为生成桩；手写详情页未接线外站元数据条与 `originUrl` 外链 | 缺外站详情元数据条（分辨率 / 体积 / 上传者纯文本 / 来源外链）及无 `tagGroups` 扁平标签卡片降级 |
| **标签体系** | **无 `tagGroups`**（无 artist/copyright/character 分类），仅有扁平 `tags: string[]`；`title` 兜底取前 3 个 tag 拼接或 `Wallhaven #<nativeId>` | `resolveBooruCardTitle` 仅按 `characters` + `copyrights` 生成语义标题，Wallhaven 传入空数组时依赖 `fallbackTitle` | 需在 Rust Core 显式区分 `tag_groups_supported: false`，详情页与卡片走扁平标签渲染与 `fallbackTitle`（`HIDDEN` 模式下强制清空） |
| **搜索与分级筛选** | `contentTypes: ["illustration"]`；固定 `categories: "010"`（Anime）；**3 位 `purity` 掩码（`110` 无 Key / `111` 有 `X-API-Key`，无 API Key 强制屏蔽 `nsfw` 位）**；排序映射 `date_added` / `favorites` / `views` / `hot` / `random`；**无匿名 2 标签限额**；不支持可视化搜索生成器 | `PtiloSiteHomeView.tsx` 仅提供 `SITE_RATING_FILTER_OPTIONS`（`ALL/G/S/Q/E`）前端本地过滤；未接线 `purity` 掩码、API Key `nsfw` 门控、色板筛选（harness 私有实现）及 `search_workspace` 外部流 | 缺 `purity` 与 `has_api_key` 门控（严禁在 TSX 手搓过滤规则）；`ALL/G/S/Q/E` 与 Wallhaven `sfw/sketchy/nsfw` 映射未收口 |
| **分页交互** | 1-based `page` 参数（`booruPage`）；响应 `meta.current_page` / `meta.last_page`；`hasNext = current < last && items.length > 0` | `PtiloSiteHomeView.tsx` 已有 `site-pagination-bar`（上一页 / 页码指示 / 下一页），但 `pageTotal` 缺省硬编码为 `3` | 需由 Rust Core 驱动 `current_page` / `last_page` / `has_next` 真实分页状态机与 `Event -> Model -> Effect -> ViewModel` |
| **站点标识与 Dock** | `accentColorArgb: 0xFF2B6CB0`、`icon: 'WH'`、`_gSiteWallhaven` 矢量画框徽记；无单站覆盖时移动 Dock 默认 `[recommend("首页"), search("搜索"), library("收藏"), downloads("下载"), me("我的")]` | `site_archetype_config.ts` L318–325 **已补齐** Booru/Comic 默认移动 Dock 回退序列；`PtiloSiteGlyph.tsx` **仍未实现 `drawWallhavenGlyph`**（回退空白圆角框） | 需 1:1 移植 `_gSiteWallhaven` 至 `PtiloSiteGlyph.tsx` |

> **相较旧交接（2026-12-27）的现状纠偏**：经本轮复核源码，`PtiloSiteHomeView.tsx` 的 `booruTitleMode === "HIDDEN"` 标题泄漏 bug 与 `site_archetype_config.ts` 的 Booru 移动 Dock 默认回退**均已在当前仓库修复**，不再列为待修缺口。

## 3. Rust Core 配置切片归属方案（`core/venire_state_core`）

现状核查：`core/venire_state_core/src/domain/` 已有 `booruflow_site.rs`（仅包含 `BooruFlowSourceId::Wallhaven` 枚举值）、`anime_pictures_site.rs`、`pawchive_site.rs`、`site_switch.rs`、`top_bar_config.rs`、`search_workspace.rs`、`image_detail.rs`，**尚无独立的 `wallhaven_site.rs` 切片**。`venire_source_core/src/prisma/mod.rs:254` 已注册 `wallhaven` 入口。

按架构铁律，应新增纯 Rust Crux 独立切片 **`core/venire_state_core/src/domain/wallhaven_site.rs`**（与 `anime_pictures_site.rs` / `pawchive_site.rs` 同构），收口全部 Wallhaven 差异参数与业务状态机（`revision` 单调递增不可变快照，TSX 仅消费 `WallhavenSiteViewModel`）：

- **站点静态预设（`WallhavenSitePreset`）**：`canonical_key: "wallhaven"`、`instance_id: "booru.wallhaven"`、`provider_id: "wallhaven"`、`archetype: "booru"`、`icon_text: "WH"`、`accent_seed_argb: 0xFF2B6CB0`、`content_types: ["illustration"]`、`categories_mask: "010"`、`supports_tag_groups: false`、`supports_popular_date: false`、`supports_visual_search_builder: false`、`anonymous_tag_limit: None`。
- **筛选与权限门控（`WallhavenPurityMask` / `WallhavenSort` / `WallhavenFeedTab`）**：`sfw`/`sketchy`/`nsfw` 三位掩码计算与 `has_api_key` 对 `nsfw` 位的硬门控；`sorting`/`order`/`topRange`（`1d`/`1w`/`1M`）参数映射；色板筛选枚举（从 `WallhavenM3SiteHome.tsx` 下沉）。
- **分页与列表状态（`WallhavenPagination`）**：`current_page`、`last_page`、`has_next`、`next_page`、加载态/空态/错误态切换与 `ResetFilters` / `Retry` 幂等转换（无变化时不递增 `revision`）。
- **卡片与详情视图投影（`WallhavenCardVm` / `WallhavenDetailVm`）**：横屏 `aspect_ratio` 计算与夹紧、扁平 `tags` + `title` 兜底（受 `booru_title_mode` 控制）、`uploader_name`、`file_size`、`origin_url` HTTP(S) 校验及 `Referer` 媒体头。
- **跨切片复用边界**：`booruflow_site.rs` 继续仅承担跨源聚合/MD5 去重；`site_switch.rs` 负责站点切换与 Dock 布局；`wallhaven_site.rs` 不复制通用设置或全局导航逻辑。

## 4. 可派发任务清单（按依赖与写域隔离）

| 序号 | 任务内容 | 写域 / 负责人建议 | 前置条件 |
| --- | --- | --- | --- |
| 1 | 新增 `core/venire_state_core/src/domain/wallhaven_site.rs` 切片及纯 Rust 单测（覆盖 `purity` 无 Key 屏蔽、排序/toplist 映射、分页状态机、扁平标签/标题、`revision` 幂等） | Rust Core 组（需在 `domain/mod.rs` 注册） | 磁盘恢复 `>= 5Gi` 后执行 `cargo test` |
| 2 | 共享热点文件合入 `WALLHAVEN_SITE_PRESET`（含 `supportsDate: false` / `supportsPopularDate: false`），并补齐 `PtiloSiteGlyph.tsx` 的 `drawWallhavenGlyph` | `coordinator`（热点 `site_archetype_config.ts`）+ `group-wallhaven` | 可先于截图采集完成，待任务 1 契约确认 |
| 3 | 将 `group_wallhaven/WallhavenWallpaperCard.tsx` 分辨率/比例角标与色板筛选下沉到 `nsh/packages/venire-ui/src/components/sites/`（复用 `nsh-m3@0.3.3`，零硬编码色值、零 TS 平行业务状态） | `group-wallhaven` | 任务 1、任务 2 |
| 4 | 补齐 Wallhaven 真实 Flutter 桌面（`1920×1209`）与移动（`585×1209`）基线截图落盘至 `nsh/migration/screenshots/flutter_latest/wallhaven/{desktop,mobile}/` | 宿主采图组 | **磁盘空间清理释放至充足** + 真实 App 可启动 |
| 5 | 恢复 Zeron IPC（或 Paseo 终端），补跑 `WallhavenM3Parity.test.tsx` / `WallhavenRealParity.test.tsx` 与 `compare_parity.py` 四联图，核验 `Match(<=12px) >= 95%` 后再评估 `VERIFIED` | `group-wallhaven` / 验证组 | 任务 4 + 磁盘 `>= 5Gi` + Zeron IPC 恢复 |

## 5. 未验证项与阻塞说明

- **未执行项**（因本机可用磁盘 `4.9Gi < 5Gi` 且任务明确禁止 Cargo/nsh 构建与截图采样）：
  - 未运行 `cargo test` / `nsh test --target macos --offline`
  - 未采集 `flutter_latest/wallhaven/{desktop,mobile}/` 真实基线截图
  - 未生成新的 NSH 截图与同构 `compare_parity.py` 四联图（`MAE` / `Match(<=12px)` 暂无同构实测值）
- **状态结论**：**`PARTIAL` / `BLOCKED`**（严禁标为 `VERIFIED`）。

## 6. 变更 / 交接 / 截图路径

- **新增交接文件**：`nsh/migration/handoffs/20270101-1810_gemini-to-coordinator_v29-r242v-hel-site-nsh23-wallhaven-audit.md`
- **代码变更**：无（只读盘点）
- **新增截图**：无（磁盘 `4.9Gi < 5Gi`，禁止采图与构建）
