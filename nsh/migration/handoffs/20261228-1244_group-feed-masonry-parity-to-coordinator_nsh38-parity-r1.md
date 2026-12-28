# NSH-38 Feed 与 Masonry 细节视觉对照及四联图分析报告（R1）

- **Task**: `【V28-NSH38-PARITY-R1】` / `backlog/tasks/nsh-38 - 视觉对照-信息流与瀑布流细节对照还原及四联图截图对比.md`
- **Owner**: `group-feed-masonry-parity`
- **Timestamp**: `2026-12-28 12:44 +08:00`
- **Status**: `PARTIAL`（已完成真源源码逐项比对、现有四联图目视审查与独立目录 `compare_parity.py` 量化对比；距离 `Match(<=12) >= 95%` 目标尚有显著差距，主要受**占位封面图 vs 真实插画**、**卡片圆角/列宽/间距与轮播/操作区细节差异**影响）

## 1. 独立产出四联图与量化指标

产出目录：`nsh/migration/screenshots/group_nsh38_feed_masonry_parity/compare/`

| 对比组 | Flutter 基线 | NSH 截图 | 四联图输出 | 退出码 | MAE | Match(<=12) |
|---|---|---|---|---:|---:|---:|
| Feed+Masonry 桌面（Recommend） | `flutter_latest/ptilo/desktop/tab-recommend.png` (`1920×1209`) | `group_page_recommend/nsh/recommend_desktop.png` | `nsh38_recommend_desktop_4panel.png` | `0` | `65.99` | `17.1%` |
| Feed+Masonry 移动（Recommend） | `flutter_latest/ptilo/mobile/tab-recommend.png` (`585×1209`) | `group_page_recommend/nsh/recommend_mobile.png` | `nsh38_recommend_mobile_4panel.png` | `0` | `56.84` | `24.8%` |
| MasonryHarness vs Flutter 桌面 | `flutter_latest/ptilo/desktop/tab-recommend.png` | `group_p0_masonry/nsh/masonry_desktop.png` (`2440×1956`) | `nsh38_masonry_vs_flutter_desktop_4panel.png` | `0` | `82.92` | `9.7%` |
| MasonryHarness vs Flutter 移动 | `flutter_latest/ptilo/mobile/tab-recommend.png` | `group_p0_masonry/nsh/masonry_mobile.png` (`1250×1956`) | `nsh38_masonry_vs_flutter_mobile_4panel.png` | `0` | `79.99` | `12.3%` |

另已目视核查隔离组件基线（无封面素材差异）：
- `group_d_cards_real/compare/ptilo_feed_cards_dark_4panel.png`
- `group_d_cards_real/compare/ptilo_feed_cards_light_4panel.png`

在 `group_d_cards_real` 同素材隔离对比下，卡片骨架、角标、渐变遮罩与文字排版的像素对齐度极高，主要残差集中在**文本基线/字距垂直偏移约 1–2px** 与 **圆角抗锯齿**。

## 2. 源码逐项差异清单（NSH vs Flutter 真源）

真源范围：
- `vendor/ptilo/flutter/lib/features/discover/ptilo_feed_cards.dart`
- `vendor/ptilo/flutter/lib/features/discover/ptilo_feed_card_metadata.dart`
- `vendor/ptilo/flutter/lib/features/discover/ptilo_masonry_grid.dart`
- `flutter/packages/venire_design_system/lib/src/ui/venire_masonry_grid.dart`

对比目标：
- `nsh/packages/venire-ui/src/components/cards/{PtiloOverlayArtworkCard,PtiloArtworkBadgeRow,PtiloBookmarkHeartButton,PtiloTrendingTagCard}.tsx`
- `nsh/packages/venire-ui/src/components/discover/PtiloMasonryGrid.tsx`

