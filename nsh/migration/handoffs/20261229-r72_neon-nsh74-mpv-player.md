---
id: 20261229-r72_neon-nsh74-mpv-player
from: r72-neon
to: coordinator
task: NSH-74
type: handoff
status: open
created: 2026-12-29 04:00
---

# NSH-74 只读架构盘点与 MPV Native Module + M3E 播放控制 UI 迁移方案

## 1. 现状盘点（只读核查结果）

### 1.1 `flutter/packages/venire_media_player/` 共享播放器现状
- **规模与结构**：`lib/` 下共 43 个 Dart 源码文件，`test/` 下共 16 个单元测试文件，作为 Venire 跨 Rossi / Ptilo 共享视频播放包。
- **核心依赖（`pubspec.yaml`）**：`media_kit: ^1.2.0`、`media_kit_video: ^2.0.1`、`fushi_video_player`（`HibernalGlow/Otoban` ref `a83230a8`）、`fushi_cli`（`HibernalGlow/playback-kit` ref `7d515b4e`）、`flutter_inappwebview: ^6.1.5`、`material_3_expressive: ^1.2.3`、`venire_design_system`、`venire_contracts`、`slang: ^4.6.0`。
- **契约与三后端模型（`lib/src/contracts/media_player_contracts.dart`）**：
  - `MediaPlayerBackendKind`：`rossi`（`rossi.mpv` 默认）、`fushi`（`fushi.host_port` / `fushi.video_player` / `fushi.mpv_compat`）、`webview`（本地 loopback HTTP + `flutter_inappwebview` 紧急兜底）。
  - `MediaBackendCapabilities`：`supportsSubtitles`、`supportsExternalSubtitles`、`supportsChapters`、`supportsFilters`、`supportsAudioTracks`、`supportsFrameStep`、`supportsScreenshot`、`supportsPiP`。
  - `FushiMpvProfile`：`hardwareDecode`、`deinterlace`、`audioPitchCorrection`、`deband`、`dither`、`enableAudioRecovery`、`enablePlayableEndFix`。
  - `VideoTransport` 抽象覆盖 6 个状态流（`playing` / `position` / `duration` / `completed` / `phase`[`idle|opening|prerolling|ready|failed`] / `buffering`）、`VideoMetadata`（宽高、fps、码率、音视频编码、chapters、SAR、旋转）与完整控制集（`open`/`close`/`play`/`pause`/`seek`/`seekRelative`/`seekPaused`/`stepFrame`/`jumpChapter`/`setRate`/`setVolume(0..130)`/`setMuted`/`setLoopFile`/`setAbLoop`/`setFilter(brightness|contrast|saturation 0..200)`/`setSubtitleStyle`/`setSubtitleDelay`/`selectSubtitleTrack`/`selectAudioTrack`/`addSubtitleFile`/`setVideoEnabled`/`screenshot`/`avDriftMs`）。
- **MPV 属性与命令映射（`lib/src/controller/mpv_video_transport.dart`）**：
  - 属性：`hwdec`（桌面 `auto` / Android `auto-safe` / `no`）、`deinterlace`、`video`/`vid`、`speed`、`mute`、`loop-file`（`inf`/`no`）、`ab-loop-a`/`ab-loop-b`、`brightness`/`contrast`/`saturation`（`value - 100`，clamp `-100..100`）、`sub-scale`、`sub-pos`（`100 - bottomPercent`）、`sub-delay`、`sub-color`、`sub-back-color`（`#AARRGGBB`）、`sub-visibility`、`deband`、`dither-depth`、`audio-pitch-correction`；网络流附加 `cache`、`cache-secs`、`demuxer-max-bytes=64MiB`、`demuxer-max-back-bytes=16MiB`、`network-timeout=20`。
  - 命令：`frame-step`、`frame-back-step`、`add chapter ±1`、`sub-add <path>`、`screenshot`。
  - 元数据与稳定性：`container-fps`、`bitrate`、`video-codec`、`audio-codec-name`、`chapter-list`（JSON）、`track-list`（JSON，用于 playable-end 修正）、`avsync`、`aid`、`current-ao`；含网络错误分类（`classifyMpvNetworkFailure`、`isFatalMpvHttpStatus` 401/403/404/410）、20s preroll 超时单次重试、音频输出丢失恢复（`VideoAudioOutputRecovery`）。
