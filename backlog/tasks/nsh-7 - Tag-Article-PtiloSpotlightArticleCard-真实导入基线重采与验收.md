---
id: NSH-7
title: '[Tag & Article] PtiloSpotlightArticleCard 真实导入基线重采与验收'
status: In Progress
assignee:
  - '@group-tag-article'
created_date: '2026-12-27T13:14:57Z'
labels:
  - group-tag-article
  - needs-real-baseline
milestone: m-0
dependencies: []
references:
  - nsh/packages/venire-ui/src/components/tag_article_cards/
  - nsh/workbench/TagArticleCardsShowcase.tsx
priority: medium
ordinal: 7000
workflow_history:
  - at: '2026-12-27T13:14:57Z'
    status: To Do
  - at: '2026-12-27T13:48:00Z'
    status: In Progress
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
来源：ptilo_batch1_ledger.md（NEEDS_REAL_BASELINE）。手写基线测试已删除，NSH 测试零警告，等待真实导入基线验收。
<!-- SECTION:DESCRIPTION:END -->

## Progress Notes

- 2026-12-27 21:58: 已完成 `PtiloSpotlightArticleCard.tsx` 与真实 Dart 源码（`vendor/ptilo/flutter/lib/features/discover/ptilo_feed_tag_and_article_cards.dart`、`ptilo_feed_cards.dart` `_CornerBadge`、`bridges/ptilo_bridge/lib/src/ptilo_content_models.dart`）逐行核对。
- 已修复 `_CornerBadge` 偏差：`paddingHorizontal` `8->7`、`paddingVertical` `3->2.5`、`borderRadius` `999->8`（与 Dart `BorderRadius.circular(8)` 一致）。
- 2026-12-27 22:08: 已接通 Zeron MCP `run_command`（`glow-air`），实测结果：
  - `nsh test ./TagArticleCardsShowcase.test.tsx`（`CARGO_TARGET_DIR=/Volumes/BOX/rossi-target`）成功编译 `venire-ptilo-native`（1.4s），随后因另一并发 `nsh` 进程持有 `.nsh/rust/.describe.lock` 等待超时（300s）。未强杀其他会话进程。
  - `flutter test`（真实导入 `package:ptilo_flutter/features/discover/ptilo_feed_cards.dart` + `PtiloSpotlightArticle`）在编译 `cnativeapi-0.6.3` native hook（`libcnativeapi.dylib`）阶段阻塞/超时；临时测试文件 `_tmp_ptilo_tag_article_real_baseline_test.dart` 已立即清理，`vendor/ptilo` 保持干净。
  - 已更新 handoff：`nsh/migration/handoffs/20261227-2158_group-tag-article-to-coordinator_nsh7-corner-badge-fix-and-baseline-blocker.md`。

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 采集真实导入 Dart 基线并生成 4-Panel 对比图
- [ ] #2 Match(<=12px) >= 95% 且写回 handoff
<!-- AC:END -->
