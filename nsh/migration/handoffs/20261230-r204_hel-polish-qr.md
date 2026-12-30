# 2026-12-30 V29-R204-HEL-POLISH-QR

状态：**CODE_EDITED（截图复测受 `nsh-macos-host` 缺失阻塞）**

## 改动文件
1. `nsh/workbench/pages/ptilo_quick_review_shell_parts.tsx`（448 行 <= 1000）
   - 顶栏模式标签（「瀑布流」等）由 `secondaryContainer` / `onSecondaryContainer` 改为 `surfaceContainerHighest` / `onSurface`，并外包 `1px` `outlineVariant` 圆角胶囊边框，提升暗色及亮色模式下的可读性与对比度，同时与右侧 `primaryContainer` 批次徽标保持视觉区分。
2. `nsh/packages/venire-ui/src/components/quick_review/ptilo_quick_review_page.tsx`（413 行 <= 1000）
   - 「保留」未选态按钮（`qr-card-keep-${art.id}`）由无底无框的 `variant="text"` 改为 `variant="outlined"`，并外包 `surfaceContainerHigh` 底色与 `1px` `outlineVariant` 边框（已保留态维持 `variant="filled"` 无外框），补足按钮可读性与可辨识度。

## 合规核验
- 未修改 `nsh/workbench/App.tsx`、`quick_review_widgets.tsx`（`accessibilityLabel: string` 未回退）、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`done_queue.jsonl` 及其他禁碰文件。
- 未新增 `numberOfLines` / `accessibilityRole` / `errorContainer` / `outline` / `key`。
- 未运行 `cargo`，未触碰 `nsh/workbench/target`。

## 实测阻塞
- 执行 `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/.nsh/bin/nsh test --target macos QuickReviewShellRealParity.test.tsx`（位于 `nsh/migration/screenshots/group_quick_review_shell_real/`）时报错：
  `error nsh-macos-host for macos not found at /Users/glow/.nsh/bin/nsh-macos-host`
- 遵照「严禁跑 `cargo`」约束未自行编译宿主，需在具备 `nsh-macos-host` 的环境重跑上述命令并目视复核 `nsh/quick_review_shell_dark.png` 与 `nsh/quick_review_shell_light.png`。
