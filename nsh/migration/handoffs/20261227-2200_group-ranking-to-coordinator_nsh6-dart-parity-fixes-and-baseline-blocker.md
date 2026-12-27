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

已认领 `NSH-6` 并完成 `PtiloLocalRankingRunControls`、`PtiloLocalRankingToolbar`、`PtiloRankingGlyph` 与真实 Dart 源码（`ptilo_local_ranking_run_controls.dart`、`ptilo_local_ranking_preset_strip.dart`、`ptilo_local_ranking_toolbar.dart`）的逐行核对与几何/图标修复。当前沙盒未授权访问 `~/.local/zeron-cli`、`~/.pub-cache`、`/Volumes/BOX/rossi-target` 及 `nsh` 命令，无法在本轮重采真实导入 Flutter 基线及执行 `LocalRankingShowcase.test.tsx`，请有权限环境接力跑验收。

## 实测与验收证据

- OpenSpec / DESIGN 核对：已逐行比对真实 Dart 源码：
  - `vendor/ptilo/flutter/lib/features/discover/ptilo_local_ranking_run_controls.dart`
  - `vendor/ptilo/flutter/lib/features/search/ptilo_local_ranking_preset_strip.dart`
  - `vendor/ptilo/flutter/lib/features/discover/ptilo_local_ranking_toolbar.dart`
- 已修复的 Dart-vs-NSH 偏差：
  - `PtiloRankingGlyph`：新增 filled `bookmark` Canvas 路径以匹配 Dart `GlyphIcon(AppGlyphs.bookmark, fill: 1, size: 16)`。
  - `PtiloLocalRankingRunControls`：
    - Preset Strip 高度 `40 -> 44`（对齐 `minimumSize: Size(0, 44)`），左侧图标 `stack -> bookmark`，文本 flex 比例 `flex: 3` + 间距 `8 / 6 / 4`，展开箭头尺寸 `15 -> 18`。
    - More 按钮尺寸 `40x40 -> 44x44`（对齐 `VenireMoreMenuButton(size: 44)`）。
    - 状态行内边距改为 `paddingHorizontal: 6, paddingTop: 4, paddingBottom: 2`（对齐 `EdgeInsets.fromLTRB(6, 4, 6, 2)`）。
    - 进度条增加 `marginTop: 4` 并将高度 `4 -> 3`（对齐 `M3EProgressIndicator.linear(strokeWidth: 3)`）。
  - `PtiloLocalRankingToolbar`：
    - `sort` / `period` 下拉按钮高度 `38 -> 44`（对齐 `menuLabel` 的 `SizedBox(height: 44)`），主图标 `16/15 -> 17`，箭头 `14 -> 16`。
- 4-Panel Parity（路径与 `Match(<=12px)` 数值）：待在授权环境重采真实导入基线并生成对比图。
- Motion Keyframe Filmstrip（路径或 `N/A`）：待重跑。
- 测试命令与结果：沙盒内未找到 `nsh` 命令，`/Users/glow/.local/zeron-cli/zeron` 返回 `Operation not permitted`（未在 connected folders 中）。

## 涉及改动文件

- `nsh/packages/venire-ui/src/components/local_ranking/PtiloLocalRankingGlyph.tsx`
- `nsh/packages/venire-ui/src/components/local_ranking/PtiloLocalRankingRunControls.tsx`
- `nsh/packages/venire-ui/src/components/local_ranking/PtiloLocalRankingToolbar.tsx`
- `backlog/tasks/nsh-6 - Local-Ranking-PtiloLocalRankingRunControls-Toolbar-真实导入基线重采.md`

## 需要对方处理的事项 / 共享文件变更单

- [ ] 在具备 Zeron / Flutter / NSH 访问权限的环境中运行 `LocalRankingShowcase.test.tsx` 并采集真实导入的 `ptilo_local_ranking_*.dart` 基线。
- [ ] 使用 `compare_parity.py` 生成 4-Panel 对比图并验证 `Match(<=12px) >= 95%`。
- [ ] 验收通过后将 `NSH-6` 更新为 `Done` 并同步 `nsh/migration/ledger/ptilo_batch1_ledger.md`。
