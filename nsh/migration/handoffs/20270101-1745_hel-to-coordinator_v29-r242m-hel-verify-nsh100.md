---
id: 20270101-1745_hel-to-coordinator_v29-r242m-hel-verify-nsh100
from: hel
to: coordinator
task: NSH-100
type: handoff
status: open
created: 2027-01-01 17:45
---

# Handoff: `[V29-R242M-HEL-VERIFY-NSH100]` — NSH-100 只读功能盘点（Rossi Reader 视频页）

- **结论状态**：`PARTIAL`（只读盘点完成；**严禁标 `VERIFIED`**，原因见第 5 节）
- **任务卡核对**：`NSH-100` (`Rossi Reader 视频页`)，status `To Do`，ordinal `100000`，milestone `m-2`，dependencies `NSH-93` / `NSH-74`，priority `medium`。
  - AC #1：验证切页后停止播放、回到原页和关闭会话释放资源，缺少 libmpv 时保留可用导航。
  - AC #2：补齐后端、桥接和 Reader 交互回归，附上实机验收证据。
- **本轮约束执行**：零代码修改、零共享热点文件修改、零 Cargo/nsh 构建（本机 `/` 可用 `4.6Gi`）、未触碰 Telegram / Quill。

## 摘要

对照 Flutter 原版 `venire_media_player`、最新 OpenSpec / `backlog/docs/specs/` 与 `backlog/decisions/ptilo-native-media-handoff.md`，盘点 Rossi Reader 视频页的入口、播放控制、手势、UI 状态与后端契约。`core/venire_state_core/src/domain/rossi_video_page.rs`（888 行，已注册于 `domain/mod.rs`）已补齐纯 Rust Crux 状态机与手势事件，但仍与 `NSH-102` 既定单解码器租约契约（`playback.rs` + `dev.venire/media`）存在平行生命周期分叉，且 `RossiReaderVideoPage.tsx` 仍未导出、未挂载到 `RossiReaderView.tsx` / `App.tsx`。

## 1. Flutter 原版与最新 OpenSpec 功能盘点（源码依据）

Flutter 原版基线提交：`2026-12-26 13:16:34 +0800 697fae66 feat(unified): Android MLKit 翻译、媒体控件与通知适配`。

| 维度 | Flutter 原版 / 最新 Spec 能力 | 源码与 OpenSpec 依据 |
|---|---|---|
| **入口与会话接管** | 详情页与 Reader 共享同一播放会话/表面（按媒体身份匹配，不重建活动 transport）；混合媒体保留视频页类型且不误入图片解码；网络视频在本地查找为空时直接播放原 URL | `video_page_surface.dart` (`VideoPageSurface`, `playbackHandoff`, `ReaderVideoControlsScope`, `ActiveVideoScope`)、`video_surface_portal.dart`；归档 change：`preserve-video-session-on-reader-handoff`、`add-webpage-media-reader-handoff`、`fix-telegram-mixed-media-reader` |
| **底部控制条与适应布局** | 浮动 `scrubIsland` + `_AdaptiveVideoToolbar`（宽屏单行/中屏双行/窄屏防孤儿折行）；`compactControls` 精简单行模式；右上角下载、Fushi 工具、外部窗口与后端切换迁入底部控制条；显示当前活动后端 Pill（`Rossi` / `Fushi` / `WebView`） | `video_control_overlay.dart`、`parts/video_overlay_toolbar_part.dart`、`parts/video_page_controls_part.dart`；归档 change：`fix-embedded-video-reader-chrome` |
| **核心播放与调优面板** | 播放/暂停、倍速（`0.5/1.0/1.5/2.0x` + `0.25~16x` 滑块 + `1x ⇄`）、音量/静音、循环模式（list/single/none）、A-B 循环与清除、逐帧步进（±1 帧）、Seek 模式、纯音频模式、字幕轨选择 + 延迟（`-0.5s/-0.1s/0/+0.1s/+0.5s`）+ 样式（字号/背景透明度/底部位置/5 色圆点/大黄字预设）、音轨切换、画质滤镜（亮度/对比度/饱和度）、截图、下载、PiP 画中画、信息/播放列表/历史面板 | `video_control_overlay.dart`、`parts/video_overlay_panels_part.dart`、`parts/video_page_controls_part.dart` |
| **手势与快捷键** | 画面三区点按（左 25% 快退、中 50% 播停、右 25% 快进）；长按加速（`_withFushiHoldSpeed`）；`InteractiveViewer` 缩放平移（`1.0~4.0x`）；键盘快捷键（`Space`/`K` 播停、`J`/`L`/左右快退快进、`,`/`.` 逐帧、`[`/`]` 章节、上下音量、`M` 静音、`F` 全屏、`Alt+Left/Right`/`Backspace` Fushi 跳转） | `video_page_surface.dart`（`_tapZones`、`_handleKeyEvent`、`_buildVideoCanvas`） |
| **UI 状态与动效** | `_controlsVisible`、`autoHideMilliseconds` 自动隐藏计时器、`_pinned` 置顶、`_pip`、`_panelsOpen`、缓冲/失败/重试视图、`_waveform` 波形条、`_sidecarSubtitles`；集成 `VenireActionGlowLayer` / `VenireActionGlowSignal`（受 `VenireMotionTier` 门控，低动效零负载） | `video_page_surface.dart`、`backlog/docs/specs/reactive-action-glow.md` (`doc-11`) |
| **NSH 后端与交接架构** | 详情与 Reader 共用原生表面 `dev.venire/media`（`ticket`、`mediaKey`、`owner: "reader"`）；`core/venire_state_core/src/playback.rs` 仲裁租约（`Reader` 优先、同源 `Transfer(ticket)` 零重载交接、`Suspend` 立即暂停 + 500ms 宽限期 `Expire -> Close`）；`venire-reader/src/playback.rs` 后台线程持有唯一 `SoftwarePlayer` 与播放时钟，LRU 32 条仅存参数与时间；`appkit_media.rs` 注册同名 AppKit 表面 | `backlog/decisions/ptilo-native-media-handoff.md`、`core/venire_state_core/src/playback.rs`（142 行）、`nsh/workbench/ext/venire-reader/src/playback.rs`（445 行）、`nsh/workbench/ext/venire-reader/src/appkit_media.rs`（110 行）、`nsh/packages/venire-ui/src/components/detail/NativePlaybackSurface.tsx` |

