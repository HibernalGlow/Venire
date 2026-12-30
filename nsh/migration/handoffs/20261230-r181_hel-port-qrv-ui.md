# V29-R181-HEL-PORT-QRV-UI Handoff

## 产出文件
- `nsh/workbench/src/flutter_parity/venire_quick_review/quick_review_widgets.tsx`

## 精读真源
- `flutter/packages/venire_quick_review/lib/src/quick_review_bottom_bar.dart`
- `flutter/packages/venire_quick_review/lib/src/quick_review_options_panel.dart`
- `flutter/packages/venire_quick_review/lib/src/quick_review_models.dart`

## 已复刻的 Flutter 同名符号
- `shouldShowQuickReviewBottomBarBubble`（底栏气泡显示规则，1:1 匹配手机端单入口约束）
- `QuickReviewBottomBar`（基于 `nsh-m3` `Toolbar` + `IconButton` + `Tooltip` + `VenireGlyph`）
- `QuickReviewOptionsContent`（基于 `nsh-m3` `Card` / `Chip` / `Switch` / `TextField` / `Divider` / `Button` / `Dialog`）
- `QuickReviewLayout` / `QUICK_REVIEW_LAYOUT_LABELS`
- `QuickReviewSource` / `QUICK_REVIEW_SOURCES` / `QUICK_REVIEW_SOURCE_LABELS`
- `QuickReviewMedia` / `QUICK_REVIEW_MEDIAS` / `QUICK_REVIEW_MEDIA_LABELS`
- `QuickReviewResetScope`
- `QuickReviewPreferences`
- `parseReviewSize`

## 约束与合规
- 仅使用 `view_file` / `write_to_file`，未调用 `run_command` / `grep_search` / `list_dir`
- 复用 `nsh-m3` (`0.3.3`) 与 `useVenireExpressiveTheme` 语义色板；未使用 `errorContainer`/`outline`
- 无 `style={() => ...}` / `accessibilityLabel={() => ...}` / `accessibilityState={() => ...}` 箭头函数
- 无 `numberOfLines` / `accessibilityRole`；所有交互按钮均带准确中文 `accessibilityLabel`
- 未改动 `vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88`、`done_queue.jsonl`
- 零编译；测试、构建与提交交由宿主机 AGY 兜底
