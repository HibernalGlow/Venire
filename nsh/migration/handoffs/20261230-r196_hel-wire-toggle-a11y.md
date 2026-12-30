# V29-R196-HEL-WIRE-TOGGLE-A11Y 回执

- 日期：2026-12-30
- 范围：`nsh/packages/venire-ui/src/components/sidebar/VenireSidebarNavItem.tsx` 与 `nsh/packages/venire-ui/src/components/energy/`
- 遵守铁律：零重编译（未运行 `cargo` / `nsh test` / `nsh check`）；未触碰 `appStartupCache.ts`、`appFallbackData.ts`、`appBackendController.ts`、`expressive_theme.tsx`、`PtiloMeContentWidgets.tsx`、`vendor/`、`venire_swimlane`、`venire_telegram_ui`、`done_queue.jsonl`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`。

## 已完成改动

1. **`sidebar/VenireSidebarNavItem.tsx`**（287 → 271 行，硬编码 Hex 15 → **0**）
   - 删除 6 组本地 `SIDEBAR_ENERGY_*` 硬编码色值常量，统一复用 `VENIRE_ENERGY_ACCENT_PALETTES`（`cyan.midColor` 保留 `VENIRE_ENERGY_HUE_PAIRS.blue.shifted` 覆盖以维持原外观）。
   - 核验交互项：`role="button"` 已具备 `accessibilityLabel={props.label}`（`string`）与 `accessibilityState={{ selected: props.selected() }}`。

2. **`energy/energy_widgets_a_parity.tsx`**（577 → 580 行，硬编码 Hex 14 → 11）
   - `VenireEnergyBiolumIcon` `<Pressable>` 补齐 `accessibilityState={{ selected: ignited() }}`。
   - `VenireEnergyPillInput` AI Mode `<Button>` 补齐 `accessibilityState={{ selected: props.aiModeEnabled }}`；`<TextField>` 已有 `accessibilityLabel`。
   - 3 处非 Canvas 表面/回退 Hex 替换为 `VENIRE_ENERGY_SPECTRUM[0]` 与 `VENIRE_ENERGY_SURFACES`。

3. **`energy/energy_widgets_b_parity.tsx`**（466 → 476 行）
   - `VenireThemeStyleSwitcherCard` 实验台按钮补齐 `accessibilityState={{ expanded: inlinePlaygroundOpen() }}`。
   - `VenireEnergyPlaygroundView` 样式切换/明暗切换/AI Mode 按钮补齐 `accessibilityState={{ selected: ... }}`。
   - 光学强度 `<Slider>` 补齐 `accessibilityLabel="调节光学强度"`。

## 静态核验结果

| 文件 | 行数 | 硬编码 Hex | 禁用 Token |
| --- | ---: | ---: | ---: |
| `sidebar/VenireSidebarNavItem.tsx` | 271 | 0 | 0 |
| `energy/VenireEnergyHaloDecorator.tsx` | 179 | 0 | 0 |
| `energy/VenireEnergyHeaderHorizon.tsx` | 129 | 0 | 0 |
| `energy/index.ts` | 19 | 0 | 0 |
| `energy/energy_math.ts` | 134 | 12 | 0 |
| `energy/energy_core_parity.ts` | 578 | 24 | 0 |
| `energy/energy_widgets_a_parity.tsx` | 580 | 11 | 0 |
| `energy/energy_widgets_b_canvas_parity.tsx` | 403 | 22 | 0 |
| `energy/energy_widgets_b_parity.tsx` | 476 | 13 | 0 |

- 禁用 Token 扫描项：`numberOfLines`、`accessibilityRole`、`errorContainer`、JSX `key=`、`fit=` 均为 **0**。
- 全部文件均 `<= 580` 行，远低于 `AGENTS.md` 单文件 1000 行上限。

## 导出与挂载状态说明

- **已挂载导出**：`VenireSidebarNavItem`（经 `VenireSidebar.tsx` 使用）、`energy/index.ts` 中 `VenireEnergyHeaderHorizon`（`chrome/PtiloTopBar.tsx`）、`VenireEnergyHaloDecorator`（`search_workspace/PtiloSearchBar.tsx`）与 `energy_math.ts`。
- **未挂载 parity 模块（保留，不越权改热点 `venire-ui/src/index.ts`）**：`energy_core_parity.ts`、`energy_widgets_a_parity.tsx`、`energy_widgets_b_canvas_parity.tsx`、`energy_widgets_b_parity.tsx` 当前无外部 import，待总控（`coordinator`）在合入波次中统一决定 re-export 或页面挂载。
- **剩余 Hex 说明**：`energy_math.ts`、`energy_core_parity.ts`、`energy_widgets_*` 剩余 Hex 均为规范色谱表与 Canvas 2D 光影着色常量。
