# V29-R187-HEL-WIRE-QUICK-REVIEW Handoff

- Date: 2026-12-30
- Scope: 将 `venire_quick_review` 的 Flutter 1:1 组件直接接入真实运行入口 `PtiloQuickReviewShellPage.tsx`（由 `AppWorkspacePages.tsx:239` 挂载渲染）。

## 修改文件与行数
- `nsh/workbench/pages/PtiloQuickReviewShellPage.tsx`（451 行，<= 600）
- `nsh/workbench/pages/ptilo_quick_review_shell_parts.tsx`（431 行，<= 600）

## 真实页面新增 import
- 在 `nsh/workbench/pages/PtiloQuickReviewShellPage.tsx` 中新增：
  ```ts
  import {
    QuickReviewBottomBar,
    QuickReviewOptionsContent,
    type QuickReviewPreferences,
    type QuickReviewResetScope,
  } from "../src/flutter_parity/venire_quick_review/quick_review_widgets";
  ```

## 用户肉眼可见变化
1. **Flutter 原版底栏常驻渲染**：快速回顾页底部新增渲染 `QuickReviewBottomBar`（`testID="quick_review_bottom_bar"`），提供上一批、下一批/快进下一批、本批全部标为已读、结束批次、弹出为工作区气泡等原版操作按钮，并与页面状态（`hasActiveBatch`、`canGoPreviousBatch`、`canGoNextSavedBatch`、`persistBusy`）实时联动。
2. **状态栏新增「选项面板」切换按钮**：`QuickReviewShellStatusBar` 新增 `qr-shell-options-btn`，点击可在右侧抽屉/移动端全宽覆盖层中打开/收起 Flutter 原版选项面板。
3. **Flutter 原版选项面板可交互接线**：`showOptionsPanel()` 为真时渲染 `QuickReviewOptionsContent`（`testID="qr-shell-options-panel"`），由 `reviewPreferences: QuickReviewPreferences` 驱动，支持切换视图布局（`masonry`/`grid`/`social`/`stack`）、`autoAdvance`、`autoEnterReview`（通过 `persistSettingAsync` 写入 `ptilo_settings_kv` 原生键）、保存偏好以及按 `QuickReviewResetScope` 重置已读状态。

## 约束核对与自检
- 未改动 `App.tsx`（448 行）、`appStartupCache.ts`、`appFallbackData.ts`、`appBackendController.ts`、`expressive_theme.tsx`、`vendor/`、`venire_swimlane`、`venire_telegram_ui`。
- 未写入 `done_queue.jsonl`，未改动 `theme.json`/`venire-ui/src/index.ts`/`ledger/`。
- `bun` 不在当前 shell `PATH` 中，未并发触发 `cargo nsh check`；建议在已有 Zeron/NSH dev 会话中执行热重载与类型检查确认。
- 备注：`quick_review_widgets.tsx` 内 `IconButton` 目前传入静态字符串 `accessibilityLabel`，若 `nsh check` 要求 `() => string`，可在后续统一修复该 1:1 端口文件。
