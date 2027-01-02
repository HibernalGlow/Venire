# 20270101 r243f NSH-7 PtiloSpotlightArticleCard 只读静态盘点与可派发任务清单

- **任务唯一标记**：`[V29-R243F-HEL-VERIFY-NSH7]`
- **关联任务卡**：`backlog/tasks/nsh-7 - Tag-Article-PtiloSpotlightArticleCard-真实导入基线重采与验收.md`（`ordinal: 7000`, `milestone: m-0`, `assignee: @group-tag-article`, `dependencies: []`, 当前状态 `In Progress` / `PARTIAL`）
- **盘点模式**：严格只读静态盘点。**未修改任何源码、任务卡、共享热点文件（`App.tsx` / `theme.json` / `venire-ui/src/index.ts` / `ledger/` / `vendor/` / `flutter/`）**。
- **磁盘约束与未执行项**：实测 `df -h / /Users/glow/Base/Code/Freya/Venire` 为 **4.9Gi 可用**（`/System/Volumes/Data` 容量 99%），严格低于 5Gi 安全阈值；本轮**严禁且未执行**任何 Cargo 构建、`nsh test`、截图采样与 `compare_parity.py`。**未伪造截图、MAE/Match 或 `VERIFIED`。**

## 1. 基线与新鲜度核查

| 对象 | 路径 / 版本 | 状态与说明 |
|---|---|---|
| 磁盘可用空间 | `/System/Volumes/Data` | `4.9Gi` 可用（`427Gi / 460Gi`, `99%`） |
| `vendor/ptilo` 子模块 | HEAD `ac43ba8b3` | 目标源码 `ptilo_feed_tag_and_article_cards.dart` 与 `ptilo_feed_cards.dart` 最近提交为 `27bc6bf9c`（`feat(workspace): 全屏分段、气泡与工作区导航`） |
| `nsh/packages/venire-ui/src/components/tag_article_cards/` | HEAD `133a8254` | `PtiloSpotlightArticleCard.tsx`（160 行）、`PtiloTagArticleMotion.ts`（63 行）、`index.ts`（20 行） |
| `nsh/packages/venire-ui/src/components/discover/ptilo_feed_tag_and_article_cards.tsx` | 220 行 | **发现并行重复实现** `Tree_PtiloSpotlightArticleCard_build`（被 `discover/ptilo_discover_view.tsx:213` 消费） |
| `nsh/workbench/TagArticleCardsShowcase.tsx` / `.test.tsx` | 302 行 / 103 行 | 仍为占位图 harness（`FeedCardsShowcase_cover_main.png`） |
| `nsh/workbench/App.tsx` | **711 行** | **超出 `AGENTS.md` `<= 600` 行上限**（较 r238d 的 555 行上涨 +156 行，需提请 `coordinator` 拆分，本轮未触碰） |
| `nsh/migration/ledger/ptilo_batch1_ledger.md:16` | `NEEDS_REAL_BASELINE` | 仍引用旧提交 `2026-12-17 a0484d638`，已落后于 `vendor/ptilo` 当前 `27bc6bf9c` |
| 禁用 Web/React API 静态扫描 | `tag_article_cards/` + `discover/ptilo_feed_tag_and_article_cards.tsx` | `NO_FORBIDDEN_API_FOUND`（exit `0`） |

### 现有截图资源（本轮未重采）
- Flutter 真实基线：`nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-discover.png`（1.7M，Dec 27 18:18）、`mobile/tab-discover.png`（517K，Dec 27 18:18）
- 已裁剪桌面基准：`nsh/migration/screenshots/r215c_hel_nsh7_spotlight/flutter/spotlight_desktop_card_crop.png`（181KB，`525×520`）
- 现有 NSH 截图：`nsh/migration/screenshots/nsh_latest/ptilo_tag_article_{dark,light,expressive_dark,expressive_light,empty,error,motion_t*}.png`（13 张，Dec 31 08:27，来自占位图 showcase，不可直接与真实基线混比）
- `r215c_hel_nsh7_spotlight/{nsh,compare}/`：均为空目录（无新鲜 NSH 图与四联图）

## 2. 对照 Flutter 原版源码与 OpenSpec 的逐项盘点

### 2.1 权威原版依据
- `vendor/ptilo/flutter/lib/features/discover/ptilo_feed_tag_and_article_cards.dart:101-177` (`PtiloSpotlightArticleCard`)
- `vendor/ptilo/flutter/lib/features/discover/ptilo_feed_cards.dart:844` (`_CornerBadge`)
- `vendor/ptilo/flutter/lib/features/discover/ptilo_discover_view.dart:681` (`PtiloDiscoverWidgetIds.pixivision` 外层容器)
- `bridges/ptilo_bridge/lib/src/ptilo_content_models.dart:534` (`PtiloSpotlightArticle`)
- 最新 Specs（已迁入 `backlog/docs/specs/`）：`doc-6` `motion-tier-system.md`（未发现独立 `spotlight`/`pixivision` 专篇 spec，`backlog/archive/openspec-changes/` 亦无专项变更）

