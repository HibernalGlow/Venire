---
id: 20270102-0349_hel-verify-nsh103-to-coordinator_v29-r243s-nsh103-inventory
from: gemini-hel-verify-nsh103
to: coordinator
task: NSH-103
ordinal: 103000
dependencies:
  - NSH-102
type: inventory
status: open
marker: V29-R243S-HEL-VERIFY-NSH103
created: 2027-01-02T03:49:00Z
---

# V29-R243S-HEL-VERIFY-NSH103 · NSH-103 只读静态盘点

> **任务结论**：`OPEN（只读静态盘点完成，未标 VERIFIED）`。本轮严守只读与磁盘告警约束，未修改任何源码或共享热点文件，未执行 Cargo/nsh 构建，未采样截图或生成四联对照图。

## 1. 环境与边界核对

- **任务卡**：`backlog/tasks/nsh-103 - 详情页全站点Video与Ugoira播放及点击直入Reader无缝交接.md`（卡内标题：`详情页按当前页播放及点击交接`，`status: In Progress`，`ordinal: 103000`，`dependencies: [NSH-102]`）。
- **本机磁盘（实测 `df -h / /Users/glow/Base/Code/Freya/Venire`）**：
  - `/dev/disk3s5`：`460Gi` 总容量，`427Gi` 已用，**`5.8Gi` 可用（`99%`）**。符合严禁 Cargo/nsh 构建与截图采样的阻断条件。
- **Zeron 状态（实测 `/Users/glow/.local/zeron-cli/zeron status`）**：
  - `Engine: running (pid 69143)`，`IPC: not listening on 127.0.0.1:27654`。
- **现有截图基线（实测 `find nsh/migration -maxdepth 4`）**：
  - 未发现 `*103*.png`、`*ugoira*.png` 或 `*video*.png` 现有截图。
- **参照规范与上游源码**：
  - 决策文档：`backlog/decisions/ptilo-native-media-handoff.md`
  - OpenSpec 变更增量：
    - `backlog/archive/openspec-changes/preserve-video-session-on-reader-handoff/specs/module-integration/spec.md`
    - `backlog/archive/openspec-changes/fix-embedded-video-reader-chrome/specs/embedded-media-playback/spec.md`
  - Flutter 原版：`vendor/ptilo/flutter/lib/features/detail/ptilo_detail_ugoira_player.dart`
  - 前序交接：`nsh/migration/handoffs/20261230-r103_neon-nsh73-ugoira-close.md`

---

## 2. 现状逐项盘点（源码依据）

### 2.1 当前页挂载与相邻页海报策略
- **已落地**：`nsh/packages/venire-ui/src/components/detail/PtiloDetailMedia.tsx:274-296` 对 `video` / `ugoira` 页仅在 `isActive()` 为真时挂载 `<VenireUnifiedMediaSurface>`，相邻页仅渲染 `media.posterUrl` `<Image>`。
- **已落地**：`nsh/packages/venire-ui/src/components/detail/PtiloDetailMediaModules.tsx:614-621` 在 `stage.mediaVisible()` 为假且当前页为 `video`/`ugoira` 时卸载 pager，释放播放租约与状态轮询定时器。
- **已落地**：`nsh/packages/venire-ui/src/components/detail/NativePlaybackSurface.tsx:22-26` 提供 `coverDetailPlayback()`，在 `PtiloReaderHost.tsx:295` 挂载时调用 `mediaReaderVisible(true)`，卸载时复位 `false`。

