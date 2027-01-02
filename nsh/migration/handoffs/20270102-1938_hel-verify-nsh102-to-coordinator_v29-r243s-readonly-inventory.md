---
id: 20270102-1938_hel-verify-nsh102-to-coordinator_v29-r243s-readonly-inventory
from: hel-verify-nsh102
to: coordinator
task: NSH-102
type: handoff
status: open
created: 2027-01-02 19:38
---

# NSH-102 只读静态盘点与下沉边界核查（V29-R243S）

## 摘要

- **卡片核对**：`backlog/tasks/nsh-102 - 统一媒体契约与单主控播放协调器-全站点Video与Ugoira归一化.md`
  - 完整标题：`媒体描述、原生解码与租约前置门禁`
  - 状态 / 优先级 / 里程碑 / 序数：`In Progress` / `high` / `m-2` / `ordinal: 102000`
  - 依赖 / 负责人：`dependencies: [NSH-74]` / `assignee: ['@coordinator']`
  - 架构依据：`backlog/decisions/ptilo-native-media-handoff.md`（注：仓内已无 `openspec/` 根目录，原 OpenSpec 已迁移至 `backlog/docs/specs/` 共 13 篇及 `backlog/archive/openspec-changes/`）
- **环境与磁盘门禁（实测）**：
  - `df -h`：`/dev/disk3s5`（`/System/Volumes/Data`）**460Gi 总量 / 427Gi 已用 / 5.8Gi 可用（99%）**；遵循本轮指令，**严禁执行任何 Cargo / nsh 构建或截图采样**。
  - `/Users/glow/.local/zeron-cli/zeron status`：`Engine: running (pid 69143)`，`IPC: not listening on 127.0.0.1:27654`。
  - `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh --version`：`nsh 0.11.1 (9b9260c)`。
- **验收状态**：**不可标 `VERIFIED`**。本轮为纯只读静态盘点，未改任何源码或共享热点文件；Cargo 单测、`live_decoder_roundtrip`、真机 `libmpv` 帧变化与四联图均受磁盘告警约束未执行，详见文末「阻塞与待补跑核验」。

## 一、相对上一轮交接（`20270101-1112_hel-to-coordinator_v29-r239r-verify-nsh-102.md`）的新增变化

基于 `git log -n 6 --oneline` 与实时源码读取核对：

1. `core/venire_state_core/src/playback.rs`（提交 `f120adec`、`396760ce`）：单测由 **2 个增至 3 个**，新增 `mixed_media_sequence_and_chapter_switch_release_previous`，覆盖详情视频 → Reader 静态页挂起 → 同源 `Transfer` → 静态页卸载挂起 → 500ms 内回切恢复 → 切视频 B/切章 `Open` → 卸载旧票据 → Reader 关闭后恢复详情。
2. `nsh/workbench/ext/venire-reader/src/playback_tests.rs`（提交 `00576332`）：非 ignored 单测由 **1 个增至 2 个**，新增 `apply_command_state_syncs_before_tick_and_preserves_lru_fields`（覆盖暂停/Seek/静音/音量/倍速/循环状态先于 tick 同步、LRU 保存以及音量/倍速越界钳制），保留 `#[ignore]` 的 `live_decoder_roundtrip` 与 `buffering_handoff`。
3. `nsh/workbench/App.tsx`：行数由 **697 行增至 711 行**，仍超出 `AGENTS.md` 的 `<= 600` 行上限（历史既有，本轮未改动）。

## 二、逐项盘点：Flutter 原版 / OpenSpec vs NSH 现状 vs 下沉边界

### 1. 阶段 A：统一媒体契约与全站点归一化

