# NSH-38 复核与多图 `[8,2]` 预览切片补齐交接（R3）

- **Task**: `【V28-NSH38-COMPARE-R3】` / `NSH-38`
- **Owner**: `group-feed-masonry-parity`
- **Timestamp**: `2026-12-28 13:05 +08:00`
- **Status**: `CODE_READY`（4 文件复核全部落盘；`PtiloOverlayArtworkCard.tsx` 已补齐可选 `cornerRadius` 与 Flutter `[8, 2]` 多图轮播预览切片及 `1/NP` 角标透传；截图文件仍为旧时间戳，未重跑 headless 截图测试）

## 1. 四文件落盘复核

| 文件 | 核对结论 |
|---|---|
| `nsh/packages/venire-ui/src/components/discover/PtiloMasonryGrid.tsx` | **已落盘对齐**：`PTILO_MASONRY_MIN_CARD_HEIGHT = 144`、`boundedHeight?: boolean`（默认 `false`）、`resolvePtiloWaterfallColumns` 委托 `computeAdaptiveColumnCount` 并收敛上限至 `7` |
| `nsh/packages/venire-ui/src/components/cards/PtiloOverlayArtworkCard.tsx` | **已落盘并本轮增强**：保留 `maxOverlayHeight` 高度预算裁剪与 `identityRowWidth < 96` 隐藏收藏数；本轮补齐 `cornerRadius`、`carouselCovers`、`enableMultiCarousel`、`activePage` 与 `[8, 2]` 双切片布局 |
| `nsh/packages/venire-ui/src/components/cards/PtiloArtworkBadgeRow.tsx` | **已落盘对齐**：`GIF` 图标右边距 `marginRight: 3` |
| `nsh/migration/screenshots/group_p0_masonry/MasonryHarness.tsx` | **已落盘对齐**：已补齐 `borderCurve: "continuous"` 与 `SHARED_THUMBS` 真实离线缩略图 |

## 2. 本轮新增修改（仅 `PtiloOverlayArtworkCard.tsx`）

- 新增可选 props：
  - `artwork.carouselCovers?: readonly (string | ImageAsset)[]`
  - `cornerRadius?: number`（默认 `16`，保持 `borderCurve: "continuous"`）
  - `enableMultiCarousel?: boolean`
  - `activePage?: number`
- Layer 1 多图预览：当 `enableMultiCarousel && width >= 112 && (carouselCovers.length > 1 || pageCount > 1)` 时，渲染 Flutter `CarouselView.weighted([8, 2])` 同构双切片（主槽 `flex: 8`、次页窥视槽 `flex: 2`、`columnGap: 4`、内圆角 `14px` + `borderCurve: "continuous"`）。
- Layer 3 角标透传：向 `PtiloArtworkBadgeRow` 透传 `pageCount`、`activePage`、`useCarousel`，启用后左上角显示 `1/NP`（与 `tab-recommend.png` 对齐）。

## 3. 验证命令与退出码（`glow-air`）

| 目录 | 命令 | 退出码 | 输出摘要 |
|---|---|---:|---|
| `nsh/migration/screenshots/group_p0_masonry` | `nsh check --offline && nsh build --offline` | `0` | `✓ No type errors in .`；`✓ Built App.tsx into .nsh/out (11.3 KB js, 21.2 KB bytecode, 4 assets, 14ms)` |
| `nsh/migration/screenshots/group_page_recommend` | `nsh check --offline` | `0` | `✓ No type errors in .` |

## 4. 最新四联图量化差距与建议

当前磁盘截图尚未在 R2/R3 代码修改后重新采集（`masonry_{desktop,mobile}.png` 为 `01:25`，`recommend_{desktop,mobile}.png` 为 `10:58`），因此仍以 R1 实测四联图作为基线口径：

- `nsh38_recommend_desktop_4panel.png`：`MAE=65.99, Match(<=12)=17.1%`
- `nsh38_recommend_mobile_4panel.png`：`MAE=56.84, Match(<=12)=24.8%`
- `nsh38_masonry_vs_flutter_desktop_4panel.png`：`MAE=82.92, Match(<=12)=9.7%`
- `nsh38_masonry_vs_flutter_mobile_4panel.png`：`MAE=79.99, Match(<=12)=12.3%`

**下一步建议**：
1. 重跑 `group_p0_masonry` 与 `group_page_recommend` 的 `nsh test --offline --target macos --headless`，刷新 `nsh/*.png`（本轮 `MasonryHarness.tsx` 已切到 `SHARED_THUMBS`，可验证连续圆角与 `minHeight: 144`）。
2. 推荐页宿主接入真实缩略图并在 `1920` 桌面端传入 `densityOffset={-1}`（对齐 5 列）及多图 `enableMultiCarousel` / `carouselCovers` 后，重跑 `compare_parity.py` 刷新量化差距。
3. 单独排查 `group_d_cards_real` 缺失 `tsconfig.json` 的问题后，验证同素材卡片像素对齐度是否逼近 `>=95%`。

## 5. 边界核对

- **本轮改动/新增文件**：仅编辑 `nsh/packages/venire-ui/src/components/cards/PtiloOverlayArtworkCard.tsx` 并新增本 handoff 文件。
- **禁改文件未触碰**：`App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`。
- **未执行 `git commit`**。
