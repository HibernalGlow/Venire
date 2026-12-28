# Konachan (Moebooru) UI 差异盘点与 NSH 适配报告（NSH-22 / R1）

## 1. 真源与新鲜度核验

- **子模块分支**：`vendor/ptilo` 当前分支 `venire`
- **子模块 HEAD**：`27bc6bf9c`（`2026-12-26 13:16:31 +0800 feat(workspace): 全屏分段、气泡与工作区导航`）
- **目标 Dart 真源最近提交**：`97efe322f`（`2026-12-21 14:19:41 +0800 feat(ui): 更新设置实时舞台、导航外壳、工作区与同步 i18n`）
  - `vendor/ptilo/flutter/lib/shell/ptilo_site_archetype.dart`（lines 308-317）
  - `vendor/ptilo/flutter/lib/shell/ptilo_site_glyphs.dart`（lines 163-174，`_gSiteKonachan`）
  - `vendor/ptilo/flutter/lib/shell/ptilo_site_logo.dart`（line 47，`konachan.png`）
  - `vendor/ptilo/flutter/lib/workspace/ptilo_qjs_konachan.dart`（`konachanQjsManifest` + `createMoebooruSite`）
  - `vendor/ptilo/flutter/lib/shell/ptilo_site_top_tabs.dart`（line 68）
  - `vendor/ptilo/flutter/lib/workspace/ptilo_external_engine_resolver.dart`（lines 12-15，别名 `konachan` / `booru.konachan` / `konachan_com` / `booru.konachan_com`）

## 2. 站点身份与配置映射

| 维度 | Konachan（`moebooru`） | Yande.re（`moebooru`） | Danbooru（`danbooru_v2`） | Pixiv 主站 |
| :--- | :--- | :--- | :--- | :--- |
| 规范站点键 | `konachan`（`booru.konachan`） | `yandere`（`booru.yandere`） | `danbooru`（`booru.danbooru`） | `pixiv` |
| 原型分类 | `booru`（Booru / 标签帖子流） | `booru` | `booru` | `pixiv`（社交算法流） |
| 图标文本 / 徽标 | `KC` / `Booru` | `YD` / `Booru` | `DB` / `Booru` | `PX` / `Pixiv` |
| 副标题 | `高清壁纸 · Moebooru` | `高清原图 · 扫图归档` | `高精度标签 · 图集池` | `插画 · 漫画 · 轻小说 · 榜单` |
| 主题强调色 | `#8B4F9E`（`ptilo_site_archetype.dart:315`） | `#B83254` | `#2B6CB0` | `#3E6B48` |
| 矢量 Glyph | `_gSiteKonachan`：几何 K 字 + 缎带圆点饰钉 | `_gSiteYandere`：几何 Y 字 + 中心圆点饰钉 | `_gSiteDanbooru`：三层叠放圆角卡片 | `AppGlyphs.pixiv` |
| `contentTypes` | `["illustration"]`（高清壁纸/插画） | `["illustration"]` | `["illustration", "video"]` | 插画 / 漫画 / 轻小说 |
| `capabilities` | `getNavigation`, `search`, `popular`, `getDetail`, `autocomplete`, `buildWebLinks` | 同上 | 同上 + 池/收藏排序 | 完整社交算法流 |

## 3. UI 差异清单（顶栏 / 侧栏 / 筛选 / 卡片 / 详情 / 设置 / Dock）

### 3.1 顶栏与导航 Tab
- **Konachan 声明式顶栏 Views**（来自 `konachanQjsManifest.navigation[0].views`）：
  `latest`（最新）、`day`（日榜）、`week`（周榜）、`month`（月榜）。
- **结合 `sorts` 解析出的 5 组 Tab**：
  `konachanQjsManifest.sorts` 为 `["date_desc", "date_asc", "score_desc", "random"]`（与 Yande.re 同源 `createMoebooruSite`，**无** Danbooru 的 `updated_desc` / `fav_desc`）。
  经 `resolveSiteHomeTabs` 产出：`最新 / 日榜 / 周榜 / 月榜 / 随机`。
- **与 Pixiv 主站差异**：不展示推荐/发现/动态/榜单社交算法流，统一走 `booruHome` 顶栏；热门 Tab（日/周/月）支持日期筛选 Chip（后端调用 `/post/popular_by_{day,week,month}.json?year=&month=&day=` 或 `/post/popular_recent.json?period=1d|1w|1m`）。

