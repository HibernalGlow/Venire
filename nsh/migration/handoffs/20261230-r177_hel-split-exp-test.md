# V29-R177-HEL-SPLIT-EXP-TEST 回执

- **任务**: P1 瘦身拆分 `nsh/workbench/ExpressiveShowcase.test.tsx`（798 行 → <450 行）
- **状态**: 已完成（待宿主机 AGY 执行类型检查 / 测试 / 提交）

## 变更文件

1. `nsh/workbench/ExpressiveShowcase.test.tsx`（精简至约 373 行，<=450 行）
   - 保留 `shot` 辅助函数及前 11 个测试（Theme bridge、Motion system、Global shape registry、Avatar/segmented/dock、desktop/mobile showcase、Batch 2 superellipse/surface tint/Bento）。
   - 仅保留本文件实际使用的 `expressive` 导入。
2. `nsh/workbench/ExpressiveShowcase.extra.test.tsx`（新增约 408 行，<=450 行）
   - 完整迁入后 15 个独立测试（R21、R29 keyframes/themes/touch、R30 tokens/EnergyUI、R32 reducedMotion/focus、R34 clean audit、R36 contrast、R39、R40、R41、R42、R43），所有断言逐行原样保留。
   - 仅保留本文件实际使用的 `expressive` 导入。

## 约束核对

- 原文件无 `export`，零调用方破坏。
- 共计 26 个 `test(...)` 用例完整保留（11 + 15）。
- 未调用 `run_command` / `grep_search` / `list_dir`，未触碰 `vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88`、`done_queue.jsonl`。
- 未引入任何 TSX 类型违规（箭头函数 `style`/`accessibility*`、`numberOfLines`/`accessibilityRole`、未定义 token）。
