---
id: 20270101-1112_hel-to-coordinator_v29-r239r-verify-nsh-102
from: hel
to: coordinator
task: NSH-102
type: handoff
status: open
created: 2027-01-01 11:12
---

## 摘要

只读复核 **NSH-102（`媒体描述、原生解码与租约前置门禁`，`ordinal: 102000`，`status: In Progress`，依赖 `NSH-74`，里程碑 `m-2`）**。阶段 A/B 的统一媒体契约、单主控租约状态机、`libmpv` 软件帧解码器与全站点归一化适配器均已**真实落地（非占位）**；`src/nativeMedia.test.ts`（13/13）与 `src/ptilo/readerLaunch.test.ts`（9/9）实测通过。因 Cargo 测试在当前会话沙箱受限于 `~/.rustup` 权限、且 `nsh-latest`（0.11.1）与 `nsh-m3`（要求 0.12.0）版本不一致，同时缺少真实 `libmpv` 帧输出与四联图证据，**不得宣称 `VERIFIED`**。

## 实测与验收证据

### 1. 卡片与决策核对
- 卡片：`backlog/tasks/nsh-102 - 统一媒体契约与单主控播放协调器-全站点Video与Ugoira归一化.md`（真实标题 `媒体描述、原生解码与租约前置门禁`，`status: In Progress`，`assignee: @coordinator`，`dependencies: [NSH-74]`，`ordinal: 102000`）
- 决策依据：`backlog/decisions/ptilo-native-media-handoff.md`

### 2. 阶段 A：统一媒体契约与全站点 Video / Ugoira 归一化（真实落地）
- `nsh/packages/venire-ui/src/components/detail/media_playback_session.ts`：定义 `VenireMediaDescriptor`、`VenireMediaKind`（`"image" | "video" | "ugoira"`）、`MediaPlaybackOwner`（`"none" | "detail" | "reader"`）、`isVideoMediaUrl`、`normalizeMediaSrc`、`detectMediaKindFromUrl`、`buildCanonicalMediaKey`、`createMediaDescriptor`；保留 `headers`、`needsProbe` 与运行时 `retryOriginal`，Pixiv Ugoira 生成稳定 `pixiv:ugoira:<illustId>` key，忽略 URL 查询参数/签名做后缀判断。
- `nsh/workbench/src/ptiloBackendCodec.ts`：`mapIllustSummary`、`mapBooruPost`、`buildArtworkMediaItems`、`buildBaseDetailData`、`mapArtworkDetail` 将 Pixiv / Booru / Kemono / 多附件混排投影为有序 `mediaItems`，保留原 URL、合法 `mediaHeaders`、附件稳定身份与海报分离；拒绝 `previewOnly` 及非媒体附件（audio/archive/link/other）。
- `nsh/workbench/src/ptilo/readerLaunch.ts`：`ReaderLaunch` 统一对齐 `mediaItems`、`source.pages`、`requested` 与 `playbackMediaKey`；覆盖 `artworkReaderLaunch`（Pixiv 原图防回退到 large/medium/sample、Ugoira 走作品 ID）、`breezeComicReaderLaunch`（保留章节稳定 key 与请求头）、`downloadReaderLaunch`（仅放行 `status === "completed"` 的本地绝对路径）。
- `nsh/workbench/src/ptilo/originalMedia.ts`：`createOriginalResolver` 对 `needsProbe` 媒体共享并发探测与单次 401/403/410 重签，强制校验 `replacement.mediaKey === item.mediaKey`，仅缓存成功 30s，不缓存失败。
- `nsh/workbench/src/ptilo/ugoiraPlayback.ts`：`resolveGif` 走 `illustration.ugoira_resolve_gif` 按 `illustId` 合并并发请求、缓存最多 32 条本地文件（接受无扩展名本地路径），拒绝远端海报与纯 metadata，支持按代际 `invalidate()`。
- `nsh/workbench/src/quillMedia.ts`：Telegram Quill 混排相册先定位点击项再剔除不可用邻居，支持本地路径与 `127.0.0.1` 流式 `streamUrl`（将端口纳入 `fallbackId` 避免复用旧端口解码器，且不把私有路由泄漏进 `mediaKey`）。
- `nsh/workbench/src/skwirMedia.ts`：Skwir 同目录混排保留当前浏览顺序，不混入子目录与压缩包。

