# V29-R210-HEL-CLEAN-DOWNLOADS-VIEW

- 任务：`【V29-R210-HEL-CLEAN-DOWNLOADS-VIEW】` P0 API 清零 · downloads 主视图
- 日期：`2026-12-30`
- 状态：已完成（仅静态自检）

## 修改文件（4 个）

1. `nsh/packages/venire-ui/src/components/downloads/ptilo_downloads_view_parts.tsx`（572 行）
   - `from "nsh"` 仅保留 `Text, View`，移除 `Each`/`Pressable`/`Show`
   - `<Show>` / `<Each>` 替换为条件三元与 `.map(...)`（无 `key=`）；`<Pressable>` 替换为 `<View role="button">`
   - `accessibilityLabel` 保持为 `string`（无函数形式）；`errorContainer`/`onErrorContainer` 替换为 `error`/`onError`
2. `nsh/packages/venire-ui/src/components/downloads/ptilo_downloads_view.tsx`（496 行）
   - `from "nsh"` 仅保留 `signal, Text, View`，移除 `Each`/`Pressable`/`Show`
   - `<Show>` / `<Each>` 替换为条件三元与 `.map(...)`（无 `key=`）；`<Pressable>` 替换为 `<View role="button">`
   - `accessibilityLabel` 保持为 `string`；`errorContainer`/`onErrorContainer` 替换为 `error`/`onError`
3. `nsh/packages/venire-ui/src/components/downloads/ptilo_download_path_planner_card_parts.tsx`（375 行）
   - `from "nsh"` 仅保留 `Text, View`，移除 `Each`/`Input`/`Pressable`/`Show`
   - 2 处 `<Input>` 替换为 `nsh-m3` `<TextField value={val()} onChange={(e) => props.onChange?.(e.value)} />`
   - `<Show>` / `<Each>` 替换为条件三元与 `.map(...)`（无 `key=`，`idx()` 同步改为 `idx`）；`<Pressable>` 替换为 `<View role="button">`
   - `accessibilityLabel` 保持为 `string`
4. `nsh/packages/venire-ui/src/components/downloads/ptilo_download_path_planner_widgets.tsx`（390 行）
   - `from "nsh"` 仅保留 `Text, View`，移除 `Pressable`/`Show`
   - `<Show>` 替换为条件三元；`<Pressable>` 替换为 `<View role="button">`
   - `accessibilityLabel` 保持为 `string`

## 静态自检结果

- 禁用 API 扫描（`Each`/`If`/`Show`/`Pressable`/`ScrollView`/`Input`/`onCleanup`/`numberOfLines`/`accessibilityRole`/`errorContainer`/`onErrorContainer`/`outline`/`fit=`/`key=`/`accessibilityLabel={() =>`）：**0 命中（`ALL STATIC CHECKS PASSED`）**
- 文件行数：572 / 496 / 375 / 390（均 `<= 1000` 行）

## 边界遵守

- 仅修改指定 4 个文件并写入本回执，未触碰 `vendor/`、`venire_swimlane`、`venire_telegram_ui`、`appStartupCache.ts`、`appFallbackData.ts`、`appBackendController.ts`、`expressive_theme.tsx`、`PtiloMeContentWidgets.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl`
- 未运行 `cargo`，未触碰 `nsh/workbench/target`
