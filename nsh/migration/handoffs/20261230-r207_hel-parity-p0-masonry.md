# 【V29-R207-HEL-PARITY-P0-MASONRY】回执

- **Task**: `【V29-R207-HEL-PARITY-P0-MASONRY】` P0 瀑布流 4-Panel 补齐
- **Status**: `DONE`（纯截图对照与诊断，未修改任何源码）
- **Date**: `2026-12-30`

## 1. 目录 10 张 PNG 盘点（`nsh/migration/screenshots/group_p0_masonry/`）

| 分类 | 数量 | 文件 | 说明 |
|---|---:|---|---|
| NSH 渲染截图 | 2 | `nsh/masonry_desktop.png` (`2440×1956`), `nsh/masonry_mobile.png` (`1250×1956`) | `MasonryHarness.tsx` 裸算法/几何测试视图，已产出 4-Panel |
| 离线测试素材 | 4 | `assets/FeedCardsShowcase_{cover_main,tag_a,tag_b,tag_c}.png` | 输入缩略图 fixture，非渲染截图，不生成 4-Panel |
| 构建拷贝副本 | 4 | `.nsh/out/assets/assets/FeedCardsShowcase_*.png` | `assets/` 同字节构建副本，不生成 4-Panel |

## 2. 4-Panel 产物与量化结果（`compare_parity.py`）

输出目录：`nsh/migration/screenshots/group_p0_masonry/compare/`

| 对比组 | Flutter 基线 | NSH 截图 | 4-Panel 文件 | MAE | Match(<=12) | 退出码 |
|---|---|---|---|---:|---:|---:|
| Desktop | `flutter_latest/ptilo/desktop/tab-recommend.png` (`1920×1209`) | `nsh/masonry_desktop.png` (`2440×1956`) | `compare/masonry_desktop_4panel.png` | `85.73` | `10.9%` | `0` |
| Mobile | `flutter_latest/ptilo/mobile/tab-recommend.png` (`585×1209`) | `nsh/masonry_mobile.png` (`1250×1956`) | `compare/masonry_mobile_4panel.png` | `80.06` | `14.0%` | `0` |

## 3. 非同构说明与诊断（不伪造同构基线）

- `flutter_latest/` 下**无独立 `MasonryHarness` 同构基线**；`ptilo_feed_cards_{light,dark}.png` (`840×840`) 为 4 卡展示组件基线，并非瀑布流网格；最接近的真实瀑布流基线仅为完整推荐页 `ptilo/{desktop,mobile}/tab-recommend.png`。
- **低 Match 根因**：
  1. **壳层缺失**：`MasonryHarness.tsx` 仅含标题 + 网格，缺少侧栏、顶栏、`今日排行榜` 与底部悬浮导航栏。
  2. **素材与视口差异**：NSH 使用 `FeedCardsShowcase_*.png` 占位/低分缩略图，Flutter 渲染真实插画且尺寸不同（`2440×1956` vs `1920×1209`、`1250×1956` vs `585×1209`）。
  3. **移动端列数断点**：NSH `625px` 逻辑宽命中 `<840` 显示 3 列，Flutter `585×1209` 呈现 2 列。
- **既有对照**：数值与 `group_nsh38_feed_masonry_parity/compare/nsh38_masonry_realcovers_{desktop,mobile}_r4_4panel.png` 完全一致。

## 4. 边界核对

- 仅新增 `compare/masonry_desktop_4panel.png`、`compare/masonry_mobile_4panel.png` 与本回执。
- 未运行 `cargo`，未触碰 `nsh/workbench/target`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl` 或任何禁改文件。
