# V28-SETTINGS-WIRE20-R4 Handoff (`group_page_settings` -> `coordinator`)

- **状态**: `PASS` — 已将 `PtiloSettingsDynamicStagesPart2.tsx` 与 `PtiloSettingsDynamicStagesPart3.tsx` 的全部 10 个真实动态舞台正式接入 `PtiloSettingsPage.tsx`，替换全部 `PtiloSettingsStageFallbackCard`，达成 **`20 / 20 (100%)` 设置分区全量动态舞台**。
- **改动文件**:
  - 修改：`nsh/workbench/pages/PtiloSettingsPage.tsx`（**950 行**，`<= 1000`）
  - 新增（本文件）：`nsh/migration/handoffs/20261228-1316_group-page-settings-to-coordinator_v28-settings-wire20-r4.md`
- **具体变更**:
  1. 移除 `PtiloSettingsDynamicStages` 导入中已不再使用的 `PtiloSettingsStageFallbackCard`。
  2. 新增导入 Part2 的 5 个动态舞台组件：`PtiloSettingsReaderLiveStage`、`PtiloSettingsQuickReviewLiveStage`、`PtiloSettingsStackReviewLiveStage`、`PtiloSettingsPulseHubLiveStage`、`PtiloSettingsGestureCommandsLiveStage`。
  3. 新增导入 Part3 的 5 个动态舞台组件：`PtiloSettingsBrowseLiveStage`、`PtiloSettingsMuteLiveStage`、`PtiloSettingsBooruSourcesLiveStage`、`PtiloSettingsBackupLiveStage`、`PtiloSettingsAboutLiveStage`。
  4. 将 `renderDetailBody()` 改为穷尽 `switch (id)` 分发全部 20 个分区（同步移除不再使用的 `const spec = SECTION_BY_ID[id];`），所有 10 个新接入舞台均传递 `{ bridge: stageBridge, mode: viewMode, compact: isCompact() }`。
- **静态核验结果**:
  - `lines=950`（满足 `<= 1000` 约束）
  - `fallback_hits=[]`（`PtiloSettingsStageFallbackCard` 零残留）
  - `green_hits=[]`（`#6B8E42` / `#A7D37C` / `#B5D58E` 零残留）
- **命令与退出码**（通过 Zeron MCP `run_command` 在 `glow-air` 执行，`durationMs: 7260`）:
  - `cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench && nsh check --offline` → `exit 0`（`WORKBENCH_CHECK_EXIT=0`，`No type errors in .`）
  - `cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_page_settings && nsh check --offline && nsh build --offline` → `exit 0`（`SETTINGS_GROUP_CHECK_BUILD_EXIT=0`，`Built App.tsx into .nsh/out (379.7 KB js, 1.0 MB bytecode, 102ms)`）
- **边界合规**:
  - 仅修改 `nsh/workbench/pages/PtiloSettingsPage.tsx` 与新增本 handoff 文件。
  - 未触碰 `App.tsx`、其他 `pages/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`。
  - 未执行 `git commit`。
- **阻塞**: 无。