### 2.2 点击直入 Reader 与独立控制区
- **已落地**：`NativePlaybackSurface.tsx:148-156` 在画面层设置 `pointerEvents: "box-only"`，点击画面优先触发 `props.onOpenReader()`（若未传则切换播放/暂停）；底部控制栏独立在画面层之外渲染，不与打开 Reader 冲突。
- **已落地**：`PtiloReaderHost.tsx:551-600` 在 Reader 内挂载同名 `VenireUnifiedMediaSurface`（`surfaceRole="reader"`），并通过顶部 `ButtonGroup` 提供 `返回 / 上一页 / 下一页 / 详情`，避免与播放器底部控制栏重叠。
- **静态缺口（竞态）**：`nsh/workbench/src/DesktopDetailSidebarHost.tsx:131-168` 中 `openReader()` 仅检查 `if (!art || !data || launch()) return;`。当 Pixiv 等分支进入 `await fetchArtworkDetail(art)` 时 `launch()` 仍为 `null`，快速连点会再次发起重复网络请求（尽管 `attempt = ++generation` 在返回后会丢弃旧结果，但未做到 AC #1 的「复用同一解析任务和网络加载」）。

### 2.3 原生播放会话、租约仲裁与状态投影
- **已落地（Rust Core）**：`core/venire_state_core/src/playback.rs` 实现纯 Rust `Playback` 租约状态机（`Mount` / `Unmount` / `Expire` / `ReaderVisible` → `Keep` / `Open` / `Transfer` / `Suspend` / `Close`），同 `key` 转移表面（`Transfer`）、Reader 优先、静态页遮挡详情暂停、覆盖期间 `owner()` 返回 `None`。
- **已落地（nshm/native worker）**：`nsh/workbench/ext/venire-reader/src/playback.rs` 在独立 worker 线程序列化 `SoftwarePlayer` 操作：
  - 500 ms 悬空释放计时（`playback.rs:251, 355`）；
  - 32 条有界 LRU 续播参数与进度（`playback.rs:264-272`）；
  - 旧表面 `control()` 票据校验（`playback.rs:190`）；
  - `retry` 仅在 `self.decoder.is_none()` 时由当前 owner 替换过期 URL 并同步同 `mediaKey` 的 `inputs`（`playback.rs:193-209`）。
- **已落地（AppKit 表面）**：`nsh/workbench/ext/venire-reader/src/appkit_media.rs` 注册同名 `dev.venire/media` 组件，`hitTest:` 返回 `None` 不截获手势，60 fps `NSTimer` 拉取同一 `Arc<Frame>`。
- **已落地（播放控制项）**：`NativePlaybackSurface.tsx:161-183` 支持播放/暂停、进度拖动（`onChange` 本地 `drag` 预览，`onChangeEnd` 派发 `seek`）、倍速循环（`0.5/1/1.5/2`）、循环/单次开关（`!props.compact` 时可见）、静音开关（仅 `media.kind === "video"`）。
- **静态差异 / 缺口**：
  1. `NativePlaybackSurface.tsx:162` 在 `props.compact`（`PtiloDetailMedia.tsx:295` 约定 `p.height < 300`）时隐藏循环/单次按钮，紧凑高度下详情页无法直接切换循环。
  2. `NativePlaybackSurface.tsx:118-127` 通过 100 ms `setInterval` 轮询 `bridge.mediaStatus(id)`（非事件推送），且未透出/消费 `instance` 字段，无法在 UI 层或测试中直接断言同一 `instance`。
  3. `NativePlaybackSurface.tsx:112` 初始挂载默认传 `muted: true, repeat: true`；对 `video` 与 `ugoira` 均由 `props.media.kind === "video"` 才渲染静音按钮（`ugoira` 无音轨合理，但 `playback.rs` 仍写入 `mute` 状态）。
  4. `fix-embedded-video-reader-chrome` spec 要求底部控制区标识活动后端（Rossi / Fushi / WebView）及全屏/后端切换入口；当前 `NativePlaybackSurface.tsx` 控制条未显示活动 transport 标识与切换动作。
  5. `NativePlaybackSurface.tsx:116` 当 `resolveUgoira` 或 `mediaAttach` 返回失败（`!id`）时仅设 `failed.set(true)`，按钮点击 `retry()` 会 `revision.update(v => v + 1)` 重挂载，但如果处于 `id !== 0` 且 `refreshing()` 期间无加载提示文案区分「重试解析中」。

