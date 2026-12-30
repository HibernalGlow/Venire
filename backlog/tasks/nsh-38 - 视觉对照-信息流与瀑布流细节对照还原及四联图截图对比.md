---
id: NSH-38
title: '[视觉对照] 信息流与瀑布流细节对照还原及四联图截图对比'
status: PARTIAL
assignee:
  - group-feed-masonry-parity
created_date: '2026-12-28T12:39:00Z'
updated_date: '2026-12-28T13:38:00Z'
labels:
  - parity
  - masonry
  - feed
  - screenshots
priority: high
ordinal: 38000
dependencies: []
references:
  - nsh/migration/tools/compare_parity.py
  - nsh/migration/screenshots/flutter_latest/ptilo/
---

## Description

围绕 Flutter 真实基线（桌面 `1920×1209` / 移动 `585×1209`），对**信息流（Feed）**和**瀑布流（Masonry）**做精细化对照还原与 `compare_parity.py` 四联图对比（Flutter、NSH、50% 叠图、4× 差异图），目标 `Match(<=12) >= 95%`。

## Scope

- 对齐卡片圆角（超椭圆连续圆角）、间距、多列列宽/列数自适应、图片画幅裁剪、徽章位置/尺寸、标题与作者栏排版、R-18/AI/多页角标。
- 产出桌面/移动端对比四联图并记录真实 `MAE`、`Match(<=12)` 与差异清单。

## Acceptance Criteria

- [x] 列出并修复信息流与瀑布流的 P0/P1 代码级视觉差异（全仓 `nsh check --offline` 零错误，回归测试 `6/6` 通过）。
- [x] 产出最新离线缩略图原图与 `compare_parity.py` 四联图及量化指标。
- [ ] 待宿主接入同素材高分辨率真实缩略图、锁定移动端 2 列 / 桌面端 5 列与完整壳层后，重新采集并达成 `Match(<=12) >= 95%`（当前保持 **`PARTIAL`**，禁止虚标 `VERIFIED`）。
- [x] 新增只追加 handoff md，禁止 `git commit`。

## Progress Summary (R1–R9)

### 1. 已合入改动文件（P0/P1 修复与回归测试）
- `nsh/packages/venire-ui/src/components/discover/PtiloMasonryGrid.tsx`
  - 新增 `PTILO_MASONRY_MIN_CARD_HEIGHT = 144` 及可选 `boundedHeight?: boolean`（默认 `false`），无界高度下钳制 `Math.max(144, rawHeight)`。
  - 统一自适应列数口径：`resolvePtiloWaterfallColumns` 未传 `cardMinWidthDp` 时委托 `computeAdaptiveColumnCount`（`<520:2, <840:3, <1180:4, <1520:5, >=1520:6`），显式传 `cardMinWidthDp` 时上限收敛至 `7`。
- `nsh/packages/venire-ui/src/components/cards/PtiloOverlayArtworkCard.tsx`
  - 补充 `maxOverlayHeight` 高度预算计算与 Layer 4 浮层裁剪（`maxHeight` + `overflow: "hidden"`），保护画面中央安全净空。
  - 补充画师身份行宽度 `< 96px` 时自动隐藏右侧收藏数（`identityRowWidth = width - overlayLeft - overlayRight - 4 - 32`）。
  - 补充可选 `cornerRadius`（默认 `16`, `borderCurve: "continuous"`）、`pagePreviewUrls`（兼容 `carouselCovers`）、`peekWidth` 与 `[8, 2]` 右侧次页预览切片（无预览图时零开销保持单图布局），并透传 `useCarousel` / `activePage` 至 `PtiloArtworkBadgeRow`。
- `nsh/packages/venire-ui/src/components/cards/PtiloArtworkBadgeRow.tsx`
  - 将 `GIF` 图标右边距由 `2.5` 调整为 `3`（对齐 Flutter `_CornerBadge`）。
- `nsh/migration/screenshots/group_p0_masonry/MasonryHarness.tsx` & `Masonry.test.tsx`
  - 补齐 `borderCurve: "continuous"` 与离线缩略图 `SHARED_THUMBS`；同步更新列数断言（`585`→`3` 列、`1920`→`6` 列、`625` 截图→`列数 3`）。
