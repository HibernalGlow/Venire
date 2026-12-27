---
id: NSH-12
title: '[Host Sweep] 在 Zeron/宿主环境统一重跑 NSH-1/2/6/7 真实基线与 4-Panel 验收'
status: In Progress
assignee:
  - '@coordinator'
created_date: '2026-12-27T14:06:00Z'
labels:
  - host-sweep
  - parity
  - verification
milestone: m-0
dependencies:
  - NSH-1
  - NSH-2
  - NSH-6
  - NSH-7
references:
  - nsh/migration/handoffs/20261227-2150_group-a-to-coordinator_sidebar-parity-audit.md
  - nsh/migration/handoffs/20261227-2148_group-b-to-coordinator_sidebar-bubbles-parity-audit.md
  - nsh/migration/handoffs/20261227-2200_group-ranking-to-coordinator_nsh6-dart-parity-fixes-and-baseline-blocker.md
  - nsh/migration/handoffs/20261227-2158_group-tag-article-to-coordinator_nsh7-corner-badge-fix-and-baseline-blocker.md
priority: high
ordinal: 12000
workflow_history:
  - at: '2026-12-27T14:06:00Z'
    status: To Do
  - at: '2026-12-27T14:08:00Z'
    status: In Progress
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
`NSH-1`（Group A）、`NSH-2`（Group B）、`NSH-6`（Local Ranking）、`NSH-7`（Tag Article）均已完成 Dart 源码核对与 NSH 侧修复，但当前沙盒无法访问 `/Users/glow/.local/zeron-cli/zeron`、`~/.pub-cache`、`/Volumes/BOX/rossi-target` 及宿主 `nsh` 命令，全部卡在同一类宿主验收阻塞上。

本任务用于在具备完整权限的宿主终端一次性批量收口：
1. 重跑 `SidebarShowcase.test.tsx`（NSH-1）并补齐 `calm_m3e` Expressive 4 态基线。
2. 重跑 `BubblesShowcase.test.tsx` 与 `BubblesRealParity.test.tsx`（NSH-2）。
3. 重跑 `LocalRankingShowcase.test.tsx` 并采集真实导入 `ptilo_local_ranking_*.dart` 基线（NSH-6）。
4. 重跑 `TagArticleCardsShowcase.test.tsx` 并采集真实导入 `ptilo_feed_cards.dart` 基线（NSH-7）。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 完成 NSH-1、NSH-2、NSH-6、NSH-7 对应 Showcase 测试重跑与真实导入基线重采
- [ ] #2 使用 `python3 nsh/migration/tools/compare_parity.py` 生成 4-Panel 对比图并验证 `Match(<=12px) >= 95%`
- [ ] #3 验收通过后将对应任务标为 `Done` 并同步更新 `nsh/migration/ledger/ptilo_batch1_ledger.md`
<!-- AC:END -->
