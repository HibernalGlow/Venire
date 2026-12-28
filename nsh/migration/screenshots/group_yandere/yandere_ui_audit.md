# Yande.re (Moebooru) UI 差异盘点与 NSH 适配报告（NSH-19 / R1）

## 1. 真源与新鲜度核验

- **子模块分支**：`vendor/ptilo` 当前分支 `venire`
- **子模块 HEAD**：`27bc6bf9c`（`2026-12-26 13:16:31 +0800 feat(workspace): 全屏分段、气泡与工作区导航`）
- **目标 Dart 真源最近提交**：`97efe322f`（`2026-12-21 14:19:41 +0800 feat(ui): 更新设置实时舞台、导航外壳、工作区与同步 i18n`）
  - `vendor/ptilo/flutter/lib/shell/ptilo_site_archetype.dart`（lines 259-267）
  - `vendor/ptilo/flutter/lib/shell/ptilo_site_glyphs.dart`（lines 150-161，`_gSiteYandere`）
  - `vendor/ptilo/flutter/lib/workspace/ptilo_qjs_yandere.dart`（`yandereQjsManifest` + `createMoebooruSite`）
  - `vendor/ptilo/flutter/lib/workspace/ptilo_rust_external_sources.dart`（lines 103-109）

## 2. 站点身份与配置映射

| 维度 | Yande.re（`moebooru`） | Danbooru（`danbooru_v2`） | Pixiv 主站 |
| :--- | :--- | :--- | :--- |
| 规范站点键 | `yandere`（`booru.yandere`） | `danbooru`（`booru.danbooru`） | `pixiv` |
| 原型分类 | `booru`（Booru / 标签帖子流） | `booru` | `pixiv`（社交算法流） |
| 图标文本 / 徽标 | `YD` / `Booru` | `DB` / `Booru` | `PX` / `Pixiv` |
| 副标题 | `高清原图 · 扫图归档` | `高精度标签 · 图集池` | `插画 · 漫画 · 轻小说 · 榜单` |
| 主题强调色 | `#B83254`（`ptilo_site_archetype.dart:265`）；Descriptor 兜底 `#7D69BE`（`ptilo_rust_external_sources.dart:108`） | `#2B6CB0` | `#3E6B48` |
| 矢量 Glyph | `_gSiteYandere`：几何 Y 字 + 中心圆点饰钉 | `_gSiteDanbooru`：三层叠放圆角卡片 | `AppGlyphs.pixiv` |
| `contentTypes` | `["illustration"]`（仅插画/扫图） | `["illustration", "video"]` | 插画 / 漫画 / 轻小说 |
| `capabilities` | `getNavigation`, `search`, `popular`, `getDetail`, `autocomplete`, `buildWebLinks` | 同上 + 池/收藏排序 | 完整社交算法流 |

## 3. UI 差异清单（顶栏 / 侧栏 / 筛选 / 卡片 / 详情 / 设置 / Dock）

### 3.1 顶栏与导航 Tab
- **Yande.re 声明式顶栏 Views**（来自 `yandereQjsManifest.navigation[0].views`）：
  `latest`（最新）、`day`（日榜）、`week`（周榜）、`month`（月榜）。
- **结合 `sorts` 解析出的 5 组 Tab**：
  `yandereQjsManifest.sorts` 为 `["date_desc", "date_asc", "score_desc", "random"]`（**无** Danbooru 的 `updated_desc` / `fav_desc`）。
  经 `resolveSiteHomeTabs` 产出：`最新 / 日榜 / 周榜 / 月榜 / 随机`。
- **与 Pixiv 主站差异**：不展示推荐/发现/动态/榜单社交算法流，统一走 `booruHome` 顶栏；热门 Tab（日/周/月）支持日期筛选 Chip（后端调用 `/post/popular_by_{day,week,month}.json?year=&month=&day=` 或 `/post/popular_recent.json?period=1d|1w|1m`）。

