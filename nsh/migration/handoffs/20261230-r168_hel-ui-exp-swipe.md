# R168 · VenireSwipeToggleCapsule UI/语义色/无障碍优化回执

- **任务ID**: `V29-R168-HEL-UI-EXP-SWIPE`
- **日期**: 2026-12-30
- **变更文件**: `nsh/packages/venire-ui/src/components/expressive/VenireSwipeToggleCapsule.tsx`
- **状态**: 代码已落地，待宿主机 AGY 统一编译/测试/提交

## 变更摘要

1. **动态明暗与 EnergyUI 语义色对比度**
   - 读取 `theme()` 的 `isDark`、`isEnergy` 状态，保持所有外部颜色覆盖 props 优先级不变。
   - 修复 EnergyUI 主题下 `surfaceContainerHigh` 与 `secondaryContainer` 同值（均映射到 `surfaceHigh`）导致填充层不可见的问题：`isEnergy` 时默认改用 `surfaceContainerLow` 作轨道、`surfaceContainerHighest` 作填充、`primary` 作激活前景。
   - 暗色模式下将默认描边在 `outlineVariant` 与 `outline` 间混色（`0.25`），提升胶囊边界辨识度。
   - 区分明暗与禁用/按压/拖拽状态层透明度：禁用态轨道/填充 `0.08/0.12`（暗色 `0.10/0.16`）、拖拽边缘指示线 `0.48`（暗色 `0.56`）、按压态 `0.10`（暗色 `0.14`）、拖拽态 `0.06`（暗色 `0.08`）。

2. **无障碍属性与中文可读性**
   - 新增 `accessibilityState={{ checked: props.active, selected: props.active, disabled: !enabled() }}`。
   - `resolvedAccessibilityLabel` 优先取 `props.accessibilityLabel`，为空时回退 `props.tooltip`，并生成自然中文状态与手势提示：
     - 可用态：`{名称}（已开启/已关闭，左右/上下滑动切换）`
     - 禁用态：`{名称}（已开启/已关闭，已禁用）`

## 契约与约束核验

- 未改动任何 `export`、类型或 `VenireSwipeToggleCapsuleProps` 接口契约。
- 未新增任何外部或未核实导入。
- 未触碰 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88`、`done_queue.jsonl`。
- 未运行 `run_command` / `grep_search` / `list_dir` 或编译/提交。

## 待 AGY 兜底验证

- `nsh` 类型检查与 `VenireSwipeToggleCapsule` 亮/暗/EnergyUI 三态渲染及 `accessibilityState` 校验。
