# V29-R243P-HEL-VERIFY-NSH74：`venire_media_player` MPV 原生模块接入与 M3E 播放控制 UI 迁移（只读静态盘点）

- **任务标记**：`[V29-R243P-HEL-VERIFY-NSH74]`
- **任务卡**：`backlog/tasks/nsh-74 - venire_media_player-MPV-原生模块接入与-M3E-播放控制-UI-迁移.md`
  - **ID / 标题**：`NSH-74` — `venire_media_player（libmpv）原生模块接入与 M3E 播放控制 UI 迁移`
  - **状态 / 优先级 / 依赖**：`To Do` / `medium` / `NSH-60`, `NSH-61`
- **日期**：2027-01-01
- **结论状态**：`INVENTORY_ONLY`（**只读静态盘点，未改源码，未跑 Cargo/nsh 构建或截图采样，严禁标为 `VERIFIED`**）
- **安全边界**：零代码修改；未触碰 `App.tsx`（实测 `711` 行）、`nsh/theme.json`、`nsh/workbench/nsh.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、系统设置或 Telegram 会话；未重启应用、未打开新标签、未提交 git。

## 1. 环境与磁盘实测（本轮只读命令）

- **`df -h / /Users/glow/Base/Code/Freya/Venire`**（退出码 `0`）：
  - `/dev/disk3s1s1`：`460Gi` 总计，`13Gi` 已用，`5.8Gi` 可用（`69%`）
  - `/dev/disk3s5`（`/System/Volumes/Data`）：`460Gi` 总计，`427Gi` 已用，**`5.8Gi` 可用（`99%`）**（较 `r242a` 时 `7.9Gi` 进一步收紧，按约束严禁执行 Cargo/nsh 构建或截图采样）
- **宿主机 `libmpv` 动态库**（退出码 `0`）：
  - `/opt/homebrew/lib/libmpv.2.dylib -> ../Cellar/mpv/0.42.0_1/lib/libmpv.2.dylib`
  - `/opt/homebrew/lib/libmpv.dylib -> ../Cellar/mpv/0.42.0_1/lib/libmpv.dylib`
- **NSH CLI 版本**：
  - `build/nsh/nsh-latest/bin/nsh --version` → `nsh 0.11.1 (9b9260c)`
  - `/Users/glow/.nsh/bin/nsh --version` → 沙盒内 `Operation not permitted`（`r242a` 曾实测为 `0.12.0 (7b4d3a7)`）
- **共享热点文件实测**：
  - `nsh/workbench/App.tsx`：**`711` 行**（超出 `<= 600` 行约束，本轮未改动，提请 `coordinator` 关注）
  - `nsh/workbench/nsh.json`：已注册 `venire-reader`、`venire-ptilo-native`、`venire-wulfperl-native`、`venire-breeze-native`、`venire-skwir-native`、`venire-quill-native`、`venire-novel-nshm`、`venire-bubbles-nshm`、`venire-state-nshm` 与 `nsh-m3`，**未注册 `venire-media-nshm`**。
  - `nsh/workbench/ext/`：共 12 个目录，**尚无 `venire-media-nshm`**。

## 2. 最新 OpenSpec / Backlog 规范与原版源码基线

- **最新 Spec 依据（原 `openspec/` 已迁移至 `backlog/`）**：
  - 现行 long-lived spec：`backlog/docs/specs/reactive-action-glow.md`（规定 `VenireMediaPlayerShell` / `VideoPageSurface` 集成 `VenireActionGlowLayer` 并受 `VenireMotionTier` 门控）。
  - 历史归档变更：`backlog/archive/openspec-changes/` 中与媒体播放相关条目包括：
    - `preserve-video-session-on-reader-handoff`（`ReaderPlaybackSurface` 稳定媒体身份与 Reader 所有权）
    - `fix-embedded-video-reader-chrome`（`ReaderVideoControlsScope` 与窗口拖动区）
    - `add-yoin-action-glow-and-motion-tier-spec`（19 种动作光效、`_GlowTransportGroupHook`）
    - `integrate-rosier-into-wulfperl`（明确不移植 ROSIER `mpv.rs`/`video.rs` 与编译期 `libmpv`）
    - `add-ptilo-x-timeline-ui` / `add-ptilo-telegram-ui`（共享 `venire_media_player` 视频表面与静音播放校验）
- **Flutter 原版源码规模**：`flutter/packages/venire_media_player/lib/` 共 **`43` 个 `.dart` 文件**。
- **现有 Flutter 真实截图基线**：`nsh/migration/screenshots/flutter_latest/ptilo/desktop/` 下仅存在 **`settings-fushiMedia.png`**，**无任何 `VideoControlOverlay` / 播放控制条真实截图**。

## 3. 核心新发现：NSH 侧 MPV 现状与实际接入边界（修正 `r238i` 陈旧认知）

`venire_media_core` **并非孤立未接线 crate**，目前已由 `nsh/workbench/ext/venire-reader/` 实际接入并驱动软件渲染路径，但与 NSH-74 完整目标仍有明确差距：

### 3.1 Rust Core 源码规模（总计 `2,096` 行）

| 文件 | 行数 | 职责边界 |
| --- | ---: | --- |
| `core/venire_media_core/src/contracts.rs` | 403 | 路由/传输/字幕/滤镜/A-B/快照等 serde 契约 |
| `core/venire_media_core/src/mpv_commands.rs` | 421 | `19` 条 `MediaTransportCommand` ↔ `MpvOp` 翻译与 L1/L2/L3 路由 |
| `core/venire_media_core/src/mpv_ffi.rs` | 407 | `dlopen`/`dlsym` 动态加载 `libmpv`、`LiveMpvDriver`（含 `bind_wid`）与 `MockMpvDriver` |
| `core/venire_media_core/src/lib.rs` | 243 | 对外导出与 4 条核心单测 |
| `core/venire_media_core/src/engine.rs` | 192 | `MediaPlayerSession` 与 100ms 位置节流 |
| `core/venire_media_core/src/software.rs` | 163 | `SoftwarePlayer`（`mpv_render_context` `"sw"` 模式输出 BGRA 帧） |
| `core/venire_media_core/src/probe.rs` | 125 | `classify` / `inspect`（`http-probe` feature，Bounded 512B 探测） |
| `core/venire_state_core/src/playback.rs` | 142 | NSH-102 Surface lease 状态机（`Mount`/`Unmount`/`Expire`/`ReaderVisible`） |

### 3.2 实际已接入路径（`venire-reader`）
- `nsh/workbench/ext/venire-reader/Cargo.toml:23`：已依赖 `venire_media_core`（`features = ["http-probe"]`）。
- `nsh/workbench/ext/venire-reader/src/lib.rs:238`：已调用 `venire_media_core::probe::inspect(&src, &headers)`。
- `nsh/workbench/ext/venire-reader/src/playback.rs`：
  - 通过后台 `Worker` 线程串行驱动 `SoftwarePlayer` 与 `venire_state_core::playback::Playback`。
  - 调用 `translate_transport_command` 下发命令。
- `nsh/workbench/ext/venire-reader/src/appkit_media.rs`：
  - 在 macOS 注册原生组件 **`dev.venire/media`**（`NSImageView` + `60Hz NSTimer` 从 `playback::frame` 读取 `Arc<Frame>` 并 CPU 做 BGRA→RGBA `swap(0, 2)` 拷贝绘制）。

### 3.3 NSH TS/TSX 现状
- `nsh/packages/venire-ui/src/components/media/` 共 **`22` 个文件**（契约 `media_player_controls_contract.ts`、`media_player_mpv_types.ts`、`media_player_mpv_ops.ts` 及 `extra_views_*.tsx` 等复用 `nsh-m3 0.3.3` 的播放控制 UI 映射）。
- `r242a` 已记录 3 套纯 TS 契约单测（`19 pass, 0 fail`）与 `venire_media_core` 单测（`5 passed`）通过。

## 4. 关键架构缺口与风险（对照铁律 & NSH-74 AC#1–#4）

1. **零拷贝原生表面未落地（AC#2 缺口）**：
   - `venire-reader/src/playback.rs` 使用 `SoftwarePlayer`（CPU 软渲染 `bgr0` 帧），且 `appkit_media.rs` 每帧执行 `copy_from_slice` + `chunks_exact_mut(4)` 通道交换，与 NSH-74 “保持视频帧/纹理走原生视频表面句柄，严禁跨桥拷贝帧数据” 目标不一致（虽未跨 JS 桥，但存在 CPU 软解与全帧拷贝开销）。
2. **`venire-reader/src/playback.rs` 仅转发 7/19 条命令（AC#2 缺口）**：
   - `playback.rs:219-229` 仅放行 `Play` / `Pause` / `Seek` / `SetRate` / `SetMuted` / `SetVolume` / `SetLoopFile`，其余 12 条（`SetAbLoop`、音轨/字幕轨、字幕样式、滤镜、截图、章节、播放列表等）直接 `return Ok(())` 静默丢弃。
3. **业务状态切片未完全收口至 Crux `venire_state_core`（架构铁律缺口）**：
   - `core/venire_state_core/src/playback.rs` 目前仅承载 NSH-102 Surface lease（142 行）；播放会话状态（`self.state: serde_json::Value`、`resume: VecDeque` 32 条断点恢复缓存、80ms 轮询与 500ms 过期计时）仍散落在 `venire-reader/src/playback.rs` 的 `Worker` 中，未收敛为不可变 `revision` 单调递增的 Crux 切片。
   - `playback.rs:268` 的 `Effect::Close => unreachable!()` 依赖调用路径隐式约束，状态机穷举不安全。
4. **独立 `venire-media-nshm` 薄适配层缺失**：
   - `nsh/workbench/ext/venire-media-nshm/` 尚未建立，`nsh/workbench/nsh.json` 未注册。当前媒体探测与播放均耦合在 `venire-reader` 内。
5. **工具链与离线测试阻塞**：
   - `build/nsh/nsh-latest/bin/nsh` 仍为 `0.11.1`，与 `nsh-m3` 要求的 `0.12.0` 不一致；`nsh 0.12.0` 在离线模式下又受 `ort-sys` 缺少 `libonnxruntime` 阻塞（沿用 `r242a` 实测）。
6. **UI 基线与验证缺口（AC#3/#4 缺口）**：
   - `flutter_latest/ptilo/{desktop,mobile}/` 缺少真实 Flutter 播放控制覆盖层（`VideoControlOverlay`）截图，无法产出现实四联图 / MAE / `Match(<=12)`。
   - `active_video_scope.dart` 与 `animation_progress_bar.dart` 尚待确认/补齐；`VenireActionGlowLayer` 与 `VenireMotionTier` 在 NSH 播放器的接线尚未完成帧序列核验。

## 5. 可派发任务清单（供 `coordinator` 按序拆派）

| 优先级 | 任务建议 | 目标目录 / 负责人边界 | 源码依据 |
| --- | --- | --- | --- |
| P0 | **释放磁盘 + 统一 NSH 0.12.0 工具链**（解决 `nsh-latest` 版本漂移与 `ort-sys` 离线链接） | 构建环境 / `coordinator` | `build/nsh/nsh-latest/bin/nsh` (`0.11.1`) vs `r242a` `nsh 0.12.0` |
| P1 | **拆出独立 `nsh/workbench/ext/venire-media-nshm/` 薄适配 crate**（条件编译 `#[cfg(target_os = "macos")]` 绑定 `LiveMpvDriver::bind_wid` 到 `NSView`/`CAMetalLayer`，替换 CPU `SoftwarePlayer` 全帧拷贝路径） | `nsh/workbench/ext/venire-media-nshm/`；由 `coordinator` 统一注册 `nsh/workbench/nsh.json` | `core/venire_media_core/src/mpv_ffi.rs`、`venire-reader/src/appkit_media.rs` |
| P1 | **补全 19/19 条命令转发与安全状态机**：放行剩余 12 条命令（A-B、轨切换、字幕样式、滤镜、截图、章节、播放列表等），消除 `Effect::Close => unreachable!()` | `venire-reader/src/playback.rs`（或迁移至 `venire-media-nshm`） | `venire-reader/src/playback.rs:219-268`、`core/venire_media_core/src/mpv_commands.rs` |
| P2 | **播放状态下沉至 Crux `core/venire_state_core/src/playback.rs`**：将 `resume` 队列、播放快照、缓冲/错误/过期状态收敛为 `Event → Model → Effect → ViewModel` 单调递增 `revision` 切片，避免 `serde_json::Value` 散落 | `core/venire_state_core/src/playback.rs` | `core/venire_state_core/src/playback.rs`、`venire-reader/src/playback.rs:141-152` |
| P2 | **补齐 M3E 播放控制 UI 基线与动效核验**：采集桌面/移动端真实 Flutter `VideoControlOverlay` 与 NSH 四联对照图（`compare_parity.py`，要求 `Match(<=12) >= 95%`），核验 `reactive-action-glow` 门控与 `active_video_scope`/`animation_progress_bar` 缺口 | `nsh/packages/venire-ui/src/components/media/`、`nsh/migration/screenshots/` | `backlog/docs/specs/reactive-action-glow.md`、`flutter_latest/ptilo/desktop/` |
| P2 | **关注热点文件 `App.tsx` 行数回落**（当前 `711` 行 > `600` 行） | `coordinator` 统筹 | `nsh/workbench/App.tsx` |

## 6. 未验证项声明

因本轮任务明确要求 **只读静态盘点 + 严禁 Cargo/nsh 构建或截图采样**，且本机可用磁盘仅 **`5.8Gi`（`99%` 已用）**：
- 本轮**未执行** `cargo test`、`nsh test`、`compare_parity.py` 或任何实机截图采样；
- 无本轮原图、四联图路径、MAE 或 `Match(<=12)` 实测值；
- 严禁将 `NSH-74` 标记为 `VERIFIED`。
