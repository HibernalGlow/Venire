# V28-BIG-NSH3-MASONRY-FULL-R26 Handoff — NSH-3 + NSH-38

- **Task**: `NSH-3` + `NSH-38` (`V28-BIG-NSH3-MASONRY-FULL-R26`)
- **Date**: `2026-12-28`
- **Status**: `In Progress` / `PARTIAL`（待 2× Retina 实图 4-Panel `>=95%` 验收）

## 四大文件全面收口与自检

| 文件 | 行数 (`<=1000`) | 括号/圆括号平衡 | `numberOfLines` | 内联 `<svg>` | 非兜底硬编码 hex | 本轮修改 |
| --- | ---: | --- | ---: | ---: | ---: | --- |
| `discover/PtiloMasonryGrid.tsx` | 274 | 48/48, 80/80 | 0 | 0 | 0 | 已在 R22 对齐 `capped at 8` |
| `cards/PtiloOverlayArtworkCard.tsx` | 564 | 143/143, 198/198 | 0 | 0 | 0 | 补齐右露切页与画师胶囊 2 处 `accessibilityLabel` |
| `cards/PtiloArtworkBadgeRow.tsx` | 176 | 56/56, 89/89 | 0 | 0 | 0 | 全量消费 `useVenireExpressiveTheme()`，无额外改动 |
| `cards/PtiloTrendingTagCard.tsx` | 178 | 52/52, 58/58 | 0 | 0 | 0（仅 4 族兜底渐变） | 修正 L7 JSDoc `6px gap` → `5px gap` |

## 改动文件

1. `nsh/packages/venire-ui/src/components/cards/PtiloOverlayArtworkCard.tsx`
   - 右露切页切片 `<View>`（`-peek-slice`）补齐 `accessibilityLabel={props.activePage === undefined ? "切换下一页预览" : undefined}`。
   - 画师胶囊 `<View role="button">` 补齐 `accessibilityLabel={art.artistName}`。
2. `nsh/packages/venire-ui/src/components/cards/PtiloTrendingTagCard.tsx`
   - 修正 L7 JSDoc 注释 `6px gap` → `5px gap`（与实际 `<View style={{ height: 5 }} />` 一致）。
3. `nsh/workbench/FeedCardsShowcase.test.tsx`
   - 新增 `FeedCards dynamic semantic colors resolve across Dark, Light, and Energy themes`（断言暗/亮翻转及 Energy 覆盖 `primary`/`primaryContainer`）。
   - 新增 `FeedCards multi-page badge format and empty preview fallback invariants`（断言 `1/3P` / `2/3P` / `4P` / `8P` 与空/单/多预览兜底）。
   - 保留 R22 已合入的移动 2 列 / 桌面 5 列 / 上限 8 / 宽高比钳制 / `minHeight=144` 回归断言。
4. `backlog/tasks/nsh-3 - Group-D-PtiloFeedCards-真实导入基线重采与-4-Panel-对比.md`
   - 追加 `V28-BIG-NSH3-MASONRY-FULL-R26` 收口与校验记录，维持 `In Progress` / `PARTIAL`。
5. `backlog/tasks/nsh-38 - 视觉对照-信息流与瀑布流细节对照还原及四联图截图对比.md`
   - 追加 `V28-BIG-NSH3-MASONRY-FULL-R26` 收口与校验记录，维持 `PARTIAL`。

## 命令与退出码

- `python3` 补丁与行数/括号平衡自检脚本 → **`exit 0`**
- `python3` `FeedCardsShowcase.test.tsx` 扩展脚本 → **`exit 0`**
- Zeron CLI（`glow-air`）`cd nsh/workbench && nsh check --offline` → **`exit 0`**（`durationMs: 26329`，`✓ Built 4 Rust crates (8.3s)`，`✓ No type errors in .`）。

## 阻塞

- 仍待 `zephyr` Rust build hook 解除并在宿主 2× Retina DPR 下完成真实导入 Flutter 基线与 4-Panel `>=95%` 验收，维持 `PARTIAL`。