### 3. 阶段 B：单主控播放协调器与原生解码（真实落地，非占位）
- `core/venire_state_core/src/playback.rs`：实现 `Surface`、`Event`、`Effect`、`Playback` 租约状态机（Reader 优先、同源 `Transfer`、异源 `Open`、静态页遮挡 `ReaderVisible` 暂停、最后卸载 `Suspend`、`Expire` 后 `Close`）；内置 2 个单元测试 `image_pages_cover_detail` 与 `priority_and_stale_release`。
- `core/venire_media_core/src/probe.rs`：实现有界 512B Range 探测与魔数签名分类（PNG/JPEG/WEBP/AVIF/HEIC/GIF/MP4 ftyp/MKV/AVI/HLS），拒绝 HTML/JSON 错误页，错误路径不输出 URL/鉴权头。
- `core/venire_media_core/src/software.rs`：通过 `dlsym` 动态加载 `libmpv` render API，单 worker 线程持有上下文，只输出不可变 `BGRA` 像素缓冲，**JS 桥不传像素**。
- `nsh/workbench/ext/venire-reader/src/playback.rs`：后台串行 `Worker` 线程持有唯一 `SoftwarePlayer`，LRU 恢复缓存上限 32 条，500ms 释放宽限期，控制命令经 `translate_transport_command` 翻译；`playback_tests.rs` 含 `resume_lru_is_bounded_and_updates_recency` 与 `#[ignore]` 的 `live_decoder_roundtrip`（含 `buffering_handoff` 单次 HTTP 请求验证）。
- `nsh/workbench/ext/venire-reader/src/lib.rs` & `appkit_media.rs`：真实导出 `media_available`、`media_attach`、`media_control`、`media_status`、`media_detach`、`media_reader_visible` 并注册 `dev.venire/media` AppKit 原生视图。
- `nsh/packages/venire-ui/src/components/detail/NativePlaybackSurface.tsx` & `VenireUnifiedMediaSurface.tsx`：TSX 只挂载 `dev.venire/media` 并通过 `setInterval(100ms)` 轮询 `mediaStatus`，**不持有第二个播放时钟**，缺少原生能力时降级展示错误与重试按钮；复用 `nsh-m3`（`Icon`, `IconButton`, `Button`, `Slider`）。
- 旧 parity 目录排查：`ActiveVideoScope` 仅在 `components/media/` 内部存在（`media_player_video_scope_parity.ts` 与 `media_player_reader_controller_parity.ts` 重复定义），未被 `workbench/src` 或 `components/detail` 引用，不构成活跃路径双时钟冲突。

### 4. 测试命令与实测结果（glow-air）
- Zeron CLI 状态：`/Users/glow/.local/zeron-cli/zeron status` → exit `0`（`Engine: running (pid 69143)`，`IPC: not listening on 127.0.0.1:27654`）
- `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh --version` → `nsh 0.11.1 (9b9260c)`
- `nsh-latest/bin/nsh test --target macos --offline src/nativeMedia.test.ts` → **exit `0`（13 passed, 0 failed, 423ms）**
  - 覆盖 MIME/无扩展名/签名 URL/Ugoira、多附件保序与重签身份一致、并发重签去重与错误附件拒绝、二次过期停止与手动重试、Telegram 混排与流式播放、Skwir 同目录混排、Rossi 章节稳定 key、Ugoira 离线无扩展名与失败不缓存。
- `nsh-latest/bin/nsh test --target macos --offline src/ptilo/readerLaunch.test.ts` → **exit `0`（9 passed, 0 failed, 376ms）**
  - 覆盖 Pixiv 原图槽位与防回退、下载仅放行 completed、Crux `reader_progress` 元数据调度、持久化与过期回调隔离、BreezeComic 零拷贝描述符。
