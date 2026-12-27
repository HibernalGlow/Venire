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
- 2026-12-27: 已通过 Zeron MCP（`glow-air`）实测尝试运行 `nsh test` 与真实导入 Flutter 基线采集：
  - `nsh test LocalRankingShowcase.test.tsx` 因 5+ 个并行会话同时争用 `.nsh/rust/.describe.lock`，排队 120s 超时。
  - `flutter test test/_tmp_nsh6_local_ranking_baseline_test.dart --no-pub` 在 `cnativeapi-0.6.3` native build hook 编译 `libcnativeapi.dylib` 时阻塞/超时，未产出 `ptilo_local_ranking_real_{dark,light}.png`；临时文件 `_tmp_nsh6_local_ranking_baseline_test.dart` 已清理。
- 已更新 handoff `nsh/migration/handoffs/20261227-2200_group-ranking-to-coordinator_nsh6-dart-parity-fixes-and-baseline-blocker.md`，保持 `In Progress` 待锁释放及 hook 排查后重跑验收。

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 采集真实导入 Dart 基线并生成 4-Panel 对比图
- [ ] #2 Match(<=12px) >= 95% 且无头测试通过
<!-- AC:END -->