- **状态机与服务层**：
  - `ReaderVideoController`（`reader_video_controller.dart`）：维护 `ReaderVideoSnapshot`、`SeekTracker`（普通 seek 与 restore 对账）、5s 定时进度落盘（完成阈值 `min(5s, 5%)`）、A-B 循环三态机（设 A → 设 B 激活 → 清除）、Fushi 跳转历史栈、长按临时倍速（`_fushiHoldOriginalRate`）、播放列表自动续播。
  - `VideoWaveformService`（`video_waveform_service.dart`）：宿主注入 `VideoWaveformDecoder`，180 bins（`minBinSecs = 0.1`），归一化 `0..1`，24 条 LRU 缓存。
  - `VideoFramePreviewProvider`（`video_frame_preview.dart`）：独立离屏 `VideoTransport` 抓帧器 + `_SingleSlotScheduler`（合并悬停高频请求）+ 100 条 `VideoFrameCache`（500ms 量化，1500ms 容差，1 分钟空闲自动释放）。
- **M3E UI 拆分（`video_control_overlay.dart`, `video_page_surface.dart`, `parts/*`）**：
  - 双模式：`compact` 单胶囊栏（播放/暂停 + 进度 + 时钟 + 全屏）与完整浮动岛自适应工具栏（`_AdaptiveVideoToolbar`：宽屏单行 → 中屏双行 → 窄屏折行，防孤岛规则每行 `>= 2` 项）。
  - 浮动岛分区：后端切换与 Fushi Desktop 入口、传输控制组（上/播停/下）、调参组（倍速 / 音量 / 字幕 / 音轨 / 画面滤镜 5 个弹窗）、窗口组（全屏 + 钉住控制栏）、更多菜单（播放列表、历史、逐帧步进、循环模式、A-B 循环、截图、寻址模式、纯音频、画中画、媒体信息）、等宽时钟岛。
  - 进度条与手势面：100ms 节流位置订阅、`M3ESlider.wavy`（播放且非 reduceMotion）/ `M3ESlider`、波形覆盖层、A-B 区间高亮、2px 章节刻度、Fushi 跳转标记、悬停 `160×90` 缩略图气泡；`VideoPageSurface` 提供 25%/50%/25% 轻点区（-10s / 播停 / +10s）、1.0x–4.0x 缩放平移、320×180 窗内画中画与全套键盘快捷键。

### 1.2 Rust `core/` 与 `nsh/` 现状
- **Rust `core/`**：已有 17 个目录/符号链接（`core/ptilo_rust -> ../vendor/ptilo/rust`、`core/rossi_rust -> ../vendor/rossi/rust`、`core/venire_state_core`、`core/venire_novel_core` 等）。**目前尚无 `venire_media_core` 或 `venire-mpv-nshm` crate**；在 `core/rossi_rust` 中未检出 `wave_peaks`/`waveform` 实现，波形解码器需在纯 Rust `venire_media_core` 中统一提供或通过外部解复用/音频采样管线实现。
- **Crux 状态核心（`core/venire_state_core`）**：已有 5 个 domain（`account_sync`、`artist_workspace`、`download`、`library_guard`、`novel_progress`），严守零 Flutter/FRB/GUI 依赖，三通道 `EffectRouter` 架构；尚无 `media_player` domain。
- **NSH 工作台与扩展（`nsh/workbench/`）**：
  - `App.tsx` 当前 **437 行**（满足 `<= 600` 行约束）。
  - `nsh.json` 锁定 `"nsh-m3": "0.3.3"`，已接入 `venire-ptilo-native`、`venire-wulfperl-native`、`venire-skwir-native`、`venire-novel-nshm`、`venire-state-nshm`。
  - 已有两个可直接复用的官方 NSH 原生接入范式：
    1. **`venire-novel-nshm`**（NSH-60 标杆）：`nsh-core = "0.11.1"` + `#[native_module("...")]` + `#[module]`，纯 `core/*`（`default-features = false`），句柄表 `AtomicU32 + Mutex<HashMap>`，JSON 契约，自动生成 `.nsh/types/<mod>.d.ts`。
    2. **`venire-skwir-native` / `venire-wulfperl-native`**：`#[native_components(macos)]` 注册零拷贝原生视图 `NativeComponent`（返回 `Retained<NSView>` 承载 `CAMetalLayer`），通过 `set_prop` / `command(name, args)` 下发指令、`ctx.emit(...)` 回推事件，并以 `dlopen`/`dlsym` 动态加载本地动态库保证缺库时优雅降级且不拖慢 `nsh dev`/`nsh test`。
  - 宿主机环境已确认存在 Homebrew `libmpv`：`/opt/homebrew/lib/libmpv.2.dylib` 与 `/opt/homebrew/lib/libmpv.dylib`。
