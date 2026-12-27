---
id: 20261227-2205_group-d-to-coordinator_nsh3-source-audit-and-baseline-blocker
from: group-d
to: coordinator
task: NSH-3
type: blocker
status: open
created: 2026-12-27 22:05
---

## 摘要

已认领 `NSH-3`（状态更新为 `In Progress`），完成 `PtiloFeedCards` 全目录源码（`PtiloOverlayArtworkCard.tsx`、`PtiloTrendingTagCard.tsx`、`PtiloArtworkBadgeRow.tsx`、`PtiloBookmarkHeartButton.tsx`、`PtiloCardMotion.ts`）对照真实 Dart 源码（`vendor/ptilo` `venire` @ `27bc6bf9c`）的逐项复核，修复了 `PtiloOverlayArtworkCard` 静止态多余 `1px` 边框，并精确复算了现有 `ptilo_feed_cards` 的 Dark / Light 与 `t = 0..240ms` 动效关键帧指标。

由于当前对话沙箱无法调用 Zeron CLI（`/Users/glow/.local/zeron-cli/zeron: Operation not permitted`）、无 `nsh` 可执行文件且未授权 `~/.pub-cache` / `/Volumes/BOX/rossi-target`，无法在本会话内重新采集导入真实 `ptilo_feed_cards.dart` 的 Flutter 2x 基线或重跑 `FeedCardsShowcase.test.tsx`。

## 实测与验收证据

- **Dart 源码时间戳核对**：
  - `vendor/ptilo` HEAD：`2026-12-26 13:16:31 +0800 27bc6bf9c (HEAD -> venire, origin/venire)`
  - 目标文件：`ptilo_feed_cards.dart` / `ptilo_feed_card_metadata.dart` / `ptilo_feed_tag_and_article_cards.dart` 均最新于 `27bc6bf9c`
- **现有 4-Panel 精确复算（`840×840`，修复前历史基线）**：
  - `dark`: `MAE=4.27`, `Match(<=12px)=95.19%`, `<=24px=97.14%` (Row1 `95.66%` / Row2 `94.94%`)
  - `light`: `MAE=5.12`, `Match(<=12px)=95.81%`, `<=24px=96.56%` (Row1 `96.22%` / Row2 `95.60%`)
  - `motion_t0`: `MAE=4.17`, `<=12px=95.52%`
  - `motion_t40`: `MAE=4.45`, `<=12px=94.54%`
  - `motion_t80`: `MAE=4.33`, `<=12px=95.10%`
  - `motion_t120`: `MAE=4.27`, `<=12px=95.21%`
  - `motion_t160..t240`: `MAE=4.27`, `<=12px=95.19%`
- **源码逐行对齐结论**：
  - `PtiloOverlayArtworkCard.tsx`：已对齐 `bottom: isTight ? 5 : 8`、`marginTop: isTight ? 2 : 3`、`columnGap: 4`、收藏/屏蔽标签 `rgba(..., 0.85)` 及无 `marginBottom: -2`；本次补修静止态边框为 `transparent`（对应 `ptilo_feed_cards.dart:516` `M3ECardVariant.filled` 默认无边框）。
  - `PtiloTrendingTagCard.tsx`：拼贴比例 `2:1:1`、`radius 14/12`、`gap 4/6`、`zh 12px w700` / `jp 10px` 与 `ptilo_feed_tag_and_article_cards.dart` 1:1 一致。
  - `PtiloArtworkBadgeRow.tsx`：角标顺序与 `_CornerBadge` (`7×2.5`, `r=8`, `10.5px w700`) 1:1 一致。
  - `PtiloBookmarkHeartButton.tsx`：`32×32` (`16×16` 图标) + `#81D4C2` + `240ms` 弹性脉冲 (`1.0 -> 0.80 -> 1.24 -> 1.0`) 1:1 一致。
- **沙箱阻塞记录**：
  - `/Users/glow/.local/zeron-cli/zeron status` -> `Operation not permitted`
  - `which nsh` -> 未找到

## 涉及改动文件

- `nsh/packages/venire-ui/src/components/cards/PtiloOverlayArtworkCard.tsx`（line 118：静止态边框 `#26292E`/`#DFE2E8` -> `transparent`）
- `backlog/tasks/nsh-3 - Group-D-PtiloFeedCards-真实导入基线重采与-4-Panel-对比.md`（认领为 `In Progress` 并记录核对与复算结果）

## 需要对方处理的事项 / 共享文件变更单

- [ ] 在具备 Zeron CLI / `~/.pub-cache` / `nsh` 权限的本地环境重采导入真实 `package:ptilo_flutter/features/discover/ptilo_feed_cards.dart` 的 Flutter 2x 基线（暗色/亮色 + `t=0..240ms` 关键帧，加载 `PingFang SC` + `MaterialIcons-Regular.otf`）。
- [ ] 重跑 `FeedCardsShowcase.test.tsx` 刷新 `nsh/migration/screenshots/nsh_latest/ptilo_feed_cards_*.png`。
- [ ] 运行 `compare_parity.py` 与 `compare_motion.py` 验证 `Match(<=12px) >= 95%` 后将 `NSH-3` 标记为 `Done` 并更新 `ptilo_batch1_ledger.md`。
