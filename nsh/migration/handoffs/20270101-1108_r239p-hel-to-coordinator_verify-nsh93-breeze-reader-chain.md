---
task_id: NSH-93
run_tag: "[V29-R239P-HEL-VERIFY-NSH-93]"
from: r239p-hel
to: coordinator
type: readonly-verification
date: 2027-01-01
status: IN_PROGRESS_PARTIAL_UNVERIFIED
---

# [V29-R239P-HEL-VERIFY-NSH-93] NSH-93 只读复核交接（防返工）

## 一、任务卡与边界核对

- **卡名**: `[详情与 Reader] 统一图片详情页漫画模式与 Reader 零拷贝 Breeze 章节链路`
- **路径**: `backlog/tasks/nsh-93 - 统一图片详情页漫画模式与-Reader-零拷贝-Breeze-章节链路.md`
- **ordinal / milestone / deps / status**: `93000` / `m-2` / `NSH-92` / `In Progress`
- **只读边界**: 未修改任何源码、测试、`backlog/`、共享热点文件（`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`），未重启应用、未打开新标签、未触碰 Telegram 或 Quill 会话。
- **既有脏改动观测（`git status --short`，只读）**: `nsh/workbench/App.tsx`、`nsh/workbench/src/DesktopDetailSidebarHost.tsx`、`nsh/workbench/src/PtiloReaderHost.tsx` 在本轮前已存在未提交修改。

## 二、真实实现核验（非占位，直接读源码确认）

| 链路层 | 核验文件与行数 | 结论 | 关键证据 |
| --- | --- | --- | --- |
| 框架无关 Rust 协议层 | `core/venire_state_core/src/reader_source.rs` (318) | **真实落地** | 提供 `BREEZE_SCHEME`、`is_breeze_scheme`、`is_valid_breeze_picture_url`、`step_breeze_chapter`、`resolve_image_with_scheme`、`resolve_page_image`；`Cargo.toml` 确认零 `breeze-core`、零 UI/FRB 依赖。 |
| Native Reader 零拷贝解码 | `nsh/workbench/ext/venire-reader/src/session.rs` (490) | **真实落地** | `Book::open` 处理 `Source::BreezeComic`；`resolve()`（line 485）经自定义 scheme 回调直调 `venire_breeze_native::resolve_picture_sync(url)` 返回本地 `PathBuf`，不经 JS 传像素。 |
| Breeze Native 模块与运行时注入 | `nsh/workbench/ext/venire-breeze-native/src/lib.rs`、`nsh/workbench/App.tsx` (697) | **真实落地（含纠正历史误判）** | `#[native_module("venire-breeze-native")] pub struct BreezeFacade` 通过 `dlopen(..., RTLD_NOW \| RTLD_LOCAL)` 加载 `nsh/workbench/target/debug/libvenire_breeze_ffi.dylib`（37,429,256 bytes，mtime Jan 2 02:30）。**纠正 R238i/R239h 误判**：`App.tsx:10/12/87` **已实际调用** `setBreezeFacadeForRuntime(BreezeFacade)`（前两轮仅搜了 `nsh/workbench/src/`，漏掉了顶层 `App.tsx`）。 |
| 章节页表与进度回写 | `nsh/workbench/src/rossiBackend.ts` (993) | **真实落地（需关注命名与行数）** | `fetchBreezeChapterPages` 优先读离线章节，再调 `getChapter`，兼容 `obj.url ?? obj.fileServer ?? ""` 与视频 `mediaHints`，并编码为 `venire-breeze://pic?d=...`；`recordBreezeReadingProgress` 委派 `mutateBookshelf("reader.progress", ...)`。注释仍写 `venire-breeze-nshm`（目录不存在，实际为 `venire-breeze-native`）。 |
| Reader 启动与进度契约 | `nsh/workbench/src/ptilo/readerLaunch.ts` (323) | **真实落地** | `breezeComicReaderLaunch` 构造 `source.kind === "breezeComic"` 与 `mediaItems`；进度键为 `breeze:<pluginId>:<comicId>:<chapterId>`；`restoreReaderProgress` 保持 `UnifiedComicHistory` 为真源（NSH Storage 仅存书签，写入时把 `page` 归零避免覆盖书库）。 |
| 详情页漫画章节模块 | `nsh/packages/venire-ui/src/components/detail/PtiloComicChaptersModule.tsx` (270)、`PtiloImageDetailPage.tsx` | **真实落地** | 已挂载于 `PtiloImageDetailPage.tsx:505`；复用 `nsh-m3` `Button`/`Chip`；含续读按钮、正/倒序、8 章窗口分页、已读/离线/续读徽标、多选批量下载与批量标已读。 |
| 详情宿主接线 | `nsh/workbench/src/DesktopDetailSidebarHost.tsx` (849) | **真实落地** | `openComicChapter`（line 169）接入 `fetchBreezeChapterPages` + `breezeComicReaderLaunch`；`batchMarkChaptersRead`（line 247）校验每次 `mutateBookshelf("reader.mark", ...)` 返回值，维护 `markedReadIds` 与 `historyRevision` 刷新，失败写 `actionError`；`onClose` 对 `breezeComic` 递增 `historyRevision`。 |
| Reader 原位切章生命周期 | `nsh/workbench/src/PtiloReaderHost.tsx` (688) | **真实落地** | `readerLaunchIdentity` 按 `breezeComic:<pluginId>:<comicId>:<chapterId>` 生成标识，`effect` 监听变化时先 `progress.set(null)` 卸载旧 `ReaderOverlay` 再重读进度，已消除 R238i 指出的原位切章不重挂缺陷。 |

