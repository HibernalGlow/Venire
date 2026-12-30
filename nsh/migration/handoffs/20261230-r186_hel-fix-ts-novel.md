# V29-R186-HEL-FIX-TS-NOVEL 回执

- 状态：`DONE`
- 范围：`nsh/workbench/src/flutter_parity/venire_novel_reader/`（保留全部既有 `export`，未触碰共享热点、`vendor/`、`venire_swimlane`、`venire_telegram_ui`、`done_queue.jsonl`）

## 修复明细（24 -> 0 TS 错误）

1. `controller_and_view.tsx`（545 行，10 -> 0）
   - 移除不存在的 `Pressable` 导入，将 4 处 `<Pressable>` 改为 `<View>`（保留 `onLongPress`、`role="button"` 与 `accessibilityLabel`）
   - 移除 `<Image>` 上非法的 `resizeMode="cover"`
   - `<Slider>` `onValueChange` 改为 `onChange={(e) => ...}` 并解包 `SliderValue`（`typeof e.value === "number" ? e.value : e.value[0]`）
   - 5 处 `<VenireGlyph>` `color={...}` 改为 `color={() => ...}`，`name="volumeUp"` 改为 `name="volume"`
   - 移除列表内 `<View>` 上非法的 `key` prop
2. `panels_and_settings.tsx`（523 行，10 -> 0）
   - 2 处 `<Slider>` `onChange` 解包 `SliderValue`（`typeof e.value === "number" ? e.value : e.value[0]`）
   - 移除 8 处 `<View>` / `<Chip>` 上非法的 `key` prop
3. `chrome_and_overlays.tsx`（556 行，4 -> 0）
   - 移除 4 处 `<View>` / `<Chip>` 上非法的 `key` prop

## 验证

- 命令：`CARGO_TARGET_DIR=/Volumes/BOX/nsh-target CARGO_INCREMENTAL=0 CARGO_BUILD_JOBS=1 COPYFILE_DISABLE=1 ../../build/nsh/nsh-latest/bin/nsh check --offline --format json > /tmp/nsh_check_r186_novel.json`
- 结果：`NOVEL_READER_ERRORS=0`（全工作台总报错从 `/tmp/nsh_check_r185.json` 的 186 降至 `1`）
- 行数核对：三文件均 `<= 580` 行（545 / 523 / 556）
