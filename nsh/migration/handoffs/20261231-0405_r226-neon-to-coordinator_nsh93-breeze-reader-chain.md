---
task_id: NSH-93
run_tag: "[V29-R226-NEON-NSH93]"
from: r226-neon
to: coordinator
date: 2026-12-31
status: IN_PROGRESS_PARTIAL_VERIFIED
---

# NSH-93 交接报告：统一图片详情页漫画模式与 Reader 零拷贝 Breeze 章节链路

## 1. 任务边界与架构落地

- **任务卡**: `backlog/tasks/nsh-93 - 统一图片详情页漫画模式与-Reader-零拷贝-Breeze-章节链路.md`（ordinal `93000`, milestone `m-2`, dep `NSH-92`）。
- **核心原则**: Rust-first、零平行 TS 业务状态机、零 `breeze-core` 依赖侵入 `venire_state_core`、不改动 `vendor/` 与共享热点文件（`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`）。
- **已落地链路**:
  1. **框架无关 Rust 核心 (`core/venire_state_core/src/reader_source.rs`)**:
     - 新增 `BREEZE_SCHEME`、`is_breeze_scheme`、`is_valid_breeze_picture_url`（校验 `venire-breeze://pic?d=<base64url>`，零外部依赖）与 `step_breeze_chapter`（框架无关章节队列步进）。
     - 补充 `core/venire_state_core/tests/reader_source.rs` 测试覆盖自定义协议零拷贝回调路由、错误透传与章节步进边界。
  2. **Native Reader 零拷贝解码 (`nsh/workbench/ext/venire-reader/`)**:
     - `Cargo.toml` 接入 `venire-breeze-native`（依赖 `venire-breeze-ffi` 提供的 `resolve_picture_sync`）。
     - `src/lib.rs` 为 `Source` 新增 `BreezeComic { pluginId, comicId, chapterId, pages }`，`Open::parse` 校验非空标识与 `is_valid_breeze_picture_url` 并拒绝非法/二进制负载。
     - `src/session.rs` 的 `Book::open` 支持 `Source::BreezeComic`，`Book::render` 通过 `reader_source::resolve_image_with_scheme` 将 `venire-breeze://` 直接路由到 `venire_breeze_native::resolve_picture_sync` 返回本地 `PathBuf`，交由 `BookHandle::open_files` 零拷贝送入 GPU。
  3. **Reader Kit & Workbench 适配层（薄适配，无平行状态机）**:
     - `nsh/packages/reader-kit/src/rossi/rossi_native_session.ts` & `RossiNativeReader.tsx`: `RossiSourceDescriptor` 新增 `breezeComic` 联合分支并透传标题与页表。
     - `nsh/workbench/src/rossiBackend.ts`: 新增 `fetchBreezeChapterPages`（调 `BreezeFacade.callPlugin("getChapter")` 并编码为 `venire-breeze://pic?d=...`）与 `recordBreezeReadingProgress`（调 `BreezeFacade.bookshelfMutate` 分账回写 `histories.put` + `reader.chapter_put`）。
     - `nsh/workbench/src/PtiloReaderHost.tsx`: 支持 `onSelectChapter`、章节切换条（上一话/下一话）与翻页/关闭时自动写回 `UnifiedComicHistory` / `ComicReadChapter`。
     - `nsh/packages/venire-ui/src/components/detail/PtiloImageDetailPageParts.tsx` & `PtiloImageDetailPage.tsx`: 为 `PtiloImageDetailPageProps` 增加可选 `onOpenComicChapter`、`onBatchDownloadChapters`、`onBatchMarkChaptersRead` 并透传至 `PtiloComicChaptersModule`（对 Pixiv/Booru 零破坏）。
     - `nsh/workbench/src/DesktopDetailSidebarHost.tsx`: 完整接线漫画章节点击、批量下载/标已读与阅读器切话。

## 2. 本机自主验证记录（`glow-air`）

> 所有 Cargo 命令均显式使用 `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`。

