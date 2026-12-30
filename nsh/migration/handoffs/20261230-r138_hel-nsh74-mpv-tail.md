# V29-R138-HEL-NSH74-MPV-TAIL：`mpv_commands.rs`（261–421 行）剩余命令映射与错误/边界说明

- **Source**：`core/venire_media_core/src/mpv_commands.rs`（聚焦第 261–421 行 `translate_transport_command` 尾段及所依赖辅助函数，衔接前序 `20261230-r138_hel-nsh74-mpv-map.md`）
- **Scope**：仅新增本 handoff 文件；未修改任何源码、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/` 或 `done_queue.jsonl`
- **Verification**：严格只读提炼，未调用 `run_command`；测试/构建/提交由宿主机 AGY 兜底

## 1. 尾段命令映射（`translate_transport_command` 完整核对）

| 变体 | `MpvOp` 输出（严格按顺序） | 关键转换规则 |
|---|---|---|
| `Play` | `SetPropertyFlag("pause", false)` | 固定 `false` |
| `Pause` | `SetPropertyFlag("pause", true)` | 固定 `true` |
| `Seek { position_ms }` | `Command(["seek", format_seconds(position_ms), "absolute", "exact"])` | `ms / 1000.0`，`{secs:.3}` |
| `SeekRelative { delta_ms }` | `Command(["seek", format_signed_seconds(delta_ms), "relative"])` | `ms / 1000.0`，`{secs:.3}` |
| `StepFrame { direction }` | `Command([op])` | `direction < 0` → `"frame-back-step"`；否则 `"frame-step"` |
| `JumpChapter { direction }` | `Command(["add", "chapter", delta])` | `direction < 0` → `"-1"`；否则 `"1"` |
| `SetRate { rate }` | `SetPropertyDouble("speed", clamp_playback_rate(rate))` | 见边界说明 |
| `SetVolume { percent }` | `SetPropertyDouble("volume", clamped as f64)` | clamp `[VOLUME_MIN_PERCENT, VOLUME_BOOST_MAX_PERCENT]` |
| `SetMuted { muted }` | `SetPropertyFlag("mute", muted)` | 布尔直传 |
| `SetLoopFile { enabled }` | `SetPropertyString("loop-file", "inf" \| "no")` | `true` → `"inf"`；`false` → `"no"` |
| `SetAbLoop { range }` | `SetPropertyString("ab-loop-a", ...)` → `SetPropertyString("ab-loop-b", ...)` | 见边界说明 |
| `SetFilter { filter }` | `brightness` → `contrast` → `saturation`（均为 `SetPropertyDouble`） | `to_mpv_filter_delta(v)` |
| `SetSubtitleStyle { style }` | `sub-scale` → `sub-color` → `sub-back-color` → `sub-pos` | 见边界说明 |
| `SetSubtitleDelay { delay_ms }` | `SetPropertyDouble("sub-delay", delay_ms as f64 / 1000.0)` | 毫秒转秒，无额外 clamp |
| `SelectSubtitleTrack { track_id }` | `sid`（String）→ `sub-visibility`（Flag） | 见边界说明 |
| `SelectAudioTrack { track_id }` | `SetPropertyString("aid", id \| "auto")` | 非空白直传，否则 `"auto"` |
| `AddSubtitleFile { path }` | 空 `Vec` 或 `Command(["sub-add", path])` | 见边界说明 |
| `SetVideoEnabled { enabled }` | `SetPropertyString("vid", "auto" \| "no")` | `true` → `"auto"`；`false` → `"no"` |
| `Screenshot` | `Command(["screenshot"])` | 无参数命令 |

## 2. 错误处理与边界条件清单

1. **方向参数零值行为（`StepFrame` / `JumpChapter`）**：仅判断 `*direction < 0`，因此 `direction == 0` 会落入正向分支（`"frame-step"` / `"1"`）。调用端如需忽略零值需在入口拦截。
2. **非有限浮点回退**：
   - `SetRate`（`clamp_playback_rate`）：`!rate.is_finite()`（`NaN`、`±inf`）直接回退 `1.0`；有限值先按 `PLAYBACK_RATE_STEP` 四舍五入，再 clamp 至 `[PLAYBACK_RATE_MIN, PLAYBACK_RATE_MAX]`，最后保留两位小数。
   - `SetSubtitleStyle.size_em`：`!style.size_em.is_finite()` 直接回退 `1.0`；有限值 clamp 至 `[SUBTITLE_SIZE_MIN_EM, SUBTITLE_SIZE_MAX_EM]` 后保留两位小数。
3. **无效或空区间复位（`SetAbLoop`）**：仅当 `Some(ab)` 且 `ab.b_ms > ab.a_ms` 时写入 `format_seconds(ab.a_ms)` / `format_seconds(ab.b_ms)`；`None` 或 `b_ms <= a_ms`（相等或倒置区间）一律发送 `ab-loop-a = "no"` 与 `ab-loop-b = "no"` 清除循环。
4. **滤镜偏移与截断（`SetFilter`）**：三属性均经 `to_mpv_filter_delta(value)` 计算 `(value - FILTER_NEUTRAL).clamp(-100, 100)` 后转 `f64`。
5. **字幕样式容错（`SetSubtitleStyle`）**：
   - `sub-color`（`format_mpv_sub_color`）：trim 并剥离前导 `#` 后，仅接受恰好 6 位 ASCII 十六进制字符（转小写加 `#`）；3 位缩写、8 位含 alpha、空串或非法字符均静默回退 `"#ffffff"`。
   - `sub-back-color`（`to_mpv_sub_back_color`）：clamp 至 `[SUBTITLE_BG_OPACITY_MIN, SUBTITLE_BG_OPACITY_MAX]`，按 `(clamped / 100.0 * 255.0).round() as u8` 生成 `#AA000000`（纯黑背景 + 大写两位十六进制 alpha）。
   - `sub-pos`（`to_mpv_sub_pos`）：`bottom_percent` clamp 至 `[SUBTITLE_BOTTOM_MIN_PERCENT, SUBTITLE_BOTTOM_MAX_PERCENT]` 后返回 `100 - clamped`。
