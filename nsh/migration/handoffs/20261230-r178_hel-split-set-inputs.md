# V29-R178-HEL-SPLIT-SET-INPUTS 回执

- **任务**: 拆分 `nsh/packages/venire-ui/src/components/settings/PtiloSettingsLeafInputs.tsx`（原 651 行）为两个内聚模块。
- **变更文件**:
  - 新增 `nsh/packages/venire-ui/src/components/settings/PtiloSettingsLeafInputsParts.tsx`（339 行）：迁出 `PtiloJumpSectionItem`、`PtiloSettingSectionJumpPillProps`、`PtiloSettingSectionJumpPill`、`PtiloLabeledSliderRowProps`、`PtiloLabeledSliderRow` 及仅其使用的 `Menu`/`MenuItem`/`Slider`/`Badge`/`clampNum`/`withAlpha` 依赖。
  - 更新 `nsh/packages/venire-ui/src/components/settings/PtiloSettingsLeafInputs.tsx`（318 行）：保留 `ptiloConnectedPillRadius`、`PtiloSwitchControl`、`PtiloSegmentedSwitchTile`、`PtiloConnectedPillGroup` 及对应类型，并完整再导出 `PtiloSettingsLeafInputsParts.tsx` 的全部导出项。
- **兼容性与硬规检查**:
  - 既有 `export` 全部保留或再导出，零调用方破坏。
  - 未把 `style`/`accessibilityLabel`/`accessibilityState` 写成箭头函数；未使用 `numberOfLines`/`accessibilityRole` 或未定义 token。
  - 未触碰 `vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88`、`done_queue.jsonl`。
- **验证**: 零编译/测试/构建/提交（按约定由宿主机 AGY 兜底）。
