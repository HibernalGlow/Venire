# V28-IMPL-NSH13-14-GLYPH-IMPL-R39 Handoff

- **日期 / 时间**：2026-12-28 17:30（Asia/Shanghai / 1730）
- **小组**：`group-page-discover` → `coordinator`
- **任务**：`V28-IMPL-NSH13-14-GLYPH-IMPL-R39`（依据 R38 验证通过的 11 键 `AppGlyphs` 映射，在 `PtiloRecommendPage.tsx` 与 `PtiloDiscoverPage.tsx` 中用语义更准确的已验证图标替代近似兜底图标，保持 0 TS 报错与零硬编码绿色）
- **写边界合规**：未修改 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`；未执行 `git commit`。

## 1. 审计与实作结果

- **`nsh/workbench/pages/PtiloDiscoverPage.tsx`**：无近似兜底别名（18 个 `nsh-m3/icons/rounded` 导入均为 `nsh-m3@0.3.3` 已验证导出），**未改动**。
- **`nsh/workbench/pages/PtiloRecommendPage.tsx`**：将错误横幅（`recommend-error-banner`）中近似兜底的 `AUTO_AWESOME as WARNING` 替换为语义准确的 `VenireGlyph` + `AppGlyphs.warning`：
  1. 从 `nsh-m3/icons/rounded` 导入中移除 `AUTO_AWESOME as WARNING,`。
  2. 新增导入：`import { AppGlyphs, VenireGlyph } from "../../packages/venire-ui/src/components/icons/VenireGlyph";`。
  3. 从 `M3_ICONS` 中移除 `warning: WARNING,`。
  4. 将 `<Icon source={M3_ICONS.warning} size={18} color="error" />` 替换为 `<VenireGlyph name={AppGlyphs.warning} size={18} color={() => themeState().colors.error} />`。
  5. 确认零 `<svg`、零 `numberOfLines`、零硬编码绿色。

## 2. 静态校验结果

- 通过临时重导出文件 `_r39_check_tmp.tsx` 在 `nsh/migration/screenshots/group_page_discover/` 执行 `nsh check --offline`（校验完成后已立即删除临时文件 `TMP_CLEANED: OK`）：
  - `GLOBAL_NSH_CHECK_EXIT=0`
  - `GLOBAL_TS_ERROR_COUNT=0`
- 说明：当前环境 Zeron IPC 未监听，未运行 headless `nsh test` 与实机截图验收。

## 3. 遗留低敏感近似别名备注（供后续按需跟进）

`PtiloRecommendPage.tsx` 中仍保留以下非关键近似别名（本轮未触碰）：
- `APPS as GRID_VIEW`
- `BOOKMARK as LABEL`
- `LAYERS as FORMAT_LIST_BULLETED`
- `MORE_VERT as MORE_HORIZ`
- `SCHEDULE as HISTORY`
- `TUNE as FILTER_LIST`
