# V29-R177-HEL-SPLIT-EXP-SHOW 回执

- 任务：第三波架构瘦身 P1，拆分 `nsh/workbench/ExpressiveShowcase.tsx`
- 状态：已完成拆分与导入整理（未编译/测试/构建/提交，待宿主机 AGY 兜底）

## 变更文件

1. `nsh/workbench/src/ExpressiveShowcaseParts.tsx`（新建）
   - 拆出 `DOCK_DESTINATIONS`、`buildSectionCardStyle`、`buildChipStyle`、`buildChipTextStyle`
   - 导出 `ExpressiveDockShowcaseSection`（原第 5 节：浮动胶囊导航栏）
   - 导出 `ExpressiveReuseStripSection`（原第 6 节：直接复用 `nsh-m3 0.3.3` 原生组件）
   - 导出 `ExpressiveBentoShowcaseSection`（原第 7 节：超椭圆连续圆角 + 封面取色护栏 + Bento 卡片）
   - 导出 `ExpressiveA11yMotionSection`（原第 8 节：SwipeToggleCapsule & ControlDial 无障碍与减弱动效验证）
2. `nsh/workbench/ExpressiveShowcase.tsx`（瘦身）
   - 导入并挂载上述 4 个子组件，移除已迁移的依赖导入与局部状态（`selectedDock`、`selectedGroup`）
   - 完整保留既有导出 `export function ExpressiveShowcase()` 及 `mount(ExpressiveShowcase)`，零调用方破坏
   - 行数估算：原约 748 行 → 拆后约 450 行（< 460 行，≤ 500 行）

## 约束自检

- 未调用 `run_command` / `grep_search` / `list_dir`
- 新拆出代码无 `style`/`accessibilityLabel`/`accessibilityState` 箭头函数，无 `numberOfLines`/`accessibilityRole`，无 `errorContainer`/`outline` 未定义 token
- 未触碰 `vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88` 及 `done_queue.jsonl`
- `ExpressiveShowcase.tsx` 仍保留原始 `Header` 中既有的 2 处 `numberOfLines: 1` 未擅自改动，供宿主机 AGY 类型检查时确认