| 维度 | Flutter 真源 | NSH 现状 | 视觉影响与差异 |
|---|---|---|---|
| **超椭圆连续圆角** | `tokens.cardRadius` / `BorderRadius.circular(cardCornerRadiusDp)`；多图轮播内卡片 `14dp` | `PtiloOverlayArtworkCard.tsx` 使用 `borderRadius: 16, borderCurve: "continuous"`；`PtiloTrendingTagCard.tsx` 使用 `14/12` + `borderCurve: "continuous"`；**但 `group_p0_masonry/MasonryHarness.tsx` 缺少 `borderCurve: "continuous"`** | 在独立瀑布流 harness 中退化为普通圆角，与主卡片组件不一致 |
| **间距与列宽算法** | `venire_masonry_grid.dart` 默认 `mainAxisSpacing = 12, crossAxisSpacing = 12`；`computeVenireAdaptiveColumnCount` 按 `<520:2, <840:3, <1180:4, <1520:5, >=1520:6`（上限 7） | `PtiloMasonryGrid.tsx` 同时实现 `computeAdaptiveColumnCount`（上限 7）与 `resolvePtiloWaterfallColumns`（上限 8，按 `cardMinWidthDp=210` + `gap=12` 计算）。`1920` 桌面推荐页 NSH 侧 4 列卡片偏宽（vs Flutter 基线 **5 列**） | 从 `nsh38_recommend_desktop_4panel.png` 的 50/50 叠图可直接看到 NSH 与 Flutter 列边界逐列错位 |
| **最小高度保护** | `ptilo_feed_cards.dart` 在瀑布流无界高度下强制 `ConstrainedBox(minHeight: 144)`；紧致卡判定 `effectiveRatio > 1.02 || containerHeight < 168` | `PtiloMasonryGrid.tsx` 按 `columnWidth / aspectRatio` 直接定高，**未应用 `minHeight: 144` 保护**；`PtiloOverlayArtworkCard.tsx` 通过 `height < 168 \|\| width/height > 1.02` 判定 `isTight` | 极宽图在窄列（如移动端）会出现高度偏矮、浮层文字挤占画面中央净空 |
| **多图轮播（`1/3P`）** | `CarouselView.weighted(flexWeights: [8, 2])`，右侧露出 20% 下一页预览，内侧 `paddingRight: 4`、圆角 `14dp`，左上显示 `1/NP` | `PtiloOverlayArtworkCard.tsx` 仅支持单张 `<Image>`，未渲染右侧 `[8, 2]` 次页预览槽位；`PtiloArtworkBadgeRow` 支持 `useCarousel` 文案，但 `PtiloOverlayArtworkCard` 未透传 `activePage` / `useCarousel` | 从 `tab-recommend.png`（桌面/移动）与叠图看，多图作品卡片右侧缺明显分割线与次页切片 |
| **浮层安全净空裁剪** | `maxOverlayHeight = clamp(containerHeight - topReserved - max(44, 0.35*h), 36, max(36, 0.50*h))`；底部 `ClipRect` 裁剪 | `PtiloOverlayArtworkCard.tsx` 仅用 3 段渐变（`0.34/0.48 -> 0.74 -> 1.0`），**缺少 `maxOverlayHeight` 约束与 `ClipRect` 裁切** | 极端矮卡 + 多行标签时浮层文字可能向上侵入画面安全净空 |
| **角标顺序与尺寸** | `Rank` → `GIF`（`play` `11dp`, `gap: 3`）→ `Page`（`0.62` 黑底）→ `系列` → `AI` → `R-18` → `metaBadge`，`padding: 7×2.5, radius: 8, fontSize: 10.5 w700` | `PtiloArtworkBadgeRow.tsx` 顺序、字号、圆角基本 1:1；细微差在 `GIF` 图标右边距（NSH `2.5px` vs Flutter `3px`）、缺失 `followCheck`（极简/无作者行时的 `PtiloFollowMark`）和右上角 `Emoji Reaction / Keep` 胶囊位 | `group_d_cards_real` 中角标外形高度吻合，仅字形纵向偏移 ~1px |
| **标题与画师栏排版** | 标题 `12.5px w700 height: 1.25`；标签 `#tag` `9.5px padding 5×1.5 radius 5`；画师行在 `constraints.maxWidth >= 96` 时才显示收藏数 | `PtiloOverlayArtworkCard.tsx` 标题 `12.5px w700 lineHeight: 15.6` 对齐良好；**但未实现 `maxWidth >= 96` 的收藏数自适应隐藏**；`PtiloTrendingTagCard` 行高与 Flutter `Text` 默认行高存在 ~1–2px 垂直基线差（见 `group_d_cards_real` 4× diff） | 窄列下画师名被截断更严重；`group_d_cards_real` 中文字区域为主要洋红残差来源 |
| **真实封面素材缺失** | `tab-recommend.png` 渲染真实插画缩略图与完整底部导航/左侧栏 | `group_page_recommend/nsh/recommend_{desktop,mobile}.png` 使用灰色圆形渐变占位图 | **当前 `recommend` 四联图 MAE=56.84–65.99 的头号根因**，掩盖了细粒度几何差异 |

