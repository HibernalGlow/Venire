# R183 HEL Port — `venire_novel_reader` 栏位与浮层 (1:1)

- **任务 ID**：`V29-R183-HEL-PORT-NOVEL-CHROME`
- **日期**：2026-12-30
- **源真源**（均已 `view_file` 精读）：
  - `flutter/packages/venire_novel_reader/lib/src/novel_reader_chrome.dart`
  - `flutter/packages/venire_novel_reader/lib/src/novel_reader_overlays.dart`
  - `flutter/packages/venire_novel_reader/lib/src/novel_reader_models.dart`（仅引用 `NovelOutlineEntry`、`NovelMarkItem`、`NovelSearchHit` 类型）
- **产物**：`nsh/workbench/src/flutter_parity/venire_novel_reader/chrome_and_overlays.tsx`（**556 行** <= 580）

## 已 1:1 真实实现并导出

- 组件（8 个全部同名导出，复用 `nsh-m3` + `useVenireExpressiveTheme` + `VenireGlyph`）：
  - `NovelFloatingHeaderPill`（`reserveTopTrailingSpace` / `canPop` / `onBack` / `onOpenSeriesToc` / `onOpenAuthor` / `onOpenInBubble`）
  - `NovelFloatingSideRail`（账号分组浮岛 + 核心阅读控制 + 56px 主 FAB）
  - `NovelCompactFloatingToolbar`（窄屏胶囊工具条 + 48px 主 FAB）
  - `NovelReaderAmbientBar`（沉浸态顶部/底部微弱信息条）
  - `NovelTocMarksSheet`（目录 / 书签 / 标注三栏响应切换、当前章节高亮、新增/跳转/删除）
  - `NovelSearchSheet`（异步正文搜索、正则/区分大小写切换、命中计数与跳转）
  - `NovelMorePanel`（简介/标签/作者、自动滚动/停止朗读/书签/翻译/章节、同步工作区、导出复制）
  - `NovelTtsFloatingPill`（`tertiaryContainer` 迷你播放器、句进度、上一句/暂停继续/下一句/语速/设置/关闭）
- 类型导出：`NovelOutlineEntry`、`NovelMarkItem`、`NovelSearchHit` 及全部 8 个 `*Props`。

## 硬规与未触碰项

- 禁令检查（`numberOfLines` / `accessibilityRole` / `errorContainer` / 箭头函数 `style`/`accessibilityLabel`/`accessibilityState`）：**CLEAN**。
- 所有 `role="button"` 均附带准确中文 `accessibilityLabel`；未触碰 `vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl`、`App.tsx`（保持 448 行）。
- 已跳过 `venire_swimlane` 与 `venire_telegram_ui`。

## 实际验证命令与退出码

- `/Users/glow/.local/zeron-cli/zeron status` → **exit 0**（Engine running pid 695，IPC not listening on 127.0.0.1:27654）
- `wc -l nsh/workbench/src/flutter_parity/venire_novel_reader/chrome_and_overlays.tsx` → **556 行**（exit 0）
- `wc -l nsh/workbench/App.tsx` → **448 行**（exit 0）
- 禁令 `grep -nE` 校验 → **CLEAN**（exit 0）
- 本地 `tsc` / `nsh` 探测 → **exit 0**，但当前沙盒未见 `tsc` / `/Users/glow/.nsh/bin/nsh` 可执行文件，未跑全仓重编译。
