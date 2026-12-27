---
id: NSH-3
title: '[Group D] PtiloFeedCards 真实导入基线重采与 4-Panel 对比'
status: In Progress
assignee:
  - '@group-d'
created_date: '2026-12-27T13:14:55Z'
labels:
  - group-d
  - needs-real-baseline
milestone: m-0
dependencies: []
references:
  - nsh/packages/venire-ui/src/components/cards/
  - nsh/workbench/FeedCardsShowcase.tsx
priority: high
ordinal: 3000
workflow_history:
  - at: '2026-12-27T13:14:56Z'
    status: To Do
  - at: '2026-12-27T13:58:50Z'
    status: In Progress
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
来源：ptilo_batch1_ledger.md（NEEDS_REAL_BASELINE）。此前基线使用手写 Dart 重构已回滚，需从真实 ptilo_feed_cards.dart 或 flutter_latest/ptilo/ 采集基线并对比。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 采用真实导入 ptilo_feed_cards.dart 或 flutter_latest/ptilo/ 实机基线（禁止手写 mock）
- [ ] #2 全状态 4-Panel Match(<=12px) >= 95%
- [ ] #3 补齐收藏心形/悬停动效 Keyframe Filmstrip
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
### 2026-12-27 源码复核与现有指标复算
- `vendor/ptilo` HEAD：`2026-12-26 13:16:31 +0800 27bc6bf9c`（`ptilo_feed_cards.dart`、`ptilo_feed_card_metadata.dart`、`ptilo_feed_tag_and_article_cards.dart` 均最新于此提交）。
- 现有 `840×840` 历史基线像素复算（`flutter_latest/` vs `nsh_latest/`）：
  - `dark`: `MAE=4.27`, **`<=12px=95.19%`**, `<=24px=97.14%`（Row1 `95.66%` / Row2 `94.94%`）
  - `light`: `MAE=5.12`, **`<=12px=95.81%`**, `<=24px=96.56%`（Row1 `96.22%` / Row2 `95.60%`）
  - `motion_t0`: `MAE=4.17`, `<=12px=95.52%`
  - `motion_t40`: `MAE=4.45`, `<=12px=94.54%`
  - `motion_t80`: `MAE=4.33`, `<=12px=95.10%`
  - `motion_t120`: `MAE=4.27`, `<=12px=95.21%`
  - `motion_t160..t240`: `MAE=4.27`, `<=12px=95.19%`
- **已修复 1 处真实 Dart 偏差**：`PtiloOverlayArtworkCard.tsx:118` 将静止态 `1px` 边框（`#26292E`/`#DFE2E8`）改为 `transparent`，以对齐 `ptilo_feed_cards.dart:516`（`M3ECardVariant.filled` 默认无边框，且保持布局尺寸不变）。
- 其余 4 处细节（`bottom: isTight ? 5 : 8`、`marginTop: isTight ? 2 : 3`、`columnGap: 4`、收藏/屏蔽标签 `rgba(..., 0.85)`、无 `marginBottom: -2`）以及 `PtiloTrendingTagCard` / `PtiloArtworkBadgeRow` / `PtiloBookmarkHeartButton` 均已核对 1:1 一致。
- 已发送交接单：`nsh/migration/handoffs/20261227-2205_group-d-to-coordinator_nsh3-source-audit-and-baseline-blocker.md`。

### 阻塞说明（保持 In Progress）
- 当前对话沙箱内执行 `/Users/glow/.local/zeron-cli/zeron status` 返回 `Operation not permitted`，且无 `nsh` CLI / `~/.pub-cache` 访问权限，无法在本会话内重采真实导入 Dart 基线或重跑 `FeedCardsShowcase.test.tsx`。
<!-- SECTION:NOTES:END -->
