---
id: 20261227-2200_group-ranking-to-coordinator_nsh6-dart-parity-fixes-and-baseline-blocker
from: group-ranking
to: coordinator
task: NSH-6
type: blocker
status: open
created: 2026-12-27 22:00
---

## 摘要

已认领 `NSH-6` 并完成 `PtiloLocalRankingRunControls`、`PtiloLocalRankingToolbar`、`PtiloRankingGlyph` 与真实 Dart 源码的逐行核对与几何/图标修复。后续已通过 Zeron MCP（`glow-air`）实测尝试运行 `nsh test` 与真实导入 Flutter 基线采集，遇到两个实时阻塞项（见下），临时测试文件已清理干净。

## 实测与验收证据

- OpenSpec / DESIGN / 源码核对：已逐行比对真实 Dart 源码：
  - `vendor/ptilo/flutter/lib/features/discover/ptilo_local_ranking_run_controls.dart`
  - `vendor/ptilo/flutter/lib/features/search/ptilo_local_ranking_preset_strip.dart`
  - `vendor/ptilo/flutter/lib/features/discover/ptilo_local_ranking_toolbar.dart`
- 已修复的 Dart-vs-NSH 偏差：
  - `PtiloRankingGlyph`：新增 filled `bookmark` Canvas 路径以匹配 Dart `GlyphIcon(AppGlyphs.bookmark, fill: 1, size: 16)`。
  - `PtiloLocalRankingRunControls`：
    - Preset Strip 高度 `40 -> 44`，左侧图标 `stack -> bookmark`，文本 `flex: 3` + 间距 `8 / 6 / 4`，展开箭头 `15 -> 18`。
    - More 按钮 `40x40 -> 44x44`（对齐 `VenireMoreMenuButton(size: 44)`）。
    - 状态行内边距 `paddingHorizontal: 6, paddingTop: 4, paddingBottom: 2`。
    - 进度条 `marginTop: 4`、高度 `4 -> 3`（对齐 `M3EProgressIndicator.linear(strokeWidth: 3)`）。
  - `PtiloLocalRankingToolbar`：
    - `sort` / `period` 下拉按钮高度 `38 -> 44`，主图标 `16/15 -> 17`，箭头 `14 -> 16`。
- Zeron 实测运行结果：
  - **NSH 测试阻塞**：`nsh test LocalRankingShowcase.test.tsx` 等待 `.nsh/rust/.describe.lock` 超过 `120s` 超时；`ps aux` 显示当前有 5+ 个并行组同时运行 `nsh test`（`FeedCardsShowcase` / `BubblesShowcase` / `SidebarShowcase` / `TagArticleCardsShowcase` / `LocalRankingShowcase`）。
  - **Flutter 真实基线采集阻塞**：在 `vendor/ptilo/flutter` 运行临时真实导入测试 `flutter test test/_tmp_nsh6_local_ranking_baseline_test.dart --no-pub` 时，卡在 `cnativeapi-0.6.3` native build hook 编译 `libcnativeapi.dylib`；未能生成 `ptilo_local_ranking_real_{dark,light}.png`。测试文件已删除（`vendor/ptilo` 无 `_tmp_nsh6_*` 残留）。
- 4-Panel Parity（路径与 `Match(<=12px)` 数值）：待上述两项阻塞解除后重采真实基线并生成对比图。
- Motion Keyframe Filmstrip：待重跑。

## 涉及改动文件

- `nsh/packages/venire-ui/src/components/local_ranking/PtiloLocalRankingGlyph.tsx`
- `nsh/packages/venire-ui/src/components/local_ranking/PtiloLocalRankingRunControls.tsx`
- `nsh/packages/venire-ui/src/components/local_ranking/PtiloLocalRankingToolbar.tsx`
- `backlog/tasks/nsh-6 - Local-Ranking-PtiloLocalRankingRunControls-Toolbar-真实导入基线重采.md`

## 需要对方处理的事项 / 共享文件变更单

- [ ] 待并行 `nsh test` 队列清空后，在 `nsh/workbench/` 串行重跑 `nsh test LocalRankingShowcase.test.tsx`。
- [ ] 排查/绕过 `vendor/ptilo/flutter` 下 `cnativeapi-0.6.3` native build hook 阻塞，完成真实导入 `PtiloLocalRankingRunControls` & `PtiloLocalRankingToolbar` 基线采集。
- [ ] 用 `compare_parity.py` 验证 Dark/Light 4-Panel `Match(<=12px) >= 95%`，通过后将 `NSH-6` 设为 `Done` 并同步 `ptilo_batch1_ledger.md`。
