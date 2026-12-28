# Handoff: 【V28-IMPL-NSH36-DIAL-R42】`VenireControlDial` 与 `VenireSwipeToggleCapsule` 边界钳制与无障碍读数

- **Date**: 2026-12-28 01:45 -08:00
- **Task**: `NSH-36`（优化 `VenireControlDial.tsx` 与 `VenireSwipeToggleCapsule.tsx` 的 `min/max/step` 防 `NaN` 边界钳制与无障碍状态读数）
- **Branch / Commit**: 未执行 `git commit`；未改动热点文件（`App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`）。

## 1. 代码改动

### `nsh/packages/venire-ui/src/components/expressive/VenireControlDial.tsx`（773 → **775 行**，`bal=(0, 0, 0)`，20 导出不变）
- 扇叶角度计算防御 `NaN`/`Infinity`：`const safeCount = Number.isFinite(count) ? count : 1; const n = Math.max(1, Math.floor(safeCount));`（避免 `Math.floor(NaN)` 污染后续三角函数）。
- Thumb 尺寸增加上下界钳制：`const size = clamp(rawSize, 40, 96);`（原仅 `Math.max(40, ...)` 且无 `NaN`/上限保护）。
- 两处 `<IconButton>` 动作按钮补充动态状态读数：`accessibilityLabel={`${action.label}${selected ? "（已选中）" : ""}${action.disabled === true ? "（已禁用）" : ""}`}`。

### `nsh/packages/venire-ui/src/components/expressive/VenireSwipeToggleCapsule.tsx`（367 → **379 行**，`bal=(0, 0, 0)`，7 导出不变）
- 新增局部 `clampFinite(val, fallback, min, max)` 守卫：
  - `height`: fallback `44.0`, range `[28.0, 120.0]`
  - `minWidth`: fallback `44.0`, range `[28.0, 480.0]`
  - `paddingHorizontal`: fallback `14.0`, range `[0.0, 64.0]`
- 拖拽进度计算新增除零与非有限值保护：`if (Number.isFinite(travel) && travel > 0 && Number.isFinite(dragAccum)) { ... }`。
- 布局回调新增有限值校验：`if (Number.isFinite(e.bounds.size.height) && e.bounds.size.height > 0)`。
- 无障碍标签补充状态读数：`props.accessibilityLabel ? `${props.accessibilityLabel}（${props.active ? "已开启" : "已关闭"}）` : undefined`。

## 2. 测试补充
- **`nsh/workbench/ExpressiveShowcase.test.tsx`**（增至 **758 行**，`bal=(0, 0, 0)`）：追加 `R42 dial & capsule bounds: NaN/Infinity clamp safety and a11y value readouts`，覆盖 `NaN`/`Infinity`/越界钳制、扇叶计数安全降级及 `（已开启）`/`（已关闭）`/`（已选中）`/`（已禁用）` 读数格式。

## 3. 验证边界
- 修改文件全部括号平衡 `(0, 0, 0)`，公开导出数量保持不变。
- 延续沙盒限制，宿主机侧补跑 `nsh check` / `nsh test` 时请一并验证 R42 新增用例。