### 2.4 Pixiv Ugoira 解析与时间表
- **已落地**：`nsh/workbench/src/ptilo/ugoiraPlayback.ts` 通过 `illustration.ugoira_resolve_gif` 解析，具备：
  - 同 `illustId` 在途 `Promise` 复用（`ugoiraResolveInflight`）；
  - 32 条成功缓存（`ugoiraResolveCache`），**不缓存失败**；
  - 支持无扩展名本地路径（`/^(?:\/|file:\/\/\/)/`）并拒绝远端海报 URL；
  - 按世代校验的 `invalidate()`，防止过期失败回调误删新缓存。
- **已落地（测试）**：`nsh/workbench/src/nativeMedia.test.ts:127-155` 已编写针对无扩展名离线文件、共享解析、过期 `invalidate()`、仅 `frames` metadata / 远端海报 / 离线异常不可播的断言。
- **静态缺口（时间表与 Rust Core 未接线）**：
  - `NativePlaybackSurface.tsx:128-131` 调用 `resolve(media.ugoiraIllustId)` 后**仅取 `result?.gifPath`** 交给 `libmpv` 播放，**丢弃了 `result.frames` / `result.frameCount`**（帧延迟时间表），未将元数据传递给原生播放器或校验「仅 metadata 无 GIF」。
  - `core/venire_state_core/src/domain/ugoira_player.rs`（NSH-73 纯 Rust Crux 切片）已实现时间表归一化、播放状态机、倍速循环、可见性暂停、重试复位与单调递增 `revision`，但 `rg` 确认 `nsh/workbench/ext/venire-state-nshm/src/` **完全未导出/未接线** `ugoira_player`。
  - `nsh/packages/venire-ui/src/components/detail/ptilo_detail_ugoira_player.tsx` 仍在 TSX 内维护平行的 `signal` + `setTimeout` 帧循环与 `ptilo_detail_ugoira_player_parts.tsx` 时间表逻辑，尚未下沉至 `venire_state_core` + `venire-state-nshm`。

### 2.5 混合媒体 / 全站点 Descriptor 与探测
- **已落地**：`nsh/packages/venire-ui/src/components/detail/media_playback_session.ts` 统一生成不可变 `VenireMediaDescriptor` 与规范 `mediaKey`（Pixiv Ugoira 使用 `pixiv:ugoira:<id>`，其他使用 `kind:id:<siteKey>:<fallbackId>`）。
- **已落地**：`nsh/workbench/src/ptilo/originalMedia.ts` 使用 `WeakMap` 复用在途探测及 30 秒成功缓存，过期后仅重签一次并核对 `mediaKey` 一致性，不缓存失败。
- **已落地**：`nsh/workbench/src/ptilo/readerLaunch.ts` 对 Ptilo、Pixiv Ugoira、Breeze Comic、本地下载均保留 `mediaItems` 与 `playbackMediaKey`；`nativeMedia.test.ts` 覆盖了 mixed attachments、Telegram 混合相册/流式 URL、Skwir 同目录混排、Rossi 章节媒体键隔离。

---

## 3. Rust Core / nshm 下沉边界核对