### 3.2 侧栏 / 移动端底栏 Dock
- Konachan 当前无独立 `siteDockLayouts.konachan` 覆写：
  - **桌面窄轨**：沿用 `FREYA_PTILO_DEFAULTS.navigation.dockTabOrder` 并按 `booru` 原型门控（允许 `search` / `discover` 及全局脊柱 Tab）。
  - **移动端底栏**：按 `resolveSiteDockLayout` 兜底走 `_preferredMobileTabs` 5 项（`首页 / 搜索 / 收藏 / 下载 / 我的`）。

### 3.3 卡片元信息
- **标题语义**：`booruTitleMode: "SEMANTIC"`（`character · copyright`）。
- **壁纸构图特征**：Konachan 以高分辨率横版壁纸为主（与 Yande.re 扫图/竖图为主不同），瀑布流卡片比例应支持横版高宽比（如 `16:9` / `16:10` / `3:2`）。
- **评级映射**：Moebooru 原生 `s → general`、`q → questionable`、`e → explicit`；`isR18 = (rating === 'explicit' || rating === 'questionable')`。
- **评分与画师**：`/post.json` 返回的 `author` 实为 `uploaderName`（上传者），真正画师需在 `getDetail` 通过 `api_version=2&include_tags=1` 提取 `tagGroups.artist` 并过滤 `unknown_artist` / `artist_unknown`。

### 3.4 详情页字段与 API 差异
- 与 Yande.re 共用 `createMoebooruSite`：标签分组通过 `api_version: 2, include_tags: 1` 获取，`faults` 与 `style` 折叠归类至 `meta`。
- 暴露字段：`score`、`md5`、`fileSize`、`width × height`、`originUrl`（`post.source`）、`sourceUrl`（`/post/show/{id}`）、`mediaHeaders: { Referer: base + '/' }`。

### 3.5 站点专属设置项
- 与 Danbooru / Gelbooru / Yande.re 共用独立代理与黑名单设置组。
- 认证参数：`login` + `password_hash`（对应 `apiKey`），或 `cookie`。
- 自动补全：`/tag.json?name={q}*&order=count&limit=20`。

## 4. 已知共享热点组件缺口（本轮不直接修改共享热点，交由 `coordinator` 统一合入）

1. **`nsh/packages/venire-ui/src/components/sites/PtiloSiteGlyph.tsx` 缺少 `_gSiteKonachan` 分支**：
   当前仅支持 `siteKey === "danbooru"`，其余站点回退为圆角方框。隔离 harness 内已通过本地 `KonachanGlyphPreview` 实现 1:1 `_gSiteKonachan`（`ptilo_site_glyphs.dart:163-174`）。
2. **`nsh/packages/venire-ui/src/components/sites/site_archetype_config.ts` 缺少 `KONACHAN_SITE_PRESET`**：
   隔离 harness 内已提供 `konachan_preset.ts`（`accentColor: "#8B4F9E"`、`providerId: "moebooru"`、`contentTypes: ["illustration"]`、`sorts: ["date_desc", "date_asc", "score_desc", "random"]`）。
3. **`nsh/packages/venire-ui/src/components/sites/PtiloSiteHomeView.tsx` 移动端底栏溢出与固定卡片宽**：
   同 `NSH-19`（`group-yandere`）实测发现：在移动端 `293pt`（`586px @2x`）宽度且无 `siteDockLayouts` 覆写时，5 个底栏 Tab（`paddingHorizontal: 18` + `columnGap: 12`）左右溢出，且卡片固定 `cardWidth: 170` 靠左留白。

## 5. 基线与执行阻塞说明

- **Flutter 基准截图缺失**：`nsh/migration/screenshots/flutter_latest/konachan/` 不存在，全库检索 `*konachan*` 未找到真实 Konachan Flutter 基线，故无法生成有效四联对比图，也未伪造 `VERIFIED`。
- **NSH CLI 环境**：本轮受限于聊天沙箱目录边界，仅授权了 `/Users/glow/Base/Code/Freya/Venire`、`/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron`；`/Users/glow/.local/bin/nsh` 返回 `Operation not permitted`，且本机 `zeron status` 显示 `IPC: not listening on 127.0.0.1:27654`。