| 维度 | Flutter 原版 / 决策依据 | NSH 现状（源码路径与行号） | 边界与缺口 |
| --- | --- | --- | --- |
| 统一描述符契约 | `flutter/packages/venire_media_player/lib/src/contracts/media_player_contracts.dart`、`ptilo-native-media-handoff.md` §1 | `nsh/packages/venire-ui/src/components/detail/media_playback_session.ts` 定义 `VenireMediaKind`（`"image" \| "video" \| "ugoira"`）、`VenireMediaDescriptor`、`isVideoMediaUrl`、`normalizeMediaSrc`、`detectMediaKindFromUrl`、`buildCanonicalMediaKey`、`createMediaDescriptor`；忽略查询参数/签名判后缀，保留 `headers`、`needsProbe` 与运行时 `retryOriginal` | 契约已在 TSX 共享层稳定；若后续收口双端一致分类，可把 `detectMediaKindFromUrl` / `buildCanonicalMediaKey` 对齐到 Rust 纯函数 |
| 源数据投影 | `ptilo-native-media-handoff.md` §1 | `nsh/workbench/src/ptiloBackendCodec.ts`（`mapIllustSummary` / `mapBooruPost` / `buildArtworkMediaItems:574` / `buildBaseDetailData` / `mapArtworkDetail`）保留 `mediaHeaders`（L214/L506）、剔除 `previewOnly` 与 `audio/archive/link/other` 附件（L491），分离海报与原件 | 已落地 |
| Reader 启动入口对齐 | `nsh/workbench/src/ptilo/readerLaunch.ts` | `breezeComicReaderLaunch`（L64）保留章节稳定 key 与请求头；`artworkReaderLaunch`（L116）对 Pixiv 强制校验 `/img-original/` 防回退海报，Ugoira 走 `ugoiraIllustId`；`downloadReaderLaunch`（L205）仅放行 `status === "completed"` 本地路径 | 已落地；**过期注释**：`nsh/workbench/src/ptilo/reader_entry/index.ts:175` 仍写「待接入 completed 任务打开回调至 downloadReaderLaunch」 |
| Range 探测与 401/403/410 重签 | `ptilo-native-media-handoff.md` §1 | `nsh/workbench/src/ptilo/originalMedia.ts`（`createOriginalResolver`）通过 `WeakMap` 共享并发探测与单次重签，强制校验 `replacement.mediaKey === item.mediaKey`，成功缓存 30s、失败不缓存；Rust 侧 `core/venire_media_core/src/probe.rs` 做有界 512B Range 探测与魔数分类（拒绝 `text/html` / `<` / `{`），错误不输出 URL 与鉴权头 | 已落地；`core/venire_media_core/src/probe.rs` 的 `http-probe` 网络探测路径与 `live` 401/403/410 重签仍需在磁盘释放后跑 Rust 单测实测 |
| Pixiv Ugoira 解析 | `vendor/ptilo/flutter/lib/features/detail/ptilo_detail_ugoira_player.dart`（走 `PtiloUgoiraGifCoordinator.resolveToLocalGifPath` 并在失败时 `invalidateGifPath`） | `nsh/workbench/src/ptilo/ugoiraPlayback.ts`（`resolveGif`）调用 `illustration.ugoira_resolve_gif` 按 `illustId` 合并并发请求，缓存最多 32 条本地文件（接受无扩展名本地路径），失败不缓存并提供代际 `invalidate()` | 已落地；注意 Flutter 原版 `PtiloDetailUgoiraPlayer` 依赖 `ui.instantiateImageCodec` 逐帧解码与 `TickerMode` 可见性，NSH 已改为统一原生 `dev.venire/media` 解码，不需在 TSX 自建帧时钟 |
| Telegram Quill 混排 | `vendor/ptilo/flutter/lib/features/telegram/telegram_video.dart`、`ptilo-native-media-handoff.md` §5 | `nsh/workbench/src/quillMedia.ts` 先定位点击项再过滤不可用邻居，支持本地路径与 `streamUrl`（将端口纳入 `fallbackId` 防止复用旧端口解码器，且不泄漏私有路由进 `mediaKey`） | 已落地 |
| Skwir 同目录混排 | `ptilo-native-media-handoff.md` §5 | `nsh/workbench/src/skwirMedia.ts`（`skwirMediaLaunch`）保持可见顺序，排除子目录与压缩包，保留 `SkwirBookNavigation` 独立语义 | 已落地 |

