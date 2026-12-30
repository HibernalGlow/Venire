# V29-R180-HEL-SPLIT-AI-CMP 回执

- **任务**: P1 瘦身拆分 `ptilo_ai_compare_viewer_parts.tsx`（597行 → <360行）
- **日期**: 2026-12-30
- **状态**: 已完成（零编译，待宿主机 AGY 兜底测试/构建/提交）

## 变更文件
1. 新增 `nsh/packages/venire-ui/src/components/detail/ptilo_ai_compare_viewer_extra.tsx`（约 335 行）
   - 拆出独立子组件与常量/类型：
     - `AI_COMPARE_DIVIDER_WIDTH`
     - `AI_COMPARE_HANDLE_SIZE`
     - `AiCompareGeometry`
     - `CompareBadgeProps`
     - `AiCompareStageContentProps`
     - `CompareBadge`
     - `AiCompareStageContent`
   - 仅依赖 `nsh`、`../expressive`、`./DetailGlyph`，零循环引用。
2. 更新 `nsh/packages/venire-ui/src/components/detail/ptilo_ai_compare_viewer_parts.tsx`（约 282 行，<360行）
   - 保留 `AI_COMPARE_SPLIT_PRESETS`、`AiCompareHeaderProps`、`AiCompareToolbarProps`、`AiCompareHeader`、`AiCompareToolbar`。
   - 从 `./ptilo_ai_compare_viewer_extra` 完整再导出全部拆出值与类型（`export { ... }` / `export type { ... }`），12 项既有 `export` 零破坏。

## 规范核对
- 工具约束：仅使用 `client:connect_folders`、`client:view_file`、`client:write_to_file`，未调用 `run_command` / `grep_search` / `list_dir`。
- NSH TSX 类型硬规：未将 `style` / `accessibilityLabel` / `accessibilityState` 写成箭头函数；未使用 `numberOfLines` / `accessibilityRole`；仅复用原文件既有色板 token（无 `errorContainer` / `outline`）。
- 边界约束：未触碰 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88` Telegram 业务码，未写 `done_queue.jsonl`。

## 宿主机 AGY 后续动作
- 运行 `tsc` / 相关单测与构建验证并提交。
