# V29-R166-HEL-UI-READER-OVERLAY 回执

- **任务ID**: `V29-R166-HEL-UI-READER-OVERLAY`
- **日期**: 2026-12-30
- **修改文件**: `nsh/workbench/src/ReaderSeriesOverlay.tsx`
- **契约保持**: `export function ReaderSeriesOverlay(props: {id: number; onClose: () => void})` 与原有 import 完全不变，未新增未核实导入。

## 主要改进

1. **动态明暗语义色**: 全面使用 `theme().colors`（`surface` / `surfaceContainerLow` / `surfaceContainer` / `surfaceContainerHigh` / `secondaryContainer` / `primary` / `onPrimary` / `onSurface` / `onSurfaceVariant` / `onSecondaryContainer` / `outlineVariant` / `error`），自动适配明暗主题、AMOLED 黑及 EnergyUI 预设。
2. **无障碍属性 (`accessibilityLabel` / `accessibilityState`)**:
   - 关闭按钮外层容器补充 `accessibilityLabel`（关闭系列阅读浮层）与 `accessibilityState={{ disabled: false }}`。
   - 错误态与空系列态重试按钮外层容器补充区分上下文的 `accessibilityLabel`（重试打开指定章节或重试加载系列）与 `accessibilityState={{ busy: pending(), disabled: pending() }}`。
   - 进度条容器补充当前加载状态 `accessibilityLabel`。
   - 章节列表项改为 `View role="button"`，提供 `第 X / N 章：<标题>` + 加载/当前进度状态播报及 `accessibilityState={{ selected, busy, disabled: false }}`。
3. **章节进度与空系列中文提示**:
   - 顶部栏展示系列 ID 徽章（`#${props.id}`）与实时进度（加载中 / 暂无章节 / 共 N 章 · 请选择章节开始阅读 / 阅读进度 X / N 章（Y%））。
   - 新增 `loaded` / `emptySeries` / `loadingChapterId` / `activeChapterId` 本地 UI 状态，明确区分「加载中」「空系列（暂无可阅读章节 + 中文说明 + 重试）」「系列加载失败」与「章节打开失败」。
   - 章节卡片显示两位数序号徽章、标题、页数及「正在打开…」「上次打开 · N 页」状态文案，保留原有 `generation` 并发取消语义。

## 约束自检

- 未调用 `run_command` / `grep_search` / `list_dir`
- 未改动 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88` Telegram 业务码
- 未写入 `done_queue.jsonl`
- 零编译：构建、测试与提交交由宿主机 AGY 兜底