- **NSH UI 现状（`nsh/packages/`）**：
  - `venire-ui/src/components/` 共 29 个子目录（`web_media/` 负责 Ptilo 内嵌网页媒体浏览与气泡，非视频播放器）；`reader-kit/src/rossi/` 已实现 `RossiReaderSurface.tsx`（孤立 `signal` 隔离缩放/平移状态 + `renderNativeGpuHost` 预留插槽）。
  - `nsh/packages/` 内尚无 `media_player` 组件实现。
- **NSH 内置 `<Video>` 能力盘点（`nsh/workbench/.nsh/types/nsh/types.d.ts`）**：
  - 仅封装 `AVPlayer` / `MediaPlayer`，Props 仅有 `src`/`poster`/`paused`/`muted`/`volume(0..1)`/`rate`/`repeat`/`controls`/`progressUpdateInterval(250ms)`/`audioSession` 及 `onLoadStart`/`onProgress`/`onLoad`/`onError`/`onEnd`/`onBuffer`，Ref 仅有 `seek(seconds)`。
  - **缺口**：不支持自定义 HTTP 请求头、无字幕/音轨枚举与切换、无外挂字幕与延迟/样式调节、无 A-B 循环、无画面滤镜、无章节、无逐帧步进、无截图、无音频波形与悬停帧预览、无 MKV/ASS/SSA/高码率软硬解兜底。

---

## 2. 播放场景路由分流策略（满足 NSH-74 AC #1）

为兼顾启动体积、功耗与专业格式兼容，NSH 端采用**两级主通道 + 一级应急兜底**的显式路由策略：

| 路由级别 | 承载实现 | 适用场景 | 触发判定条件 |
| :--- | :--- | :--- | :--- |
| **L1 轻量预览** | NSH 内置 `<Video>`（`AVPlayer` / `MediaPlayer`） | Ptilo 信息流/画师详情页短视频预览、Pixiv Ugoira 转封装 MP4 静音循环、本地常见 H.264/HEVC MP4 快速预览 | 本地或无鉴权直链 MP4/MOV/M4V，且无需外挂字幕、多音轨、滤镜、A-B 循环、章节或特殊 HTTP Header |
| **L2 完整专业播放** | `venire-mpv-nshm`（`libmpv` `nshm` + 原生渲染表面） | Rossi 归档内嵌视频、本地 MKV/WebM/AVI/FLV/TS、带 Referer/Cookie/鉴权头的远程视频、ASS/SSA 外挂字幕、多音轨、滤镜、逐帧步进、A-B 循环、画中画、截图 | 满足任一条件：容器非 MP4/MOV、存在 `httpHeaders`、用户开启高级控制/字幕/音轨/滤镜、或 L1 `<Video>` 触发 `onError` 自动降级 |
| **L3 应急兜底** | 现有 `web_media` WebView 容器（复用 `PtiloWebMediaAdapter`） | 平台缺失 `libmpv` 动态库或受 DRM/网页脚本强依赖的外部播放页 | `venire-mpv-nshm` 探测 `libmpv` 不可用（`probe().available == false`）时显式提示并切换，绝不静默崩溃 |