## 三、NSH-102 媒体协调器契约边界核对（只消费不重写）

- **契约消费干净**:
  - `readerLaunch.ts` 复用 `createMediaDescriptor`、`isVideoMediaUrl`、`VenireMediaDescriptor` 与 `buildArtworkMediaItems`（`ptiloBackendCodec`）。
  - `PtiloReaderHost.tsx:543` 仅消费 `<VenireUnifiedMediaSurface media={media} surfaceRole="reader" ... />`，经 `resolveReaderMediaAt` 与 `isMediaPage` 将视频/Ugoira 页分流，避免送入静态图片解码器。
  - `rossiBackend.ts` 仅调用 `detectMediaKindFromUrl` 标记视频 `mediaHints`，未自建第二个播放时钟，未改动 `core/venire_state_core/src/playback.rs` 或 `core/venire_media_core`。

## 四、AGENTS.md 行数红线告警

- `nsh/workbench/App.tsx`: **697 行**（超出 `<= 600` 行目标，仍在 `<= 1000` 硬上限内）。
- `nsh/workbench/src/rossiBackend.ts`: **993 行**（逼近 `<= 1000` 行硬上限，后续迭代需先拆分）。

## 五、本轮自主验证命令与真实退出码

| 命令 | 退出码 | 结果摘要 |
| --- | --- | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 69143)`，`Mode: synced`，`IPC: not listening on 127.0.0.1:27654` |
| `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline src/ptilo/readerLaunch.test.ts`（cwd `nsh/workbench`） | `0` | **9 passed, 0 failed (337ms)**（含 `breezeComic launch constructs zero-copy descriptor, chapter key, and opens native session` 与 `external Reader originals keep the provider key and per-file request context`） |
| `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh93BreezeComicDetailReader.test.tsx`（cwd `nsh/workbench`） | `1` | 阻塞：`error nsh-m3: Cargo.toml: nsh-core requires nsh 0.12.0; this is nsh 0.11.1: update nsh` |
| `/Users/glow/.nsh/bin/nsh --version` | `0`（命令输出受限） | 沙盒返回 `Operation not permitted` |
| `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --offline --manifest-path core/venire_state_core/Cargo.toml --test reader_source` | `1` | 默认 `RUSTUP_HOME` 指向沙盒目录触发离线 DNS 同步失败；显式传 `RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo` 返回 `error: could not create home directory: '/Users/glow/.rustup': File exists (os error 17)` |

## 六、缺失的真实落地证据与回退路径（不得标为 VERIFIED）

1. **缺失 `nsh 0.12.0` 完整 runtime 下的 `Nsh93BreezeComicDetailReader.test.tsx` 通过记录**（当前 `build/nsh/nsh-latest/bin/nsh` 为 `0.11.1`，而 `/Users/glow/.nsh/bin/nsh` 在沙盒内不可执行）。
2. **缺失本轮可复现的 Rust 测试结果**：`core/venire_state_core --test reader_source` 与 `nsh/workbench/ext/venire-reader`（含 5 项 Metal GPU 测试）受沙盒 rustup 目录限制未完成本轮复跑。
3. **缺失 Breeze 漫画详情页与 Reader 截图四联图**：`nsh/migration/screenshots/compare/` 下无 `*nsh93*`/`*breeze*`/`*comic*` 四联图；`nsh/migration/screenshots/flutter_latest/ptilo/desktop/` 下仅见常规 Pixiv 详情基线（`detail-center.png` 等），无本轮 `compare_parity.py` 产出的 MAE / `Match(<=12)`。
4. **回退路径/小项偏差**：
   - `rossiBackend.ts` 顶部注释引用 `venire-breeze-nshm`（实际目录为 `venire-breeze-native`）。
   - `PtiloReaderHost.tsx` 在离线/无 `BreezeFacade` 环境下对 `recordBreezeReadingProgress` 与 `isChapterDownloaded` 采用静默 `catch` 降级，属于合理无头回退，但真实联调需确认 `App.tsx` 启动注入后 dylib 加载成功且无静默吞错。
   - `nsh-93` 任务卡已勾选 AC #4 并附 2026-12-31 文字联调记录，但缺乏可复现的截图与新近测试输出，建议调度者在非沙盒终端补跑上述 3 项后再决定是否标为 `VERIFIED`。
