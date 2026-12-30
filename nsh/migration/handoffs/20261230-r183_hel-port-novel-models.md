# R183 HEL · venire_novel_reader 模型与排版 1:1 移植回执

- **任务ID**: `V29-R183-HEL-PORT-NOVEL-MODELS`
- **日期**: 2026-12-30
- **源真源** (`flutter/packages/venire_novel_reader/lib/src/`):
  - `novel_reader_models.dart`
  - `novel_typography.dart`
  - `novel_reader_advanced_settings.dart`
  - `night_reader_document.dart`
  - `night_reader_marks_bridge.dart`

## 产物（均 <= 580 行，无禁用属性，零热点文件改动）
- `nsh/workbench/src/flutter_parity/venire_novel_reader/models_and_typography.ts` (**352 行**): 实现 `novel_reader_models.dart` 全部同名符号，并完整重导出下面两模块的全部符号。
- `nsh/workbench/src/flutter_parity/venire_novel_reader/novel_typography_prefs.ts` (**458 行**): 实现 `NovelReadingMode`、`NovelPaperPreset`、`NovelTypography`、`NovelReaderTypographyPreferences`（含全量 getter/setter 夹取与 `queueMicrotask` 持久化合并）、`NovelAdvancedReaderSettings` 及辅助枚举 `AppFont`、`ReaderPageTurnSpeed`、`ReaderTapAction`、`ReaderInfoItem`、`ReaderOrientation`、`ReaderHighlightColor`。
- `nsh/workbench/src/flutter_parity/venire_novel_reader/night_reader_bridge.ts` (**368 行**): 实现 `NightReaderDocument`（懒构建 `_HostChapter` + UTF-16 `source <-> display` 双向 run 映射）与 `NightReaderMarksBridge`（种子回填、JSON diff 镜像同步与 `dispose`）。

## 验证命令与退出码
1. `/Users/glow/.local/zeron-cli/zeron status` -> exit **0**（`Engine: running (pid 695)`, `IPC: not listening on 127.0.0.1:27654`）
2. `wc -l nsh/workbench/src/flutter_parity/venire_novel_reader/*.ts` -> exit **0**（352 / 368 / 458 行）
3. `grep -En "numberOfLines|accessibilityRole|errorContainer|\boutline\b" .../*.ts` -> exit **0**（`CLEAN`）
4. `/opt/homebrew/bin/deno check .../models_and_typography.ts .../novel_typography_prefs.ts .../night_reader_bridge.ts` -> exit **0**
5. `/opt/homebrew/bin/bun -e "<smoke assertions>"` -> exit **0**（`ALL_NOVEL_PARITY_CHECKS_PASSED`）

## 边界核对
- 未修改 `vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`App.tsx`。
- 未写入 `done_queue.jsonl`。
- 未触碰 `venire_swimlane` / `venire_telegram_ui`。