## 2. NSH 现状与缺口清单

当前仓库已有资产（均为独立草稿或未接线状态）：
- `core/venire_state_core/src/domain/rossi_video_page.rs`（888 行，已声明于 `domain/mod.rs`）+ `rossi_video_page_tests.rs`（235 行）：含 Crux 风格 `Event -> Model -> Vec<Effect> -> ViewModel`、`revision` 递增，覆盖生命周期与手势事件。
- `nsh/packages/reader-kit/src/rossi/rossi_video_page_contract.ts`（588 行）：纯 TS 平行状态机草稿（复用 NSH-74 `media_player_controls_contract.ts`）。
- `nsh/packages/reader-kit/src/rossi/RossiReaderVideoPage.tsx`（318 行）：复用 `nsh-m3 0.3.3` 组件与 `useVenireExpressiveTheme()` 语义色。
- 测试文件：`nsh/packages/reader-kit/src/rossi/RossiReaderVideoPage.test.tsx`（182 行）、`nsh/workbench/RossiReaderVideoPage.test.tsx`（180 行）。

| 优先级 | 缺口 / 风险 | 具体证据 |
|---|---|---|
| **P0** | **平行状态机与 NSH-102 租约契约分叉** | `rossi_video_page.rs` / `rossi_video_page_contract.ts` 自行维护 `handle_released`、`ReleaseHandle`、离开暂停返回 `seek` 补偿及悬空路由目标 `L2_LIBMPV_NSHM`；而 NSH-102 要求走 `dev.venire/media` + `playback.rs` 唯一解码器与时钟、`Transfer(ticket)` 零重载交接。 |
| **P0** | **未导出、未挂载到阅读器主链路** | `nsh/packages/reader-kit/src/rossi/index.ts` 未导出 `RossiReaderVideoPage`；`RossiReaderView.tsx` 对 `video` 零命中；`nsh/workbench/App.tsx`（711 行，未改动）未引用。 |
| **P0** | **未接入真实 `dev.venire/media` 表面** | `dev.venire/media` 目前仅被 `nsh/packages/venire-ui/src/components/detail/NativePlaybackSurface.tsx` 挂载；`RossiReaderVideoPage.tsx` 仅留可选 `renderNativeVideoHost` 回调，默认渲染占位提示。 |
| **P1** | **控制条与二级面板缺失** | 缺活动后端 Pill（Rossi/Fushi/WebView）、`compactControls` 精简模式、字幕轨/延迟/样式面板、音轨切换、亮度/对比度/饱和度滤镜、A-B 循环 UI、逐帧步进、PiP、信息/播放列表/历史、截图/下载/Fushi 工具菜单、窄屏自适应折行。 |
| **P1** | **手势与快捷键未在 TSX 层接线** | `rossi_video_page.rs` 已定义 `SingleTap` / `DoubleTap` / `LongPressStart/End` / `HorizontalDrag` / `VerticalDrag`，但 `RossiReaderVideoPage.tsx` 未绑定手势识别派发、1.0~4.0x 缩放平移与键盘快捷键。 |
| **P1** | **动效与光效未接线** | 未接入 `VenireActionGlowLayer` 与 `VenireMotionTier` 门控（`doc-11`）。 |
| **P2** | **共享桥接 / 测试基建阻塞** | `rossi_video_page.rs` 尚未见 `nsh/workbench/ext/venire-reader/` 的直接引用；`nsh` 工具链版本不匹配且沙箱无宿主执行权限（见第 4 节）。 |

