# V29-R143-HEL-NSH74-WIRE-AUDIT：TS ↔ Rust `MpvOp` 只读对账报告

- **日期**：2026-12-30（本地时间 2026-12-29）
- **模式**：只读审计（未修改任何源码、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`done_queue.jsonl`）
- **比对文件**：
  - TS：`nsh/packages/venire-ui/src/components/media/media_player_mpv_ops.ts`（常量来源：`media_player_mpv_types.ts`）
  - Rust：`core/venire_media_core/src/mpv_commands.rs`（常量来源：`contracts.rs`）

## 结论摘要

**19 / 19 条 `MediaTransportCommand` 分支的 `MpvOp` 名称（`kind`）、属性/命令名、参数顺序、clamp 区间、舍入公式与默认回退逻辑均 1:1 对齐，零语义漂移。**

存在 **2 类仅在非法/边界输入下才可能显现的语言类型层细微差异**（详见第 4 节），不属于业务映射漂移，无需阻断后续接线；如需严格防御可在 TS 入参层补取整/有限值校验（本次只读审计不改源码）。

## 1. `MpvOp` Wire Schema 对账

Rust `#[serde(tag = "kind", rename_all = "camelCase")]` 与 TS 联合类型完全一致：

| Rust 变体 | TS `kind` | 字段签名 | 结果 |
| --- | --- | --- | --- |
| `SetOptionString { name, value }` | `"setOptionString"` | `{ name: string; value: string }` | 1:1 |
| `SetPropertyString { name, value }` | `"setPropertyString"` | `{ name: string; value: string }` | 1:1 |
| `SetPropertyDouble { name, value }` | `"setPropertyDouble"` | `{ name: string; value: number }` | 1:1 |
| `SetPropertyFlag { name, value }` | `"setPropertyFlag"` | `{ name: string; value: boolean }` | 1:1 |
| `Command { args }` | `"command"` | `{ args: string[] }` | 1:1 |

## 2. 19 个 `MediaTransportCommand` 分支逐条比对

| # | Command (`type`) | Op 顺序与 `kind` | 属性/命令名与参数 | clamp / 舍入 / 默认回退 | 结论 |
| --- | --- | --- | --- | --- | --- |
| 1 | `play` | 1× `setPropertyFlag` | `name: "pause"`, `value: false` | 无 | 1:1 零漂移 |
| 2 | `pause` | 1× `setPropertyFlag` | `name: "pause"`, `value: true` | 无 | 1:1 零漂移 |
| 3 | `seek` | 1× `command` | `["seek", formatSeconds(positionMs), "absolute", "exact"]` | `ms/1000` 保留 3 位小数 | 1:1 零漂移 |
| 4 | `seekRelative` | 1× `command` | `["seek", formatSeconds(deltaMs), "relative"]`（Rust：`format_signed_seconds`） | `ms/1000` 保留 3 位小数 | 1:1 零漂移 |
| 5 | `stepFrame` | 1× `command` | `direction < 0 ? "frame-back-step" : "frame-step"` | `direction === 0` 均走 `"frame-step"` | 1:1 零漂移 |
| 6 | `jumpChapter` | 1× `command` | `["add", "chapter", direction < 0 ? "-1" : "1"]` | `direction === 0` 均走 `"1"` | 1:1 零漂移 |
| 7 | `setRate` | 1× `setPropertyDouble` | `name: "speed"`, `clampPlaybackRate(rate)` | 非有限值→`1.0`；按 `0.25` 步进 round；clamp `[0.25, 16.0]`；保留 2 位小数 | 1:1 零漂移 |
| 8 | `setVolume` | 1× `setPropertyDouble` | `name: "volume"`, `clamp(percent, 0, 130)` | clamp `[0, 130]` | 1:1（见 §4.1） |
| 9 | `setMuted` | 1× `setPropertyFlag` | `name: "mute"`, `value: muted` | 无 | 1:1 零漂移 |
| 10 | `setLoopFile` | 1× `setPropertyString` | `name: "loop-file"`, `enabled ? "inf" : "no"` | 无 | 1:1 零漂移 |
| 11 | `setAbLoop` | 2× `setPropertyString` | `ab-loop-a`, `ab-loop-b`（顺序一致） | `range != null && bMs > aMs` 格式化秒数；否则双 `"no"` | 1:1 零漂移 |
| 12 | `setFilter` | 3× `setPropertyDouble` | 顺序：`brightness`, `contrast`, `saturation` | `clamp(v - 100, -100, 100)` | 1:1（见 §4.1） |
| 13 | `setSubtitleStyle` | 1× `Double`, 2× `String`, 1× `Double` | 顺序：`sub-scale`, `sub-color`, `sub-back-color`, `sub-pos` | `sub-scale`: 非有限→`1.0`，clamp `[0.5, 3.0]`，2 位小数；`sub-color`: 去空白及前导 `#`，6 位 hex 转小写加 `#`，否则 `"#ffffff"`；`sub-back-color`: clamp `[0, 100]`，`round(c/100*255)` 大写 `#XX000000`；`sub-pos`: `100 - clamp(bottom, 0, 30)` | 1:1（见 §4.1） |
| 14 | `setSubtitleDelay` | 1× `setPropertyDouble` | `name: "sub-delay"`, `delayMs / 1000` | 无 clamp/round | 1:1 零漂移 |
| 15 | `selectSubtitleTrack` | 1× `setPropertyString`, 1× `setPropertyFlag` | 顺序：`sid`, `sub-visibility` | 非空（`trim()` 判空）→ `[原始 trackId, true]`；否则 `["no", false]` | 1:1 零漂移 |
| 16 | `selectAudioTrack` | 1× `setPropertyString` | `name: "aid"` | 非空（`trim()` 判空）→ 原始 `trackId`；否则 `"auto"` | 1:1 零漂移 |
| 17 | `addSubtitleFile` | 0 或 1× `command` | `["sub-add", path]` | `path.trim()` 为空返回 `[]` | 1:1 零漂移 |
| 18 | `setVideoEnabled` | 1× `setPropertyString` | `name: "vid"`, `enabled ? "auto" : "no"` | 无 | 1:1 零漂移 |
| 19 | `screenshot` | 1× `command` | `["screenshot"]` | 无 | 1:1 零漂移 |