- `nsh-latest/bin/nsh test --target macos --offline MediaPlayerMpvOps.test.ts` → **exit `1`**
  - 报错：`error nsh-m3: Cargo.toml: nsh-core requires nsh 0.12.0; this is nsh 0.11.1: update nsh`
- `nsh-latest/bin/nsh test --target macos --offline src/rossiReaderPreview.test.ts` → **exit `1`**
  - 报错：`Could not resolve 'bun:test' in src/rossiReaderPreview.test.ts`
- Cargo 单元测试（`CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`）：
  - `cargo test --offline --manifest-path core/venire_state_core/Cargo.toml --lib playback` → **exit `1`（环境阻塞）**
  - `cargo test --offline --manifest-path core/venire_media_core/Cargo.toml --lib` → **exit `1`（环境阻塞）**
  - `cargo test --offline --manifest-path nsh/workbench/ext/venire-reader/Cargo.toml --lib playback` → **exit `1`（环境阻塞）**
  - 报错原因：当前命令沙箱未放通 `/Users/glow/.rustup`（`os error 17` / `Operation not permitted`），且 Zeron IPC 未监听 `127.0.0.1:27654`。
- `4-Panel Parity` / `Motion Keyframe Filmstrip`：**N/A（缺失）**。无 NSH-102 真实 `libmpv` 帧变化截图及 `compare_parity.py` 四联图（MAE / Match(<=12)）。

### 5. AGENTS.md 与卫生检查
- `nsh/workbench/App.tsx` 当前 **697 行**，超出 `AGENTS.md` 的 `<= 600` 行约束（历史既有，本轮只读未修改）。
- `nsh/workbench/src/ptilo/reader_entry/index.ts:175` 注释仍写 `待接入 completed 任务打开回调至 downloadReaderLaunch`，但 `DownloadWorkspace.tsx:254` 已实际接入调用（建议后续清理过期注释）。

## 缺失的真实落地证据（禁止标 `VERIFIED`）

- [ ] 在具备 `~/.rustup` / `libmpv` 权限的本地终端补跑：
  - `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --offline --manifest-path core/venire_state_core/Cargo.toml --lib playback`（AC #3）
  - `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --offline --manifest-path core/venire_media_core/Cargo.toml --lib`（AC #1/#4）
  - `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --offline --manifest-path nsh/workbench/ext/venire-reader/Cargo.toml --lib playback`（LRU 与协调器）
  - `VENIRE_MEDIA_TEST_FILES=<clip.mp4> cargo test --offline --manifest-path nsh/workbench/ext/venire-reader/Cargo.toml --lib playback::tests::live_decoder_roundtrip -- --ignored --nocapture`（AC #4 真实 `libmpv` 连续帧与缓冲态单次换手）
- [ ] 使用与 `nsh-m3` 匹配的 `nsh >= 0.12.0` CLI 补跑 `MediaPlayerMpvOps.test.ts`。
- [ ] 补充桌面/移动端真机 `libmpv` 播放与交接画面，并用 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py` 产出四联图与 MAE / Match(<=12)。

## 涉及改动文件

- 仅新增本独立交接文件：`nsh/migration/handoffs/20270101-1112_hel-to-coordinator_v29-r239r-verify-nsh-102.md`
- 未修改任何源码、任务卡片或共享热点文件。

## 需要对方处理的事项 / 共享文件变更单

- [ ] 调度侧在无沙箱限制且装有 `libmpv` 与 `nsh >= 0.12.0` 的 `glow-air` 会话中补跑上述 Cargo 测试、`live_decoder_roundtrip` 与 `MediaPlayerMpvOps.test.ts`。
- [ ] 将 `src/rossiReaderPreview.test.ts` 的 `bun:test` 导入迁移为 `nsh/test`（若需纳入 `nsh test` 门禁）。
- [ ] 后续清理 `nsh/workbench/App.tsx`（697 行 → `<= 600` 行）及 `components/media/` 中未被引用的重复 `ActiveVideoScope`。

UNIQUE_MARKER: V29-R239R-HEL-VERIFY-NSH-102