路由决策函数 `resolveMediaBackend(source, capabilities, env)` 落在 `core/venire_media_core` 中（纯函数可单测），前端不硬编码平台分支。

---

## 3. `nshm` MPV 桥接与原生渲染表面架构（满足 NSH-74 AC #2）

### 3.1 Crate 分层与严守边界
- **严守约束**：不修改 `vendor/` 下任何子模块；不将 NSH / FRB / GUI 依赖引入 `core/`。
- **新增 Crate 1：`core/venire_media_core`**（纯 Rust，零 GUI/NSH 依赖）：
  - `contracts.rs`：与 Flutter `media_player_contracts.dart` 1:1 对齐的 Serde 契约（`MediaOpenOptions`、`PlaybackSnapshot`、`TrackInfo`、`ChapterInfo`、`AbLoopState`、`VideoFilterState`、`SubtitleStyle`、`BackendCapabilities`、`NetworkFailureKind`）。
  - `state_machine.rs`：纯同步状态机——`SeekTracker`、A-B 循环三态机、5s 进度落盘与完成判定（`min(5s, 5%)`）、playable-end 修正、Fushi 跳转栈、网络错误分类（401/403/404/410 致命错误 vs 可重试超时）。
  - `mpv_commands.rs`：参数归一化与 MPV 属性/命令生成器（`brightness/contrast/saturation` `0..200 -> -100..100`、`sub-pos = 100 - bottomPercent`、`sub-back-color` `#AARRGGBB` 构造、`hwdec` 按平台策略映射、网络缓存配置）。
  - `mpv_ffi.rs`：基于 `libloading`（或 `dlopen`/`dlsym`）的最小 `libmpv` C-API 绑定（`mpv_create` / `mpv_initialize` / `mpv_set_option_string` / `mpv_set_property*` / `mpv_get_property_string` / `mpv_command_async` / `mpv_observe_property` / `mpv_wait_event` / `mpv_render_context_*` / `mpv_terminate_destroy`）。采用动态加载而非硬链接，确保在无 `libmpv` 的 CI/沙箱环境中仍可编译与跑单测。
  - `mpv_engine.rs`：独立事件线程（每实例单线程跑 `mpv_wait_event`），对高频属性（`time-pos`、`demuxer-cache-time`）在 Rust 侧做 **100ms 合并节流**后再推送快照事件，避免 JS 桥接风暴；支持 `MockMpvDriver` trait 注入用于纯 Rust 单元测试。
  - `waveform.rs` & `frame_preview.rs`：波形峰值提取（180 bins + 24 条 LRU）与离屏抓帧单槽调度器（500ms 量化 + 100 条 LRU + 60s 空闲回收），均运行在后台线程池。
- **新增 Crate 2：`nsh/workbench/ext/venire-mpv-nshm`**（薄 `nshm` 适配层，参照 `venire-novel-nshm` + `venire-skwir-native`）：
  - `#[native_module("venire-mpv-nshm")]` 暴露 `MpvPlayerFacade`：
    - `probe() -> MpvProbeResult`（检测 `libmpv` 路径、版本号、支持能力）
    - `create_session(profile_json) -> u32` / `destroy_session(handle)`
    - `open(handle, uri, options_json)` / `close(handle)`
    - `command(handle, cmd_json)`（统一命令通道：`play`/`pause`/`seek`/`seek_relative`/`step_frame`/`jump_chapter`/`set_rate`/`set_volume`/`set_muted`/`set_loop_file`/`set_ab_loop`/`set_filter`/`set_subtitle_style`/`set_subtitle_delay`/`select_subtitle`/`select_audio`/`add_subtitle_file`/`set_video_enabled`/`screenshot`）
    - `get_snapshot(handle) -> String` / `poll_events(handle) -> String`（或事件订阅回调）
    - `request_waveform(uri, bins) -> String` / `request_frame_preview(uri, time_ms) -> String`（返回本地缓存文件路径或缩略图引用，绝不通过 JSON 传全尺寸视频帧）
  - `#[native_components(macos)]`（后续扩展 `android` / `linux` / `windows`）注册原生视频渲染表面 **`dev.venire/mpv-surface`**：
    - **零帧拷贝约束**：视频帧全程留在 GPU 原生表面，**禁止**任何 `BGRA`/`RGBA` 像素帧跨 JS/Rust 桥拷贝。
    - **macOS**：`NativeComponent` 返回托管 `CAMetalLayer` / `CAOpenGLLayer`（MoltenVK/libmpv `vo=gpu-next` + `gpu-api=vulkan` 或 `vo=libmpv` OpenGL/Metal render API，优先验证 `wid` 绑定 `NSView` 与 `mpv_render_context` 两种模式，择取与 GPUI 窗口合成无闪烁且支持圆角裁切与叠层弹出的方案；在 `NativeComponent::set_prop("sessionHandle", handle)` 时将 surface 绑定到对应 `MpvSession`）。
    - **Android**：绑定 `SurfaceView` / `TextureView`（`mpv_set_option_string("wid", surface_ptr)` + `hwdec=auto-safe`）。
    - **Linux / Windows**：原生子窗口句柄（X11/Wayland subsurface / HWND）接入 `wid`。