### 2.2 逐项差异与缺口矩阵

| 维度 | Flutter 原版源码 | NSH `tag_article_cards/PtiloSpotlightArticleCard.tsx` | NSH `discover/ptilo_feed_tag_and_article_cards.tsx` | 结论 / 缺口 |
|---|---|---|---|---|
| **单一数据源（SSOT）** | 仅 1 处 `PtiloSpotlightArticleCard` | 仅被 `TagArticleCardsShowcase.tsx` 引用 | 被 `discover/ptilo_discover_view.tsx:213` 真实页面引用 | **P0 缺口：两套并行重复实现**，需收敛到 `tag_article_cards/` 或统一导出 |
| **外层容器与圆角** | `M3ECard(filled, color: surfaceContainerHigh, radius: 20, padding: 0, width: 248)` | `VenireSuperellipseSurface(radius: 20, fillColor: surfaceContainerHigh)` | `nsh-m3 Card(variant: filled, radius: 20, continuous, bg: surfaceContainerHigh)` | 几何接近；两份实现选用了不同原语 |
| **封面比例与图片** | `AspectRatio(16/9)` + `PtiloAsyncImage(isThumbnail: true, fit: cover)` | `coverH = Math.round(w*9/16)` + `<Image src={...} objectFit="cover" />` | `aspectRatio: 16/9` + `<Image source={...} objectFit="cover" />` | 属性名不统一（`src` vs `source`），均未接原生缩略图缓存/Referer 回退 |
| **分类角标（`_CornerBadge`）** | `top: 8, left: 8`, `pad 7×2.5`, `radius: 8`, `font 10.5 w700`, `tertiaryContainer.withValues(alpha: 0.94)` / `onTertiaryContainer` | `nsh-m3 Badge(inline)`，传 `theme().colors.tertiaryContainer` / `onTertiaryContainer`（hex 字符串而非 `ColorRole`），**缺失 `0.94` 透明度** | 手写 `View` + `Text`（`pad 7×2.5`, `radius: 8`, `font 10.5 w700`），同样**缺失 `0.94` 透明度** | **修正历史误判**：`r238d` 看到的深绿「PIXIVISION 特辑」胶囊其实是父级 `ptilo_discover_view.dart:681` 的 `Positioned` 浮层（`primaryContainer @ 0.92` + `arch` 异形图标），并非卡片内部 `_CornerBadge`！ |
| **数据模型与字段回退** | `PtiloSpotlightArticle { id: int, title, category, subcategoryLabel, publishDate, thumbnailUrl, articleUrl }`；角标优先级 `subcategoryLabel` > `category` | `PtiloSpotlightArticleData { id: string, title, categoryLabel, publishDate, thumbnail }` | `{ id?: string, title, thumbnailUrl, category?, subcategoryLabel?, publishDate? }` | **缺口**：`tag_article_cards` 版缺 `articleUrl`、缺 `subcategoryLabel -> category` 回退，且 `id` 类型为 `string`（Dart 为 `int`） |
| **标题与译文** | `PtiloTranslatedText(title, kind: title, maxLines: 2, labelLarge w700)` | `<Text class="line-clamp-2" fontSize: 14 fontWeight: 700 lineHeight: 20>`（无翻译接入） | `<Text fontSize: 12.5 fontWeight: 700 lineHeight: 17>`（缺 `line-clamp-2` 与翻译） | **缺口**：字号不一致（`14` vs `12.5`）；均未接标题翻译 |
| **发布日期** | `publishDate.split('T').first`, `labelSmall`, `onSurfaceVariant` | `fontSize: 11`, `fontWeight: 500`, `lineHeight: 16` | `fontSize: 10.5` | 字号略差 0.5px，需与真实基线核对 |
| **动效（`doc-6`）** | 通用卡片按压/悬停反馈 | `hoverLift` (`maxLiftPx: -4`, `PTILO_TAG_ARTICLE_MOTION` 接入 `resolveVenireMotionSpec`) | 无悬停/动效接入 | `PtiloTagArticleMotion.ts` 合规；`TagArticleCardsShowcase.tsx:136` 误用 `{() => { ... }}` 双重包裹（NSH 0.11 响应式反模式） |
| **Showcase / 验收基线** | `tab-discover.png` 为真实雪之插画少女实图与文案 | `TagArticleCardsShowcase.tsx` 用月夜山脉占位图 + `精选特辑`/`画师访谈` | 无独立 showcase | **缺口**：需对齐真实素材或独立零依赖 harness 在磁盘恢复后重采 |

