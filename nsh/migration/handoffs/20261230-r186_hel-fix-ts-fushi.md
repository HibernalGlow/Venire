# V29-R186-HEL-FIX-TS-FUSHI 回执

- **任务目标**：清零 `/tmp/nsh_check_r185.json` 中 3 个目标文件的全部 20 处 TS 错误，保留 1:1 Flutter 同名导出与真实功能，不触碰 `vendor/`、`venire_swimlane`、`venire_telegram_ui`、`done_queue.jsonl`。

## 修改明细

1. **`nsh/workbench/src/flutter_parity/module_fushi/fushi_panels.tsx`**（17 处清零，共 460 行，≤580）
   - 移除 `from "nsh"` 不存在的 `Pressable` 导入；4 处 `<Pressable>` 替换为 `<View>`（保留 `role="button"`、`accessibilityLabel`、`onPress`）。
   - 10 处 `<VenireGlyph>` 的 `color={c.*}` 改为 `color={() => c.*}`。
   - `FushiReaderExpressiveSheetProps.children` 由 `JSX.Element | readonly JSX.Element[] | null` 收敛为 `JSX.Element`，对齐 `<View>`/`<Card>` children 类型。
   - `SliderSettingRow` 中 `Slider` 的 `onValueChange` 改为 `onChange={(e) => { const next = Array.isArray(e.value) ? e.value[0] : e.value; ... }}`（对齐 `nsh-m3.d.ts` 的 `SliderValue`）。
   - 移除列表项中非法的 `key` prop（`View`、`Chip` 共 6 处，含原 `<Pressable key=...>` 转换后的 2 处）。

2. **`nsh/workbench/pages/PtiloFollowingPage.tsx`**（1 处清零，共 386 行，≤580）
   - L117：`executeFollowingFeedFetch` 调用前将 `props.fallbackCovers ?? []` 过滤为 `readonly string[]`（`typeof cover === "string"`）。

3. **`nsh/workbench/src/flutter_parity/venire_browser/browser_host_and_page.tsx`**（2 处清零，共 564 行，≤580）
   - 移除 L463 `<Card key={item.id} ...>` 与 L479 `<Chip key={m} ...>` 上的非法 `key` prop。

## 验证状态

- 静态核对通过：3 个文件内已无 `Pressable`、`onValueChange`、非法 `<Card>/<Chip>/<View> key=`；全部 10 处 `VenireGlyph` 均传入 `() => string`；所有既有 `export` 完整保留；均 ≤580 行。
- 运行 `nsh check --offline --format json` 时，沙箱无法访问 `/Users/glow/.cargo/bin/cargo` 与 `/Volumes/BOX/nsh-target`（`run cargo metadata: No such file or directory` / `Operation not permitted`），需在宿主机终端或未受限 runner 上复跑最终全量 `nsh check` 确认 0 错误。
