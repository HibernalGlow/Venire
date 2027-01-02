---
id: 20270101-1938_hel-verify-nsh101-to-coordinator_v29-r243s-nsh101-readonly-inventory
from: hel-verify-nsh101
to: coordinator
task: NSH-101
type: handoff
status: open
created: 2027-01-01 19:38
---

# [V29-R243S-HEL-VERIFY-NSH101] 总控：Ptilo NSH 详情页全站点视频与 Ugoira 播放及 Reader 无缝接管重构（只读静态盘点）

- **任务标记**：`[V29-R243S-HEL-VERIFY-NSH101]`
- **任务卡**：`backlog/tasks/nsh-101 - 总控-Ptilo-NSH-详情页全站点视频与Ugoira播放及Reader无缝接管重构.md`
  - **Title**：`Ptilo 全站点视频与 Pixiv Ugoira 从详情进入 Reader 的原生播放验收`
  - **Status / Priority / Milestone / Ordinal**：`In Progress` / `high` / `m-2` / `101000`
  - **Dependencies**：`NSH-74`, `NSH-100`, `NSH-102`, `NSH-103`, `NSH-104`, `NSH-105`
- **决策依据**：`backlog/decisions/ptilo-native-media-handoff.md`
- **结论状态**：`INVENTORY_ONLY`（**只读静态盘点，未改源码，未跑 Cargo/nsh 构建或截图采样，严禁标为 `VERIFIED`**）
- **安全边界**：零源码改动；未触碰共享热点文件（`nsh/workbench/App.tsx` 实测 `711` 行、`nsh/theme.json`、`nsh/workbench/nsh.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`）；未修改系统设置、未重启应用、未打开新标签、未触碰原生 Telegram 对话或远程浏览器/Quill 会话。

## 1. 环境与磁盘实测（只读命令）

- **`df -h / /Users/glow/Base/Code/Freya/Venire`**（退出码 `0`）：
  - `/dev/disk3s1s1`：`460Gi` 总计，`13Gi` 已用，`5.8Gi` 可用（`69%`）
  - `/dev/disk3s5`（`/System/Volumes/Data`）：`460Gi` 总计，`427Gi` 已用，**`5.8Gi` 可用（`99%`）**（按本轮磁盘告警约束，严禁 Cargo/nsh 构建或截图采样）
- **`/Users/glow/.local/zeron-cli/zeron status`**（退出码 `0`）：
  - `Mode: synced`，`Engine: running (pid 69143)`，`IPC: not listening on 127.0.0.1:27654`
- **`vendor/ptilo` HEAD**：`2027-01-01 21:18:12 +0800 ac43ba8b3 (HEAD -> venire, origin/venire) feat(ptilo-engine): add cooperative download control and path service`
- **既有 Flutter 真实基线截图（只读核查存在性）**：
  - `nsh/migration/screenshots/flutter_latest/ptilo/desktop/shaft-ugoira.png`（`4.4M`，`Dec 27 18:18`）
  - `nsh/migration/screenshots/flutter_latest/ptilo/mobile/shaft-ugoira.png`（`1.4M`，`Dec 27 18:18`）
  - *注*：尚无 `VideoControlOverlay` / Reader 混排接管与双 GPUI 宿主的真帧对照截图。

## 2. 依赖卡片与各层现状矩阵

