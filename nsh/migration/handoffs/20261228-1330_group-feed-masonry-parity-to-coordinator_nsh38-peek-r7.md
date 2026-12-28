# NSH-38 多图 `[8,2]` 右侧次页预览切片补齐交接（R7）

- **Task**: `【V28-NSH38-PEEK-R7】` / `NSH-38`
- **Owner**: `group-feed-masonry-parity`
- **Timestamp**: `2026-12-28 13:30 +08:00`
- **Status**: `CODE_READY`（已完成 `pagePreviewUrls` / `peekWidth` 可选 `[8, 2]` 右侧次页预览切片及 `useCarousel` / `activePage` 角标透传，无预览图时保持零开销单图布局；离线 `nsh check` 与 `nsh build` 全部通过）

## 1. 改动文件（严格限定约束范围）

1. `nsh/packages/venire-ui/src/components/cards/PtiloOverlayArtworkCard.tsx`
   - 在 `PtiloOverlayArtworkData` 新增 `pagePreviewUrls?: readonly (string | ImageAsset)[]`（兼容保留 `carouselCovers` 作为回退别名）。
   - 在 `PtiloOverlayArtworkCardProps` 新增 `peekWidth?: number`（未传时默认按 Flutter `[8, 2]` flex 比例渲染；传入时固定右侧次页窥视槽宽度并限制上限不超过卡片宽度的 `40%`、最小 `12px`）。
   - 零开销判定：`useCarousel = width >= 112 && previewUrls.length > 1 && props.enableMultiCarousel !== false`。未提供多图预览 URL 或长度 `<= 1` 时，直接走原有单张 `<Image>` 分支，零额外节点与开销。
   - Layer 3 持续向 `PtiloArtworkBadgeRow` 透传 `pageCount`、`activePage`、`useCarousel`（启用时角标显示 `1/NP`，否则 `NP`）。
2. `nsh/packages/venire-ui/src/components/cards/PtiloArtworkBadgeRow.tsx`
   - 已核对无需额外修改：`useCarousel`、`activePage`（已 `clamp(1, pageCount)`）与 `GIF` 图标 `marginRight: 3` 均已就绪。

## 2. 命令与退出码（`glow-air`）

| 目录 | 命令 | 退出码 | 输出摘要 |
|---|---|---:|---|
| `nsh/migration/screenshots/group_page_recommend` | `nsh check --offline` | `0` | `✓ No type errors in .` |
| `nsh/migration/screenshots/group_p0_masonry` | `nsh check --offline && nsh build --offline` | `0` | `✓ No type errors in .`；`✓ Built App.tsx into .nsh/out (11.3 KB js, 21.2 KB bytecode, 4 assets, 40ms)` |

## 3. 边界核对

- **本轮改动/新增文件**：仅修改 `nsh/packages/venire-ui/src/components/cards/PtiloOverlayArtworkCard.tsx` 并新增本 handoff 文件。
- **禁改文件未触碰**：`App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`。
- **未执行 `git commit`**。
