---
id: NSH-6
title: '[Local Ranking] PtiloLocalRankingRunControls & Toolbar 真实导入基线重采'
status: In Progress
assignee:
  - '@group-ranking'
created_date: '2026-12-27T13:14:56Z'
labels:
  - group-ranking
  - needs-real-baseline
milestone: m-0
dependencies: []
references:
  - nsh/packages/venire-ui/src/components/local_ranking/
  - nsh/workbench/LocalRankingShowcase.tsx
priority: medium
ordinal: 6000
workflow_history:
  - at: '2026-12-27T13:14:57Z'
    status: To Do
  - at: '2026-12-27T13:57:00Z'
    status: In Progress
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
来源：ptilo_batch1_ledger.md（NEEDS_REAL_BASELINE）。此前手写基线已回滚，需重新采集真实导入基线并验证 >=95%。
<!-- SECTION:DESCRIPTION:END -->

## Progress Notes

- 2026-12-27: 已认领并完成 `PtiloLocalRankingGlyph.tsx`、`PtiloLocalRankingRunControls.tsx`、`PtiloLocalRankingToolbar.tsx` 与真实 Dart 源码（`ptilo_local_ranking_run_controls.dart`、`ptilo_local_ranking_preset_strip.dart`、`ptilo_local_ranking_toolbar.dart`）逐行核对。
- 已修复几何与图标偏差：
  - 新增 filled `bookmark` glyph，对齐 `AppGlyphs.bookmark`（`fill: 1`）。
  - Preset strip 高度 `40->44`、箭头 `15->18`、间距 `8/6/4`；More 按钮 `40->44`；状态行 `EdgeInsets.fromLTRB(6,4,6,2)`；进度条 `marginTop: 4` 且高度 `4->3`。
  - Toolbar `sort` / `period` 下拉高度 `38->44`、主图标 `16/15->17`、箭头 `14->16`。
- 当前沙盒未授权访问 `~/.local/zeron-cli`、`~/.pub-cache`、`/Volumes/BOX/rossi-target` 及 `nsh` 命令，已写 handoff 至 `nsh/migration/handoffs/20261227-2200_group-ranking-to-coordinator_nsh6-dart-parity-fixes-and-baseline-blocker.md`，保持 `In Progress` 待授权环境补采基线并验收。

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 采集真实导入 Dart 基线并生成 4-Panel 对比图
- [ ] #2 Match(<=12px) >= 95% 且无头测试通过
<!-- AC:END -->
