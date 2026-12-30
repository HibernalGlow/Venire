# V29-R176-HEL-SPLIT-DET-MOD

- **任务**: 拆分 `nsh/packages/venire-ui/src/components/detail/PtiloDetailMediaModules.tsx`（原约 660 行；按计划 798→<500 行）
- **状态**: 已完成（零编译、零提交，待宿主机 AGY 兜底校验）

## 变更文件
- 新增 `nsh/packages/venire-ui/src/components/detail/PtiloDetailMediaModulesParts.tsx`（约 286 行）
  - 迁出 `formatCompactCount`、`toCommentFloors`（内部辅助）、`toCarouselItems`
  - 迁出 `PtiloDetailCommentsListProps` / `PtiloDetailCommentsList`
  - 迁出 `PtiloDetailArtworkShelfProps` / `PtiloDetailArtworkShelf`
- 更新 `nsh/packages/venire-ui/src/components/detail/PtiloDetailMediaModules.tsx`（约 469 行，<=500）
  - 保留 `toTagGroupInputs`、`PtiloDetailModuleCardProps` / `PtiloDetailModuleCard`、`PtiloDetailMediaStageProps` / `PtiloDetailMediaStage`
  - 从 `./PtiloDetailMediaModulesParts` 导入并完整再导出：`formatCompactCount`、`toCarouselItems`、`PtiloDetailCommentsList`、`PtiloDetailArtworkShelf`、`type PtiloDetailCommentsListProps`、`type PtiloDetailArtworkShelfProps`
  - 清理已无本地引用的导入项（`Scroll`、`LoadingIndicator`、`VenireCarouselItem`、`PtiloDetailCommentsPane`）

## 约束自检
- 工具铁律：仅使用 `view_file` / `write_to_file`，未调用 `run_command` / `grep_search` / `list_dir`
- 既有 `export` 完整保留并再导出，零调用方破坏
- 未引入箭头函数 `style` / `accessibilityLabel` / `accessibilityState`，未使用 `numberOfLines` / `accessibilityRole`，未引入未定义 token
- 未触碰 `vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88`、`done_queue.jsonl`
