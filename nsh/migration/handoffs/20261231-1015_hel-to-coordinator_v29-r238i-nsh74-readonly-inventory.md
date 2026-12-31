# V29-R238I-HEL-NSH-74：`venire_media_player` MPV 原生模块接入与 M3E 播放控制 UI 迁移（只读盘点与独立交接）

- **任务标记**：`[V29-R238I-HEL-NSH-74]`
- **任务卡**：`backlog/tasks/nsh-74 - venire_media_player-MPV-原生模块接入与-M3E-播放控制-UI-迁移.md`
  - **ID / 标题**：`NSH-74` — `venire_media_player（libmpv）原生模块接入与 M3E 播放控制 UI 迁移`
  - **状态**：`To Do`（优先级 `medium`，labels：`nsh, media-player, mpv, nshm, rossi, ptilo, p2`）
  - **依赖**：`NSH-60`, `NSH-61`
- **日期**：2026-12-31
- **结论状态**：`INVENTORY_ONLY`（**本轮未跑通编辑后 `cargo test`/`nsh test`，无真实 Flutter/NSH 播放控制截图与四联图 MAE/Match，严禁标为 `VERIFIED`**）
- **安全边界**：只读盘点，未修改任何源码、`vendor/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/workbench/nsh.json`、`nsh/migration/ledger/`、`App.tsx`、系统设置；未重启应用、未打开新标签、未提交 git。

## 1. 历史交接与当前基线

- 已有 `NSH-74` 相关交接文件（均保留未动）：
  - `20261229-r72_neon-nsh74-mpv-player.md`
  - `20261229-r75_neon-nsh74-media-ui.md`
  - `20261229-r77_hel-nsh74-media-test.md`
  - `20261230-r138_hel-nsh74-mpv-map.md`
  - `20261230-r138_hel-nsh74-mpv-tail.md`
  - `20261230-r143_hel-nsh74-wire-audit.md`（19/19 条 `MediaTransportCommand` ↔ `MpvOp` 零语义漂移）
  - `20261230-r145_hel-nsh74-mpv-guards.md`
  - `20261231-r223_hel-nsh74-mpv-guards.md`（已修 `mpv_ffi.rs:8` unix `unused_imports` 警告，并在 `media_player_mpv_ops.ts` 补齐 `r145` 非有限值/整数取整守卫，但因当时 Zeron 超时缺编辑后复跑退出码）
- `nsh/workbench/App.tsx` 实测 **555 行**（符合 `<= 600` 行目标）。
- 宿主机 `glow-air` 已安装 `libmpv`：`/opt/homebrew/lib/libmpv.2.dylib -> ../Cellar/mpv/0.42.0_1/lib/libmpv.2.dylib`（同时存在 `/opt/homebrew/lib/libmpv.dylib` 软链）。

## 2. Rust / Flutter 侧 `venire_media_player` 与 MPV 绑定边界

### 2.1 Rust 核心（`core/venire_media_core/`）
- `Cargo.toml`：`edition = "2024"`，`crate-type = ["rlib"]`，依赖仅 `serde`、`serde_json` 与 `[target.'cfg(unix)'.dependencies] libc = "0.2"`；**零 GUI、零 NSH、零 FRB 依赖**。
- 源码文件（5 个）：`contracts.rs`、`engine.rs`、`lib.rs`、`mpv_commands.rs`、`mpv_ffi.rs`。
- 动态加载边界（`mpv_ffi.rs`）：
  - 通过 `libc::dlopen` / `dlsym` 运行时动态加载 `libmpv` 2 C-API（`DynamicLibMpv`、`LiveMpvDriver`、`probe_libmpv`），**零编译期链接**。
  - 搜索顺序：`VENIRE_LIBMPV_PATH` → App Bundle `Frameworks/libmpv{.2,}.dylib` → `/opt/homebrew/lib/libmpv{.2,}.dylib` → `/usr/local/lib/libmpv{.2,}.dylib`（Linux 对应 `.so.2` 路径）。
  - 缺失时优雅降级：`available: false`、`capabilities: MediaBackendCapabilities::L1_MINIMAL`。
  - 渲染表面通过 `MpvDriver::bind_wid(wid: i64)` 绑定原生窗口/视图句柄，不跨桥拷贝视频帧。
  - `MockMpvDriver` 支持纯确定性单元测试。
