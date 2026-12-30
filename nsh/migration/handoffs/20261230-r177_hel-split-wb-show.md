# V29-R177-HEL-SPLIT-WB-SHOW

- 日期：2026-12-30
- 范围：拆分 `nsh/workbench/WidgetBoardShowcase.tsx` → 新增 `nsh/workbench/src/WidgetBoardShowcaseParts.tsx`

## 变更摘要

- 新建 `nsh/workbench/src/WidgetBoardShowcaseParts.tsx`（约 440 行）：
  - 迁出类型与配置：`ShowcaseBoardId`、`WidgetMetaView`、`DISCOVER_META`、`SETTINGS_META`、`DEFAULT_SETTINGS_BOARD_PLACEMENTS`、`SETTINGS_CYCLE_SPANS`、`cloneDefaults`。
  - 迁出展示子组件：`MiniPosterBar`、`DiscoverWidgetBody`、`SettingsWidgetBody`。
  - 内部直接通过 `useVenireExpressiveTheme()` 取色；`SettingsWidgetBody` 通过 `titleToggle` / `badgeToggle` getter 与 `onTitleToggleChange` 保持响应式绑定。
  - 迁出代码已移除 `style` 中的 `numberOfLines: 1`，未引入箭头函数 `style`/`accessibilityLabel`/`accessibilityState`、`accessibilityRole` 或未定义 token。
  - 相对导入路径按子目录层级调整为 `../../packages/venire-ui/src/components/{expressive,widget_board}`。
- 瘦身 `nsh/workbench/WidgetBoardShowcase.tsx`（747 行 → 约 284 行，满足 `<460` / `<=500`）：
  - 从 `./src/WidgetBoardShowcaseParts` 导入所需常量、类型与子组件。
  - 保留既有导出 `export function WidgetBoardShowcase()` 及入口 `mount(() => <WidgetBoardShowcase />)`。
  - 原文件无其他既有 `export`，零调用方破坏。

## 约束与验证

- 严格遵守工具边界：仅使用 `connect_folders` / `view_file` / `write_to_file`，未调用 `run_command`、`grep_search`、`list_dir`。
- 未触碰 `vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88` Telegram 业务码及 `done_queue.jsonl`。
- 零编译/测试/构建/提交；待宿主机 AGY 兜底执行类型检查、构建与提交。
