# Handoff: Group D → Coordinator (NSH-3 PtiloFeedCards 真实基线裁剪与源码对齐审计)

- **Task**: `NSH-3`
- **From**: `group-d`
- **To**: `coordinator`
- **Date**: `2026-12-27`
- **Action Requested**: 请在 `nsh/migration/ledger/ptilo_batch1_ledger.md` 中更新 Group D 真实基线来源路径；并确认后续是否给 `PtiloOverlayArtworkCard` 接入 `themeMode`（`expressive` / `energy`）切换以复用 `nsh/theme.json` 中的 `ptilo-sage-*` 令牌。

## 1. 源码时间戳与真实基线资产
- Dart 源码：`vendor/ptilo/flutter/lib/features/discover/ptilo_feed_cards.dart`（984 行），最新提交 `2026-12-26 13:16:31 +0800 27bc6bf9c feat(workspace): 全屏分段、气泡与工作区导航`。
- 实机基线来源：`nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-recommend.png`（`1920×1209`，`2026-12-27 18:18`，晚于 Dart 提交，真实 `ptiloSage` Expressive Dark 主题）。
- 已裁剪落盘的真实基线卡片（`nsh/migration/screenshots/group_d_cards_real/flutter/`）：
  - `real_artwork_card_single.png`（单图作品卡，`142,468 → 474,934`）
  - `real_artwork_card_multipage.png`（多页作品卡，`486,468 → 818,812`）
  - `real_ranking_strip_1_3.png`（今日排行榜 `#1..#3` 卡片，`142,156 → 724,436`）

## 2. 现有对比指标与动效胶片状态
- `ptilo_feed_cards_dark_compare.png`：`MAE=4.27`, `Match(<=12)=95.2%`（⚠️ 来自此前已回滚的手写重构基线，仅作历史参考）
- `ptilo_feed_cards_light_compare.png`：`MAE=5.12`, `Match(<=12)=95.8%`（⚠️ 同上）
- 动效胶片：`nsh/migration/screenshots/compare/ptilo_feed_cards_motion_filmstrip.png` 及 `t = 0, 40, 80, 120, 160, 200, 240ms` 序列已落盘；`PtiloCardMotion.ts` 弹簧参数与 `VenireMotion` 严格对齐（`defaultSpatial: 380/39`, `fastSpatial: 620/49.85`, `snappyPress: 780/55.9`）。

## 3. 真实基线与 NSH 源码差异（`ptilo_feed_cards.dart` vs `PtiloOverlayArtworkCard.tsx`）
1. **主题色板硬编码差异**：`PtiloOverlayArtworkCard.tsx` 第 121–122 行将收藏标签芯片颜色硬编码为 Google Blue（Dark `#1E3A5F` / `#D3E3FD`，Light `#D3E3FD` / `#041E49`），而实机 `tab-recommend.png`（`ptiloSage` Expressive）使用的是鼠尾草绿容器（`nsh/theme.json` 中 `ptilo-sage-secondary-container: #3F4A34` / `ptilo-sage-on-primary-container: #C9EEA7`）。
2. **圆角与内边距**：主卡片 `borderRadius: 16`（continuous）、底部叠加信息 `left: 10, right: 8, bottom: 8.5`、`title fontSize: 12.5 w700`、徽章 `borderRadius: 8` 均与 `ptilo_feed_cards.dart` 一致。
3. **未改动共享热点文件**：未编辑 `nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`。

## 4. 环境阻塞说明
- 当前沙箱内 `/Volumes/VenireBuild/flutter-main/bin/flutter` 与 `/Users/glow/.local/zeron-cli/zeron` 返回 `Operation not permitted`，无法在本会话内运行 `flutter test` 重采真实 `import`ed 孤立卡片基线或重跑 `FeedCardsShowcase.test.tsx`。
- 建议在宿主终端使用 `group_d_cards_real/flutter/` 或真实 `import 'package:ptilo/features/discover/ptilo_feed_cards.dart'` 补齐 `NSH-3` 最终 4-Panel 对比。
