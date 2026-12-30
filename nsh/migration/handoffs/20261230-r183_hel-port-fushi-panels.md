# R183: module_fushi 阅读面板与设置 1:1 NSH 实现

- 日期：2026-12-30（本地 2026-12-29 22:52 -08:00）
- 任务：`V29-R183-HEL-PORT-FUSHI-PANELS`
- 源真值：
  - `flutter/modules/module_fushi/lib/src/fushi_novel_reader_panels.dart`
  - `flutter/modules/module_fushi/lib/src/fushi_novel_reader_settings_panel.dart`
  - 依赖：`flutter/modules/module_fushi/lib/src/fushi_novel_reader_preferences.dart`

## 新增文件（均 <= 580 行）

- `nsh/workbench/src/flutter_parity/module_fushi/fushi_panels.tsx`（460 行）
- `nsh/workbench/src/flutter_parity/module_fushi/fushi_reader_preferences.ts`（168 行，拆分以避免单文件超 580 行；全部公开符号由 `fushi_panels.tsx` 统一 re-export）

## 1:1 同名导出清单

- 数据与状态：`FushiNovelOutlineEntry`、`FushiNovelBookmarkEntry`、`FushiNovelThemePreset`、`FushiNovelPaperTheme`、`FushiNovelReaderPreferences`（含 `fontSize`/`lineHeight`/`paragraphSpacing`/`horizontalPadding`/`ttsSpeed`/`autoRestoreProgress`/`tapToTranslateEnabled`/`themePreset`/`paperTheme`/`savedPageFor`/`savePageFor` 及全部 setter）
- 组件：
  - `FushiReaderExpressiveSheet`（宽屏右侧悬浮侧卡 / 窄屏底部圆顶抽屉）
  - `FushiNovelSettingsSheetContent`（纸张主题色点 Chip、字号/行距/段距/页边距 Slider、自动恢复进度 Switch）
  - `FushiNovelOutlinePanel`（空态提示 + 可点击目录跳转项）
  - `FushiNovelSearchPanel`（大小写不敏感子串检索，上限 60 条 + 清空 + 段落跳转）
  - `FushiNovelMorePanel`（作者/系列元数据、窗口翻译开关、自动滚动开关、打开窗口翻译/添加书签/复制全文/作者页、本地书签列表与删除、最多 16 个标签 Chip）
  - `FushiNovelTranslateCard`（悬浮窗口翻译卡片、复制原文、关闭）
  - `FushiEmbeddedNovelReaderSettingsPanel`（`Fushi 直连`、主题预设 Chip、字号/行距/左右页距/朗读语速 Slider、自动恢复进度 Switch）

## 约束核对

- 未改动 `vendor/`、`App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl`。
- 已跳过 `venire_swimlane` 与 `venire_telegram_ui`。
- 静态 grep 检查：0 处 `numberOfLines`、`accessibilityRole`、`errorContainer`、`\boutline\b` 或箭头函数 `style`/`accessibilityLabel`/`accessibilityState`；所有 `role="button"` 均含中文 `accessibilityLabel`。
- 复用 `nsh-m3`（`Button`/`Card`/`Chip`/`Divider`/`IconButton`/`Slider`/`Switch`/`TextField`/`Tooltip`）、`useVenireExpressiveTheme`、`VenireGlyph` 与 `venire_contracts.ts` 的 `OpenNovelRequest`。

## 实测命令与退出码

- `/Users/glow/.local/zeron-cli/zeron status` → `exit_code: 0`（`Engine: running (pid 695)`, `IPC: not listening on 127.0.0.1:27654`）
- `wc -l nsh/workbench/src/flutter_parity/module_fushi/fushi_reader_preferences.ts nsh/workbench/src/flutter_parity/module_fushi/fushi_panels.tsx && grep -nE 'numberOfLines|accessibilityRole|errorContainer|\boutline\b|(style|accessibilityLabel|accessibilityState)=\{\(\) =>' ...` → `exit_code: 0`（168 / 460 行，0 处命中）
- `tsc` 探测：`TSC_NOT_FOUND`（`nsh/workbench/node_modules/.bin/tsc` 与 PATH 均无 `tsc`）
- `/opt/homebrew/bin/bun build --external='*' --target=browser nsh/workbench/src/flutter_parity/module_fushi/fushi_panels.tsx --outdir=/tmp/fushi_panels_check` → `BUN_EXIT=0`（43ms，`fushi_panels.js 30.50 KB`）
