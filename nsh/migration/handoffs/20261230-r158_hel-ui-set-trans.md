# 20261230-r158_hel-ui-set-trans

- **Task**: `V29-R158-HEL-UI-SET-TRANS`（UI 主题修复）
- **Status**: 代码修改已完成，待宿主机 AGY 执行测试/构建/提交

## 修改文件

- `nsh/packages/venire-ui/src/components/settings/ptilo_settings_ai_translate_stage_canvas.tsx`

## 变更摘要

- 将预览画布顶部 `2P` 与 `AI` 徽章中 3 处硬编码 `"#FFFFFF"` 前景色迁移为 `theme().colors.onSurface`。
- 同步将上述两处徽章的固定半透明黑底 `"rgba(0,0,0,0.56)"` 迁移为 `theme().colors.surface`，确保在明暗主题、AMOLED 深色及 EnergyUI 预设下均具备高对比度且严格跟随语义主题。
- 保留 `excludeAi` 分支原有的 `theme().colors.errorContainer` / `theme().colors.onErrorContainer`、props/export 契约及全部图标名不变。

## 约束核对

- 未调用 `run_command` / `grep_search` / `list_dir`
- 未改动 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl`
- 未新增未核实的图标导出名或破坏原有 props/export 契约

## 待宿主机执行

- 运行对应类型检查、构建与明暗双主题预览校验后提交。
