---
task_id: NSH-93
run_tag: "[V29-R242R-HEL-VERIFY-NSH93]"
from: hel-verify-nsh93
to: coordinator
type: readonly-architecture-inventory
date: 2027-01-01T17:56:13-08:00
status: IN_PROGRESS_PARTIAL_UNVERIFIED
---

# [V29-R242R-HEL-VERIFY-NSH93] NSH-93 只读架构盘点：统一图片详情页漫画模式与 Reader 零拷贝 Breeze 章节链路

## 一、任务卡、依赖与环境约束

- **完整卡名**: `[详情与 Reader] 统一图片详情页漫画模式与 Reader 零拷贝 Breeze 章节链路`
- **任务卡路径**: `backlog/tasks/nsh-93 - 统一图片详情页漫画模式与-Reader-零拷贝-Breeze-章节链路.md`
- **ordinal / milestone / priority / status**: `93000` / `m-2` / `high` / `In Progress`（assignee `@r226-neon`）
- **前置依赖**: `NSH-92`（`backlog/tasks/nsh-92 - Rust-内核裁剪与-venire-breeze-nshm-移除-windcore-与-ObjectBox-保留-QJS-与-WebDAV-S3-云同步.md`，当前状态 `In Progress`）
- **历史交接核对**:
  - `20261231-0405_r226-neon-to-coordinator_nsh93-breeze-reader-chain.md`
  - `20261231-1015_r238i-hel-to-neon_nsh93-readonly-audit-and-facade-draft.md`
  - `20270101-1055_r239h-hel-to-coordinator_nsh93-breeze-reader-chain.md`
  - `20270101-1108_r239p-hel-to-coordinator_verify-nsh93-breeze-reader-chain.md`
- **只读与磁盘约束**:
  - 本机 `/System/Volumes/Data` 可用空间 **4.9Gi**（Capacity `99%`），严格遵守禁令：**未执行任何 Cargo / nsh 构建与截图采样**。
  - 仅追加本交接文件，未修改源码、测试、`backlog/` 或任何共享热点文件（`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`）。
  - `git status --short` 显示工作区存在其他并行任务既有改动（如 `nsh/packages/reader-kit/src/rossi/RossiNativeReader.tsx`、`nsh/migration/screenshots/group_c_topbar_real/RealTopBarShim.tsx` 等），本轮均未触碰。

## 二、逐项盘点：入口、漫画模式状态与零拷贝句柄（Rust Core / nshm / NSH）

