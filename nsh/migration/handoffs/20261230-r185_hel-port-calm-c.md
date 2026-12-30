# V29-R185-HEL-PORT-CALM-C 回执

- **任务**：Flutter→NSH 1:1 移植 `flutter/packages/venire_design_system/lib/src/calm/` 下 `calm_dialog.dart`、`calm_multi_choice_dialog.dart`、`calm_display.dart`、`calm_navigation.dart`、`calm_overlay_actions.dart`。
- **产出文件**（均 `<= 580` 行，`calm_dialogs_and_nav.tsx` 统一 re-export 全部符号）：
  - `nsh/workbench/src/flutter_parity/venire_design_system/calm_dialogs_and_nav.tsx`（570 行）：`CalmOverlayHost`、`CalmDialogSurface`、`showCalmDialog`、`showCalmSheet`、`showCalmMultiChoiceDialog`、`VenireMultiChoiceOption`、`showVenireMultiChoiceDialog`、`CalmPopupMenuEntry`、`showCalmContextMenu`、`CalmPopupMenuButton`、`CalmBatchActionBar`、`CalmSpeedDial`（复用 `nsh-m3` `Button` / `Divider` / `IconButton`）。
  - `nsh/workbench/src/flutter_parity/venire_design_system/calm_dialogs_and_nav_part2.tsx`（493 行）：`CalmProgressBar`、`CalmAvatar`、`CalmDivider`、`CalmNavItem`、`CalmBottomNavBar`、`CalmNavRail`、`CalmSidebarItem`、`CalmTabController`、`CalmUnderlineTabBar`、`CalmUnderlineTabs`、`CalmBreadcrumb`（复用 `nsh-m3` `Divider` / `LinearProgressIndicator`）。
  - `nsh/workbench/src/flutter_parity/venire_design_system/calm_dialogs_and_nav_theme.ts`（147 行）：`CalmTone`、`CalmLayoutMode`、`CalmResolvedMetrics`、`CALM_*_METRICS`、`resolveCalmMetrics`、`deriveCalmPalette`、`calmToneStyle`、`withHexAlpha`、`formatBadgeCount`。
- **约束核对**：
  - 未改动 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl`；跳过 `venire_swimlane` 与 `venire_telegram_ui`。
  - 无箭头函数 `style`/`accessibilityLabel`/`accessibilityState`；无 `numberOfLines`/`accessibilityRole`/`errorContainer`/`outline`。
  - 全部 `role="button"` 均附带准确中文 `accessibilityLabel`。
- **验证命令与退出码**：
  - `/Users/glow/.local/zeron-cli/zeron status` → exit 0（`Engine: running (pid 695)`、`Mode: synced`）。
  - `wc -l calm_dialogs_and_nav.tsx calm_dialogs_and_nav_part2.tsx calm_dialogs_and_nav_theme.ts` → exit 0（570 / 493 / 147 行）。
  - 禁用属性 grep → exit 0（`CLEAN`，0 命中）。
  - `role="button"` + `accessibilityLabel` grep → exit 0（12 处均含中文标签）。
  - `nsh`/`tsc` 检查：`ls /Users/glow/.nsh/bin` 返回 `Operation not permitted`（沙盒权限限制），`which nsh tsc` 无可用二进制；未触发全仓重编译。
