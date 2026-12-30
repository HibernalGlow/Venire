# R177-HEL: Split `PtiloMeContentWidgets.tsx`

- **Task**: `V29-R177-HEL-SPLIT-ME-CNT`
- **Date**: 2026-12-29
- **Scope**: 瘦身拆分 `nsh/packages/venire-ui/src/components/me/PtiloMeContentWidgets.tsx`

## Changes
1. **新建** `nsh/packages/venire-ui/src/components/me/PtiloMeContentWidgetsParts.tsx`
   - 迁出 4 个独立子卡片组件：`MeDownloadsWidget`、`MeQuickReviewWidget`、`MeStatisticsWidget`、`MeFollowingArtistsWidget`
   - 迁出共享类型：`MeQuickReviewLayout`、`MeWidgetBaseProps`（避免主文件与子文件之间产生循环依赖）
2. **更新** `nsh/packages/venire-ui/src/components/me/PtiloMeContentWidgets.tsx`
   - 保留 `MeLibraryPreviewItem`、私有辅助函数与主组件 `MeLibraryWidget`
   - 完整再导出 `MeDownloadsWidget`、`MeQuickReviewWidget`、`MeStatisticsWidget`、`MeFollowingArtistsWidget`、`type MeQuickReviewLayout`、`type MeWidgetBaseProps`
   - 主文件由 ~702 行压至 ~295 行（远低于 450 行目标）；子文件 ~393 行

## Guardrails Check
- 既有 `export` 100% 保留，零调用方破坏
- 无 `style`/`accessibilityLabel`/`accessibilityState` 箭头函数，无 `numberOfLines`/`accessibilityRole`
- 未改动 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88`、`done_queue.jsonl`
- `MeDownloadsWidget` 原有逻辑原样迁出（未做非授权行为变更）

## Verification
- 零编译：按约束未执行 `run_command`/`grep_search`/`list_dir`，由宿主机 AGY 兜底执行类型检查、测试与提交。