6. **轨道 ID 与空白过滤（`SelectSubtitleTrack` / `SelectAudioTrack`）**：
   - 两者均仅用 `!id.trim().is_empty()` 判定有效性，但发射的 `value` 保留原始未 trim 字符串（若传入含首尾空白的非空串，会原样传给 `libmpv`）。
   - `SelectSubtitleTrack` 在 `None` 或纯空白时同步下发 `sid = "no"` + `sub-visibility = false`；有效 ID 则同步下发 `sid = id` + `sub-visibility = true`。
   - `SelectAudioTrack` 在 `None` 或纯空白时回退 `aid = "auto"`。
7. **静默 no-op（`AddSubtitleFile`）**：当 `path.trim().is_empty()` 时返回空 `Vec::new()`，不会抛出错误，也不会下发 `sub-add` 命令；调用端不可假定返回长度恒 `>= 1`。
8. **关联网络错误分类边界（同文件）**：
   - `is_fatal_mpv_http_status`：`401 | 403 | 404 | 410` 视为致命状态码。
   - `classify_mpv_network_failure`：小写化消息后优先匹配 `http error <code>` 或 `status <code>`（上述 4 码）→ `FatalHttpAuthOrMissing`；其次匹配 `timeout` / `timed out` / `connection reset` / `eof` / `network` → `RetryableTimeoutOrIo`；其余 → `Other`。

## 3. 约束核对

- `AGENTS.md` 边界遵守：未改动 `App.tsx`（保持 `<= 600` 行约束）、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl`。
- 本文件为 append-only 交接记录，供宿主机 AGY 统一验收与提交。
