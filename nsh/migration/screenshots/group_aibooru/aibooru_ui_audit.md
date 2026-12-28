# NSH-21 AIBooru UI 差异盘点（V28-W21-R1）

## 1. 真源与版本基线
- **子模块状态**：`vendor/ptilo` 分支 `venire`，`HEAD = 27bc6bf9c`（`2026-12-26 13:16:31 +0800 feat(workspace): 全屏分段、气泡与工作区导航`）。
- **目标真源最近提交**：`97efe322f`（`2026-12-21 14:19:41 +0800 feat(ui): 更新设置实时舞台、导航外壳、工作区与同步 i18n`）。
- **核对文件**：
  - `vendor/ptilo/flutter/lib/workspace/ptilo_qjs_aibooru.dart`（v1.0.0）
  - `vendor/ptilo/flutter/lib/shell/ptilo_site_archetype.dart`
  - `vendor/ptilo/flutter/lib/shell/ptilo_site_top_tabs.dart`
  - `vendor/ptilo/flutter/lib/shell/ptilo_site_glyphs.dart`
  - `vendor/ptilo/flutter/lib/workspace/ptilo_external_engine_resolver.dart`
  - `vendor/ptilo/flutter/lib/features/settings/ptilo_site_login_dialog.dart`
  - `vendor/ptilo/flutter/lib/core/ptilo_async_image.dart`

## 2. 站点元信息与原型映射
| 字段 | AIBooru 真源值 |
| :--- | :--- |
| `canonicalKey` | `aibooru` |
| `instanceId` | `aibooru` |
| `providerId` | `danbooru_v2` |
| 引擎映射 (`ptiloResolveRustEngineForSource`) | `danbooru` |
| 原型 (`archetype`) | `booru`（短徽标 `Booru`） |
| 图标文字 (`iconText`) / 强调色 | `AI` / `#6D28D9`（`0xFF6D28D9`） |
| 副标题 | `AI 绘画图站 · Danbooru2` |
| `contentTypes` | `["illustration", "video"]` |
| `capabilities` | `["getNavigation", "search", "popular", "getDetail", "autocomplete", "buildWebLinks"]` |
| 默认首页 Tab | `SEARCH`（`topBarPageId: "booruHome"`） |

## 3. 相对 Pixiv 主站与同原型站点的 UI 差异
1. **顶栏分段 Tab（`resolvePtiloSiteHomeTabs`，上限 5 个）**：
   - `navigation` 声明 `[{id: "home", views: [latest, day, week, month]}]`；
   - `sorts` 包含 `["date_desc", "date_asc", "score_desc", "updated_desc", "fav_desc", "random"]`；
   - 实际解析为 **5 个 Tab**：`最新`（`latest`）、`日榜`（`day`）、`周榜`（`week`）、`月榜`（`month`）、`随机`（`random`）。
   - `day / week / month` 走 `popular` 接口且 `supportsDate: true`（支持日期筛选按钮与 Filter Chip），`latest / random` 不显示日期按钮；不单独占用 `最高分 / 最多收藏` 顶栏位（对比无 `popular` 的 Gelbooru 为 `[最新, 最高分, 随机]`）。
2. **卡片语义标题与媒体头**：
   - `ptilo_qjs_aibooru.dart` 中 `mapPost()` 默认 `title: artist ? artist + " #" + nativeId : "#" + nativeId`，未像 Danbooru 那样内置 `booruSemanticTitle(characters, copyrights)`（NSH `PtiloSiteHomeView` 当前对 `booru` 原型统一走 `resolveBooruCardTitle`）。
   - 评级支持四级（`general / sensitive / questionable / explicit`，`safe` 归一化为 `general`，`isR18: rating === "explicit"`）。
   - 图片请求需携带 `Referer`（识别域 `aibooru.online` 与 `aibooru.download` 及其子域，详见 `ptilo_async_image.dart:84-114`）。
3. **站点专属登录与设置**：
   - `ptiloSiteAuthStyle`: `loginApiKey`（用户名 + API Key，可选 Cookie 过盾）。
   - `ptiloOfficialLoginUrl`: 域名 `aibooru.online` + 路径 `/session/new`。
   - `ptiloSupportsSensitiveRating`: `true`。
   - `get()` 对 HTTP 422 的标签数限制错误返回 `{ errorCode: "tag_limit" }`。
4. **矢量图标（`ptilo_site_glyphs.dart:99-119`）**：
   - `_gSiteAibooru` 为叠放圆角卡片 + 中心 AI 四角星芒；
   - 当前共享 `PtiloSiteGlyph.tsx` 仅实现 `danbooru`，其余站点回退为圆角方框（`□`），需由 `coordinator` 合入绘制分支。
5. **移动端 Dock 与卡片宽实测缺陷（共享 `PtiloSiteHomeView.tsx`）**：
   - `~/.freya/` `FREYA_SITE_DOCK_LAYOUTS` 暂无 `aibooru` 覆写，移动端回退到 Booru 默认 5 项底栏（`首页 / 搜索 / 收藏 / 下载 / 我的`）。
   - 在 `293pt`（`586px @2x`）视口下，`paddingHorizontal: 18` + `columnGap: 12` 导致底栏两端明显溢出（“首”与“的”被裁切）。
   - 移动端卡片宽度硬编码为 `170`，在 `293pt` 下单列靠左排布，右侧留白约 `100pt`。

## 4. 验收阻塞状态
- `nsh/migration/screenshots/flutter_latest/aibooru/` 不存在，仓库内暂无真实 AIBooru Flutter 桌面端（`1920×1209`）与移动端（`585×1209`）基准截图。
- 本轮状态：**`PARTIAL` / `BLOCKED`**（未生成 4-Panel 对比图与 `MAE` / `Match(<=12)`，不标 `VERIFIED`）。