### 2. 阶段 B：单主控播放协调器与 Rust Core / `nshm` 下沉边界

| 层次 | 现状路径与实现 | 是否符合 Crux 架构铁律 | 缺口 / 风险 |
| --- | --- | --- | --- |
| Rust Core 租约状态机 | `core/venire_state_core/src/playback.rs`（`Surface` / `Event` / `Effect` / `Playback`），3 个内置单测 | **部分符合**：纯框架无关 Rust 状态机，零 GUI 依赖 | **独立模块未接入 Crux `VenireApp`**：`core/venire_state_core/src/lib.rs` 仅 `pub mod playback;`，未纳入 `VenireEvent` / `VenireModel` / `VenireViewModel` 的单调 `revision` 切片快照 |
| Rust 媒体内核与帧输出 | `core/venire_media_core/src/software.rs`（`SoftwarePlayer` 通过 `dlsym` 动态加载 `libmpv` render API，单 worker 线程持有上下文，只输出不可变 `BGRA` 像素缓冲，JS 桥零像素传输） | **符合** | 需在磁盘释放后用真实 `libmpv` + `VENIRE_MEDIA_TEST_FILES` 跑通 `live_decoder_roundtrip`（AC #4） |
| `nshm` 后台串行协调器 | `nsh/workbench/ext/venire-reader/src/playback.rs`（后台 `Worker` 线程持有唯一 `SoftwarePlayer`，500ms 释放宽限期，32 条 LRU 恢复缓存，`translate_transport_command` 命令翻译）+ `lib.rs:242-261`（导出 `media_available` / `media_attach` / `media_detach` / `media_status` / `media_control` / `media_reader_visible` / `media_probe`）+ `appkit_media.rs:75`（注册 `dev.venire/media`） | **符合** | `status()` 仍靠 TSX `setInterval(100ms)` 轮询 `mediaStatus`，若后续收口 `nshm` 可复用 revisioned subscribe 推送（非阻塞） |
| NSH TSX 播放表面 | `nsh/packages/venire-ui/src/components/detail/NativePlaybackSurface.tsx`（L27 挂载 `dev.venire/media`，L22 导出 `coverDetailPlayback`，复用 `nsh-m3` 的 `Icon`/`IconButton`/`Button`/`Slider`，无第二播放时钟）；`VenireUnifiedMediaSurface.tsx:27` 直接透传；`PtiloReaderHost.tsx:3` 调用 `coverDetailPlayback` | **符合** | `nsh/packages/venire-ui/src/components/media/` 下仍遗留**两处未被引用的重复 `ActiveVideoScope`**：`media_player_video_scope_parity.ts:101` 与 `media_player_reader_controller_parity.ts:470`（目前仅在 `media_player_controllers_parity.ts:48` 导出，未被 `workbench/src` 或 `components/detail` 引用） |
| 现有截图资产 | `find nsh/migration/screenshots -maxdepth 3` 仅命中 `group_page_settings/compare/media_desktop_4panel.png`、`group_page_settings/nsh/settings_media_desktop.png` 与 `group_nsh73_r238i/Nsh73UgoiraAndCompareParity.tsx` | — | **无 NSH-102 真实 `libmpv` 播放 / 详情↔Reader 无缝交接原图与四联图**；`flutter/packages/venire_media_player/test/failures/` 中仅有历史 `play_pause_glow` golden 差异图，不能充当 NSH-102 交接验收基线 |

## 三、可派发任务清单（按优先级排序，附源码依据）