### 3.2 侧栏 / 移动端底栏 Dock
- Yande.re 无独立 `siteDockLayouts.yandere` 覆写时：
  - **桌面窄轨**：沿用 `FREYA_PTILO_DEFAULTS.navigation.dockTabOrder` 并按 `booru` 原型门控（允许 `search` / `discover` 及全局脊柱 Tab `library` / `quickReview` / `stats` / `me` / `downloads` / `settings` / `browser`），截图实测渲染 `首页 / 发现 / 搜索 / 我的 / 设置`。
  - **移动端底栏**：按 `resolveSiteDockLayout` 兜底走 `_preferredMobileTabs` 5 项（`首页 / 搜索 / 收藏 / 下载 / 我的`）。

### 3.3 卡片元信息
- **标题语义**：`booruTitleMode: "SEMANTIC"`（`character · copyright`）。
- **评级映射**：Moebooru 原生 `s → general`、`q → questionable`、`e → explicit`；`isR18 = (rating === 'explicit' || rating === 'questionable')`。
- **评分与画师**：Moebooru `/post.json` 返回的 `author` 实为 `uploaderName`（上传者），真正画师需在 `getDetail` 通过 `api_version=2&include_tags=1` 提取 `tagGroups.artist` 并过滤 `unknown_artist` / `artist_unknown`。
- **无视频图标需求**：`contentTypes` 仅含 `illustration`（但 `mapPost` 保留了对 `mp4/webm/mov` 的防御判断）。

### 3.4 详情页字段与 API 差异
- 详情标签分组通过 `api_version: 2, include_tags: 1` 获取；Moebooru 特有类型 `faults` 与 `style` 折叠归类至 `meta`。
- 暴露字段：`score`、`md5`、`fileSize`、`width × height`、`originUrl`（`post.source`）、`sourceUrl`（`/post/show/{id}`）、`mediaHeaders: { Referer: base + '/' }`。
- 详情页站点源名称映射（`ptilo_detail_bento_sections.dart:1576`）：`'moebooru' || 'yandere' => 'Moebooru'`。

### 3.5 站点专属设置项
- 支持独立代理与黑名单（`Danbooru / Gelbooru / Moebooru / e621` 统一设置组）。
- 认证参数：`login` + `password_hash`（对应 `apiKey`），或 `cookie`。
- 自动补全：`/tag.json?name={q}*&order=count&limit=20`。
- 本地收藏镜像：直连 Rust `source_bookmark.list` / `source_bookmark.remove`。

## 4. 隔离 Harness 实测发现的共享组件问题（不擅自修改共享热点）

1. **`PtiloSiteGlyph.tsx` 缺少 `_gSiteYandere` 分支**：
   当前仅实现了 `siteKey === "danbooru"`，其余站点回退为圆角方框。在 `yandere_desktop_dark_latest.png` 中顶栏 `Yande.re` 左侧图标显示为绿色圆角方框，仅隔离 harness 的左侧工作区徽标通过本地 `YandereGlyphPreview` 展示了 1:1 `_gSiteYandere`。
   → 已通过 handoff 向 `coordinator` 提交共享组件变更请求。
2. **`PtiloSiteHomeView.tsx` 移动端底栏在 `293pt`（`586px @2x`）宽度溢出**：
   当站点无 `siteDockLayouts` 覆写时，5 个底栏 Tab（`首页 / 搜索 / 收藏 / 下载 / 我的`）采用 `paddingHorizontal: 18` + `columnGap: 12` 固定间距，导致 `yandere_mobile_dark_latest.png` 左右两端文字（"页"、"我"）被裁切出胶囊容器。且移动端卡片固定 `cardWidth: 170` 靠左排列，右侧留有较大空白。
   → 已记录为共享组件布局缺陷，交由 `coordinator` 统一修复。

## 5. 基线缺失与后续步骤

- 当前 `nsh/migration/screenshots/flutter_latest/yandere/` 目录**不存在**，全库检索 `*yandere*` 未发现任何真实 Flutter 基线截图。
- 按规范未伪造基线或 `VERIFIED` 状态。待实机切换至 `yandere` 空间采集 `1920×1209` 桌面端与 `585×1209` 移动端基线落盘后，即可运行 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py` 完成四联图对比与 `MAE` / `Match(<=12)` 验收。
