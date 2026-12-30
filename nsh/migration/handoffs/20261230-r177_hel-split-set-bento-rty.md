# R177-HEL-SPLIT-SET-BENTO-RTY Handoff

- **日期**: 2026-12-30
- **任务**: 【P1 瘦身·784行→<480行】拆分 `nsh/packages/venire-ui/src/components/settings/ptilo_settings_bento_visual_tiles.tsx`
- **状态**: 代码拆分完成（零编译/测试/构建/提交，交宿主机 AGY 兜底）

## 变更文件
1. 新增 `nsh/packages/venire-ui/src/components/settings/ptilo_settings_bento_visual_tiles_parts.tsx`
   - 迁出 `MiniArtworkCardProps`、`Tree__MiniArtworkCard_build`
   - 迁出 `PtiloNavigationBentoTileProps`、`Tree_PtiloNavigationBentoTile_build`
   - 迁出 `PtiloAppearanceBentoTileProps`、`Tree_PtiloAppearanceBentoTile_build`
   - 迁出 `PtiloQuickReviewBannerBentoTileProps`、`Tree_PtiloQuickReviewBannerBentoTile_build`
2. 更新 `nsh/packages/venire-ui/src/components/settings/ptilo_settings_bento_visual_tiles.tsx`
   - 保留 `PtiloCardsHeroBentoTileProps`/`Tree_PtiloCardsHeroBentoTile_build`、`PtiloThemeBentoTileProps`/`Tree_PtiloThemeBentoTile_build`、`PtiloReaderBentoTileProps`/`Tree_PtiloReaderBentoTile_build`
   - 移除不再直接使用的 `SettingsGlyph` import
   - 从 `./ptilo_settings_bento_visual_tiles_parts` 导入 `Tree__MiniArtworkCard_build`
   - 完整 re-export 全部迁出类型与组件，保持既有导出零变更

## 约束核对
- 未调用 `run_command` / `grep_search` / `list_dir`
- 未改动 `vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88`、`done_queue.jsonl`
- 未新增 `style`/`accessibilityLabel`/`accessibilityState` 箭头函数、`accessibilityRole` 或未定义 token（原文件既有 `numberOfLines={1}` 原样保留未改动）
