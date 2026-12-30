# R181 HEL-PORT-BENTO-SURF — BentoDetail 表面与收藏提示 1:1 复刻回执

- **目标文件**：`nsh/packages/venire-ui/src/components/detail/bento_detail_surfaces_parity.tsx`
- **真源依据**：
  - `flutter/packages/venire_bento_detail/lib/src/bento_surfaces.dart`
  - `flutter/packages/venire_bento_detail/lib/src/bookmark_artist_cue.dart`
  - `flutter/packages/venire_bento_detail/lib/src/bookmark_artist_cue_widget.dart`
  - `flutter/packages/venire_bento_detail/lib/src/venire_bento_detail_surface.dart`
- **复用基线**：直接复用同目录 `detail_tokens.ts`（`VenireDetailScheme`、`VENIRE_DETAIL_SCHEME_CALM_DARK`、`resolveDetailBentoStyle`、`detailHexAlpha`、`detailHeartBounceScale`、`DetailBentoVariant`）。

## 已复刻同名导出符号

1. `BentoTileSurface`（`selected` 描边/底色、按压圆角 `28 -> 16` + `0.965` 缩放）
2. `DetailBentoSurface`（复用 `resolveDetailBentoStyle` 七种非对称 Expressive 形态）
3. `DetailBentoSectionHeader`（色条/徽标 + 截断标题 + 计数徽章 + 右侧操作槽位）
4. `DetailMiniPill`（高亮/默认微缩胶囊，带可选前后图标与 `role="button"`）
5. `BookmarkArtistCuePlacement`（`startAttached` / `aboveCenter` 常量对象与同名类型）
6. `ActiveBookmarkArtistCue`（`sourceKey` / `workId` / `artistName` / `token` 数据结构）
7. `BookmarkArtistCueStore`（全局单一活跃协调器：`activeCue` / `show` / `dismiss` / `isActive` / `addListener` / `removeListener` / `dispose`）
8. `BookmarkArtistAnchor`（收藏切换触发画师快跳胶囊、心形弹性缩放、`2px` 进度条、`reactionHoldActive` 抑制重叠）
9. `VenireBentoDetailMode`（`inline` / `panel` 常量对象与同名类型）
10. `VenireBentoDetailModuleCard`（封装 `DetailBentoSurface` + `DetailBentoSectionHeader` + 折叠胶囊）
11. `VenireBentoDetailSurface`（统一头栏、`heroModule`、按 `splitBreakpoint` 双栏/单栏切换、`fullWidthModules`、底部收起栏）

## 附带同名辅助导出

- `DetailBentoVariant`（类型重导出）
- `kBookmarkArtistCueDuration`（`3200`） / `kBookmarkArtistCueHoverGrace`（`800`）
- `shouldTriggerBookmarkArtistCue` / `resolveBookmarkArtistPlacement`
- `VenireDetailCollapsePill`

## 约束自检

- 未调用 `run_command` / `grep_search` / `list_dir`
- 未使用箭头函数传递 `style` / `accessibilityLabel` / `accessibilityState`
- 未使用 `numberOfLines` / `accessibilityRole` / `errorContainer` / `outline`
- 所有 `role="button"` 均含准确中文 `accessibilityLabel`
- 未修改 `vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88`、`done_queue.jsonl`
- 文件行数 <= 600 行，待宿主机 AGY 执行编译/测试/提交
