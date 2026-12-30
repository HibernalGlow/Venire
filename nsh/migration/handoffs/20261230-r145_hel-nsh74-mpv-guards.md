# V29-R145-HEL-NSH74-MPV-GUARDS：`MpvOp` 边界最小断言清单

- **日期**：2026-12-30（基于 `20261230-r143_hel-nsh74-wire-audit.md` §2–§4 提炼）
- **模式**：只读清单落盘（未改源码；未碰 `App.tsx` 448行、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl`）
- **对齐对象**：`media_player_mpv_ops.ts` ↔ `core/venire_media_core/src/mpv_commands.rs`

## 1. `NaN` 断言

| 用例 / 入参 | 目标属性 / Op | 预期行为 / 守卫断言 |
| --- | --- | --- |
| `setRate(NaN)` | `setPropertyDouble("speed")` | 回退 `1.0`（非有限值 → `1.0`） |
| `setSubtitleStyle({ sizeEm: NaN })` | `setPropertyDouble("sub-scale")` | 回退 `1.0`（非有限值 → `1.0`） |
| `setVolume(NaN)` / `setFilter({ brightness: NaN })` | `volume` / `brightness` / `contrast` / `saturation` | TS 边界层须拦截/回退（防 `NaN` 透传至 JSON/Rust） |
| `setSubtitleStyle({ backgroundOpacityPercent: NaN, bottomPercent: NaN })` | `sub-back-color` / `sub-pos` | TS 边界层须拦截/回退（防非法 hex 或 `NaN`） |

## 2. `Infinity` / `-Infinity` 断言

| 用例 / 入参 | 目标属性 / Op | 预期行为 / 守卫断言 |
| --- | --- | --- |
| `setRate(Infinity)` / `setRate(-Infinity)` | `setPropertyDouble("speed")` | 均回退 `1.0`（非有限值 → `1.0`） |
| `setSubtitleStyle({ sizeEm: Infinity })` | `setPropertyDouble("sub-scale")` | 回退 `1.0`（非有限值 → `1.0`） |
| `setRate(-0.5)`（负值边界对照） | `setPropertyDouble("speed")` | clamp 至 `PLAYBACK_RATE_MIN` = `0.25` |

## 3. 小数 `opacity` 及 Rust 整数字段断言

| 用例 / 入参 | 目标属性 / Op | 预期行为 / 守卫断言 |
| --- | --- | --- |
| `setSubtitleStyle({ backgroundOpacityPercent: 50.6 })` | `setPropertyString("sub-back-color")` | 断言先取整（或拒绝非整数），严禁输出非整数 hex（如 `#80.8000000`），须为合法大写 `#XX000000` |
| `setVolume(50.6)` | `setPropertyDouble("volume")` | Rust 为 `i32`：TS→Rust 传参前须为 `[0, 130]` 整数，否则 serde 拒绝非整数 JSON |
| `setFilter({ brightness: 100.5, contrast: 99.5, saturation: 101.2 })` | `brightness` / `contrast` / `saturation` | Rust 为 `i32`：TS→Rust 传参前须为整数且 `clamp(v - 100, -100, 100)` |
| `setSubtitleStyle({ bottomPercent: 12.5 })` | `setPropertyDouble("sub-pos")` | Rust 为 `i32`：TS→Rust 传参前须为 `[0, 30]` 整数，结果 `100 - clamped` |
| `seek(1234.5)` / `setAbLoop({ aMs: 1.5, bMs: 5.5 })` | `command("seek")` / `ab-loop-a,b` | Rust 为 `u64`：TS→Rust 传参前须为非负整数 |

## 4. 空白 `trackId`（及空路径）断言

| 用例 / 入参 | 目标属性 / Op | 预期行为 / 守卫断言 |
| --- | --- | --- |
| `selectSubtitleTrack("   ")` / `""` | `sid` + `sub-visibility` | `trim()` 判空 → `["no", false]` |
| `selectSubtitleTrack(" 2 ")` | `sid` + `sub-visibility` | 非空保留原始字符串 → `[" 2 ", true]` |
| `selectAudioTrack("   ")` / `""` | `aid` | `trim()` 判空 → `"auto"` |
| `selectAudioTrack(" 1 ")` | `aid` | 非空保留原始字符串 → `" 1 "` |
| `addSubtitleFile("   ")` | `command("sub-add")` | `path.trim()` 判空 → 返回 `[]` |

## 5. 舍入方向备注

- `Math.round(-0.5) === -0` 与 Rust `(-0.5_f64).round() == -1.0` 仅在负数半值处有差异；`clampPlaybackRate` 后续 clamp 至 `[0.25, 16.0]`，`toMpvSubBackColor` 输入恒 `>= 0`，**现有 helper 均无可观测差异，无需额外断言**。
- 测试/构建/提交由宿主机 AGY 兜底执行。
