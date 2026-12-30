# V29-R177-HEL-SPLIT-AICMP-RTY 回执

- **任务**: 第三波架构瘦身 — 拆分 `ptilo_ai_compare_viewer.tsx`（原 699 行 / 任务标称 774 行 → 主文件约 265 行）
- **日期**: 2026-12-30

## 变更文件

1. 新增 `nsh/packages/venire-ui/src/components/detail/ptilo_ai_compare_viewer_parts.tsx`
   - 迁移常量：`AI_COMPARE_SPLIT_PRESETS`、`AI_COMPARE_DIVIDER_WIDTH`、`AI_COMPARE_HANDLE_SIZE`
   - 迁移类型：`AiCompareGeometry`、`CompareBadgeProps`、`AiCompareHeaderProps`、`AiCompareStageContentProps`、`AiCompareToolbarProps`
   - 迁移组件：`CompareBadge`、`AiCompareHeader`、`AiCompareStageContent`、`AiCompareToolbar`
   - 避免循环依赖（子模块不反向 import 主文件）
2. 重构 `nsh/packages/venire-ui/src/components/detail/ptilo_ai_compare_viewer.tsx`
   - 保留核心状态、拖拽手势、几何计算与 `PtiloAiCompareViewer` / `Tree_*` 入口
   - 完整再导出所有迁移的常量、类型与组件，保持既有公开 `export` 零破坏

## 规范自检

- 未调用 `run_command` / `grep_search` / `list_dir`
- 未将 `style` / `accessibilityLabel` / `accessibilityState` 写成箭头函数 `() => ...`
- 未使用 `numberOfLines` / `accessibilityRole` 或 `errorContainer` / `outline` 等未定义 token
- 未触碰 `vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88`、`done_queue.jsonl`

## 待宿主机 AGY 验收

- 运行 TypeScript 类型检查与构建验证（本次零编译执行）
