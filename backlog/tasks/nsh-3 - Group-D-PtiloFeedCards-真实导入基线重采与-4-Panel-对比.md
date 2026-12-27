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
  - blocked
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
### 2026-12-27 Zeron 主执行器实测与源码复核
- `vendor/ptilo` HEAD：`2026-12-26 13:16:31 +0800 27bc6bf9c`（`ptilo_feed_cards.dart`、`ptilo_feed_card_metadata.dart`、`ptilo_feed_tag_and_article_cards.dart` 均最新于此提交）。
- **已修复 1 处真实 Dart 偏差**：`PtiloOverlayArtworkCard.tsx:118` 将静止态 `1px` 边框（`#26292E`/`#DFE2E8`）改为 `transparent`，对齐 `ptilo_feed_cards.dart:516`（`M3ECardVariant.filled` 默认无边框，保持布局尺寸不变）。目视核对最新 `nsh_latest/ptilo_feed_cards_dark.png`，静止卡（暮色海平线）无多余边框，悬停卡（晨曦云海）保留淡蓝高亮环。
- **Zeron 无头测试已通过**：
  - `nsh test --offline --target macos --headless FeedCardsShowcase.test.tsx` → **`1 passed, 0 failed (9.1s)`**（已刷新 `nsh_latest/ptilo_feed_cards_*.png`）。
- **现有 4-Panel 对比指标**：
  - 修复前（`840×840` 2× Retina vs 历史基线）：`dark MAE=4.27 / <=12px=95.19%`，`light MAE=5.12 / <=12px=95.81%`，动效 `t0=95.52%`, `t40=94.54%`, `t80=95.10%`, `t120=95.21%`, `t160..t240=95.19%`。
  - 修复后 `--headless` 默认输出 `420×420` 1× PNG（非 2× Retina），与 `840×840` 历史基线直接比较会因尺寸缩放引入失真：
    - `compare_parity.py` 放大至 `840×840`：`dark MAE=5.48 / <=12px=91.3%`，`light MAE=6.97 / <=12px=90.8%`
    - 降采样至 `420×420` 同尺寸对比：`dark MAE=4.96 / <=12px=92.48% / <=24px=95.36%`，`light MAE=6.16 / <=12px=92.67% / <=24px=94.51%`

### 阻塞说明（保持 In Progress，与 NSH-5 同源）
- 通过 Zeron 运行导入真实 `PtiloOverlayArtworkCard`（使用 `PtiloFeedCardAdapter.preview` 注入本地封面图）+ `PtiloHotTagClusterCard` 的 `flutter test` 时，触发 `zephyr` Rust build hook（`cargo build --package windcore --target-dir .dart_tool/hooks_runner/shared/zephyr/build/7ad245dadc/target`）在 180s 内超时，且该 hook 未使用 `/Volumes/BOX/rossi-target`。
- 已立即删除临时文件 `vendor/ptilo/flutter/test/_tmp_ptilo_feed_cards_real_baseline_test.dart`，未向 `vendor/ptilo` 引入任何残留改动。
- 后续需先解除 `zephyr` Rust hook 阻塞（参考 `NSH-5`）并在 2× Retina DPR 下重采真实导入 Flutter 基线与 NSH 截图，完成最终 `>=95%` 验收。
<!-- SECTION:NOTES:END -->
