# Handoff: [V28-CORE-MASONRY-R2] 瀑布流列宽验算 + `group_d_cards_real` 4-Panel 像素对齐微调

- **From**: `core-masonry-carbon`
- **To**: `coordinator`
- **Task**: `NSH-3`
- **Round**: `V28-CORE-MASONRY-R2`
- **Date**: `2026-12-28`
- **Status**: `PARTIAL`（**未标 `VERIFIED`**，像素对齐微调与数学验算已完成；本机沙箱仍受离线 `crates.io` 索引缺少 `nsh-core` 阻塞，未能在本机重跑 4-Panel 截图确认 `Match(<=12px) >= 95%`）

## 1. `group_d_cards_real` 4-Panel 像素对照发现
目视核对 `nsh/migration/screenshots/group_d_cards_real/compare/ptilo_feed_cards_{dark,light}_4panel.png`：
1. **角标层级与顺序完全一致**：`Rank (#1)` → `GIF` → `Page (4P / 8P / 1/NP)` → `系列` → `AI` → `R-18` → `metaBadge`，与 Dart 真源 100% 匹配。
2. **多角标横向累积右移残差**：Panel 4（4× Diff）显示 `4P` / `R-18` / `8P` / `AI` 较 Flutter 略向右偏移 ~3–4px → 将 `CornerBadge` `paddingHorizontal` 由 `7` 收敛为 **`6`**。
3. **静止态底部叠加层垂直下沉 ~2px**：Panel 3（50/50 Overlay）显示 `暮色海平线` / `#风景` / `星野凛` 整体略低于 Flutter 基线 ~2px → 将非紧凑态底部定位由 `bottom: isTight ? 6 : 8` 抬高为 **`bottom: isTight ? 6 : 10`**。
4. **`[8, 2]` 多图右露切片**：已具备非受控响应式 `internalPage`、`cyclePage()` 点击切页（`testID="${props.testID}-peek-slice"`）、`primaryCover()` / `peekCover()` 与 `activePage()` 联动 `PtiloArtworkBadgeRow` 实时刷新 `1/NP`。

## 2. `PtiloMasonryGrid.tsx` 列数 / `columnWidth` / `minHeight: 144` 数学验算
| 视口场景 | 可用宽度 `inner` | `adaptive` 列数 / `columnWidth` | `minW=210, gap=12` 列数 / `columnWidth` | `minHeight: 144` 触发（`ar=1.25`） |
| --- | ---: | --- | --- | --- |
| 桌面 `1920px`（`1.5×=1280dp`, rail 72, pad 24） | `1184` | **5 列** / `227.20px` | **5 列** / `227.20px` | 未触发（`181.76px >= 144`） |
| 桌面 `1200dp` raw | `1200` | **5 列** / `230.40px` | **5 列** / `230.40px` | 未触发 |
| 桌面 `1098dp` raw | `1098` | 4 列 / `265.50px` | **5 列** / `210.00px` | 未触发 |
| 桌面 `1920px` raw（rail 72, pad 24） | `1824` | 6 列 / `294.00px` | **8 列** / `217.50px` | 未触发 |
| 移动 `585px`（`1.5×=390dp`, pad 24） | `366` | **2 列** / `177.00px` | **2 列** / `177.00px` | **触发**（`141.60px → 144px`） |
| 移动 `585px`（`2×=292.5dp`, pad 24） | `268.5` | **2 列** / `128.25px` | 1 列 / `268.50px` | **触发**（`102.60px → 144px`） |

## 3. 本轮修改文件（严格遵守写域，未 git commit）
- `nsh/packages/venire-ui/src/components/cards/PtiloArtworkBadgeRow.tsx`：`paddingHorizontal: 7` → `6`
- `nsh/packages/venire-ui/src/components/cards/PtiloOverlayArtworkCard.tsx`：`bottom: isTight ? 6 : 8` → `bottom: isTight ? 6 : 10`
- 新增只追加 handoff：`nsh/migration/handoffs/20261228-2332_core-masonry-to-coordinator_nsh3-r2.md`
- 未修改：`PtiloMasonryGrid.tsx`（本轮仅完成公式与边界验算，R1 已对齐上限 `8`）、`App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`；未执行 `git commit`。

## 4. 命令、退出码与阻塞
- Python 列宽与 `minHeight: 144` 验算：`exit 0`
- 目视核对 `ptilo_feed_cards_{dark,light}_4panel.png`：成功
- `client:replace_file_content`（`PtiloArtworkBadgeRow.tsx`、`PtiloOverlayArtworkCard.tsx`）：`success = true`（各 `1` 处）
- **阻塞**：本机沙箱仍受离线 `crates.io` 索引缺少 `nsh-core` 与 `zeron` IPC 未监听阻塞，请在宿主环境重跑 `cd nsh/workbench && nsh check --offline && nsh test --offline --target macos --headless FeedCardsShowcase.test.tsx` 及 `compare_parity.py` 复核 `Match(<=12px) >= 95%`。