| 盘点维度 | 层级 | 真实路径与当前行数 | 现状结论 | 关键源码证据 |
| --- | --- | --- | --- | --- |
| 协议与纯 Rust 边界 | Rust Core | `core/venire_state_core/src/reader_source.rs` (320 行) | **已落地** | 导出 `BREEZE_SCHEME` (`"venire-breeze://"`), `is_breeze_scheme`, `is_valid_breeze_picture_url`, `step_breeze_chapter`, `resolve_image_with_scheme`, `resolve_page_image`；零 `breeze-core`/base64/UI 依赖；`ReaderProgress` 为框架无关纯状态机。 |
| 零拷贝句柄与解码 | Native Reader (`nsh-gpu` / `rossi_reader_engine`) | `nsh/workbench/ext/venire-reader/src/session.rs` (490 行) | **已落地** | `Book::open` 处理 `Source::BreezeComic { plugin_id, pages, .. }`；`resolve()`（末尾）经 `reader_source::resolve_page_image` 的 `custom_scheme` 回调直调 `venire_breeze_native::resolve_picture_sync(url)` 返回本地 `PathBuf`，图片字节全程不经 JS/JSON。 |
| FFI 真源与历史命名 | Rust FFI (`nshm` 内核) | `nsh/workbench/ext/venire-breeze-ffi/src/lib.rs` (587 行) + `src/bookshelf.rs` | **已落地** | 导出 C ABI `venire_breeze_dispatch_json` / `venire_breeze_free_string`，内含 `#[native_module("venire-breeze-nshm")]`；已实现 `bookshelf_query` / `bookshelf_mutate`（含 `reader.progress`、`reader.mark` 事务化 `save_reading` 及 `reader.chapter_put`）与 `resolve_picture_file`。预编译产物 `nsh/workbench/target/debug/libvenire_breeze_ffi.dylib` 存在（`69,985,736` bytes，Jan 2 09:14）。 |
| 轻量动态加载桥接 | NSH Native Module | `nsh/workbench/ext/venire-breeze-native/src/lib.rs` (440 行) | **已落地** | `#[native_module("venire-breeze-native")] pub struct BreezeFacade` 通过 `libc::dlopen(..., RTLD_NOW \| RTLD_LOCAL)` 加载 `libvenire_breeze_ffi.dylib`，隔离 Breeze 的 `quickjs-ng` 与 NSH 的 `quickjs-jit-sys`；导出 `resolve_picture_sync` 供 `venire-reader` 同步直调。 |
| 运行时 Facade 注入 | NSH Shell | `nsh/workbench/App.tsx` (711 行) | **已落地（超 600 行目标）** | 第 10/12/88 行实际 `import { BreezeFacade } from "venire-breeze-native"` 并调用 `setBreezeFacadeForRuntime(BreezeFacade)`（再次确认非 R238i/R239h 曾误判的恒空状态）。 |
| 数据适配与章节页表 | NSH TS Adapter | `nsh/workbench/src/rossiBackend.ts` (993 行) | **已落地（逼近 1000 行上限）** | `fetchBreezeChapterPages`（line 588）离线章节优先，调用 `getChapter`，兼容 `obj.url ?? obj.fileServer ?? ""` 与视频 `mediaHints`；`recordBreezeReadingProgress`（line 678）委派 `mutateBookshelf("reader.progress", ...)`；`MAX_CARD_DETAILS = 48` 有界 LRU 缓存。 |
| 统一 Reader 启动契约 | NSH TS Contract | `nsh/workbench/src/ptilo/readerLaunch.ts` (324 行) | **已落地** | `breezeComicReaderLaunch`（line 63）构造 `source.kind === "breezeComic"` 与 `mediaItems`；进度键为 `breeze:<pluginId>:<comicId>:<chapterId>`；`restoreReaderProgress` 保持 `UnifiedComicHistory` 为真源（NSH Storage 仅存书签，写入时把 `page` 归零避免覆盖书库）。 |
| 入口集合（全链路） | NSH UI / Host | 多处 | **已落地** | ① `DesktopDetailSidebarHost.tsx` (865 行) → `openComicChapter`（line 169）与 `onOpenComicChapter`（line 398）② `DownloadWorkspace.tsx:210`（离线章节启动）③ `src/ptilo/reader_entry/index.ts:359`（统一入口注册）④ `PtiloReaderHost.tsx:660`（Reader 内上下话切换条与 `overviewChapters`）。 |
| 详情页漫画模式 UI | `@venire/ui` | `PtiloComicChaptersModule.tsx` (270 行)、`PtiloImageDetailPage.tsx` (824 行) | **已落地** | 已挂载于 `PtiloImageDetailPage.tsx:508`（仅 `artwork.chapters?.length > 0` 时渲染）；复用 `nsh-m3` `Button` / `Chip`；支持紧凑续读行、正倒序、8 章窗口分页、已读/离线/续读徽标、多选批量下载与标已读。 |
| Reader 原位切章生命周期 | NSH Host | `nsh/workbench/src/PtiloReaderHost.tsx` (697 行) | **已落地** | `readerLaunchIdentity`（line 103）按 `breezeComic:<pluginId>:<comicId>:<chapterId>` 生成标识，`effect` 监听变化时先 `progress.set(null)` 卸载旧 `ReaderOverlay` 再重载进度；`close()` 同步回写 `syncBreezeHistory` 并关闭 `RossiReaderSession`。 |
| 批量操作与状态回刷 | NSH Host | `nsh/workbench/src/DesktopDetailSidebarHost.tsx` (865 行) | **已落地** | `batchMarkChaptersRead`（line 250）校验每次 `mutateBookshelf("reader.mark", ...)` 返回值，维护 `markedReadIds` 与 `historyRevision` 刷新，失败写 `props.inspector?.actionError.set("标记已读失败")`；`onClose`（line 498）对 `breezeComic` 递增 `historyRevision`。 |

## 三、下沉与接入缺口及依赖清单

### 架构下沉缺口（纯 Rust Crux / FFI 边界）

1. **章节页表归一化仍在 TS（`rossiBackend.ts:fetchBreezeChapterPages`）**：目前在 TS 侧做 `data.pages` / `data.docs` / `data.images`、`url ?? fileServer`、视频 `mediaHints` 判断以及 `VenireBreezePictureUrl.encode`。建议在 `venire-breeze-ffi` 下沉统一方法 `fetch_chapter_pages_normalized`，输出结构化页表与 `venire-breeze://pic?d=...`，消除 TS 字段猜测并减轻 `rossiBackend.ts`（993 行）负担。
2. **批量标记已读非原子逐条调用（`DesktopDetailSidebarHost.tsx:250`）**：循环逐章调用 `mutateBookshelf("reader.mark", ...)`，且在 TS 维护临时 `markedReadIds` 镜像状态。建议在 `venire-breeze-ffi` 增加单事务批量接口 `batch_mutate_chapters`，并把 `lastReadChapterId` / `readChapterIds` 快照返回由 Rust 真源驱动。
3. **跨模块注释与真实 crate 命名漂移**：`rossiBackend.ts:7` 注释指向 `venire-breeze-nshm`（实际上 `venire-breeze-nshm` 是 `venire-breeze-ffi/src/lib.rs:32` 中的模块名，而运行时真正 `import` 的包是 `venire-breeze-native`）；建议后续重构时统一文档/注释并逐步收敛 `getFacade()` 中的 `globalThis.__VENIRE_BREEZE_FACADE__` 隐式回退。