- 会话与路由（`lib.rs` / `engine.rs` / `mpv_commands.rs`）：
  - 三级路由：`L1_NSH_VIDEO`（轻量 `.mp4/.mov/.m4v`，无自定义 header/高级控制/外挂字幕且未失败）→ `L2_LIBMPV_NSHM`（`libmpv_available == true`）→ `L3_WEBVIEW_FALLBACK`。
  - `MediaPlayerSession` 内置 100ms 位置节流（coalescing throttle）。
  - `19/19` 条 `MediaTransportCommand` ↔ `MpvOp` 与 TS 侧 1:1 对齐（见 `r143`）。

### 2.2 Flutter 侧（`flutter/packages/venire_media_player/`）
- `pubspec.yaml`：`media_kit: ^1.2.0`、`media_kit_video: ^2.0.1`、`fushi_cli`、`fushi_video_player`、`flutter_inappwebview: ^6.1.5`、`material_3_expressive: ^1.2.3`、`venire_design_system`、`venire_contracts`、`slang: ^4.6.0`。
- `lib/` 共 43 个 Dart 文件：
  - **MPV 传输绑定核心**：`src/controller/mpv_video_transport.dart`（`MpvKeys`、`MpvMediaPlayerBackend`、`MpvVideoTransport`、`VideoController`），直接调用 `media_kit` 的 `Player` / `NativePlayer` 与 `media_kit_video` 的 `VideoController`。
  - **其他传输/控制**：`reader_video_controller.dart`、`webview_video_transport.dart`、`media_kit_runtime.dart`、`video_action_dispatch.dart`、`fushi/fushi_host_transport.dart`、`fushi/fushi_desktop_player.dart`。
  - **契约与模型**：`contracts/media_player_contracts.dart`、`model/{web_media_source,animated_video_mode,video_media_kind}.dart`、`subtitle/video_subtitle.dart`。
  - **服务层**：`video_materializer.dart`、`webview_video_session.dart`、`video_poster_service.dart`、`video_waveform_service.dart`、`video_frame_preview.dart`、`video_progress_store.dart`。
  - **UI 视图层**：`video_control_overlay.dart`（含 5 个 `parts/video_overlay_*.dart`）、`video_page_surface.dart`（含 4 个 `parts/video_page_*.dart`）、`venire_media_player_shell.dart`、`media_history_sheet.dart`、`media_playlist_sheet.dart`、`video_info_sheet.dart`、`video_surface_portal.dart`、`webview_video_surface.dart`、`reader_video_controls_scope.dart`、`active_video_scope.dart`、`animation_progress_bar.dart`。

## 3. `nshm` 条件链接方案（对齐仓库现有 `ext/*` 规范）

当前 `nsh/workbench/ext/` 尚无 `venire-media-nshm`（已有 `venire-novel-nshm`、`venire-state-nshm`、`venire-bubbles-nshm`、`venire-freya-nshm`、`venire-skwir-native`、`venire-wulfperl-native` 等，且 `nsh/workbench/nsh.json` 为共享热点文件，无 `nsh/workbench/Cargo.toml`）。

推荐独立创建 `nsh/workbench/ext/venire-media-nshm/`（自带 `[workspace]` 表，与 `venire-novel-nshm` / `venire-state-nshm` 一致）：

```toml
[package]
name = "venire-media-nshm"
version = "0.1.0"
edition = "2024"
publish = false

[workspace]

[features]
default = []
mpv-runtime = []

[dependencies]
nsh-core = "0.11.1"
serde = { version = "1.0", features = ["derive"] }
serde_json = "1.0"
venire_media_core = { path = "../../../../core/venire_media_core" }

[target.'cfg(target_os = "macos")'.dependencies]
nsh-platform-macos = "0.11.1"
objc2 = "0.6.5"
objc2-app-kit = "0.3.2"
```

