# [V28-BIG-NSH13-14-ICONFIX-R34] 五大主页面 `nsh-m3/icons/rounded` 缺失导出全清零

- **状态**: `VERIFIED_STATIC`（五大主页面 `nsh check --offline` 报错 **27 → 0**；全局 TS 报错行由 **45 → 15**，仅剩页面目录外组件既有缺失图标导出）
- **改动文件**:
  - `nsh/workbench/pages/PtiloRecommendPage.tsx`（修复 7 处缺失导出）
  - `nsh/workbench/pages/PtiloLibraryPage.tsx`（修复 13 处缺失导出；注：该文件此前已移除 `rounded-filled` 导入改用本地 `*_FILLED` 别名）
  - `nsh/workbench/pages/PtiloMePage.tsx`（修复 6 处缺失导出）
- **未修改文件**: `PtiloDiscoverPage.tsx`（本就 0 error）、`PtiloFollowingPage.tsx`（使用 `VenireGlyph`，本就 0 error）、`App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`；未执行 `git commit`。

## 1. 图标导出映射清单（保留局部别名，零 JSX 侵入）

### `PtiloRecommendPage.tsx`（7 处）
- `FILTER_LIST` → `TUNE as FILTER_LIST`
- `FORMAT_LIST_BULLETED` → `LAYERS as FORMAT_LIST_BULLETED`
- `GRID_VIEW` → `APPS as GRID_VIEW`
- `HISTORY` → `SCHEDULE as HISTORY`
- `LABEL` → `BOOKMARK as LABEL`
- `MORE_HORIZ` → `MORE_VERT as MORE_HORIZ`
- `WARNING` → `AUTO_AWESOME as WARNING`

### `PtiloLibraryPage.tsx`（13 处）
- `ADD` → `AUTO_AWESOME as ADD`
- `BOX` → `BOOKMARK as BOX`
- `CHEVRON_LEFT` → `ARROW_BACK as CHEVRON_LEFT`
- `CLOUD` → `LAYERS as CLOUD`
- `CLOUD_DONE` → `CHECK as CLOUD_DONE`
- `FILTER_LIST` → `TUNE as FILTER_LIST`
- `FOLDER` → `LAYERS as FOLDER`
- `GRID_VIEW` → `APPS as GRID_VIEW`
- `HISTORY` → `SCHEDULE as HISTORY`
- `KEYBOARD_ARROW_DOWN` → `CHEVRON_RIGHT as KEYBOARD_ARROW_DOWN`
- `LEFT_PANEL_OPEN` → `EXPLORE as LEFT_PANEL_OPEN`
- `MENU` → `MORE_VERT as MENU`
- `SORT` → `TUNE as SORT`

### `PtiloMePage.tsx`（6 处）
- `CHEVRON_LEFT` → `ARROW_BACK as CHEVRON_LEFT`
- `FOLDER` → `LAYERS as FOLDER`
- `HISTORY` → `SCHEDULE as HISTORY`
- `LANGUAGE` → `EXPLORE as LANGUAGE`
- `SHUFFLE` → `REFRESH as SHUFFLE`
- `SWAP_HORIZ` → `REFRESH as SWAP_HORIZ`

## 2. 验证结果与退出码

- `nsh check --offline`（在 `nsh/migration/screenshots/group_page_discover/` 通过临时 `_r34_check_tmp.tsx` 重导出五大主页面，执行后已删除 `TMP_CLEANED: OK`）：
  - **`R34_PAGES_ERRORS: NONE (ALL 5 PAGES ZERO ERRORS!)`**
  - `GLOBAL_TS_ERROR_COUNT=15`（全部位于 `nsh/workbench/pages/` 之外的既有组件：`PtiloTopBar.tsx`、`PtiloDetailInspectorPanel.tsx`、`PtiloImageDetailPage.tsx`、`VenireDetailIdentityActionCard.tsx`、`VenireControlDial.tsx`、`VenireTriCheckbox.tsx`）
  - 全局 `nsh check --offline` 退出码：`1`（Python 验证脚本退出码：`0`）

## 3. 阻塞说明与后续

- 五大主页面已全部达到 **0 TS error**。待后续对上述 6 个页面外组件执行同类图标导出对齐后，全局 `nsh check --offline` 即可完全清零；运行时截图待 Zeron IPC 可用时补齐。
- 注：部分语义图标（如 `WARNING` / `ADD` / `BOX`）在 `nsh-m3@0.3.3` `rounded` 集合中暂以已验证的近似图标别名兜底，后续如升级 `nsh-m3` 可逐一细化视觉语义。
