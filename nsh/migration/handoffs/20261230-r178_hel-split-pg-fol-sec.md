# V29-R178-HEL-SPLIT-PG-FOL-SEC 回执

- **任务**: 将 `nsh/workbench/pages/ptilo_following_page_sections.tsx`（原 714 行）拆分为两个内聚模块，主文件压至 `<430` 行并完整再导出全部既有导出。
- **结果**:
  - `nsh/workbench/pages/ptilo_following_page_sections.tsx` → 保留 `FollowingToolbarRow`，并完整再导出 `FollowingRecommendedStrip`、`FollowingArtistRail`、`FollowingFilterSheetContent`（约 277 行）。
  - `nsh/workbench/pages/ptilo_following_page_sections_parts.tsx` → 新增子模块，承接 `DESKTOP_CONTROL_HEIGHT`、`COMPACT_CONTROL_HEIGHT`、`FollowingTonalPill`、`FollowingRecommendedStrip`、`FollowingArtistRail`、`FollowingFilterSheetContent`（约 466 行）。
- **约束核查**:
  - 零调用方破坏：原文件 4 个导出（`FollowingToolbarRow`、`FollowingRecommendedStrip`、`FollowingArtistRail`、`FollowingFilterSheetContent`）均完整保留/再导出。
  - 类型硬规核查：未新增箭头函数形式的 `style`/`accessibilityLabel`/`accessibilityState`，未使用 `numberOfLines`/`accessibilityRole` 或未定义 token。
  - 未触碰 `vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88` 及 `done_queue.jsonl`。
- **验证**: 按指令未执行编译/测试/提交，待宿主机 AGY 兜底验证。
