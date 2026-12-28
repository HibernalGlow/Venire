# NSH-38 Masonry / Feed Cards P0/P1 修复交接（R2）

- **Task**: `【V28-NSH38-MASONRY-FIX-R2】` / `NSH-38`
- **Owner**: `group-feed-masonry-parity`
- **Timestamp**: `2026-12-28 12:48 +08:00`
- **Status**: `CODE_READY`（3 个目标文件按要求完成最小化修复，并通过 `nsh check --offline` 与 `nsh build --offline`；未重跑截图测试与 `git commit`）

## 1. 已修改文件（严格限定 3 个）

1. `nsh/packages/venire-ui/src/components/discover/PtiloMasonryGrid.tsx`
   - 新增导出常量 `PTILO_MASONRY_MIN_CARD_HEIGHT = 144`（对齐 Flutter `ptilo_feed_cards.dart` `ConstrainedBox(minHeight: 144)`）。
   - `distributePtiloMasonryColumns` 与 `PtiloMasonryGridProps` 增加可选 `boundedHeight?: boolean`（默认 `false`），在无界高度模式下强制 `Math.max(144, rawHeight)`。
   - 统一自适应列数逻辑：`resolvePtiloWaterfallColumns` 在未显式传入 `cardMinWidthDp` 时直接委托 `computeAdaptiveColumnCount`（`<520:2, <840:3, <1180:4, <1520:5, >=1520:6`），且显式传入 `cardMinWidthDp` 时的列数上限由 `8` 收敛至 `7`（对齐 Flutter `clamp(1, 7)`）。
   - **口径说明**：按 Flutter `computeVenireAdaptiveColumnCount` 原公式，视口 `>=1520` 默认返回 `6` 列；若推荐页在 `1920` 桌面端需对齐 `tab-recommend.png` 的 **5 列**，宿主只需传入 `densityOffset={-1}` 或对应 `cardMinWidthDp`。
2. `nsh/packages/venire-ui/src/components/cards/PtiloOverlayArtworkCard.tsx`
   - 新增 `maxOverlayHeight` 高度预算计算（对齐 Flutter `ptilo_feed_cards.dart`：`topReservedHeight = hasTopBadges ? 30 : 0`、`minSafeClearance = max(44, height * 0.35)`、`maxOverlayHeight = max(36, min(max(36, height * 0.50), height - topReservedHeight - minSafeClearance))`），并施加于 Layer 4 底部浮层容器（`maxHeight: maxOverlayHeight, overflow: "hidden"`）。
   - 新增画师身份行可用宽度计算（`identityRowWidth = width - overlayLeft - overlayRight - 4 - 32`），当 `identityRowWidth < 96` 时自动隐藏右侧收藏数（对齐 Flutter `ptilo_feed_card_metadata.dart` `constraints.maxWidth >= 96`）。
3. `nsh/packages/venire-ui/src/components/cards/PtiloArtworkBadgeRow.tsx`
   - 将 `GIF` 图标右间距由 `marginRight: 2.5` 调整为 `marginRight: 3`（对齐 Flutter `_CornerBadge`）。

## 2. 验证命令与退出码（`glow-air`）

| 目录 | 命令 | 退出码 | 输出摘要 |
|---|---|---:|---|
| `nsh/migration/screenshots/group_d_cards_real` | `nsh check --offline` | `1` | 目录本身缺少 `tsconfig.json`（既有限制，本轮未改动该目录） |
| `nsh/migration/screenshots/group_p0_masonry` | `nsh check --offline` | `0` | `✓ No type errors in .` |
| `nsh/migration/screenshots/group_p0_masonry` | `nsh build --offline` | `0` | `✓ Built App.tsx into .nsh/out (11.3 KB js, 21.2 KB bytecode, 4 assets, 38ms)` |
| `nsh/migration/screenshots/group_page_recommend` | `nsh check --offline` | `0` | `✓ No type errors in .` |

## 3. 边界与后续

- **禁改文件未触碰**：`App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`。
- **未执行 `git commit`**。
- **后续建议**：待推荐页接入统一真实缩略图与 `densityOffset={-1}` / `cardMinWidthDp` 后，重跑 `nsh test --offline --target macos --headless` 与 `compare_parity.py` 刷新 `MAE` / `Match(<=12)`。