- `nsh/migration/screenshots/group_p0_masonry/PtiloFeedParityHarness.tsx` & `PtiloFeedParity.test.tsx`
  - 新增回归测试覆盖：`minHeight: 144`、`[8, 2]` / `peekWidth` 多图预览角标（`1/3P`、`2/3P`）、单图 `3P` 零开销路径、`GIF` 角标、窄卡隐藏收藏数（`1.3w` 显示 / `9.9k` 隐藏）与 `150px` 紧致卡标题可见性。

### 2. 验证状态（`glow-air`）
- 全仓 `nsh check --offline`：**`0 errors, 0 warnings, exit 0`**（协调者已确认）。
- `group_p0_masonry`：`nsh check --offline && nsh test --offline --target macos --headless` → **`exit 0`**（`6/6 passed`, `3.0s`）。

### 3. 最新四联图量化差距（`nsh/migration/screenshots/group_nsh38_feed_masonry_parity/compare/`）

| 对比组 | 输出文件 | MAE | Match(<=12) | 备注 |
|---|---|---:|---:|---|
| Recommend 桌面（旧占位图） | `nsh38_recommend_desktop_4panel.png` | `65.99` | `17.1%` | R1 基线 |
| Recommend 移动（旧占位图） | `nsh38_recommend_mobile_4panel.png` | `56.84` | `24.8%` | R1 基线 |
| Masonry 桌面（R4 离线缩略图） | `nsh38_masonry_realcovers_desktop_r4_4panel.png` | `85.73` | `10.9%` | 较 R1 `+1.2%` |
| Masonry 移动（R4 离线缩略图） | `nsh38_masonry_realcovers_mobile_r4_4panel.png` | `80.06` | `14.0%` | 较 R1 `+1.7%` |

### 4. 待宿主实图复核项（推进至 `VERIFIED` 前必做）
1. **高分辨率同素材缩略图**：当前 `assets/FeedCardsShowcase_tag_{a,b,c}.png` 仅 `2.1–3.0 KB`，大卡拉伸有像素阶梯，需在宿主侧接入高分辨率且与 Flutter 同源的缩略图。
2. **列数与视口断点对齐**：`mobile/tab-recommend.png`（`585×1209`）呈 **2 列**，`desktop/tab-recommend.png`（`1920×1209`）呈 **5 列**；需在推荐页宿主侧明确逻辑视口宽度、`densityOffset={-1}` 或 `cardMinWidthDp` 以锁定列数。
3. **完整壳层与多图实图验证**：在 `group_page_recommend` 完整页面（含 `NavigationRail`、顶栏、`今日排行榜`、底部悬浮导航栏与多图 `pagePreviewUrls`）重采 `1920×1209` / `585×1209` 实图并重跑 `compare_parity.py`。
4. **`group_d_cards_real` 类型检查补齐**：该目录缺失 `tsconfig.json`，需补齐后再复测同素材组件级像素对齐度。
5. **文本基线微调**：`group_d_cards_real` 4× diff 中残差主要来自文本 `lineHeight` / `paddingVertical` 约 `1–2px` 垂直基线偏移。

