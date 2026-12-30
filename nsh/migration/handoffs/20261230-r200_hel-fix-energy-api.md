# V29-R200-HEL-FIX-ENERGY-API 回执

- **状态**: 已完成
- **时间**: 2026-12-30
- **任务**: 修复 `energy_widgets_a_parity.tsx` 与 `energy_widgets_b_parity.tsx` 中的非法 NSH JSX API，保留全部导出，控制在 `<=600` 行/文件。

## 修改文件

1. `nsh/packages/venire-ui/src/components/energy/energy_widgets_a_parity.tsx`（578 行）
   - `from "nsh"` 导入：`onCleanup`、`onMount`、`Pressable` → `cleanup`、`effect`（移除 `Pressable`）。
   - `VenireEnergyBiolumIcon`：`<Pressable role="button" ...>` → `<View role="button" ...>`，保留 `string` `accessibilityLabel`（`props.accessibilityLabel ?? \`打开 ${props.label}\``）、`accessibilityState` 与 `onPress`；移除 `nsh/index.d.ts` 中未声明的 `onPressIn`/`onPressOut`/`onHoverIn`/`onHoverOut`。
   - `VenireEnergyCanvasStage`：`onMount(syncLoop); onCleanup(stopLoop);` → `effect(() => { syncLoop(); cleanup(stopLoop); });`。
   - 全部原有导出保持不变。

2. `nsh/packages/venire-ui/src/components/energy/energy_widgets_b_parity.tsx`（476 行）
   - `from "nsh"` 导入：`Pressable`、`ScrollView` → `Scroll`（移除 `Pressable`）。
   - `VenireThemeStyleSwitcherCardImpl`：设计风格切换按钮 `<Pressable role="button" ...>` → `<View role="button" ...>`，保留 `string` `accessibilityLabel`（`\`切换设计风格：${opt.label}\``）。
   - `VenireEnergyPlaygroundView`：`<ScrollView>`/`</ScrollView>` → `<Scroll>`/`</Scroll>`；场景切换按钮 `<Pressable role="button" ...>` → `<View role="button" ...>`，保留 `string` `accessibilityLabel`（`\`选择场景：${label} ${desc}\``）。
   - 全部原有导出保持不变。

## 验证

- `wc -l`：`energy_widgets_a_parity.tsx` = 578 行，`energy_widgets_b_parity.tsx` = 476 行（均 `<=600`）。
- 正则 grep 检查：`Pressable|ScrollView|onCleanup|onMount|numberOfLines|accessibilityRole|errorContainer|\bEach\b|\bIf\b|\bfit=` 零命中。
- 未运行 `cargo`，未触碰 `nsh/workbench/target`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl` 或任何禁区文件。