## 3. 可派发迁移清单（建议顺序）

1. **契约收敛（纯 Rust Core + 桥接）**：以 `core/venire_state_core/src/playback.rs` 与 `nsh/workbench/ext/venire-reader/src/playback.rs` 为唯一解码器/时钟/租约权威，收敛 `core/venire_state_core/src/domain/rossi_video_page.rs` 中与 `NSH-102` 重复的 `ReleaseHandle` / `seek` 补偿 / `L2_LIBMPV_NSHM` 悬空路由，保留其手势识别、UI 覆盖层状态（`pinned` / `controls_visible` / `scrub_draft` / `ab_loop`）与章节导航投影；逐步淘汰 TS 侧 `rossi_video_page_contract.ts` 平行状态机。
2. **原生表面与阅读器挂载**：在 `RossiReaderVideoPage.tsx` 中复用 `NativePlaybackSurface.tsx`（或同源 `dev.venire/media` 薄封装），通过 `mediaAttach` / `mediaControl` / `mediaStatus` / `mediaDetach` / `mediaReaderVisible` 对接；由 `coordinator` 安排导出至 `nsh/packages/reader-kit/src/rossi/index.ts` 并接入 `RossiReaderView.tsx` 图文/视频混排会话。
3. **控制条与面板补齐（`nsh-m3 0.3.3`）**：按 `fix-embedded-video-reader-chrome` 与 `video_overlay_toolbar_part.dart` 补齐自适应折行、活动后端 Pill、`compactControls` 与字幕/音轨/滤镜/A-B 循环/更多菜单面板（复用 `nsh/packages/venire-ui/src/components/media/` 已有 NSH-74 资产）。
4. **手势、快捷键与动效接线**：把画面三区点按、长按倍速、横向 scrub、纵向亮度/音量拖拽派发至 Rust Core，补齐桌面键盘快捷键与 `VenireActionGlowLayer`（低动效零负载）。
5. **回归与双端验收**：磁盘清理且 `nsh 0.12.0` 环境就绪后，补跑 `cargo test`（`playback` + `rossi_video_page`）、`nsh test --target macos --offline`、真实 Flutter vs NSH 同尺寸同主题同状态截图及 `compare_parity.py` 四联图（`Match(<=12px) >= 95%`）。

## 4. 本轮实测命令、退出码与阻塞项

| 命令 | 退出码 | 结果摘要 |
|---|---|---|
| `df -h /` | `0` | `/dev/disk3s1s1` 总计 `460Gi`，可用 **`4.6Gi`**（严格遵守禁令，未执行 Cargo/nsh 构建） |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 69143)`，`IPC: not listening on 127.0.0.1:27654` |
| `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh --version` | `0` | `nsh 0.11.1 (9b9260c)`（与 `nsh-m3 0.3.3` 要求的 `nsh 0.12.0` 不匹配） |
| `/Users/glow/.nsh/bin/nsh --version` | `126` | `/bin/sh: /Users/glow/.nsh/bin/nsh: Operation not permitted` |
| `wc -l`（10 个关键文件） | `0` | `App.tsx` 711 行、`RossiReaderVideoPage.tsx` 318 行、`rossi_video_page_contract.ts` 588 行、`rossi_video_page.rs` 888 行、`playback.rs`(core) 142 行、`playback.rs`(ext) 445 行、`appkit_media.rs` 110 行 |
| `git log -1`（Flutter 视频页原版） | `0` | `2026-12-26 13:16:34 +0800 697fae66 feat(unified): Android MLKit 翻译、媒体控件与通知适配` |
| `grep` 引用核查 | `0` | `dev.venire/media` 仅挂载于 `NativePlaybackSurface.tsx:27`；`RossiReaderVideoPage` 仅被其两份测试文件引用；`RossiReaderView.tsx` 对 `video` 零命中 |

## 5. 未验证项（阻止 `VERIFIED`）

1. **`nsh test` 单测未运行**：本轮禁止构建；规定路径 `nsh` 为 `0.11.1`，宿主 `~/.nsh/bin/nsh` 无权限（退出码 `126`）。
2. **Rust `cargo test` 未运行**：本轮因磁盘仅剩 `4.6Gi` 严禁 Cargo 构建。
3. **双端截图与四联图缺失**：未采集真实 Flutter vs NSH 视频页同尺寸同主题同状态截图，未产出 `compare_parity.py` 四联图，无实测 `MAE` / `Match(<=12)`（`nsh/migration/screenshots/` 下尚无视频页基线 PNG，`zeron` IPC 未监听）。

## 涉及改动文件

- 新增（append-only）：`nsh/migration/handoffs/20270101-1745_hel-to-coordinator_v29-r242m-hel-verify-nsh100.md`
- 源码 / 任务卡 / 共享热点文件改动：**无**
