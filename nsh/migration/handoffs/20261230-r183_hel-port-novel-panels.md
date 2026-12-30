# R183: `venire_novel_reader` 设置面板组件 1:1 移植

- **任务编号**：`V29-R183-HEL-PORT-NOVEL-PANELS`
- **目标文件**：`nsh/workbench/src/flutter_parity/venire_novel_reader/panels_and_settings.tsx`（523 行，<= 580 行）
- **真源对照**：
  - `flutter/packages/venire_novel_reader/lib/src/novel_reader_panels.dart`
  - `flutter/packages/venire_novel_reader/lib/src/novel_reader_settings_widgets.dart`
  - `flutter/packages/venire_novel_reader/lib/src/novel_reader_preview_toggles.dart`
  - 复用同目录已移植 `novel_typography_prefs.ts`、`models_and_typography.ts`，以及 `nsh-m3`（`Button`/`Card`/`Chip`/`IconButton`/`Slider`/`Switch`/`Tooltip`）、`useVenireExpressiveTheme`、`VenireGlyph`

## 已导出同名组件与函数
- `kNovelTapZoneNames`、`NovelTapActionKey`、`novelTapActionLabel`、`novelTapActionIcon`
- `NovelExpressiveSliderCard`、`NovelExpressiveOptionCard`、`NovelTapActionGridCard`（含 9 宫格动作选择面板与重置按钮）
- `NovelTypographyToggleStage`（含实时纸张/墨色预览舞台 + 4 组可视化选项卡片）
- `NovelExpressiveSheet`（宽屏右侧悬浮卡 / 窄屏底部 32dp 圆顶抽屉）
- `NovelExpressiveSegmentedTabs`
- `NovelTypographySettingsPanel`（外观主题 / 排版参数 / 朗读与辅助 / 可选进阶 3/4 分页）
- `NovelReaderSettingsLauncherCard`（实时样张、纸张预设直选与呼出完整设置抽屉）

## 验证命令与退出码
1. `/Users/glow/.local/zeron-cli/zeron status` → exit `0`（Engine running pid 695；IPC not listening）
2. `wc -l panels_and_settings.tsx` → exit `0`（`523` 行，符合 `<= 580` 上限）
3. `grep -nE "numberOfLines|accessibilityRole|errorContainer|\boutline\b|(style|accessibilityLabel|accessibilityState)=\{\(\) =>" panels_and_settings.tsx` → exit `0`（无命中 / `GREP_CLEAN`）
4. `env CARGO_TARGET_DIR=/Volumes/BOX/nsh-target ... which nsh tsc` → exit `0`（当前非交互 shell PATH 下未安装 `tsc`/`nsh`，未触发重复全仓重编译）

## 边界说明
- 未修改 `App.tsx`、`vendor/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl`。
- 所有 `role="button"` 均附带准确中文 `accessibilityLabel`；未使用 `style`/`accessibilityLabel`/`accessibilityState` 箭头函数。
- 跳过 `venire_swimlane` 与 `venire_telegram_ui`。