1. **[P0 · 环境解除后立即补跑] Rust 租约、探测与真实 `libmpv` 帧验收（AC #1/#3/#4）**
   - `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --offline --manifest-path core/venire_state_core/Cargo.toml --lib playback`（3 个用例）
   - `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --offline --manifest-path core/venire_media_core/Cargo.toml --lib`（含 `probe::tests::response_and_signature`）
   - `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --offline --manifest-path nsh/workbench/ext/venire-reader/Cargo.toml --lib playback`（2 个非 ignored 用例）
   - `VENIRE_MEDIA_TEST_FILES=<clip.mp4> CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --offline --manifest-path nsh/workbench/ext/venire-reader/Cargo.toml --lib playback::tests::live_decoder_roundtrip -- --ignored --nocapture`
2. **[P1 · 架构收口] 评估将 `core/venire_state_core/src/playback.rs` 纳入 Crux `VenireApp` 切片**
   - 依据：`core/venire_state_core/src/lib.rs` 目前仅以 `pub mod playback;` 暴露，未接入 `app.rs` 的 `VenireEvent`/`VenireModel` 单调 `revision` 快照；若 NSH-103/104 需跨端统一可观测租约快照，建议作为独立小切片合入（注意不要改动 `playback.rs` 既有单测语义）。
3. **[P1 · 工具链对齐] 补齐 `nsh >= 0.12.0` 后重跑 `nsh test`**
   - 依据：当前 `build/nsh/nsh-latest/bin/nsh` 为 `0.11.1`，而 `nsh-m3` 要求 `0.12.0`（前轮已实测阻塞 `MediaPlayerMpvOps.test.ts`）。升级后补跑 `src/nativeMedia.test.ts`、`src/ptilo/readerLaunch.test.ts`、`MediaPlayerMpvOps.test.ts`。
4. **[P2 · 真机视觉验收] 采集桌面/移动端真实 `libmpv` 播放与交接四联图**
   - 依据：使用 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py <flutter_png> <nsh_png> <out_4panel_png> <title>` 记录实测 `MAE` / `Match(<=12)`，覆盖加载/播放/暂停/缓冲/失败重试与详情↔Reader 切换。
5. **[P2 · 卫生与死代码清理]（独立小 PR/派单，避免触碰热点文件）**
   - 清理 `nsh/workbench/src/ptilo/reader_entry/index.ts:175` 的过期注释（`downloadReaderLaunch` 已接入）。
   - 收敛或移除 `nsh/packages/venire-ui/src/components/media/` 下重复且未被引用的 `ActiveVideoScope`（`media_player_video_scope_parity.ts:101` 与 `media_player_reader_controller_parity.ts:470`）。
   - 拆分 `nsh/workbench/App.tsx`（当前 **711 行** → `<= 600` 行，符合 `AGENTS.md`）。

## 四、阻塞与待补跑核验（严禁标 `VERIFIED`）

- **磁盘空间阻塞**：`/dev/disk3s5` 仅剩 **5.8Gi（99%）**，按本轮硬约束跳过所有 Cargo 构建、单测、nsh test 与截图采样，避免 `no space left on device`。
- **Zeron IPC 状态**：`Engine: running (pid 69143)`，但 `IPC: not listening on 127.0.0.1:27654`。
- **工具链版本差异**：`nsh-latest` 为 `0.11.1 (9b9260c)`，与 `nsh-m3` 要求的 `0.12.0` 不一致。
- **未验证项**：Rust 全部单测、`live_decoder_roundtrip` 真实 `libmpv` 帧输出与单次 HTTP 换手、四联对照图（MAE / Match(<=12)）。

## 五、涉及文件

- 仅新增本独立交接文件：`nsh/migration/handoffs/20270102-1938_hel-verify-nsh102-to-coordinator_v29-r243s-readonly-inventory.md`
- 未修改任何业务源码、任务卡片或共享热点文件。

UNIQUE_MARKER: V29-R243S-HEL-VERIFY-NSH102
