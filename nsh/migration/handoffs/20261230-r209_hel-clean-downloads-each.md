# R209/R210 HEL Clean Downloads Each/If/Pressable

- 任务：`【V29-R210-HEL-CLEAN-DOWNLOADS-EACH】` P0 API 清零（downloads）
- 日期：`2026-12-30`
- 状态：已完成（仅静态自检）

## 修改文件（4 个）

1. `nsh/packages/venire-ui/src/components/downloads/ptilo_download_history_widgets.tsx`（441 行）
   - 移除 `from "nsh"` 的 `Each`/`Input`/`Pressable`/`Show` 导入，改为仅 `Text, View`
   - `<Input>` 搜索栏替换为 `nsh-m3` `SearchBar`（`size="compact"`、`clearable`、`onChange`/`onClear`）
   - `<Pressable role="button">` 替换为 `<View role="button">`（清空历史保留 `onPress` 内 `total() > 0` 保护与 `accessibilityState.disabled`）
   - `<Show>` / `<Each>` 替换为条件三元与 `.map(...)`（无 `key=`）
2. `nsh/packages/venire-ui/src/components/downloads/ptilo_download_automation_section.tsx`（483 行）
   - 移除 `from "nsh"` 的 `Each`/`If` 导入，改为仅 `Text, View`
   - 全部 `<If>` 替换为条件三元；全部 `<Each>`（重试/触发时机/Emoji 列表）替换为 `.map(...)`（无 `key=`）
3. `nsh/packages/venire-ui/src/components/downloads/PtiloDownloadStorageAdapter.tsx`（468 行）
   - 将未导入的 `<If>` 替换为条件三元；`<Each>`（`roots` / `nomediaEntries`）替换为 `.map(...)`（去除项 getter 调用 `root()`/`entry()` -> `root`/`entry`，无 `key=`）
4. `nsh/packages/venire-ui/src/components/downloads/PtiloDownloadPathPlannerAdapterParts.tsx`（357 行）
   - 将未导入的 `<Each>`（`autoPrefixFolders` / `templateFolders` / `K_PTILO_PATH_PRESETS` / `K_PTILO_PATH_VARIABLES` / `K_PTILO_PATH_SEPARATORS`）替换为 `.map(...)`（去除项 getter 调用，无 `key=`）

## 静态自检结果

- 禁用 API 扫描（`Each`/`If`/`Show`/`Pressable`/`ScrollView`/`Input`/`onCleanup`/`numberOfLines`/`accessibilityRole`/`errorContainer`/`fit=`/`key=`/裸 `outline`）：**0 命中**（`ALL STATIC CHECKS PASSED`）
- 文件行数：均 `<= 1000` 行（357–483 行）

## 边界遵守

- 未触碰 `ptilo_downloads_view*`、`ptilo_download_path_planner_card_parts.tsx`、`ptilo_download_path_planner_widgets.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl` 等禁区文件
- 未运行 `cargo`，未触碰 `nsh/workbench/target`
