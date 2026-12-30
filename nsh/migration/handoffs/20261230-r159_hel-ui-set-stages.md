# V29-R159-HEL-UI-SET-STAGES 回执

- **任务**：审计并修复 `nsh/packages/venire-ui/src/components/settings/PtiloSettingsDynamicStages.tsx` 残留硬编码 hex 色值，确保动态舞台预览随主题实时切换，保持 props/export 不变。
- **日期**：2026-12-29
- **状态**：DONE（已审计确认无残留硬编码渲染 hex，无需破坏性改动）

## 审计结果（全文已读）

1. **`PtiloSettingsDynamicStages.tsx`**（全文 632 行）：
   - **渲染层残留硬编码 hex：0 处**。
   - `SettingsStageLeaderLines`、`PtiloSettingsThemeLiveStage`、`PtiloSettingsAiTranslateLiveStage`、`PtiloSettingsDiagnosticsLiveStage`、`PtiloSettingsStageFallbackCard` 均已统一使用 `useVenireExpressiveTheme()`（`themeState().colors` / `c()`）与 `withAlpha(...)`，以及 `nsh-m3` 语义 token 字符串（`surfaceContainer`、`primaryContainer`、`onPrimaryContainer`、`secondaryContainer`、`onSecondaryContainer`、`tertiaryContainer`、`onTertiaryContainer`）。
   - 全文仅有的 3 处 `#` 均为非渲染色值，已原样保留：
     - 种子色正则校验：`/^#[0-9A-F]{6}$/.test(clean)`（L195）
     - AMOLED 开关说明文案：`"深色模式下将画布背景压低至 #000000"`（L218）
     - 输入框占位文案：`placeholder="#RRGGBB 自定义种子色"`（L356）

2. **配套参考 `settings_tokens.ts`**（全文已读）：
   - 仅作为 `CALM_DARK` / `CALM_LIGHT` / `ENERGY_DARK` / `ENERGY_LIGHT` 语义色板 token 定义源存在，未作修改。

3. **契约与边界核查**：
   - 未修改任何 props / export 契约。
   - 未触碰 `vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`App.tsx`、`done_queue.jsonl`。

## 宿主机 AGY 兜底建议

- 当前文件无需代码改动即可满足「零硬编码 hex」要求；若需进一步确认动态主题切换时的响应性，可在宿主机直接运行 NSH 预览/类型检查并切换 深色/浅色/M3E/EnergyUI/AMOLED 验证 `theme-live-preview-stage` 实时刷新。
- 未执行 `run_command` / `grep_search` / `list_dir`（严格遵循工具铁律）。
