# V29-R242A-HEL-FEAT-NSH74：`venire_media_player` MPV 核心/契约验证与原生接入阻塞交接

- **任务标记**：`[V29-R242A-HEL-FEAT-NSH74]`
- **任务卡**：`backlog/tasks/nsh-74 - venire_media_player-MPV-原生模块接入与-M3E-播放控制-UI-迁移.md`
  - **ID / 标题**：`NSH-74` — `venire_media_player（libmpv）原生模块接入与 M3E 播放控制 UI 迁移`
  - **当前状态**：`To Do`（优先级 `medium`，依赖 `NSH-60`, `NSH-61`）
- **日期**：2027-01-01
- **结论状态**：`PARTIAL_VERIFIED_BLOCKED`（**Rust 核心单测、Rust playback 切片单测、3 套纯 TS 契约单测含 `r145` 守卫均已实跑通过；因缺 `venire-media-nshm` 薄适配 crate、`nsh-m3` 离线构建受 `ort-sys` 阻塞及缺真实 Flutter 播放控制基线截图，严禁标为 `VERIFIED`**）
- **执行通道**：Zeron CLI 在线但返回 `ZERON_RUN_FILE` 缺失（`exit_code: 1`），按无逃避规则切换至专用 Paseo 工作区 **`NSH-74 venire_media_player 验证`**（终端标签 `nsh74-verify` / `nsh74-ts-test`）实跑全部命令。
- **安全边界**：未修改任何源码、`App.tsx`（实测 `711` 行）、`nsh/theme.json`、`nsh/workbench/nsh.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、系统设置；未重启应用、未打开新标签、未触碰 Telegram 会话、未提交 git。

## 1. 环境与基线实测

- **磁盘空间**：`/dev/disk3s5` 可用 **`7.9Gi`（已用 `423Gi` / `460Gi`，`99%`）**。
- **NSH CLI 版本差异**（重要）：
  - `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh` → `nsh 0.11.1 (9b9260c)`（执行时报 `error nsh-m3: Cargo.toml: nsh-core requires nsh 0.12.0; this is nsh 0.11.1: update nsh`）
  - `/Users/glow/.nsh/bin/nsh` → **`nsh 0.12.0 (7b4d3a7)`**（与 `nsh/workbench/ext/venire-novel-nshm/Cargo.toml` 的 `nsh-core = "0.12.0"` 匹配）
- **Zeron CLI 状态**：
  - `/Users/glow/.local/zeron-cli/zeron status` → `exit_code: 0`（`Engine: running (pid 69143)`，`IPC: listening on 127.0.0.1:27654`）
  - `/Users/glow/.local/zeron-cli/zeron tool call run_command --stdin` → `exit_code: 1`（`Error: could not read ZERON_RUN_FILE (...): No such file or directory (os error 2)`）
- **`nsh/workbench/ext/` 现状**：已有 `venire-novel-nshm`、`venire-state-nshm`、`venire-bubbles-nshm` 等，**尚无 `venire-media-nshm`**。
- **Rust Core 现状**：
  - `core/venire_media_core/src/` 已含 `contracts.rs`、`engine.rs`、`lib.rs`、`mpv_commands.rs`、`mpv_ffi.rs`、`probe.rs`、`software.rs`。
  - `core/venire_state_core/src/playback.rs` 已包含 NSH-102 Surface lease 状态机切片。

## 2. 本轮实跑命令与退出码

### 已通过（exit code `0`）

1. **`core/venire_media_core` 单元测试**（Paseo `nsh74-verify`）：
   - 命令：`CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path /Users/glow/Base/Code/Freya/Venire/core/venire_media_core/Cargo.toml`
   - 退出码：**`0`**（1m 59s，含等待构建锁）
   - 结果：**`5 passed; 0 failed; 0 ignored`**，**零警告**（确认 `r223` 在 `mpv_ffi.rs` 中修复的 `unused_imports` 已干净消除）：
     - `tests::mpv_command_translation_covers_seek_ab_rate_filter_and_subtitles ... ok`
     - `tests::route_selection_matches_ts_contract ... ok`
     - `tests::probe_degrades_gracefully_when_dylib_missing ... ok`
     - `probe::tests::response_and_signature ... ok`
     - `tests::session_throttles_position_ticks_and_tracks_open_headers ... ok`

2. **`core/venire_state_core` `playback` 切片测试**（Paseo `nsh74-verify`）：
   - 命令：`CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path /Users/glow/Base/Code/Freya/Venire/core/venire_state_core/Cargo.toml playback`
   - 退出码：**`0`**（1m 53s，含等待构建锁）
   - 说明：`playback` 过滤跑通并退出 `0`。

3. **3 套纯 TS 媒体播放契约单测（补跑 `r223` 待验证项）**（Paseo `nsh74-ts-test`）：
   - 命令：通过 `/tmp/run_nsh74_ts.ts` 将 `nsh/test` 映射至 `bun:test` 后运行 `/Users/glow/.local/share/vite-plus/bin/bun test /tmp/run_nsh74_ts.ts`，覆盖：
     - `nsh/workbench/MediaPlayerMpvOps.test.ts`
     - `nsh/workbench/MediaPlayerMpvTypes.test.ts`
     - `nsh/workbench/MediaPlayerControlsContract.test.ts`
   - 退出码：**`0`**（`108.00ms`）
   - 结果：**`19 pass, 0 fail, 299 expect() calls`**（含 `r145 guards: non-finite, fractional integer fields, and whitespace IDs`、`19/19` 命令联合、`L1/L2/L3` 路由、`scrub` 隔离、`A-B` 三态机与工具栏防孤儿换行）。

### 阻塞 / 未通过（具体错误路径）

1. **`nsh test` 工作区运行阻塞**：
   - 使用指定 `build/nsh/nsh-latest/bin/nsh`（`0.11.1`）：`exit_code: 1`
     - 错误：`error nsh-m3: Cargo.toml: nsh-core requires nsh 0.12.0; this is nsh 0.11.1: update nsh`
   - 改用 `/Users/glow/.nsh/bin/nsh`（`0.12.0`）：`exit_code: 1`（耗时 2m 22s）
     - 错误：`error: could not compile nsh-app-nsh-m3-4aa20876-describe` — `ort-sys` 在 `--offline` 下无法链接 ONNX Runtime：
       `The ort-sys crate could not link to ONNX Runtime because: libonnxruntime is not configured via pkg-config; ort-sys was instructed not to download prebuilt binaries (cargo build --offline)`，`Undefined symbols for architecture arm64: "_OrtGetApiBase"`。

2. **真实 Flutter 基线截图与四联图缺失（`compare_parity.py`）**：
   - 实查 `nsh/migration/screenshots/flutter_latest/ptilo/desktop/`（86 个文件）与 `mobile/`（75 个文件）：**仅含 `settings-fushiMedia.png`，无任何真实 Flutter 播放控制覆盖层（`VideoControlOverlay`）截图**。
   - 本轮未生成伪造原图、四联图路径或 MAE / `Match(<=12)`。

## 3. 剩余步骤与交接建议（Coordinator / 下一轮）

1. **修复工作区 `nsh 0.12.0` / `ort-sys` 链接与 `nsh-latest` 软链**：统一更新 `build/nsh/nsh-latest` 至 `0.12.0`（或显式文档化 `/Users/glow/.nsh/bin/nsh`），并配置 `ORT_LIB_PATH` / `pkg-config` 或在 `nsh-m3` describe 构建中禁用非必须的 `ort-sys` 链接，使 `nsh test --target macos --offline RossiReaderVideoPage.test.tsx` 等 UI 测试可跑通。
2. **创建并注册 `nsh/workbench/ext/venire-media-nshm/`**（按 `r238i` §3 规范，注意 `nsh-core = "0.12.0"`），由 `coordinator` 统一写入热点文件 `nsh/workbench/nsh.json`。
3. **采集真实 Flutter 与 NSH 播放控制 UI 基线**：补齐同尺寸/同主题/同状态的桌面端与移动端真实 `VideoControlOverlay`（含 `L2_LIBMPV_NSHM` 与降级态）截图后，执行：
   `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py <flutter.png> <nsh.png> <out_4panel.png> "<title>"`
   达标 `Match(<=12) >= 95%` 后再将 `NSH-74` 升为 `VERIFIED`。
4. **注意磁盘余量**：当前可用仅 `7.9Gi`（`99%`），后续大型 Rust/Flutter 构建前建议清理冗余缓存。
5. **注**：`nsh/workbench/App.tsx` 当前实测 `711` 行（本轮未修改，提示 `coordinator` 关注 `<= 600` 行约束）。
