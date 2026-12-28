# Handoff: 【V28-IMPL-NSH36-MOTION-CLAMP-R43】`VenireAutoMotion` 与 `VenireActionGlowLayer` 临界阻尼钳制与 `reducedMotion` 降级

- **Date**: 2026-12-28 01:52 -08:00
- **Task**: `NSH-36`（核查并加固 `VenireAutoMotion.tsx` 与 `VenireActionGlowLayer.tsx` 的边界钳制与 `reducedMotion` 降级路径）
- **Branch / Commit**: 未执行 `git commit`；未改动热点文件（`App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`）。

## 1. 核查与代码改动

### `nsh/packages/venire-ui/src/components/expressive/VenireAutoMotion.tsx`（707 → **710 行**，`bal=(0, 0, 0)`，公开导出不变）
- **`clamp01(v)` 防 `NaN` / `±Infinity` 加固**：原 `Math.min(1, Math.max(0, v))` 在传入 `NaN` 时会返回 `NaN` 并污染 `resolveSharedFlightFrame` 的几何与阴影计算；现改为：
  - `NaN` → `0`
  - `-Infinity` → `0`
  - `+Infinity` → `1`
- **`VenireSharedFlightOverlay` 的 `durationMs` 防护**：在 `Math.max(1, ...)` 前补充 `Number.isFinite(rawDuration)` 校验，避免 `req.durationMs = NaN` 导致 `setInterval` 内 `elapsed / durationMs` 变为 `NaN`。
- **`reducedMotion` 降级复核**：`off` / `reduced` / `systemReducedMotion=true` 下 `spec.enableSharedFlight` 为假且 `spec.isInstant` 为真，直接 `stopTimer()`、设置 `progress.set(1)` 并回调 `req.onArrived?.()`，零定时器启动。

### `nsh/packages/venire-ui/src/components/expressive/VenireActionGlowLayer.tsx`（465 行，未改动）
- 复核确认 `active = computed(() => props.enabled !== false && motion().capabilities.enableActionGlow)`；在 `off` 或 `reduced` 档下：
  - 挂载 **0** 个 `<Canvas>`；
  - `scheduleNext()` 与 `owned.setListener` 首行即返回，启动 **0** 个 `setTimeout` 定时器；
  - `cleanup()` 内同时执行 `stopTimer()` 与 `owned.setListener(null)`。

## 2. 测试补充
- **`nsh/workbench/ExpressiveShowcase.test.tsx`**（增至 **793 行**，`bal=(0, 0, 0)`）：导入 `resolveSharedFlightFrame`，新增 `R43 motion clamp & reducedMotion: AutoMotion NaN safety and ActionGlow zero-timer gating`，直接验证 `NaN` / `-Infinity` / `+Infinity` 钳制及 4 档 `getVenireMotionCapabilities` 的 ActionGlow 门控。

## 3. 验证边界
- 修改文件全部括号平衡 `(0, 0, 0)`，公开导出数量保持不变。
- 延续沙盒限制，宿主机侧补跑 `nsh check` / `nsh test` 时请一并验证 R43 新增用例。
