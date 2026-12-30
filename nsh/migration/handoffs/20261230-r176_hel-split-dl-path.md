# V29-R176-HEL-SPLIT-DL-PATH

- **日期**：2026-12-30
- **任务**：拆分 `PtiloDownloadPathPlannerAdapter.tsx` 至 `<500` 行，零调用方破坏。
- **改动文件**：
  - 新增 `nsh/packages/venire-ui/src/components/downloads/PtiloDownloadPathPlannerAdapterParts.tsx`（328 行）：
    - 迁出类型与常量：`PtiloPathTokenKind`、`PtiloPathToken`、`PtiloPathVariableSpec`、`K_PTILO_PATH_VARIABLES`、`PtiloPathPreset`、`K_PTILO_PATH_PRESETS`、`K_PTILO_DEFAULT_PATH_TEMPLATE`、`PtiloPathSeparatorSpec`、`K_PTILO_PATH_SEPARATORS`、`PtiloPathPreviewOptions`、`PtiloPathPreviewResult`。
    - 迁出纯函数：`findPtiloPathVariableSpec`、`parsePtiloPathTemplate`、`serializePtiloPathTokens`、`buildPtiloPathPreview`。
    - 迁出独立子面板组件：`PathPlannerLivePreviewPanel`、`PathPlannerPresetsSection`、`PathPlannerPaletteSection`。
  - 修改 `nsh/packages/venire-ui/src/components/downloads/PtiloDownloadPathPlannerAdapter.tsx`（461 行）：
    - 保留主组件 `PtiloDownloadPathPlannerCardAdapter` 与 `PtiloDownloadPathPlannerCardProps`。
    - 完整再导出原文件全部既有类型、常量与函数。
- **硬规自检**：
  - 未把 `style`/`accessibilityLabel`/`accessibilityState` 写成箭头函数。
  - 未使用 `numberOfLines`/`accessibilityRole` 或未定义 token（`errorContainer`/`outline`）。
  - 未触碰 `vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88` Telegram 代码及 `done_queue.jsonl`。
- **验证状态**：未运行编译/测试/提交（按要求由宿主机 AGY 兜底）。
