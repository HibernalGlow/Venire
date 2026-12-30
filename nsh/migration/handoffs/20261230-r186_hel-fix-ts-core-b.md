# V29-R186-HEL-FIX-TS-CORE-B 回执

## 状态
- 已完成 7 个目标文件中 `/tmp/nsh_check_r185.json` 列出的全部 **35 处 TS 错误**修复，并保留全部既有 `export`。
- 静态核对：`TOTAL HITS: 0`（无 `ScrollView`/`Pressable`/`TextInput`/`onCleanup`/`onChangeText`/`onPressIn`/`onPressOut`/`onHoverIn`/`onHoverOut`/`DEFAULT_STRINGS_ZH`/`Canvas*` DOM 类型/`inset:`/3 层 `../`/`<View key=>`）。
- 验证说明：沙盒内 `nsh check --offline --format json` 因缺少 `cargo` 停在 `run cargo metadata: No such file or directory (os error 2)`（退出码 1），未执行完整 `tsc`；本地 `node_modules/.bin/tsc` 亦不存在。未触碰 `vendor/`、`venire_swimlane`、`venire_telegram_ui`、`done_queue.jsonl`。

## 修复明细
1. `src/flutter_parity/venire_gesture_commands/gesture_widget_types.ts`（224 行，原 4 错）
   - 将 DOM 类型 `CanvasGradient | CanvasPattern`、`CanvasLineCap`、`CanvasLineJoin` 替换为 `string | object` 及 `"butt" | "round" | "square"` / `"bevel" | "round" | "miter"`。
2. `src/flutter_parity/venire_gesture_commands/gesture_widgets.tsx`（621 行，原 7 错）
   - `TextInput` → `Input`，`onChangeText={(t) => ...}` → `onChange={(e) => ... e.value}`。
   - `DEFAULT_STRINGS_ZH` → `DEFAULT_GESTURE_STRINGS_ZH`。
   - 两处 `inset: 0` → `top: 0, right: 0, bottom: 0, left: 0`。
3. `src/flutter_parity/venire_shell_search_tail.tsx`（547 行，原 6 错）
   - `ScrollView` → `Scroll`，`TextInput` → `Input`（`onChange={(e) => state.setSearchText(e.value)}`）。
   - 移除 3 处 `<View key={...}>` 的非法 `key` prop。
4. `src/flutter_parity/venire_shell_ui/desktop_and_reader_hosts.tsx`（852 行，原 5 错）
   - `Pressable` → `View`，`ScrollView` → `Scroll`（并修复第 807–809 行残留的 `<Pressable>`）。
   - 移除 `<View key={...}>`，将 `props.children` 与 `props.renderWindowContent(...)` 断言为 `JSX.Element`。
5. `src/flutter_parity/venire_design_system/icons_menu_desktop.tsx`（319 行，原 3 错）
   - `onCleanup` → `cleanup`。
   - 两处 `../../../packages/venire-ui/...` → `../../../../packages/venire-ui/...`。
6. `src/flutter_parity/venire_design_system/icons_menu_desktop_part3.tsx`（265 行，原 5 错）
   - 两处 `../../../packages/venire-ui/...` → `../../../../packages/venire-ui/...`。
   - 移除 3 处 `<View key={...}>` 的非法 `key` prop。
7. `src/flutter_parity/venire_design_system/icons_menu_desktop_part4.tsx`（293 行，原 5 错）
   - 两处 `../../../packages/venire-ui/...` → `../../../../packages/venire-ui/...`。
   - `onPressIn`/`onPressOut`/`onHoverIn`/`onHoverOut` → `onPressDown`/`onPressUp`/`onMouseEnter`/`onMouseLeave`。
   - 移除 `<View key={...}>` 的非法 `key` prop。

## 行数与后续建议
- `gesture_widgets.tsx`（621 行）与 `desktop_and_reader_hosts.tsx`（852 行）维持原状（<1000，本次仅最小修复未做拆分）；其余 5 文件均 ≤580 行。
- 请在包含 `cargo` 的宿主终端复跑一次 `nsh check --offline --format json` 做最终全量 TS 收口确认。
