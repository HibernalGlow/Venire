# V29-R223-HEL-NSH74：`venire_media_player` MPV 守卫加固与原生接入进度交接

- **任务标记**：`[V29-R223-HEL-NSH74]`
- **任务卡**：`backlog/tasks/nsh-74 - venire_media_player-MPV-原生模块接入与-M3E-播放控制-UI-迁移.md`（status: `To Do` / 依赖 `NSH-60`, `NSH-61`）
- **日期**：2026-12-31
- **状态**：`IN_PROGRESS`（**缺编辑后回归退出码与实机四联图证据，不标为 `VERIFIED`**）
- **安全边界**：未改 `vendor/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`App.tsx`、系统设置；未重启应用、未打开新标签、未提交 git。

## 1. 基线盘点与边界核对

- **Rust 核心**：`core/venire_media_core/` 已具备 `contracts.rs`、`engine.rs`、`lib.rs`、`mpv_commands.rs`、`mpv_ffi.rs`（纯 Rust，零 GUI 依赖，动态 `dlopen`/`dlsym` 加载 `libmpv` 且缺失时优雅降级）。
- **TS/UI 迁移层**：`nsh/packages/venire-ui/src/components/media/` 已含 `media_player_mpv_types.ts`、`media_player_mpv_ops.ts`、`media_player_mpv_transport_parity.ts`、`media_player_controls_contract.ts`、`media_player_extra_views_*.tsx`。
- **NSHM 适配层现状**：`nsh/workbench/ext/` 当前尚无 `venire-media-nshm`（涉及 shared hotspot `nsh/workbench/Cargo.toml` 等，本轮未改动）。
- **Zeron 状态**：`/Users/glow/.local/zeron-cli/zeron status`（exit 0，`Engine: running (pid 695)`，`glow-air`）。

## 2. 本轮变更（仅限认领目录）

1. **`core/venire_media_core/src/mpv_ffi.rs`**
   - 在第 8 行 `use crate::contracts::{MediaBackendCapabilities, MpvProbeResult};` 上加 `#[cfg(not(unix))]`，消除 unix 目标下的 `unused_imports` 编译警告。
2. **`nsh/packages/venire-ui/src/components/media/media_player_mpv_ops.ts`**
   - 落地 `20261230-r145_hel-nsh74-mpv-guards.md` 的 TS 边界守卫，避免 `NaN`、`Infinity` 或小数误传导致非法 hex 或与 Rust `i32`/`u64` 反序列化不一致：
     - 新增 `toClampedInt(value, min, max, fallback)` 与 `toNonNegativeInt(value)`。
     - `formatSeconds(ms)` 对非有限值回退 `0`。
     - `toMpvFilterDelta(value)` 非有限值回退 `0`，否则 `clamp(Math.round(value) - FILTER_NEUTRAL, -100, 100)`。
     - `toMpvSubPos(bottomPercent)` 使用 `toClampedInt`（非有限值回退 `0` → `sub-pos: 100`）。
     - `toMpvSubBackColor(opacityPercent)` 先取整再转大写 `#XX000000`（防止小数如 `50.6` 产出非整数 hex）。
     - `seek` 使用 `toNonNegativeInt(cmd.positionMs)`。
     - `setVolume` 使用 `toClampedInt(cmd.percent, VOLUME_MIN_PERCENT, VOLUME_BOOST_MAX_PERCENT, 100)`。
     - `setAbLoop` 校验 `aMs`/`bMs` 为有限值且 `bMs > aMs`，并对端点取 `toNonNegativeInt`。
     - `setSubtitleDelay` 对非有限值回退 `0`。
3. **`nsh/workbench/MediaPlayerMpvOps.test.ts`**
   - 新增测试用例 `r145 guards: non-finite, fractional integer fields, and whitespace IDs`，覆盖 `NaN`、`Infinity`、`-0.5`、`50.6`、`100.5/99.5/101.2`、`12.5`、`1234.5`、`{ aMs: 1.5, bMs: 5.5 }`、`{ aMs: NaN, bMs: 5000 }`、空白及含空格 `trackId`（`" 2 "` / `" 1 "`）。

## 3. 命令、退出码与证据

### 已通过（编辑前基线）
- `/Users/glow/.local/zeron-cli/zeron status` → `exit_code: 0`（Engine running, pid 695）
- Zeron `run_command`：`CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path /Users/glow/Base/Code/Freya/Venire/core/venire_media_core/Cargo.toml`
  - `exitCode: 0`（13.2s，`4 passed; 0 failed`）
  - 发现 1 处警告：`src/mpv_ffi.rs:8` `unused_imports: MediaBackendCapabilities, MpvProbeResult`（已在 §2 修复）
- Zeron `run_command`：`CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline MediaPlayerMpvOps.test.ts MediaPlayerMpvTypes.test.ts MediaPlayerControlsContract.test.ts`
  - `exitCode: 0`（981ms，`18 tests: 18 passed, 0 failed`）

### 阻塞 / 待复跑（编辑后）
- 编辑完成后复跑上述 `cargo test` 与 `nsh test` 时，`custom_local_mcp__zeron:run_command` 连续返回 `CLIENT_TIMEOUT`（客户端工具超时）。
- `client:run_command` 沙盒内无 `/Users/glow/.cargo/bin` 访问权限（`Operation not permitted`），故 `cargo test` 报 `exit_code: 127 (cargo: command not found)`，`nsh test` 报 `exit_code: 1 (error run cargo metadata: No such file or directory)`。
- **尚未执行**：M3E 播放控制 UI 桌面/移动端实机截图与 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py` 四联图对比（本轮无原图/四联图路径及 MAE/Match）。

## 4. 后续建议（剩余步骤）

1. 在 Zeron 恢复响应或宿主机终端复跑编辑后的验证命令，确认 `venire_media_core` 零警告通过且 `MediaPlayerMpvOps.test.ts` 新增的 `r145` 用例通过。
2. 由 coordinator 评估并推进 `nsh/workbench/ext/venire-media-nshm` 薄适配 crate 创建与热点清单接入（不改 `vendor/`）。
3. 补齐桌面端（含真实 `libmpv` 探测/降级态）与移动端 M3E 播放控制条截图，使用 `compare_parity.py` 生成四联图并记录 MAE / `Match(<=12)` 后再评估是否升级为 `VERIFIED`。
