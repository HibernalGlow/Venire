# V29-R244K-HEL-IMP-NSH74：`core/venire_media_core` 通用 HTTP Header、`MPV_FORMAT_NODE_ARRAY` `glsl-shaders` 与全量命令转发落地交接

- **任务标记**：`[V29-R244K-HEL-IMP-NSH74]`
- **任务卡**：`backlog/tasks/nsh-74 - venire_media_player-MPV-原生模块接入与-M3E-播放控制-UI-迁移.md`（已同步更新双栈定稿与 AC）
- **日期**：2027-01-01
- **结论状态**：`CORE_VERIFIED_SURFACE_PENDING`（`core/venire_media_core` 单元测试 `9 passed; 0 failed`、零警告、`exit_code: 0`；因 `venire-media-nshm` 原生表面与真实 Flutter 播放控制四联图基线尚未完成，不标记 `VERIFIED`）
- **执行通道**：Zeron CLI 在线但返回 `ZERON_RUN_FILE` 缺失（`exit_code: 1`），按无逃避规则切换至专用 Paseo 工作区 **`NSH-74 Core Media & Shaders Tests`**（终端 `nsh74-core-test`）实跑完成。
- **磁盘余量**：`/dev/disk3s5` 可用 `11Gi`（`416Gi` / `460Gi`，`98%`）。

## 1. 架构定稿（双栈边界：桌面 GPUI + 移动端 Native）

- **100% 共享核心（`core/venire_media_core`）**：统一承载路由（L1/L2/L3）、全量 21 条 `MediaTransportCommand`、通用 HTTP Header 校验（`http-header-fields`）、MIT/LGPL-only GLSL Shader 预设（Anime4K v4.0.1 / ArtCNN C4F16 / AMD CAS / RAVU-Zoom / KrigBilateral / SSimSuperRes，严禁 GPLv3 `FSRCNNX`）与 `MPV_FORMAT_NODE_ARRAY` 原子热切换。
- **按 Target 薄替换 Surface 适配层（待下一步）**：
  - 桌面 GPUI（`nsh-platform-gpui`）：复用 `bretanac93/gpui-mpv`（`Apache-2.0`，macOS `CAOpenGLLayer` + HDR `RGBA16Float`/PQ，Windows DirectComposition，Linux Wayland）包进 `venire.mpv-surface` `NativeComponent`，缺失 GPU/库时回退 `SoftwarePlayer`。
  - 桌面 Native（`nsh-platform-macos`）：复用同一套 `NSView` + `CAOpenGLLayer`。
  - 移动端 Native（Android / iOS）：Android `ANativeWindow`（`hwdec=mediacodec`）；iOS 默认 `L1_NSH_VIDEO`（`AVPlayer`），按需启用 `L2_LIBMPV_NSHM`。

## 2. 本轮实际代码改动文件

1. `backlog/tasks/nsh-74 - venire_media_player-MPV-原生模块接入与-M3E-播放控制-UI-迁移.md` — 写入双栈定稿与 AC#0–#4。
2. `core/venire_media_core/src/shaders.rs`（新增）— `ShaderPreset` 枚举（10 档 MIT/LGPL 预设）、`for_battery_or_mobile()` 降档、`validate_shader_paths()` 防空/控制字符/NUL/`..`/非法扩展名校验 + 2 条单测。
3. `core/venire_media_core/src/contracts.rs` — 新增 `MediaTransportCommand::SetGlslShaders`、`MediaTransportCommand::ClearGlslShaders` 与 `PlaybackSnapshot::active_glsl_shaders`。
4. `core/venire_media_core/src/mpv_commands.rs` — 新增 `MpvOp::SetPropertyStringList`、`validate_and_format_http_headers()`（禁 `:`/`,`/`\`/空白/控制字符/尾部 `\`）；`build_open_ops` 与 `translate_transport_command` 改用 `SetPropertyStringList` 下发 `http-header-fields` 与 `glsl-shaders`。
5. `core/venire_media_core/src/mpv_ffi.rs` — 新增 `MPV_FORMAT_STRING` / `MPV_FORMAT_NODE_ARRAY` / `MpvNode` / `MpvNodeList` 并在 `LiveMpvDriver::apply_op` 实现 `SetPropertyStringList` 原子数组写入（空数组安全清空，无 `""` 残留）。
6. `core/venire_media_core/src/engine.rs` — 在 `apply_snapshot_update` 同步 `active_glsl_shaders`。
7. `core/venire_media_core/src/lib.rs` — 导出 `shaders`、`ShaderPreset`、`validate_shader_paths`、`validate_and_format_http_headers`；更新并新增单测（共 9 条）。
8. `nsh/workbench/ext/venire-reader/src/playback.rs` — 移除静默丢弃 12/19 条命令的早退拦截，在 `apply_command_state` 补齐 `SeekRelative`、`SetAbLoop`、`SetFilter`、`SetSubtitleStyle`、`SetSubtitleDelay`、`SelectSubtitleTrack`、`SelectAudioTrack`、`SetVideoEnabled`、`SetGlslShaders`、`ClearGlslShaders` 状态同步，并改为复用 `validate_and_format_http_headers` + `SetPropertyStringList`。
9. `nsh/workbench/ext/venire-reader/src/playback_tests.rs` — 补充新放行命令的状态同步断言。

## 3. 本轮实跑验证与退出码

- **`core/venire_media_core` 单元测试**（Paseo 工作区 `NSH-74 Core Media & Shaders Tests` / 终端 `nsh74-core-test`）：
  - 命令：`CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target PATH="/opt/homebrew/opt/rustup/bin:/opt/homebrew/bin:$PATH" cargo test --manifest-path /Users/glow/Base/Code/Freya/Venire/core/venire_media_core/Cargo.toml`
  - 退出码：**`0`**（`1m 26s`，零警告）
  - 结果：**`9 passed; 0 failed; 0 ignored`**
- **`venire-reader` 测试 / `nsh test` / 四联图（`compare_parity.py`）**：
  - 待下一步在 `nsh74-core-test` 终端补充 `venire-reader` `playback::tests` 回归；`nsh test`（此前 `r242a` 已记录 `nsh-latest 0.11.1` 与 `nsh-m3 0.12.0` 版本漂移及离线 `ort-sys` 阻塞）及真实 Flutter `VideoControlOverlay` 基线四联图仍待补齐。

## 4. 下一步建议（未动共享热点文件）

1. 在 `nsh/workbench/ext/venire-reader` 运行 `playback::tests` 回归（确认新放行命令与 `SetPropertyStringList` 编译通过）。
2. 新建独立 `nsh/workbench/ext/venire-media-nshm/`，接入 `gpui-mpv`（桌面 GPUI/Native `CAOpenGLLayer` + 透明背景 + `.occlude()`）并预留移动端 `ANativeWindow` / `CAEAGLLayer` 接缝；由 `coordinator` 统一注册 `nsh/workbench/nsh.json`。
3. 补齐桌面/移动端真实 Flutter `VideoControlOverlay` 基线截图，使用 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py` 产出四联图并验证 `Match(<=12) >= 95%`。