### 3.2 Crux `venire_state_core` 与 UI 本地状态边界
为避免进度拖拽/手势穿透 Crux 或 `nshm` 引发掉帧，严格划分状态归属：
- **Crux `core/venire_state_core`（持久/跨页领域状态，按需新增 `domain/media_player.rs`）**：播放列表、当前条目索引、跨页续播进度（5s 节流落盘）、历史记录、用户默认偏好（默认倍速、音量、字幕样式、硬解开关）。
- **`venire_media_core`（Rust 播放内核状态）**：`VideoEnginePhase`、轨道列表、章节列表、真实播放位置、缓冲位置、A-B 点、滤镜值、错误与重试状态。
- **NSH TSX 局部 `signal`（UI 线程瞬态交互状态，参照 `RossiReaderSurface.tsx` 隔离模式）**：进度条拖拽中的 `scrubDraftMs`、悬停预览坐标 `hoverX`/`hoverTimeMs`、音量/亮度手势临时覆盖值、工具栏自动隐藏倒计时、缩放/平移 `zoom/panX/panY`、当前展开的 Popover ID。拖拽过程仅更新本地 `signal`，松手（`onChangeEnd`）或按 120ms 节流下发 `seek` 指令，确保进度条与工具栏 60/120fps 零阻塞。

---

## 4. `nsh-m3 0.3.3` M3E 播放控制 UI 迁移方案（满足 NSH-74 AC #3）

### 4.1 目录规划（不碰共享热点 `venire-ui/src/index.ts` 与 `nsh/theme.json`）
新增独立子目录 `nsh/packages/venire-ui/src/components/media_player/`（每个文件严格 `<= 500` 行）：
- `media_player_contract.ts`：TS 类型定义、后端路由辅助、时间/码率格式化、自适应工具栏折行纯函数（含防孤岛规则 `>= 2` 项/行）。
- `use_media_player_controller.ts`：封装 `venire-mpv-nshm` 与 `<Video>` 双通道适配器，维护局部 `signal` 与节流派发。
- `MediaPlayerSurface.tsx`：承载原生 `dev.venire/mpv-surface`（或 L1 `<Video>`）、25%/50%/25% 轻点手势区、缩放/平移隔离、窗内 PiP（320×180）与键盘快捷键。
- `MediaScrubBar.tsx`：进度条 + 波形层 + A-B 区间高亮 + 章节刻度 + 悬停缩略图预览气泡。
- `MediaControlOverlay.tsx`：Compact 胶囊栏 + 自适应浮动岛工具栏（Floating Toolbar）。
- `MediaControlPanels.tsx`：倍速、音量、字幕（轨道/外挂/延迟/样式）、音轨、画面滤镜、播放列表/历史/媒体信息弹出面板。
- `media_player_i18n.ts`：全部可见文案接入 `nsh-i18n` key（不硬编码中英文）。

