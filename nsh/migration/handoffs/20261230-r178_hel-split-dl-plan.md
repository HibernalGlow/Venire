# V29-R178-HEL-SPLIT-DL-PLAN 回执

- 日期：2026-12-29（文件按任务要求命名 `20261230-r178_hel-split-dl-plan.md`）
- 任务：`ptilo_download_path_planner_card.tsx`（659 行 → <400 行）拆分瘦身
- 状态：已完成代码拆分，未执行编译/测试/构建/提交（交由宿主机 AGY 兜底）

## 改动文件

1. 新增 `nsh/packages/venire-ui/src/components/downloads/ptilo_download_path_planner_card_parts.tsx`（约 355 行）
   - 迁出 `K_PTILO_DEFAULT_PATH_TEMPLATE`、`PtiloPathPreviewParts`、`buildPtiloPathPreview`
   - 迁出 10 个独立 UI 子区块组件：
     - `Tree__PtiloDownloadPathPlannerCardState__showCustomTextDialog`
     - `Tree__PtiloDownloadPathPlannerCardState__buildHeader`
     - `Tree__PtiloDownloadPathPlannerCardState__buildLivePreviewPanel`
     - `Tree__PtiloDownloadPathPlannerCardState__buildPresetStrip`
     - `Tree__PtiloDownloadPathPlannerCardState__buildComposerCanvas`
     - `Tree__PtiloDownloadPathPlannerCardState__buildSelectedActionBar`
     - `Tree__PtiloDownloadPathPlannerCardState__buildVariablePalette`
     - `Tree__PtiloDownloadPathPlannerCardState__buildSeparatorPalette`
     - `Tree__PtiloDownloadPathPlannerCardState__buildRawTemplateEditor`
     - `Tree__PtiloDownloadPathPlannerCardState__buildFooterActions`
   - 依赖方向单向：仅依赖 `nsh`、`nsh-m3`、`../expressive`、`./DownloadGlyph`、`./ptilo_download_path_planner_widgets`，无循环依赖。
2. 更新 `nsh/packages/venire-ui/src/components/downloads/ptilo_download_path_planner_card.tsx`（约 305 行）
   - 保留 `parsePtiloPathTemplate`、`serializePtiloPathTokens`、`PtiloDownloadPathPlannerCardProps`、`PtiloDownloadPathPlannerCard`、`Tree__PtiloDownloadPathPlannerCardState__buildCard`、`Tree__PtiloDownloadPathPlannerCardState_build`
   - 完整再导出全部迁出项（共 19 个既有 export 零删除、零改名）

## 约束核对

- 工具约束：仅使用 `connect_folders` / `view_file` / `write_to_file`，未调用 `run_command` / `grep_search` / `list_dir`
- 边界约束：未触碰 `vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88`、`done_queue.jsonl`
- 代码语义：纯结构拆分，原组件逻辑与既有 props 保持原样未改动（注：原文件已有部分响应式 `style`/`accessibilityLabel`/`accessibilityState` 箭头函数，本次未改动其写法，交由宿主机 AGY 在编译/校验阶段统一处理）
