# V29-R178-HEL-SPLIT-SET-FDLG 回执

- **任务**: 将 `ptilo_settings_feature_dialog_parts.tsx`（642 行）拆分为两个内聚模块（目标主文件 `<400` 行）。
- **变更文件**:
  - `nsh/packages/venire-ui/src/components/settings/ptilo_settings_feature_dialog_parts.tsx`（瘦身至 ~369 行）
    - 保留 `PtiloArtistDialogArtwork`、`PtiloArtistDialogProps`、`Tree_showPtiloArtistDialog`
    - 保留 `PtiloPrimeTagItem`、`PtiloPrimeTagsDialogProps`、`Tree_showPtiloPrimeTagsDialog`
    - 完整再导出 `Tree_showPtiloRankingDatePickerDialog`、`Tree_showPtiloRecommendedArtistsDialog`、`type PtiloRankingDatePickerDialogProps`、`type PtiloRecommendedArtistsDialogProps`
  - `nsh/packages/venire-ui/src/components/settings/ptilo_settings_feature_dialog_extra.tsx`（新增 ~293 行）
    - 承接 `PtiloRankingDatePickerDialogProps`、`Tree_showPtiloRankingDatePickerDialog`
    - 承接 `PtiloRecommendedArtistsDialogProps`、`Tree_showPtiloRecommendedArtistsDialog`
- **兼容性与约束校验**:
  - 原文件 10 个既有 `export`（6 个接口/类型、4 个组件函数）100% 保留/再导出，零调用方破坏。
  - 严守 NSH TSX 硬规：无箭头函数 `style`/`accessibilityLabel`/`accessibilityState`，无 `numberOfLines`/`accessibilityRole`，无 `errorContainer`/`outline` 未定义 token。
  - 未触碰 `vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88` 及 `done_queue.jsonl`。
- **验证状态**: 零编译，交由宿主机 AGY 执行类型检查、测试、构建与提交。