### 4.2 Flutter M3E → `nsh-m3 0.3.3` / `nsh/base` 精确组件映射（已核对 `.nsh/types/nsh-m3.d.ts` 与 `nsh/base.d.ts`）

| Flutter `venire_media_player` 组件 | NSH 目标组件（已核实导出） | 关键 Props 与行为对齐 |
| :--- | :--- | :--- |
| `M3ESlider.wavy` / `M3ESlider`（主进度条） | `nsh-m3` `Slider` | `wavy={!reduceMotion}`、`playing={isPlaying && !isScrubbing}`、`size="small"`、`valueIndicator={false}`、`onChange` 更新本地 `scrubDraftMs`、`onChangeEnd` 触发 `seek` |
| 浮动工具栏容器（pill islands） | `nsh-m3` `Toolbar` + `Card` | `Toolbar variant="floating" color="standard" collapsed={!controlsVisible}`；窄屏自动折行使用 `M3.layoutSpring("defaultSpatial")` |
| 播放/暂停/上/下/功能图标按钮 | `nsh-m3` `IconButton` + `Icon` | `variant="filled"|"tonal"|"text"`、`selected={isActive}`（激活 M3E shape morph）、`width="default"|"narrow"|"wide"`、`accessibilityLabel` 必填 |
| 倍速预设 `[0.5x, 1x, 1.5x, 2x]`、字幕延迟步进、循环/寻址切换 | `nsh-m3` `ButtonGroup` + `ButtonGroupItem` | `variant="connected"`、`size="extraSmall"|"small"`、`selected={...}`，取代手写分段按钮 |
| 倍速 / 音量 / 字幕 / 音轨 / 滤镜浮动弹窗 | `nsh/base` `Popover`（桌面）+ `nsh-m3` `BottomSheet`（窄屏/移动端） | 桌面端锚定触发按钮上方弹出，窄屏退化为 `BottomSheet modal showHandle`，打开期间暂停控制栏自动隐藏计时器 |
| 更多操作菜单（逐帧、A-B、截图、纯音频、PiP、信息） | `nsh-m3` `Menu` + `MenuItem` + `MenuDivider` + `Submenu` | `presentation="auto"`、`placement="top"`、`trailingText` 显示快捷键（如 `, / .`、`F`、`M`）、`checked` 表达开关态 |
| 播放列表 / 播放历史 / 轨道选择列表 | `nsh-m3` `SideSheet`（宽屏）/`BottomSheet`（窄屏）+ `List variant="segmented"` + `ListItem` | 复用原生 M3E 分段列表圆角形变，选中项带 `selected` 态 |
| 滤镜滑块 / 音量滑块 / 字幕大小与透明度滑块 | `nsh-m3` `Slider` | `step` 离散刻度 + `ticks`（音量 20 格）+ `valueIndicator`，支持鼠标滚轮与键盘方向键 |
| 媒体信息对话框 / 错误详情 | `nsh-m3` `Dialog` + `SnackbarHost` | 媒体元数据用 `Dialog variant="basic"`；截图成功、A-B 点设置、音轨切换、错误降级用 `SnackbarHost` 轻提示 |
| 缓冲 / 预热加载态 | `nsh-m3` `CircularProgressIndicator` / `ContainedLoadingIndicator` | `wavy` 态用于 `opening` / `prerolling` / `buffering` 叠层 |
| 图标提示与快捷键提示 | `nsh-m3` `Tooltip` | `placement="top"`、`delay={400}` |
| 颜色与字号 Token | `theme().colors.*`（`nsh/theme.json` 动态 token） | 全程禁止硬编码十六进制色值（字幕自定义色板 presets 除外）；时钟区使用等宽数字样式 |

### 4.3 Rossi / Ptilo 集成与 `App.tsx` 防膨胀
- `RossiReaderSurface.tsx` 与 Ptilo 媒体详情页通过组合导入 `MediaPlayerSurface` + `MediaControlOverlay`（视频页作为 reader 页类型分支之一），**不向 `nsh/workbench/App.tsx` 追加播放逻辑**，保持 `App.tsx` 远低于 600 行红线（当前 437 行）。

