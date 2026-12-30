# V29-R178-HEL-SPLIT-SET-BENTO-HM 回执

- **日期**: 2026-12-30
- **任务**: 将 `nsh/packages/venire-ui/src/components/settings/ptilo_settings_bento_home.tsx`（约 597 行）拆分为主文件 + 同目录 `ptilo_settings_bento_home_parts.tsx`
- **结果**:
  - 新增 `ptilo_settings_bento_home_parts.tsx`（约 345 行）：迁出 `MiniPillProps` / `Tree__MiniPill_build`、`BadgeIconProps` / `Tree__BadgeIcon_build`、`CompactTrioTileProps` / `Tree__CompactTrioTile_build`，并抽出 Row 7 / Row 8.5 / Row 9 的通用子卡片 `BentoStatusTile`、`BentoBannerTile`、`BentoRowTile` 及其 Props 类型。
  - 瘦身 `ptilo_settings_bento_home.tsx`（约 295 行，`<400` 行、`<=460` 行）：完整再导出原有 `Tree__BadgeIcon_build`、`Tree__CompactTrioTile_build`、`Tree__MiniPill_build` 及其对应 Props 类型，保留 `PtiloSettingsBentoHomeProps`、`Tree_PtiloSettingsBentoHome_build` 零变更对外契约。
- **合规检查**:
  - 零调用 `run_command` / `grep_search` / `list_dir`；仅使用 `view_file` / `write_to_file`。
  - 未新增箭头函数形式的 `style` / `accessibilityLabel` / `accessibilityState`，未新增 `numberOfLines` / `accessibilityRole` / 未定义 token（原有 `numberOfLines={1}` 与 `errorContainer`/`onErrorContainer` 按原样保留以维持等价行为）。
  - 未改动 `vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88` 或 `done_queue.jsonl`。
- **待宿主机 AGY 兜底**: 类型检查、构建、单测与提交。
