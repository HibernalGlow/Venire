# V29-R201-HEL-WIRE-FOLLOWING 回执

- **状态**: COMPLETED（纯文件精修，未跑 `nsh test` / `cargo`）
- **日期**: 2026-12-30

## 改动文件
1. `nsh/workbench/pages/PtiloFollowingPage.tsx`（417 行 <= 600 行，导出完整保留）
   - 新增 `handleSelectMediaLens`：切换媒体镜头（全部/插画/小说）时，若当前 `selectedArtistId` 在新镜头活跃画师列表中不存在则自动清空，避免隐藏筛选残留导致空态无法解释。
   - 补齐 `hasActiveFilters` 与 `resetAllFilters`：`mediaLens !== "all"` 与 `sortOrder !== "newest"` 均纳入判定与一键重置，确保空态下可正常出现「重置筛选」。
   - 新增 `resolveQuickReviewHandler`：外部未传 `onOpenQuickReview` 时回退至打开首张筛选结果详情（若提供 `onOpenDetail`）；两者均缺省则传 `undefined`。
   - 仅当 `props.onLoadMore` 存在时渲染 `FollowingLoadMoreButton`，消除无回调时的死按钮。
2. `nsh/workbench/pages/ptilo_following_page_shared.tsx`（319 行）
   - `DATA_STATUS_META.error` 及其类型联合中的禁用色值 token `errorContainer` / `onErrorContainer` 替换为 `error` / `onError`。
3. `nsh/workbench/pages/ptilo_following_page_header.tsx`（283 行）
   - 仅当 `canQuickReview()` 为真时渲染 `following-quick-review-btn`，清理无响应死按钮并保留 `string` `accessibilityLabel`。
4. `nsh/workbench/pages/ptilo_following_page_sections_parts.tsx`（462 行）
   - 仅当 `props.onOpenRecommendedArtists` 存在时渲染推荐画师「N 位 →」按钮，消除死按钮。

## 静态自检
- 全量扫描 8 个 `*following*.tsx`：`#hex`、`errorContainer`、`onErrorContainer`、`numberOfLines`、`accessibilityRole`、`outline`、`fit=`、`Pressable`、`ScrollView`、`onCleanup`、`key=`、`<Each>`/`<If>` 命中 **0**。
- 未改动共享热点（`theme.json` / `venire-ui/src/index.ts` / `ledger/`）及任何禁用路径。
- 未执行 `cargo`、`nsh test` 或改动 `nsh/workbench/target`。