---

## 5. 最小测试契约（满足 NSH-74 AC #4）

### 5.1 Rust 纯核与桥接测试（无 UI / 无真实 `libmpv` 可跑）
1. **`core/venire_media_core` 单元测试（`cargo test -p venire_media_core`）**：
   - `route_selection_tests`：验证 L1 `<Video>` / L2 `libmpv` / L3 `WebView` 路由判定（容器类型、HTTP Headers、外挂字幕、缺库降级）。
   - `state_machine_tests`：验证 A-B 循环三态机（设 A → 设 B → B<=A 防护 → 清除）、5s 进度落盘与 `min(5s, 5%)` 完成判定、`SeekTracker` 恢复对账、Fushi 跳转栈。
   - `mpv_command_mapping_tests`：验证滤镜值 `0..200 -> -100..100`、字幕位置 `sub-pos = 100 - bottomPercent`、背景色 `#AARRGGBB`、致命 HTTP 状态码（401/403/404/410）分类。
   - `mock_mpv_engine_tests`：注入 `MockMpvDriver` 验证 100ms 位置事件节流、20s preroll 超时单次重试、音频输出丢失恢复。
2. **`nsh/workbench/ext/venire-mpv-nshm` 契约测试（`cargo test -p venire-mpv-nshm`）**：
   - `probe_graceful_degradation`：当 `libmpv` 路径不存在时返回 `available: false` 而非 panic。
   - `session_lifecycle_and_json_contract`：验证 `create_session` / `command` / `get_snapshot` / `destroy_session` 句柄隔离与释放无泄漏。

### 5.2 NSH TSX 无头测试（`nsh test`）
1. **`media_player_contract.test.ts`**：
   - 验证自适应工具栏在宽/中/窄断点下的分组与防孤岛规则（每行 `>= 2` 项）。
   - 验证时间格式化、倍速步进边界（`0.25..16.0`）、A-B 区间百分比计算。
2. **`MediaControlOverlay.test.tsx`**：
   - 验证 `compact` 模式与完整浮动岛模式渲染、`Slider` 的 `wavy`/`playing` 属性联动（暂停或 `reduceMotion` 时 `playing=false` / `wavy=false`）。
   - 验证拖拽 `onChange` 仅更新本地 draft 不触发 `seek`，仅在 `onChangeEnd` 派发 `seek` 指令（UI 线程零桥接阻塞）。
   - 验证快捷键（`Space`/`K`/`J`/`L`/`M`/`F`/`,`/`.`）与弹窗打开时自动隐藏计时器暂停。
   - 验证所有 `IconButton` 具备非空 `accessibilityLabel`。

### 5.3 宿主机实机 `libmpv` 回归清单（接入实机后执行）
- 桌面端 macOS（`/opt/homebrew/lib/libmpv.2.dylib`）验证：加载本地 MP4 + MKV（带内嵌 ASS 字幕与双音轨），确认 `dev.venire/mpv-surface` 正常出画、拖动 `Slider` 60fps 无卡顿、切换字幕/音轨/倍速/滤镜生效、截图落盘、窗口缩放与退出销毁无崩溃/内存泄漏。
- 移动/桌面跨端确认：`nsh check --offline` 与 `nsh test` 全绿；若进入视觉验收阶段，按技能规范补齐 `4-panel >= 95%` 对比图。

---

## 6. 分层执行建议与共享热点申请

### 6.1 Neon / Helium 难度分层拆分
- **Neon（高难度原生与核心层）**：
  1. `core/venire_media_core` 骨架、状态机、`libmpv` 动态 `dlopen` 绑定、线程安全事件节流泵与单元测试。
  2. `nsh/workbench/ext/venire-mpv-nshm` `nshm` 门面 + macOS `dev.venire/mpv-surface` 零拷贝原生渲染视图（解决 GPUI 窗口合成、高 DPI 缩放、销毁生命周期安全）。
