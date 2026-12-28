# V28-IMPL-NSH13-14-GLYPH2-R40 Handoff

- **日期 / 时间**：2026-12-28 17:35（1735）
- **小组**：`group-page-discover` → `coordinator`
- **任务**：`V28-IMPL-NSH13-14-GLYPH2-R40`（按 R39 备注核查并升级 `PtiloRecommendPage.tsx` 其余 6 个非关键近似图标别名：`GRID_VIEW` / `LABEL` / `FORMAT_LIST_BULLETED` / `MORE_HORIZ` / `HISTORY` / `FILTER_LIST`，确保 0 TS 报错与零硬编码绿色）
- **写边界合规**：仅修改 `nsh/workbench/pages/PtiloRecommendPage.tsx` 并新增本 handoff；未修改 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`；未执行 `git commit`。

## 1. 核查与实作映射（6/6）

在 `nsh/packages/venire-ui/src/components/icons/app_glyphs.ts`（共 292 个静态键）中逐一核对语义后完成处理：

| 原近似别名（`nsh-m3/icons/rounded`） | 处理方式 | 新引用 / 语义依据 |
| --- | --- | --- |
| `APPS as GRID_VIEW`（`M3_ICONS.grid`） | 升级为 `VenireGlyph` | `AppGlyphs.gridView`（布局切换按钮，单列信息流态） |
| `LAYERS as FORMAT_LIST_BULLETED`（`M3_ICONS.list`） | 升级为 `VenireGlyph` | `AppGlyphs.layoutList`（布局切换按钮，多列瀑布流态） |
| `TUNE as FILTER_LIST`（`M3_ICONS.filter`） | 升级为 `VenireGlyph` | `AppGlyphs.filter`（`筛选推荐流` 按钮） |
| `MORE_VERT as MORE_HORIZ`（`M3_ICONS.more`） | 升级为 `VenireGlyph` | `AppGlyphs.more`（`更多操作` 按钮） |
| `SCHEDULE as HISTORY`（`M3_ICONS.history`） | 升级为 `VenireGlyph` | `AppGlyphs.history`（`推荐历史` 按钮） |
| `BOOKMARK as LABEL`（`M3_ICONS.tag`） | 去除误导性别名，保留真实导出 `BOOKMARK` | `app_glyphs.ts` 中无 `tag`/`label`/`hashtag` 键（仅 `pin`/`star`/`book`/`openBook`/`bookmark`/`bookmarkAdd`/`bookmarkRemove`/`badgeNew`），保留 `tag: BOOKMARK` 作为 `热门标签` Tab 与空态图标 |

至此，`PtiloRecommendPage.tsx` 的 `nsh-m3/icons/rounded` 导入已收敛为 5 个无别名真实导出：`AUTO_AWESOME`、`BOOKMARK`、`FAVORITE`、`REFRESH`、`SEARCH`。所有 `VenireGlyph` 颜色均使用动态回调 `color={() => ...}` 读取当前 `palette()` token。

## 2. 静态校验结果

- `nsh check --offline`（经 `nsh/migration/screenshots/group_page_discover/_r40_check_tmp.tsx` 重导出 `PtiloRecommendPage` 与 `PtiloDiscoverPage`，校验后已删除 `TMP_CLEANED: OK`）：
  - `GLOBAL_NSH_CHECK_EXIT=0`
  - `GLOBAL_TS_ERROR_COUNT=0`
- 静态红线检查（`PtiloRecommendPage.tsx`）：
  - `HAS_NUMBER_OF_LINES: False`
  - `HAS_INLINE_SVG: False`
  - `GREEN_UI_HITS: []`（仅保留既有心形珊瑚色 `#FF8A80`/`#D9534F` 与 `TAG_SEED_COLORS` 种子色 `#6A9C51`/`#4D829E`/`#B8606E`/`#A78A47`）
- 说明：本轮未运行 headless `nsh test` 与实机截图验收。