### 6. 2026-12-28 【V28-CORE-NSH38-FEEDPARITY-R20】语义色清零与回归断言增强
- 目录核实：仓内无 `components/feed_cards/`，实际卡片组件目录为 `nsh/packages/venire-ui/src/components/cards/`。
- `PtiloArtworkBadgeRow.tsx`：移除硬编码 16 色表，统一改走 `useVenireExpressiveTheme().colors`（硬编码 hex **0**）。
- `PtiloOverlayArtworkCard.tsx`：表面/容器/徽标/悬停边框/画师头像/收藏红心全部迁至 `useVenireExpressiveTheme().colors`（代码硬编码 hex **0**）。
- `PtiloTrendingTagCard.tsx`：`zh`/`jp` 文本迁至 `theme().colors.onSurface` / `onSurfaceVariant`（保留 4 组空预览品牌渐变 `ACCENT_FALLBACKS`）。
- `nsh/workbench/FeedCardsShowcase.tsx`：外包 `<VenireExpressiveThemeProvider preset="energy" appearanceOverride={isDark() ? "dark" : "light"}>` 并补充 `theme:dark`/`theme:light` 标签。
- `nsh/workbench/FeedCardsShowcase.test.tsx`：新增 `PtiloMasonryGrid` 断点/`minHeight=144`/`spacing` 夹紧/`boundedHeight` 单测及主题/悬停交互断言。
- 审计结果：`PtiloMasonryGrid` / `PtiloArtworkBadgeRow` / `PtiloOverlayArtworkCard` 代码硬编码 hex **0**、`numberOfLines` **0**、内联 `<svg>` **0**。沙箱无 `nsh` CLI，仍保持 **`PARTIAL`**。

### 7. 2026-12-28 【V28-CORE-NSH38-FEED-R21】关注动态信息流硬编码色清零与 Dock 避让核验
- 目录核实：仓内无 `nsh/packages/venire-ui/src/components/following/`，关注动态页面实现位于 `nsh/workbench/pages/PtiloFollowingPage.tsx`，卡片组件位于 `nsh/packages/venire-ui/src/components/cards/`。
- `PtiloFollowingPage.tsx`：移除 `FollowingArtworkCard` 暗色 scrim 内最后 3 处硬编码 hex（`#F2F3EE` → `rgba(255, 255, 255, 0.96)`、`#FFB4AB` → `theme().colors.error`、`#FF6B8A`/`#E2E3D8` → `theme().colors.error` / `rgba(255, 255, 255, 0.88)`），达成 **`code_hex=0, nol=0, svg=0`**。
- 底部 Dock 避让核验：`paddingBottom: isCompact() ? 108 : 88`（移动端 `108px` / 桌面端 `88px`），已覆盖悬浮 Dock 安全间距。
- `nsh-m3@0.3.3` 复用核验：`PtiloFollowingPage.tsx` 已复用 `Avatar`、`Badge`、`BottomSheet`、`Button`、`ButtonGroup`、`ButtonGroupItem`、`Chip`、`Dialog`、`Divider`、`IconButton`、`LoadingIndicator`、`Switch`，外包 `VenireExpressiveThemeProvider`。
- `cards/` 复核：`PtiloArtworkBadgeRow` / `PtiloOverlayArtworkCard` / `PtiloCardMotion` / `index.ts` 均为 **`code_hex=0, nol=0, svg=0`**；`PtiloBookmarkHeartButton.tsx` 留存 1 处 Canvas 动画色（L96 `#81D4C2`），`PtiloTrendingTagCard.tsx` 留存 4 组空预览品牌渐变 `ACCENT_FALLBACKS`。仍保持 **`PARTIAL`**。

## Handoffs Index
- `nsh/migration/handoffs/20261228-1244_group-feed-masonry-parity-to-coordinator_nsh38-parity-r1.md`
- `nsh/migration/handoffs/20261228-1248_group-feed-masonry-parity-to-coordinator_nsh38-masonry-fix-r2.md`
- `nsh/migration/handoffs/20261228-1305_group-feed-masonry-parity-to-coordinator_nsh38-compare-r3.md`
- `nsh/migration/handoffs/20261228-1312_group-feed-masonry-parity-to-coordinator_nsh38-realcovers-r4.md`
- `nsh/migration/handoffs/20261228-1330_group-feed-masonry-parity-to-coordinator_nsh38-peek-r7.md`
- `nsh/migration/handoffs/20261228-1335_group-feed-masonry-parity-to-coordinator_nsh38-peektest-r8.md`
- `nsh/migration/handoffs/20261228-1339_group-feed-masonry-parity-to-coordinator_nsh38-summary-r9.md`
- `nsh/migration/handoffs/20261228-1630_worker-to-coordinator_core-nsh38-feedparity-r20.md`
- `nsh/migration/handoffs/20261228-1645_worker-to-coordinator_core-nsh38-feed-r21.md`

