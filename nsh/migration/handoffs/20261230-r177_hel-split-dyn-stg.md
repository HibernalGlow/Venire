# V29-R177-HEL-SPLIT-DYN-STG 回执

- **任务**：`PtiloSettingsDynamicStages.tsx` 模块瘦身拆分（P1）
- **日期**：2026-12-29
- **范围**：仅 `nsh/packages/venire-ui/src/components/settings/` 下两文件 + 本回执

## 变更文件

1. **新增** `nsh/packages/venire-ui/src/components/settings/PtiloSettingsDynamicStagesParts.tsx`（约 280 行）
   - 承接无循环依赖的基础类型与共享舞台子组件：
     - `SettingsDynamicStageStoreBridge`（interface）
     - `SettingsDynamicStageFrameProps`（interface）
     - `SettingsStageLeaderLines`（function）
     - `SettingsDynamicStageFrame`（function）
     - `PtiloSettingsDiagnosticsLiveStage`（function）
     - `PtiloSettingsStageFallbackCard`（function）
2. **更新** `nsh/packages/venire-ui/src/components/settings/PtiloSettingsDynamicStages.tsx`（约 405 行）
   - 保留 `PtiloSettingsThemeLiveStage`、`PtiloSettingsAiTranslateLiveStage`
   - 完整再导出 `PtiloSettingsDynamicStagesParts.tsx` 中的全部 6 个既有符号（零调用方破坏，无循环依赖）

## 约束自检

- [x] 未调用 `run_command` / `grep_search` / `list_dir`
- [x] 未修改 `vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88`、`done_queue.jsonl`
- [x] 既有 8 个导出（2 个 type + 6 个 function）全部保留或完整再导出
- [x] 无 `style` / `accessibilityLabel` / `accessibilityState` 箭头函数写法
- [x] 无 `numberOfLines` / `accessibilityRole` / `errorContainer` / `outline`
- [x] 两文件均远低于 500 行（主文件目标 `<450` 行）

## 后续验证（交由宿主机 AGY）

- 类型检查 / 编译 / 单测 / 提交由宿主机 AGY 执行。