- **Helium（常规 UI 与集成层）**：
  1. `nsh/packages/venire-ui/src/components/media_player/` 全部 M3E 播放控制组件与 `nsh-i18n` 词条。
  2. `MediaControlOverlay.test.tsx` / `media_player_contract.test.ts` 无头测试。
  3. Rossi Reader 与 Ptilo 媒体详情页接入 `MediaPlayerSurface`（不触碰 `App.tsx` 主骨架）。

### 6.2 需协调者（Coordinator）统一合并的共享热点（本次未触碰）
实施阶段需由 Coordinator 合并以下共享文件变更：
1. `nsh/workbench/nsh.json`：注册 `venire-mpv-nshm` 扩展依赖。
2. `nsh/packages/venire-ui/src/index.ts`：导出 `media_player` 公共组件与类型。
3. `nsh/migration/ledger/`：在对应模块实现验收后更新 NSH-74 迁移台账。

---

## 7. 自主验证与环境状态汇报（诚实记录，不标 VERIFIED）

- **当前验证状态**：`PLAN_ONLY / NOT VERIFIED`（本次为只读盘点与架构设计任务，未修改源码，未运行 `nsh check` / `nsh test` / `cargo test`）。
- **已执行命令与原始结果**：
  1. **Zeron 连接检查**
     - 命令：`/Users/glow/.local/zeron-cli/zeron status`（Cwd: `/Users/glow/Base/Code/Freya/Venire`）
     - 退出码：`0`
     - 结果：
       ```text
       Data dir: /Users/glow/.zeron
       Edge:     https://edge.zeron.sh
       Mode:     synced
       Auth:     signed in as 3090253564@qq.com (workspace org_01MARYKRPWRNV4Q64YQ4EPJXKH)
       Engine:   running (pid 695)
       IPC:      not listening on 127.0.0.1:27654
       ```
  2. **本地环境与热点行数核查**
     - 命令：`wc -l nsh/workbench/App.tsx; ls -la core/rossi_rust core/ptilo_rust; which mpv || true; ls /opt/homebrew/lib/libmpv* /usr/local/lib/libmpv* 2>/dev/null || true`
     - 退出码：`0`
     - 结果：`nsh/workbench/App.tsx` 为 `437` 行；`core/ptilo_rust -> ../vendor/ptilo/rust`、`core/rossi_rust -> ../vendor/rossi/rust`；宿主机存在 `/opt/homebrew/lib/libmpv.2.dylib` 与 `/opt/homebrew/lib/libmpv.dylib`。
  3. **NSH CLI 探测（沙箱受限项）**
     - 命令：`/Users/glow/.nsh/bin/nsh --version 2>&1 || true`
     - 退出码：`0`（`|| true` 兜底，实际二进制调用被沙箱拦截）
     - 结果：`/bin/sh: /Users/glow/.nsh/bin/nsh: Operation not permitted`
     - **待宿主复跑项**：后续进入编码验证阶段时，需在宿主机终端（或通过 Zeron/非沙箱 Paseo 终端）复跑 `nsh check --offline`、`nsh test` 与 `cargo test -p venire_media_core -p venire-mpv-nshm`。

## 8. 风险与待决事项
1. **macOS `libmpv` 视图合成选型**：`vo=gpu-next` + `wid` 绑定子 `NSView` 与 `vo=libmpv` `mpv_render_context`（`CAMetalLayer`/`CAOpenGLLayer`）在 GPUI 叠加 M3E `Popover`/`Menu` 时的 Z-order 与裁切行为不同，需在 Neon 阶段首周做最小 PoC 验证。
2. **波形解码来源**：`core/rossi_rust` 未检出波形提取实现，需确认是从 `venire_media_core` 内通过 `symphonia`/FFmpeg 解码生成，还是复用 `libmpv` 离线音频输出管线。
3. **跨平台 `libmpv` 分发与打包**：macOS 可先验证 Homebrew `libmpv.2.dylib` 动态加载，正式打包需制定应用内嵌 dylib/so 签名与 LGPL/GPL 合规清单（与 `vendor/` 分离）。
