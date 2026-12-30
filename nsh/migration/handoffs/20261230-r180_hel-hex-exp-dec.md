# R180 HEL-HEX-EXP-DEC 回执

- **任务**: 【P1 语义色收敛·3文件】`VenireEnergyDecorators.tsx`、`VenireEnergyDecoratorsParts.tsx`、`VenireSurfaceTint.tsx`
- **日期**: 2026-12-30

## 改动摘要

1. **`nsh/packages/venire-ui/src/components/expressive/expressive_theme.tsx`**（只读）
   - 核对 `VenireResolvedColors` 可用字段，未改动任何默认值或导出。
2. **`nsh/packages/venire-ui/src/components/expressive/VenireEnergyDecorators.tsx`**（53 hex）
   - 提取 `ENERGY_PILL_FOREGROUND = "#FFFFFF"` 与 `ENERGY_GRADIENT_ANCHORS` 具名语义常量（注明均为 `energy_decorators.dart` 纯视觉多色相 Hue-Shifting / 1+1=3 光学渐变色阶，不可替换为深色模式下会变暗绿的 M3 `onPrimary` 或动态色板 token）。
   - `VENIRE_ENERGY_ACCENT_PALETTES` 保持原有结构、键值与导出不变，改为引用上述具名常量与既有 `VENIRE_ENERGY_HUE_PAIRS`。
   - 将 `<Icon>` 内联 fallback `props.foregroundColor ?? "#FFFFFF"` 替换为 `props.foregroundColor ?? palette().onPillForeground`。
3. **`nsh/packages/venire-ui/src/components/expressive/VenireEnergyDecoratorsParts.tsx`**（25 hex）
   - `drawHorizon` 内联 fallback `"#3186FF"` / `"#6CD4FF"` 替换为 `VENIRE_ENERGY_HUE_PAIRS.blue.core` / `VENIRE_ENERGY_HUE_PAIRS.green.shifted`。
   - `drawHalo` 内联 fallback `"#BBD6FF"` / `"#BCE3FF"` 替换为 `VENIRE_ENERGY_HALO_COLORS.light[0]` / `VENIRE_ENERGY_HALO_COLORS.light[4]`。
   - 补充注释说明 `VENIRE_ENERGY_HALO_COLORS.light` 与 `VENIRE_ENERGY_OVERLAP_PAIRS` 为无 1:1 M3 token 对应的纯装饰光学渐变色阶。
4. **`nsh/packages/venire-ui/src/components/expressive/VenireSurfaceTint.tsx`**（2 hex）
   - 补充注释说明 `DEFAULT_DARK_INK` (`#121417`) / `DEFAULT_LIGHT_INK` (`#F6F8FA`) 仅为无组件上下文纯函数 `ensureMinContrast()` 未传 `options` 时的回退墨色锚点；`deriveCoverTintedSurface()` 已通过 `baseScheme.onSurface` / `surfaceContainerLowest` 动态注入。

## 约束自检

- 未改动任何既有 `export`；未修改 `expressive_theme.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`NSH-88` 或 `done_queue.jsonl`。
- 无箭头函数 `style`/`accessibilityLabel`/`accessibilityState`，无 `numberOfLines`/`accessibilityRole`，无未定义 token。
- 零编译/测试执行，交由宿主机 AGY 兜底验收。