## 3. Rust Core / `nshm` 下沉边界盘点

- **现状核查**：`rg -i "spotlight|pixivision|article" core/venire_state_core nsh/workbench/ext/venire-state-nshm` 仅命中：
  - `core/venire_state_core/src/domain/widget_defaults.json:21`（发现页 `pixivision` 卡片默认跨度与 `arch` 异形配置）
  - `core/venire_state_core/src/domain/widget_settings.rs:13`（无关项 `cards.detailMediaSpotlight*`）
  - **尚无** `spotlight` / `pixivision` / `article` 的 Crux 领域切片（Event → Model → Effect → ViewModel，单调递增 `revision`）。
- **下沉边界建议**：
  - **应下沉 Rust Core (`core/venire_state_core`)**：`getSpotlightArticles(limit)` 抓取与分页/去重、`subcategoryLabel` 优先回退解析、`publishDate` 标准化、`PtiloSpotlightArticle` 译文缓存与状态合并、点击打开特辑（`articleUrl` 或标签搜索）的领域事件与 ViewModel 快照。
  - **薄 `nshm` 桥接 (`nsh/workbench/ext/venire-state-nshm`)**：只透传 `SpotlightArticles` 只读快照及 `Load`/`Refresh`/`OpenArticle` 事件，不做字段拼接与排序。
  - **留在 NSH TSX (`venire-ui`)**：卡片绘制、16:9 布局、20px 连续圆角、悬停位移与 `evalArticleHoverLift` 动效曲线、焦点与滚动偏移。

## 4. 可派发任务清单（待磁盘恢复 >= 5Gi 后执行）

1. **`NSH-7-DEDUP`（UI 收敛 · 源码依据：`tag_article_cards/PtiloSpotlightArticleCard.tsx` vs `discover/ptilo_feed_tag_and_article_cards.tsx`）**：
   - 将 `discover/ptilo_discover_view.tsx:213` 收敛至单一 `PtiloSpotlightArticleCard`（保留 `PtiloTagArticleMotion` 的 `hoverLift` 与 `VenireSuperellipseSurface`），删除或转为薄 re-export，消除两套并行实现与字号（`14/11` vs `12.5/10.5`）漂移。
2. **`NSH-7-MODEL-BADGE`（模型与角标对齐 · 源码依据：`ptilo_content_models.dart:534`, `ptilo_feed_cards.dart:844`, `ptilo_feed_tag_and_article_cards.dart:114-149`）**：
   - 对齐 `PtiloSpotlightArticleData` 字段（含 `category` / `subcategoryLabel` / `articleUrl` / `id` 兼容），将 `nsh-m3 Badge` 传入合法 `ColorRole` 或补齐 `0.94` alpha 背景表现以消除 `r237v` 提及的 warning；保留父级 `pixivision` 卡片右上/左上 `PIXIVISION 特辑` 浮层与子卡 `_CornerBadge` 的职责边界。
3. **`NSH-7-RUST-SLICE`（架构下沉 · 源码依据：`core/venire_state_core/src/domain/` & `nsh/workbench/ext/venire-state-nshm/src/`）**：
   - 在 `core/venire_state_core` 新增 Discover Spotlight 文章切片（Crux Event→Model→Effect→ViewModel，`revision` 单调递增），收口抓取、去重、标签回退、日期截断与译文状态；通过薄 `nshm` 暴露给 NSH Discover 页。
4. **`NSH-7-SHOWCASE-FIX`（测试规范修复 · 源码依据：`nsh/workbench/TagArticleCardsShowcase.tsx:136`）**：
   - 移除 JSX 内 `{() => { ... }}` 双重包裹反模式，改为 NSH 0.11 直接响应式表达式，并对齐 `r215c_hel_nsh7_spotlight` 的真实素材与尺寸。
5. **`NSH-7-BASELINE-RUN`（磁盘恢复 >= 5Gi 且具备 WindowServer 后执行）**：
   - 运行 `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline SpotlightParity.test.tsx`（及 `TagArticleCardsShowcase.test.tsx`），用 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py` 生成桌面 `1920×1209` 与移动端 `585×1209` 四联对照图并记录 `MAE` / `Match(<=12)`，确认 `>= 95%` 后再回写 `backlog/tasks/nsh-7*` 与 `ledger`。
6. **`HOTSPOT-APP-SPLIT`（提示 `coordinator`，非 NSH-7 范围内）**：
   - `nsh/workbench/App.tsx` 当前为 **711 行**（超出 `AGENTS.md` `<= 600` 行上限），请 `coordinator` 单独派发拆分任务。