| 能力域 | 现状归属 | 是否符合铁律 | 说明 |
| --- | --- | --- | --- |
| 播放表面租约仲裁（`Playback`） | `core/venire_state_core/src/playback.rs` → `ext/venire-reader/src/playback.rs` | 符合 | 纯 Rust 状态机 + 独立 worker 线程，无 TSX 平行租约 |
| 解码/续播 LRU(32)/500ms 释放 | `ext/venire-reader/src/playback.rs` + `core/venire_media_core` | 符合 | 仅 `NativePlaybackSurface` 持有 `ticket` 与投影 |
| Ugoira 状态机与时间表（`UgoiraPlayerModel`） | `core/venire_state_core/src/domain/ugoira_player.rs`（**未接入 nshm**） | **未达标** | `ptilo_detail_ugoira_player.tsx` 仍保留 TSX 平行状态与 `setTimeout` |
| Reader 打开防重入与在途复用 | `DesktopDetailSidebarHost.tsx`（仅 `launch()` 守卫） | **存在缺口** | 缺 `opening` / 在途 Promise 复用，连点时可能重复请求 `fetchArtworkDetail` |
| Ugoira 解析缓存/世代失效 | `nsh/workbench/src/ptilo/ugoiraPlayback.ts`（TS） | 部分达标 | 复用/防失败缓存/世代失效完整，但未下沉至 Rust Core/nshm |

---

## 4. 可派发任务清单（按独立切片）

| 切片 | 目标文件 | 范围与改动要求 | 对应 AC / 规范 | 依赖 |
| --- | --- | --- | --- | --- |
| **T1 · `openReader` 在途复用守卫** | `nsh/workbench/src/DesktopDetailSidebarHost.tsx`（及配套单测） | 增加 in-flight `openingPromise` 复用与 `opening` 状态守卫，快速连点或加载中点击复用同一次 `fetchArtworkDetail` 与 `ReaderLaunch` 构建，失败后清理允许重试。 | AC #1 | 无 |
| **T2 · `ugoira_player` 接入 `venire-state-nshm`** | `nsh/workbench/ext/venire-state-nshm/src/`、`ptilo_detail_ugoira_player.tsx` | 将 `core/venire_state_core/src/domain/ugoira_player.rs` 暴露到 `venire-state-nshm`；`ptilo_detail_ugoira_player.tsx` 移除平行帧状态与时间表算法，改为纯渲染 `UgoiraPlayerViewModel` + 执行 `Effect`。 | 架构铁律 / NSH-73 | 无 |
| **T3 · `NativePlaybackSurface` 控制与投影补齐** | `nsh/packages/venire-ui/src/components/detail/NativePlaybackSurface.tsx` | 透出可选 `instance` 用于测试断言；核对紧凑高度（`<300px`）循环切换可达性；重试刷新中显示明确加载反馈；补齐 `fix-embedded-video-reader-chrome` 要求的活动后端标识槽位（若宿主提供）。 | AC #2 / #3 / OpenSpec | 无 |
| **T4 · 原版与 NSH 双端截图/真机核验（待清盘后执行）** | `nsh/migration/tools/compare_parity.py`、独立输出目录 | 清理磁盘至安全水位后，补跑 `nsh test`、`cargo test` 与带时间轴视频 / 非均匀帧延时 Ugoira 真实截图对比，产出四联图与实测 MAE/Match。 | AC #1–#3 | T1–T3 + 磁盘清理 |

---

## 5. 未验证项与清盘后待执行命令

由于本机磁盘可用空间仅 **`5.8Gi`（`99%`）** 且任务显式要求只读盘点，以下运行态核验项**本轮未执行（不可标为 `VERIFIED`）**：

- [ ] `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test -p venire_state_core playback ugoira_player`
- [ ] `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test -p venire-reader playback`
- [ ] `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline nsh/workbench/src/nativeMedia.test.ts`
- [ ] `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline nsh/workbench/src/ptilo/readerLaunch.test.ts`
- [ ] `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline nsh/packages/venire-ui/src/components/detail/PtiloDetailUgoiraPlayer.test.tsx`
- [ ] `VENIRE_MEDIA_TEST_FILES=<mp4,gif> cargo test -p venire-reader -- --ignored live_decoder_roundtrip`
- [ ] Flutter 与 NSH 真实界面截图采集 + `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py <flutter.png> <nsh.png> <out.png> <title>`（桌面 + 移动，记录 MAE / Match(<=12)）
