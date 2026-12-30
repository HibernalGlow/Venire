# V29-R175-HEL-SPLIT-MANGA-WS Handoff

- **Date**: 2026-12-30
- **Scope**: 拆分 `PtiloMangaSeriesWorkspaceAdapter.tsx`（原 842 行口径 / 全文读取后实拆）为两个内聚模块，主文件压至 `<560` 行目标内。
- **Status**: Done (no build/test/commit executed; delegated to host AGY)

## Changed Files
1. `nsh/packages/venire-ui/src/components/detail/PtiloMangaSeriesWorkspaceParts.tsx` (NEW)
   - 拆出 `PtiloMangaSegmentRadii`、`parseRemoteSeriesId`、`collectMangaSeriesWorks`、`resolveMangaSegmentRadii`
   - 拆出 `PtiloMangaSeriesConnectedActions`（横向连接操作条：移交 Rossi、批量下载、刷新目录）
   - 拆出 `PtiloMangaSeriesEpisodeRow`（单行剧集卡片，含序号徽章、封面预览、标题/页数收藏、阅读按钮）
2. `nsh/packages/venire-ui/src/components/detail/PtiloMangaSeriesWorkspaceAdapter.tsx` (UPDATED)
   - 导入上述子组件与辅助函数，主组件保留 Hero Bento 卡片、进度/错误条、目录标题及 `<Each>` 列表装配
   - 完整再导出全部既有导出：`type PtiloMangaSegmentRadii`、`parseRemoteSeriesId`、`collectMangaSeriesWorks`、`resolveMangaSegmentRadii` 及 `PtiloMangaSeriesWorkspaceHost`

## Constraint & Type Checklist
- 未调用 `run_command` / `grep_search` / `list_dir`
- 未将 `style` / `accessibilityLabel` / `accessibilityState` 写成箭头函数
- 未使用 `numberOfLines` / `accessibilityRole`
- 未改动 `vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88` Telegram 代码、`done_queue.jsonl`

## Host AGY Verification Needed
- Run NSH typecheck / build / unit tests for `@venire/ui`
- Check exact `wc -l` on both files and commit if clean