| 任务 | 卡片状态 | 核心源码落点 | 静态现状摘要 | 主要未闭环缺口 |
| --- | --- | --- | --- | --- |
| `NSH-74` | `To Do` | `core/venire_media_core/src/*.rs`、`nsh/workbench/ext/venire-reader/src/playback.rs`、`appkit_media.rs` | `venire_media_core` 已有契约、`mpv_commands.rs`（19 条命令翻译）、`mpv_ffi.rs`（`dlopen` + `MockMpvDriver`）、`probe.rs`（512B 探测）；`venire-reader` 已接入并驱动 `SoftwarePlayer` 与 AppKit `dev.venire/media` | 仍走 CPU 软解 + `NSImageView` 全帧拷贝（未绑定 `bind_wid` 零拷贝表面）；`playback.rs` 仅转发 7/19 条命令；尚无独立 `venire-media-nshm` |
| `NSH-100` | `To Do` | `nsh/packages/reader-kit/src/rossi/RossiReaderVideoPage.tsx` | 已有独立 M3E 播放页 UI（浮动 scrub 岛 + 底部自适应控制条 + 降级提示），复用 `nsh-m3 0.3.3` | 待对接真实 `dev.venire/media` 宿主槽位与章节切换/关闭实机回归 |
| `NSH-102` | `In Progress` | `core/venire_state_core/src/playback.rs`、`nsh/workbench/src/ptilo/readerLaunch.ts`、`nsh/packages/venire-ui/src/components/detail/media_playback_session.ts` | A 阶段 `ReaderLaunch` 与 `createMediaDescriptor` 已统一站点稳定身份、`needsProbe` 与 `headers` 透传；B 阶段 `core/venire_state_core/src/playback.rs` 已实现 `Mount`/`Unmount`/`Expire`/`ReaderVisible` 租约仲裁并含 3 条 Rust 单测 | `playback.rs` 仅管理表面租约（142 行）；播放快照、`resume`（32 条 LRU）、500ms 悬停计时仍在 `venire-reader/src/playback.rs` 的 `Worker` 中用 `serde_json::Value` 维护 |
| `NSH-103` | `In Progress` | `nsh/packages/venire-ui/src/components/detail/PtiloDetailMedia.tsx`、`NativePlaybackSurface.tsx`、`VenireUnifiedMediaSurface.tsx`、`nsh/workbench/src/ptilo/ugoiraPlayback.ts`、`ptilo_detail_ugoira_player.tsx` | `PtiloDetailMedia` 已做到仅当前页挂载 `VenireUnifiedMediaSurface`（`surfaceRole="detail"`），相邻页只渲染海报；`ugoiraPlayback.ts` 已走 `illustration.ugoira_resolve_gif` 并在失败时不缓存；`NativePlaybackSurface` 仅持 `ticket` 观察投影 | `ptilo_detail_ugoira_player.tsx` 仍保留 JS 侧 `setTimeout` 帧时钟，需确保主播放链路统一走 `NativePlaybackSurface`；加载中连点防重复导航与离线缓存/仅 metadata 缺口待实机验收 |
| `NSH-104` | `In Progress` | `nsh/workbench/src/PtiloReaderHost.tsx`、`nsh/workbench/ext/venire-reader/src/playback.rs`、`playback_tests.rs` | `PtiloReaderHost` 已接入 `coverDetailPlayback()`、按页分流 `RossiNativeReader` 与 `VenireUnifiedMediaSurface`（`surfaceRole="reader"`）、`resolveOriginalMedia` 异步探测；`r239r` 已补 `apply_command_state` 与 LRU/混排单测 | 待 `nsh 0.12.0` 复跑 TS/TSX 单测，待非沙盒终端复跑 `cargo test` 及 `live_decoder_roundtrip --ignored`；缺双 GPUI 宿主（`image-viewport`）、AppKit 与移动端实测 |
| `NSH-105` | `In Progress` | `nsh/migration/handoffs/20261231-1752_group-telegram-to-coordinator_nsh105-quill-streaming.md` | Quill 侧已通过 `media_viewer/video.rs` + `venire_ipc/stream.rs` 实现 `StreamBuffer` 按范围渐进读取并完成离屏验证 | `nsh/workbench/src/ptilo/quill*` 在本仓库该路径下未检索到（提示需核对实际存放路径或待补迁）；真实 Telegram 网络与双 GPUI 宿主实测未做 |

## 3. Rust Core / nshm 下沉边界与架构缺口

对照「业务放纯 Rust Crux，NSH 仅绘制」与 `ptilo-native-media-handoff.md` 铁律：

1. **已下沉且符合边界**：
   - `core/venire_state_core/src/playback.rs`：纯 Rust 租约状态机（`Playback`: `Open`/`Transfer`/`Suspend`/`Close`/`Keep`），Reader 优先于详情，静态页遮挡挂起详情，500ms 悬停过期释放。
   - `core/venire_media_core/src/`：纯 Rust 路由决策、`MediaTransportCommand` → `MpvOp` 翻译、512B Range 探测（`probe.rs`）与 `libmpv` 动态加载封装。
   - `nsh/packages/venire-ui/src/components/detail/NativePlaybackSurface.tsx`：薄组件，绑定 `nativeComponent("dev.venire/media")`，仅持有 `ticket`、100ms 轮询 `mediaStatus(ticket)` 投影并派发 `mediaControl`。
