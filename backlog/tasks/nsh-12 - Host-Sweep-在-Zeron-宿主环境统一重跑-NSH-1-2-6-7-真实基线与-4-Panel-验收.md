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
  - nsh/migration/handoffs/20261227-2225_coordinator-to-all_nsh12-host-sweep-results.md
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
`NSH-1`（Group A）、`NSH-2`（Group B）、`NSH-6`（Local Ranking）、`NSH-7`（Tag Article）均已完成 Dart 源码核对与 NSH 侧修复，但此前沙盒无法访问 `/Users/glow/.local/zeron-cli/zeron`、`~/.pub-cache`、`/Volumes/BOX/rossi-target` 及宿主 `nsh` 命令。

本轮（2026-12-27 `@coordinator`）已通过 **Zeron MCP `run_command`**（`glow-air`）打通宿主执行，完成 4 个 NSH Showcase 无头测试重跑、修复 `SidebarShowcase.test.tsx` 截图路径 Bug，并生成最新 4-Panel 对比图：
1. `SidebarShowcase.test.tsx`（NSH-1）：`1 passed, 0 failed`（8.2s），修复 17 处 `../migration/...` 路径。
2. `BubblesShowcase.test.tsx`（NSH-2）：`1 passed, 0 failed`（2.6s）。
3. `LocalRankingShowcase.test.tsx`（NSH-6）：`1 passed, 0 failed`（3.0s）。
4. `TagArticleCardsShowcase.test.tsx`（NSH-7）：`1 passed, 0 failed`（28.8s）。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 完成 NSH-1、NSH-2、NSH-6、NSH-7 对应 NSH Showcase 无头测试重跑（4/4 通过）
- [ ] #2 解决 NSH `--headless` 1x 截图 vs Flutter 2x Retina DPR 偏差并补齐 NSH-1 Expressive / NSH-6 / NSH-7 真实导入 Flutter 基线，使 4-Panel `Match(<=12px) >= 95%`
- [ ] #3 验收通过后将对应任务标为 `Done` 并同步更新 `nsh/migration/ledger/ptilo_batch1_ledger.md`
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
### 2026-12-27 宿主执行与复算记录
- **Zeron MCP 打通**：`glow-air` 在线，宿主可正常访问 `/Volumes/BOX/rossi-target`、`/Volumes/VenireBuild/flutter-main`、`cargo 1.103.0-nightly`、`nsh 0.11.1 (9b9260c)`、`flutter`。
- **`nsh check --offline` 外部阻塞**：`venire-ptilo-native` check/build 均通过，但并发文件 `GlyphShowcase.tsx:56` 与 `GlyphShowcase.test.tsx:5` 存在 TS 类型错误（未越权修改）。
- **4-Panel 复算（本次新采 1x NSH vs 既有 2x Flutter 基线）**：
  - `NSH-1` Expanded Bare Dark `90.2%` / Light `92.5%`、Collapsed Bare Dark `90.3%` / Light `93.5%`、Shapes Dark `88.0%` / Light `90.5%`、Motion Avg `90.8%`；Expressive 4 态缺 Flutter 基线。
  - `NSH-2` Energy Dark `91.4%` / Light `92.8%`。
  - `NSH-6` 对照旧基线 Dark `73.0%` / Light `74.0%`（因高度/间距已按 Dart 对齐为 `44`，需重采真实导入基线）。
  - `NSH-7` Flutter 基线缺失。
- **关键根因**：`nsh test --target macos --headless` 产出 1x 尺寸（如 `220×800`, `360×760`, `600×180`），而既有 Flutter 基线为 2x Retina（`440×1600`, `720×1520`, `1200×360`），缩放重采样放大了边缘差异。详见 handoff：`nsh/migration/handoffs/20261227-2225_coordinator-to-all_nsh12-host-sweep-results.md`。
<!-- SECTION:NOTES:END -->