### 接入与行数红线缺口

4. **行数红线告警（`AGENTS.md`）**：
   - `nsh/workbench/App.tsx`: **711 行**（超出 `<= 600` 行目标，仍在 `<= 1000` 硬上限内；较 r239p 的 697 行继续增长）。
   - `nsh/workbench/src/rossiBackend.ts`: **993 行**（距离 `<= 1000` 硬上限仅剩 7 行，后续任何迭代须先拆分）。
5. **降级吞错需在真机联调确认**：`PtiloReaderHost.tsx` 内 `recordBreezeReadingProgress`（line 297+）与 `isChapterDownloaded`（line 425+）在无 `BreezeFacade` 离线环境下通过 `try/catch` 静默降级；需在真机启动后确认 `libvenire_breeze_ffi.dylib` 加载成功且不静默吞掉写入错误。
6. **未闭环依赖与验证证据（严禁标为 `VERIFIED`）**：
   - 前置依赖 `NSH-92` 仍处于 `In Progress`。
   - 受本机可用磁盘 `4.9Gi` 约束，本轮未运行 Cargo/nsh 构建与截图采样。
   - 现有 `nsh/migration/screenshots/` 检索仅发现 `rossi_reader_settings_parity/nsh/tab_per_comic.png`，**无 `*nsh93*` / `*breeze*` 漫画详情页与 Reader 同状态 Flutter 基线及 `compare_parity.py` 四联图（缺 MAE / `Match(<=12)`）**。
   - 仍缺具备完整 `nsh 0.12.0` runtime 环境下的 `Nsh93BreezeComicDetailReader.test.tsx` 通过记录与 Rust `core/venire_state_core --test reader_source` / `venire-reader` GPU 测试复跑输出。

## 四、本轮只读检查命令与真实退出码

| 命令 | 退出码 | 结果摘要 |
| --- | --- | --- |
| `df -h / /Users/glow/Base/Code/Freya/Venire && /Users/glow/.local/zeron-cli/zeron status` | `0` | `/System/Volumes/Data` 可用 `4.9Gi`（`99%`）；Zeron `Engine: running (pid 69143)`，`Mode: synced`，`IPC: not listening on 127.0.0.1:27654` |
| `git status --short && ls -la nsh/workbench/ext/ && ls -la nsh/workbench/target/debug/libvenire_breeze_ffi.dylib && wc -l ... && find nsh/migration/screenshots ...` | `0` | 确认 `ext/` 目录清单、dylib 存在（`69,985,736` bytes，Jan 2 09:14）、全部 11 个关键文件行数、仅 1 张 `tab_per_comic.png` 匹配截图 |
| `rg -n ...`（检索 `setBreezeFacadeForRuntime` / `PtiloComicChaptersModule` / `breezeComic` / `venire-breeze-ffi` 分发入口 / `NSH-92` 状态） | `0` | 核实 `App.tsx:88` 已注入 `BreezeFacade`、全部 4 处 `breezeComic` 入口与 `NSH-92` 当前状态 `In Progress` |
| `nsh test` / `cargo test` / `compare_parity.py` 截图采样 | 未执行 | **按本轮指令严禁执行**（本机可用磁盘 `4.9Gi < 5Gi`） |

## 五、后续接手建议（待磁盘释放至安全水位后）

1. 先拆分 `rossiBackend.ts`（993 行）与治理 `App.tsx`（711 行），避免触及 `<= 1000` 硬上限。
2. 在 `venire-breeze-ffi` 评估下沉 `fetch_chapter_pages_normalized` 与 `batch_mutate_chapters`。
3. 磁盘空间恢复后，在具备完整 `nsh 0.12.0` runtime 的终端补跑：
   - `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --offline --manifest-path core/venire_state_core/Cargo.toml --test reader_source`
   - `nsh test --target macos --offline Nsh93BreezeComicDetailReader.test.tsx`
   - 采集桌面/移动端同状态 Breeze 漫画详情与 Reader 截图，经 `compare_parity.py` 产出四联图并记录实测 MAE / `Match(<=12)`。

`[V29-R242R-HEL-VERIFY-NSH93]`