### 2026-12-28 `[V28-BIG-NSH3-MASONRY-FULL-R26]` 四大核心文件全面收口与回归测试（保持 `In Progress` / `PARTIAL`）
- 见 handoff `20261228-1635_core-masonry-to-coordinator_v28-big-nsh3-masonry-full-r26.md`。
- **四大文件收口与自检**（全部 `<=1000` 行、括号/圆括号严格平衡、`numberOfLines: 0`、内联 `<svg>: 0`）：
  - `PtiloMasonryGrid.tsx`：`274` 行（`braces=48/48, parens=80/80`），0 hex。
  - `PtiloOverlayArtworkCard.tsx`：`564` 行（`braces=143/143, parens=198/198`），0 hex；补齐两处 `accessibilityLabel`（右露切页切片 `"切换下一页预览"` 与画师胶囊 `art.artistName`）。
  - `PtiloArtworkBadgeRow.tsx`：`176` 行（`braces=56/56, parens=89/89`），0 hex；全量消费 `useVenireExpressiveTheme()`。
  - `PtiloTrendingTagCard.tsx`：`178` 行（`braces=52/52, parens=58/58`）；修正 L7 JSDoc 注释 `6px gap` → `5px gap`；保留四族 EnergyUI 渐变兜底色。
- **`FeedCardsShowcase.test.tsx` 扩展**：新增暗/亮/Energy 三主题动态语义色断言与多页角标（`1/3P`、`2/3P`、`4P`、`8P`）/空预览兜底回归断言（连同 R22 移动 2 列 / 桌面 5 列 / 宽高比钳制 / `minHeight=144`）。
- **验证**：Zeron CLI（`glow-air`）`cd nsh/workbench && nsh check --offline` → **`exit 0`**（`26329 ms`，`✓ Built 4 Rust crates (8.3s)`，`✓ No type errors in .`）。

### 2026-12-31 `[V29-R234-HEL-NSH38]` 卡片细节 1:1 间距校准与 R234 隔离四联图对比（保持 **`PARTIAL`**）
- 见 handoff `nsh/migration/handoffs/20261231-0812_group-feed-masonry-parity-to-coordinator_r234-hel-nsh38.md`。
- **源码修复（零越界，未改 `nsh/theme.json`、`venire-ui/src/index.ts`、`App.tsx`）**：
  - `PtiloArtworkBadgeRow.tsx`：`_CornerBadge` `paddingHorizontal: 6→7`, `paddingVertical: 2→2.5`（对齐 `ptilo_feed_cards.dart:618`）；`R-18` 徽章因 `VenireResolvedColors` 未导出 `errorContainer`/`onErrorContainer`（TS2339）暂保留 `colors().error`/`onError` 并已提 `shared-file-request`。
  - `PtiloOverlayArtworkCard.tsx`：浮层 `bottom: isTight ? 6 : 10` → `isTight ? 5 : 8`；`classic`/`below` 内边距对齐 `EdgeInsets.fromLTRB(10, 8, 8, 9)`；标题→标签行 `marginTop` `4→5`；标签→画师行 `marginTop` `4→3`。
- **独立目录与四联图**（`nsh/migration/screenshots/r234_hel_nsh38_feed_masonry/compare/`，`uv run --offline --no-project --with pillow python compare_parity.py` 全部 `exit 0`）：
  - `r234_nsh38_cards_desktop_dark_4panel.png`：`MAE=96.62`, `Match(<=12)=2.9%`（现有 `group_d_cards_real` 图对比）
  - `r234_nsh38_recommend_mobile_dark_4panel.png`：`MAE=82.43`, `Match(<=12)=19.2%`（`585×1209`）
  - `r234_nsh38_recommend_desktop_dark_4panel.png`：`MAE=82.86`, `Match(<=12)=15.1%`（`1920×1209`）
- **阻塞**：本会话无 `ZERON_RUN_FILE`/`ZERON_MCP_URL` 且沙盒拦截 `com.apple.hiservices-xpcservice` 与 `paseo` CLI，无法重跑修改后的 `nsh-macos-host` 截图，严格保持 **`PARTIAL`**。
