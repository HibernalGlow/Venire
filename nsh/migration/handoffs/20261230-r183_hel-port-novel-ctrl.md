# V29-R183-HEL-PORT-NOVEL-CTRL 回执

- **任务**：Flutter → NSH 1:1 同名真实现 `venire_novel_reader` 控制器与视图
- **真源精读**：
  - `flutter/packages/venire_novel_reader/lib/src/novel_reader_controller.dart`
  - `flutter/packages/venire_novel_reader/lib/src/novel_reader_view.dart`
  - `flutter/packages/venire_novel_reader/lib/src/novel_reader_system_bars.dart`
  - `flutter/packages/venire_novel_reader/lib/src/novel_reader_progress_bar.dart`
- **参考**：`flutter/packages/venire_novel_reader/lib/src/novel_reader_models.dart`、`nsh/workbench/ext/venire-novel-nshm/src/lib.rs`
- **交付文件**：`nsh/workbench/src/flutter_parity/venire_novel_reader/controller_and_view.tsx`（**544 行**，≤ 580 行硬上限）

## 1:1 同名导出符号

- `NovelMeasurer`（type）、`NovelReaderNativeBackend`（interface）、`NovelReaderController`（class：`open`、`isDisposed`、`info`、`paginate`、`blockTexts`、`search`、`speechFrom`、`anchorAt`、`resolveAnchor`、`dispose`；支持注入 Rust/NSHM 桥，未注入时执行完整纯 TS 块解析/增量测量缓存分页/正则与字面量搜索/句级朗读切分/UTF-16 锚点定位）
- `NovelReaderSystemBars`、`NovelReaderSystemBarsProps`（静态 `_owner` 归属仲裁 + `computeHexLuminance < 0.179` 亮度判定）
- `NovelImageMarker`（class）、`NovelFloatingScrubberCapsule`、`NovelFloatingScrubberCapsuleProps`（粗轨 `Slider`、上下章胶囊、百分比胶囊、插图断点预览浮卡与跳转）
- `NovelReaderView`、`NovelReaderViewProps`（串联块解析、目录/书签/朗读状态、沉浸系统栏与 `NovelFloatingScrubberCapsule`、`sessionDelegate.onProgressChanged` 逻辑页上报）
- 配套公开模型与工具：`NovelBlockKind`、`NovelReadingMode`、`NovelPaperPreset`、`NovelPageTurnSpeed`、`NovelOutlineEntry`、`NovelMarkItem`、`NovelSearchHit`、`NovelTtsSentence`、`NovelContentBlock`、`NovelReaderTypographyPreferences`、`parseNovelContentBlocks`、`stripPixivInlineMarkup`

## 硬规与约束核对

- 单文件行数：544 ≤ 580 行 ✅
- 禁项扫描（`numberOfLines` / `accessibilityRole` / `errorContainer` / `colors.outline`）：`CLEAN` ✅
- 箭头属性扫描（`(style|accessibilityLabel|accessibilityState)={()`）：`CLEAN` ✅
- 所有 `role="button"` 均带准确中文 `accessibilityLabel` ✅
- 未修改 `vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl`、`venire_swimlane`、`venire_telegram_ui` ✅

## 执行命令与退出码

- `/Users/glow/.local/zeron-cli/zeron status` → `exit 0`（Engine running pid 695，IPC not listening on `127.0.0.1:27654`）
- `wc -l` + 禁项/箭头属性 `grep` 静态校验 → `exit 0`（544 行，`CLEAN`）
- `ls -la /Users/glow/.nsh/bin` → `exit 0`（stderr: `Operation not permitted`，沙箱权限限制）
- `tsc --noEmit` / `node --version` → 沙箱默认 PATH 无 `tsc` 与 `node`（`/bin/sh: node: command not found`），未执行全仓重编译