## 3. 常量对账（`media_player_mpv_types.ts` ↔ `contracts.rs`）

全部 12 项被引用常量数值一致：

- `PLAYBACK_RATE_MIN` = `0.25`，`PLAYBACK_RATE_MAX` = `16.0`，`PLAYBACK_RATE_STEP` = `0.25`
- `VOLUME_MIN_PERCENT` = `0`，`VOLUME_BOOST_MAX_PERCENT` = `130`
- `FILTER_NEUTRAL` = `100`
- `SUBTITLE_SIZE_MIN_EM` = `0.5`，`SUBTITLE_SIZE_MAX_EM` = `3.0`
- `SUBTITLE_BG_OPACITY_MIN` = `0`，`SUBTITLE_BG_OPACITY_MAX` = `100`
- `SUBTITLE_BOTTOM_MIN_PERCENT` = `0`，`SUBTITLE_BOTTOM_MAX_PERCENT` = `30`

## 4. 细微差异与边界说明（非语义漂移）

1. **TS `number` vs Rust 整数类型（`i32` / `u64` / `i64`）**：
   - 涉及分支：`setVolume.percent`、`setFilter.{brightness,contrast,saturation}`、`setSubtitleStyle.{backgroundOpacityPercent,bottomPercent}`（Rust 为 `i32`），以及 `seek.positionMs`、`setAbLoop.range.{aMs,bMs}`（Rust 为 `u64`）。
   - 若调用方传入合法整数，两边输出逐位一致；若 TS 侧误传小数（如 `50.6`），TS 会直接透传浮点值（`setVolume`、`setFilter`、`sub-pos`），而 Rust serde 反序列化会拒绝非整数 JSON。
   - `toMpvSubBackColor` 中 `alpha` 在 JS 侧使用 `Math.round((clamped / 100) * 255)`，`alpha.toString(16)` 若 `clamped` 为小数亦可能产生非整数十六进制串（如 `"80.8"`），而 Rust `i32` 入参保证 `alpha` 为整数。
2. **JS `Math.round` vs Rust `f64::round` 半值舍入方向**：
   - `Math.round(-0.5) === -0`（向 `+∞`），Rust `(-0.5_f64).round() == -1.0`（远离零）。
   - 在 `clampPlaybackRate` 中，任何负数 `stepped <= 0` 随后都会被 `clamp(..., 0.25, 16.0)` 覆盖为 `0.25`；在 `toMpvSubBackColor` 中 `clamped >= 0`，半值方向一致。因此**在现有所有 helper 中不产生可观测差异**。
3. **`selectSubtitleTrack` / `selectAudioTrack` 保留未 `trim()` 原始 ID**：
   - 两边完全一致：仅判空时执行 `trim()`，写入 `sid` / `aid` 时均保留原始字符串。