条件链接与平台回退规则：
1. **零编译期 `libmpv` 依赖**：`venire_media_core` 仅做 `dlopen`/`dlsym`，所有平台（macOS / Linux / Android / iOS / GPUI / Web / TUI）均可无 `libmpv` 头文件通过编译。
2. **原生视频表面条件编译**：仿照 `venire-skwir-native` 模式，仅在 `#[cfg(target_os = "macos")]` + `#[native_components(macos)]` 下注册 AppKit `NSView`/`CAMetalLayer` 视频表面并向 `LiveMpvDriver::bind_wid` 传入 `wid`。
3. **非 AppKit 后端自动回退**：前端挂载前必须校验运行后端与 `probe_libmpv().available`，在 `gpui` / `web` / `tui` 或缺少 `libmpv` 的环境经 `resolve_media_route()` 自动回退至 `L1_NSH_VIDEO` 或 `L3_WEBVIEW_FALLBACK`。
4. **共享热点交接**：由 `coordinator` 统一在 `nsh/workbench/nsh.json` 追加 `"venire-media-nshm": { "path": "ext/venire-media-nshm" }`。

## 4. M3E 播放控制组件映射清单（复用 `nsh-m3 0.3.3`）

`nsh/packages/venire-ui/src/components/media/` 已有 22 个文件，关键映射如下（详见 `media_player_controls_contract.ts` 与 `media_player_extra_views_*.tsx`）：

| Flutter (`venire_media_player`) | `nsh-m3 0.3.3` 基底组件 | NSH 落点 (`components/media/`) | 备注 |
| --- | --- | --- | --- |
| `_ScrubBar` (`video_overlay_scrub_part.dart`) | `Slider` (`size: "small"`, `valueIndicator: false`) | `media_player_controls_contract.ts` (`computeScrubSliderProps`) + `media_player_extra_views_overlay_parts.tsx` | 拖拽态 `scrubDraftMs` 本地 UI 线程响应，松手/120ms 节流后才下发 `seek` |
| `_AdaptiveVideoToolbar` (`video_overlay_toolbar_part.dart`) | `Toolbar` (`variant: "floating"`, `color: "standard"`) | `media_player_controls_contract.ts` (`computeAdaptiveToolbarLayout`) + `media_player_extra_views_overlay_parts.tsx` | 三档自适应（singleRow / twoRow / wrapped，防孤儿行） |
| 紧凑模式胶囊条 (`VideoControlOverlay(compact: true)`) | `Card` (`surfaceContainerHigh`) + `IconButton` | `media_player_extra_views_overlay_parts.tsx` | `play` 为 `filled/extraSmall/round`，`fullscreen` 为 `tonal` |
| 倍速/延迟预设组 (`_RatePanel` / `_SubtitlePanel`) | `ButtonGroup` (`variant: "connected"`, `size: "extraSmall"`) | `media_player_extra_views_overlay_panels_parts.tsx` | 预设 `[0.5, 1.0, 1.5, 2.0]` 与 `[-500, -100, 0, 100, 500]ms` |
| 更多菜单与弹层 (`_PopoverMenuButton`) | `Menu` (`presentation: "auto"`, `placement: "top"`) | `media_player_extra_views_overlay_parts.tsx` | 窄屏 `<720px` 切 `bottomSheet`，宽屏切 `popover` |
| 音轨/字幕轨/播放列表/历史 (`_TrackPanel`, `media_*_sheet.dart`) | `List` (`variant: "segmented"`) | `media_player_extra_views_parts.tsx` | 单选态与外挂字幕标记对齐 |
| 信息面板 (`video_info_sheet.dart`) | `Dialog` (`variant: "basic"`) | `media_player_extra_views_parts.tsx` | 展示编码/分辨率/码率/侧车字幕 |
| 缓冲指示器 / 工具提示 | `CircularProgressIndicator` (`wavy: true`) / `Tooltip` (`delayMs: 400`) | `media_player_extra_views_overlay_parts.tsx` | 遵守 `reduceMotion` |
| 宿主壳与表面传送门 (`venire_media_player_shell.dart`, `video_page_surface.dart`, `video_surface_portal.dart`) | `View` / `IconButton` / `Text` | `media_player_extra_views_parity.tsx`, `media_player_extra_views_shell_parts.tsx`, `media_player_extra_views_portal_parts.tsx` | 含 3 区点击（快退/播放/快进）与 `320×180` 窗内 PiP |
| 尚未迁移/待补 | — | `active_video_scope.dart` / `animation_progress_bar.dart` | `extra_views_parity.tsx` 已明确暂排除 |