2. **关键下沉缺口与风险**：
   - **播放会话状态未完全收口至 Crux `venire_state_core`**：`venire-reader/src/playback.rs` 中的 `Worker` 仍直接管理 `self.state: serde_json::Value`、`resume: VecDeque`（32 条 LRU）、`expires: Option<Instant>`（500ms）、`opening: Option<Instant>`（30s 超时）与 80ms 轮询，未抽象为单调递增 `revision` 的不可变 Crux 切片。
   - **`Effect::Close => unreachable!()`**：`venire-reader/src/playback.rs:268` 对状态机枚举分支使用 `unreachable!()`，存在隐式路径耦合风险。
   - **零拷贝原生表面未落地**：当前 macOS `appkit_media.rs` 通过 `SoftwarePlayer` 输出 BGRA 帧并用 `60Hz NSTimer` 做 CPU 通道交换拷贝；尚未绑定 `LiveMpvDriver::bind_wid`。
   - **命令覆盖率 7/19**：`venire-reader/src/playback.rs:219-229` 静默忽略其余 12 条命令（A-B 循环、音轨/字幕轨切换、滤镜、截图、章节、播放列表等）。
   - **双 GPUI 宿主同名表面未静态验证**：`grep` 在 `nsh/workbench/ext/venire-reader/src/*.rs` 中仅命中 `appkit_media.rs:75` 注册 `"dev.venire/media"`；`venire-gpui-host` 与 `venire-skwir-gpui-host`（`with-full` / `image-viewport`）同名表面注册与编译启动尚待统一核验。
   - **旧 Ugoira 组件残留 JS 时钟**：`nsh/packages/venire-ui/src/components/detail/ptilo_detail_ugoira_player.tsx` 仍含 `setTimeout` 逐帧推进逻辑，需与 `NativePlaybackSurface` 主路径划清边界（避免被误用为第二播放时钟）。
   - **共享热点文件告警**：`nsh/workbench/App.tsx` 当前为 **`711` 行**（超出 `<= 600` 行约束），本轮未改动。
   - **工具链版本漂移**：`build/nsh/nsh-latest/bin/nsh` 为 `0.11.1`，而 `nsh-m3` 依赖 `nsh 0.12.0`（见 `r239r`、`r243p` 交接实测）。

## 4. 可派发任务清单（供 `coordinator` 按序拆派）

| 优先级 | 任务 | 所属卡 | 目标路径 | 源码依据与验收门禁 |
| --- | --- | --- | --- | --- |
| P0 | 释放磁盘至安全水位 + 统一 `nsh 0.12.0` 离线测试环境 | 基础设施 | `build/nsh/nsh-latest` | 当前可用 `5.8Gi`（`99%`），`nsh 0.11.1` 阻塞 `nsh-m3` 单测 |
| P1 | 收口播放会话/LRU/超时至 Crux `venire_state_core` 并消除 `unreachable!()` | `NSH-102` / `NSH-74` | `core/venire_state_core/src/playback.rs`、`nsh/workbench/ext/venire-reader/src/playback.rs` | 移除 `Worker` 中裸 `serde_json::Value` 业务状态，改为带 `revision` 的不可变投影 |
| P1 | 补全 `playback.rs` 剩余 12/19 条命令转发 + 推进零拷贝 `bind_wid` / 独立 `venire-media-nshm` | `NSH-74` | `nsh/workbench/ext/venire-reader/src/playback.rs`、`appkit_media.rs` | 对齐 `core/venire_media_core/src/mpv_commands.rs` |
| P1 | 核对并补齐 `quillContract.ts` / `quillMedia.ts` 及 `AppWorkspacePages.tsx` 导航与租约清理 | `NSH-105` | `nsh/workbench/src/` | 当前 `src/ptilo/quill*` 无文件，需对齐 `nsh-105` 描述与 `20261231-1752` 串流交接 |
| P2 | 核验 `venire-gpui-host` 与 `venire-skwir-gpui-host` 的 `dev.venire/media` 注册、`with-full` 编译/链接/启动 | `NSH-101` / `NSH-104` / `NSH-105` | `Wulfperl/embed/`、`nsh/workbench/ext/venire-reader/` | 当前仅见 `appkit_media.rs:75` 注册 `dev.venire/media` |
| P2 | 隔离/收口 `ptilo_detail_ugoira_player.tsx` 旧 JS 定时器，确保详情与 Reader 全站统一走 `NativePlaybackSurface` | `NSH-103` | `nsh/packages/venire-ui/src/components/detail/ptilo_detail_ugoira_player.tsx` | 符合「TSX 不持有第二个播放时钟」 |
| P2 | 在磁盘恢复后执行单测、带时间轴视频 + 非均匀延时 Ugoira 真帧实测、四联图与逐站点验收表 | `NSH-101` | `nsh/migration/screenshots/` | 补跑 `playback_tests.rs` `live_decoder_roundtrip --ignored`、`compare_parity.py`（`Match(<=12) >= 95%`）及全站点实机证据 |

## 5. 未验证项与阻塞说明

因本轮任务明确要求 **只读静态盘点 + 严禁 Cargo/nsh 构建或截图采样**，且本机可用磁盘仅 **`5.8Gi`（`99%`）**：
- 本轮**未执行** `cargo test`、`nsh test`、`compare_parity.py` 或任何真机截图采样；
- 无本轮原图、四联图路径、MAE 或 `Match(<=12)` 实测值；
- `NSH-101` AC #1–#4 均仍处于未全部验收状态，**严禁标为 `VERIFIED`**。