| 序号 | 命令 | 退出码 | 结果摘要 |
|---|---|---|---|
| 1 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 695)`, `IPC: not listening on 127.0.0.1:27654`, `Mode: synced`（因此 Zeron MCP `run_command` 返回 401/超时，改用本机 `client:run_command` 自主执行全部测试） |
| 2 | `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --offline --manifest-path core/venire_state_core/Cargo.toml --test reader_source` | `0` | **7 passed, 0 failed**（含 `breeze_scheme_validation_and_zero_copy_callback_routing`） |
| 3 | `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --offline --manifest-path nsh/workbench/ext/venire-reader/Cargo.toml --lib breeze_comic_descriptor_validation_and_session_open` | `0` | **1 passed, 0 failed**（`venire-reader` 与 `venire-breeze-native` 编译通过，验证 `breezeComic` 校验与 `Session` 打开） |
| 4 | `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --offline --manifest-path nsh/workbench/ext/venire-reader/Cargo.toml -- --test-threads=1` | `101` | **22 passed, 6 failed, 2 ignored**：所有非 GPU 测试通过（含 `breeze_comic_descriptor_validation_and_session_open`、`descriptor_rejects_binary_payloads`、`generated_facade_contract`、`online_order_uses_source_filename_and_retains_original_indices`、`worker_clamps_and_discards_obsolete_requests`）；5 项 GPU 测试因 Seatbelt 沙盒阻断 Metal 适配器枚举（`no_adapter_backends: Backends(METAL)`）失败；1 项 `bindings::tests::nine_grid_maps_all_nine_cells_accurately` 为上游既有失败（`src/bindings.rs:224`，非本任务修改） |
| 5 | `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline src/ptilo/readerLaunch.test.ts` | `0` | **8 passed, 0 failed**（139ms，含 `breezeComic` 描述符/进度键/原生会话测试） |
| 6 | `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --offline Nsh93BreezeComicDetailReader.test.tsx` | `0` | **2 passed, 0 failed**（1.1s；含 `PtiloImageDetailPage` 漫画模式挂载/续读按钮点击/章节点击/Pixiv 模式回归无破坏 + `fetchBreezeChapterPages` / `breezeComicReaderLaunch` / `recordBreezeReadingProgress` 闭环测试；9 个 Rust crate 与无头 runner 均完整编译通过） |
| 7 | `bun test src/rossiContract.test.ts` | `0` | **7 passed, 0 failed**（25 assertions） |
| 8 | `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh93BreezeComicDetailReader.test.tsx` | `1` | 契约用例 PASS（0ms），macOS AppKit host 启动因沙盒 XPC 限制（`Connection Invalid error for service com.apple.hiservices-xpcservice`）超时；改用无头引擎验证通过（见序号 6） |

## 3. 未完成项与阻塞说明（不宣称 VERIFIED）

1. **AC #4 真机/真实在线插件验真未执行**: 当前处于离线 + Seatbelt 沙盒环境，无法联网加载真实在线 Breeze 插件并实测 Metal GPU 纹理渲染与真实桌面截图四联图（`compare_parity.py`）。
2. **建议后续在非沙盒终端（或 Zeron IPC 恢复监听 `127.0.0.1:27654` 后）补跑**:
   - `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --offline --manifest-path nsh/workbench/ext/venire-reader/Cargo.toml -- --test-threads=1`（验证 5 项 Metal GPU 测试全绿）
   - 真实在线插件打开漫画详情 → 点击章节 → 翻页/切话 → 关闭重进验证 `UnifiedComicHistory` / `ComicReadChapter` 持久化与零拷贝渲染，并补齐截图对比证据后再将 NSH-93 标记为 `VERIFIED`。

## 4. 变更文件清单

- `core/venire_state_core/src/reader_source.rs`
- `core/venire_state_core/tests/reader_source.rs`
- `nsh/workbench/ext/venire-reader/Cargo.toml`
- `nsh/workbench/ext/venire-reader/src/lib.rs`
- `nsh/workbench/ext/venire-reader/src/session.rs`
- `nsh/workbench/ext/venire-reader/src/tests.rs`
- `nsh/packages/reader-kit/src/rossi/rossi_native_session.ts`
- `nsh/packages/reader-kit/src/rossi/RossiNativeReader.tsx`
- `nsh/packages/venire-ui/src/components/detail/PtiloImageDetailPageParts.tsx`
- `nsh/packages/venire-ui/src/components/detail/PtiloImageDetailPage.tsx`
- `nsh/workbench/src/rossiBackend.ts`
- `nsh/workbench/src/PtiloReaderHost.tsx`
- `nsh/workbench/src/DesktopDetailSidebarHost.tsx`
- `nsh/workbench/src/ptilo/readerLaunch.test.ts`
- `nsh/workbench/Nsh93BreezeComicDetailShowcase.tsx`
- `nsh/workbench/Nsh93BreezeComicDetailReader.test.tsx`
- `backlog/tasks/nsh-93 - 统一图片详情页漫画模式与-Reader-零拷贝-Breeze-章节链路.md`
- `nsh/migration/handoffs/20261231-0405_r226-neon-to-coordinator_nsh93-breeze-reader-chain.md`
