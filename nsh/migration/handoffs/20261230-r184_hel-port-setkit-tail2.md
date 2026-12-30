# 20261230-r184_hel-port-setkit-tail2

- **任务**: 【V29-R184-HEL-PORT-SETKIT-TAIL2】Flutter→NSH 1:1 `venire_settings_kit` 收官B（LivePreview 全家桶）
- **状态**: 已完成（未改 `vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl`）

## 精读真源
- `flutter/packages/venire_settings_kit/lib/src/venire_settings_live_preview_models.dart`
- `flutter/packages/venire_settings_kit/lib/src/venire_settings_live_preview.dart`
- `flutter/packages/venire_settings_kit/lib/src/venire_settings_live_preview_painters.dart`
- `flutter/packages/venire_settings_kit/lib/src/venire_settings_preview_layers.dart`

## 产物与拆分（均 <= 580 行，无空壳/no-op）
- `nsh/packages/venire-ui/src/components/settings/settings_kit_preview_parity_models.ts`（306 行）
  - 导出：`VenireLivePreviewLayoutTier`, `VenireLivePreviewDisplayMode`, `VenireLivePreviewOverflow`, `VenireLivePreviewPlacement`, `VenireLivePreviewInteraction`, `VenireLivePreviewStrings`, `VenireLivePreviewItem`, `VenireLivePreviewStageOnlyScope`, `VenirePreviewLayerRegistry`, `VenirePreviewLayerScope`（并 `export *` painters 模块）
- `nsh/packages/venire-ui/src/components/settings/settings_kit_preview_parity_painters.ts`（363 行）
  - 导出：`venireExpressiveAccentPalette`, `venireContrastOn`, `withColorAlpha`, `VenirePreviewLead`, `VenirePreviewLeadPainter`, `VenirePreviewPopoverLayout`, `VenirePreviewDashedBorderPainter`
- `nsh/packages/venire-ui/src/components/settings/settings_kit_preview_parity.tsx`（486 行）
  - 导出：`VenirePreviewTogglePipBadge`, `VenirePreviewCyclePipBadge`, `VenirePreviewLayerCaptureStage`, `VenirePreviewLayerTarget`, `VenirePreviewTarget`, `VenireSettingsLivePreview`（并 `export *` models 模块）

## 硬规与验证
- 行数：`306 / 363 / 486`（全部 <= 580）
- 禁用项 grep：`CLEAN`（无 `numberOfLines` / `accessibilityRole` / `errorContainer` / `outline` / 箭头函数 `style`·`accessibilityLabel`·`accessibilityState`）
- `role="button"`：共 9 处，全部具备中文 `accessibilityLabel`
- 主题修正：Energy 边框令牌对齐 `VENIRE_ENERGY_SURFACES` 的 `outlineHairline`
- 命令与退出码：
  - `/Users/glow/.local/zeron-cli/zeron status` → `exit_code=0`（Engine running, IPC not listening on 127.0.0.1:27654）
  - `wc -l` + `grep -nE` 硬规检查 → `exit_code=0`（CLEAN）
  - `cd nsh/workbench && npx --no-install tsc --noEmit -p tsconfig.json`（过滤 `settings_kit_preview_parity`）→ `exit_code=0`（`TSC_FILTER_NO_MATCH`）