## 3. 优先级修复建议

1. **P0（对齐结构与列数，消除错位）**：
   - 在推荐页与瀑布流测试中统一按视口可用宽度（扣除侧栏与水平内边距）传入 `PtiloMasonryGrid`，对齐 Flutter 桌面 **5 列** / 移动 **2 列**（`cardMinWidthDp` 与 `spacing: 12` 保持一致）。
   - 为 `PtiloMasonryGrid.tsx` 补充无界高度下的 `minHeight: 144` 保护（对照 `ptilo_feed_cards.dart`）。
   - 为 `group_p0_masonry/MasonryHarness.tsx` 卡片补齐 `borderCurve: "continuous"`。
2. **P1（补齐卡片关键视觉特征）**：
   - 在 `PtiloOverlayArtworkCard.tsx` 补齐 `maxOverlayHeight` 预算裁剪与画师行宽度 `< 96px` 时自动隐藏收藏数。
   - 为多图作品增加可选 `[8, 2]` 右侧次页预览切片，并透传 `useCarousel` / `activePage` 到 `PtiloArtworkBadgeRow`。
   - 将 `PtiloArtworkBadgeRow` 中 `GIF` 图标右间距由 `2.5` 调为 `3`。
3. **P2（可量化 `>=95%` 验收基线）**：
   - 在 `group_page_recommend` / `group_d_cards_real` 中接入同一组离线真实缩略图（避免灰底占位图干扰），并在同一 `1920×1209` / `585×1209` 视口下重跑 `compare_parity.py`，微调 `PtiloTrendingTagCard` 与 `PtiloOverlayArtworkCard` 的 `lineHeight` / `paddingVertical` 消除 1–2px 基线偏移。

## 4. 边界核对与阻塞

- **本轮新增文件**：
  - `nsh/migration/screenshots/group_nsh38_feed_masonry_parity/compare/nsh38_recommend_desktop_4panel.png`
  - `nsh/migration/screenshots/group_nsh38_feed_masonry_parity/compare/nsh38_recommend_mobile_4panel.png`
  - `nsh/migration/screenshots/group_nsh38_feed_masonry_parity/compare/nsh38_masonry_vs_flutter_desktop_4panel.png`
  - `nsh/migration/screenshots/group_nsh38_feed_masonry_parity/compare/nsh38_masonry_vs_flutter_mobile_4panel.png`
  - `nsh/migration/handoffs/20261228-1244_group-feed-masonry-parity-to-coordinator_nsh38-parity-r1.md`（本文件）
- **禁改文件未触碰**：`App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`。
- **未执行 `git commit`**。
- **阻塞**：本轮为对照审计与四联图量化基线阶段，尚未修改 `PtiloOverlayArtworkCard.tsx` / `PtiloMasonryGrid.tsx` 源码；且推荐页 NSH 截图当前仍为占位图，暂无法直接达到 `Match(<=12) >= 95%`。