## 5. 本轮命令、退出码与阻塞项

### 已执行且退出码为 `0`
- `/Users/glow/.local/zeron-cli/zeron status` → `exit_code: 0`
  - `Engine: running (pid 695)`，`IPC: not listening on 127.0.0.1:27654`，`Mode: synced`
- `ls -la /opt/homebrew/lib/libmpv* /usr/local/lib/libmpv* 2>&1; wc -l /Users/glow/Base/Code/Freya/Venire/nsh/workbench/App.tsx` → `exit_code: 0`
  - `/opt/homebrew/lib/libmpv.2.dylib -> ../Cellar/mpv/0.42.0_1/lib/libmpv.2.dylib`
  - `App.tsx`: `555` 行
- `ls -la nsh/migration/tools/compare_parity.py build/nsh/nsh-latest/bin/nsh` → `exit_code: 0`（两者均存在）
- `/opt/homebrew/bin/uv` → 存在（可用于 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py`）
- 基线截图检查（`nsh/migration/screenshots/flutter_latest/ptilo/{desktop,mobile}/`）→ `exit_code: 0`
  - 仅发现 `settings-fushiMedia.png`（Dec 27 18:18），**无真实 Flutter 播放控制 UI 基线截图**。

### 阻塞 / 未通过项
- `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path /Users/glow/Base/Code/Freya/Venire/core/venire_media_core/Cargo.toml`
  - 沙盒内 `exit_code: 127`（`/bin/sh: cargo: command not found`；即使显式设置 `PATH="$HOME/.local/share/mise/shims:$HOME/.cargo/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"` 亦未找到 `cargo`/`rustc`，`/Users/glow/.cargo/bin/cargo` 在沙盒视角不可见）。
- `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline MediaPlayerMpvOps.test.ts MediaPlayerMpvTypes.test.ts MediaPlayerControlsContract.test.ts`
  - 沙盒内 `exit_code: 1`（`error run cargo metadata: No such file or directory (os error 2)`）。
- 本会话未挂载 Zeron MCP 工具，且 `zeron status` 显示 IPC 未监听 `127.0.0.1:27654`，故无法通过 Zeron `mcp`/`tool call run_command` 绕过沙盒执行上述命令。
- **截图与四联图**：暂无真实 Flutter/NSH 播放控制覆盖层原图、四联图路径及 MAE / `Match(<=12)`。

## 6. 后续落地建议（剩余步骤）

1. 在宿主机终端或恢复 Zeron IPC 后，复跑 `r223` 编辑后的两条验证命令：
   - `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path /Users/glow/Base/Code/Freya/Venire/core/venire_media_core/Cargo.toml`
   - `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline MediaPlayerMpvOps.test.ts MediaPlayerMpvTypes.test.ts MediaPlayerControlsContract.test.ts`
2. 按 §3 方案新增独立 crate `nsh/workbench/ext/venire-media-nshm/`，并由 `coordinator` 统一合入 `nsh/workbench/nsh.json`。
3. 采集真实 Flutter 与 NSH 同尺寸同主题同状态的桌面端/移动端播放控制条截图，使用 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py` 生成四联图并记录 MAE 与 `Match(<=12)`；全部满足后再更新 `NSH-74` 为 `VERIFIED`。
