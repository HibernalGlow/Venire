---
id: 20261231-1015_r238i-hel-to-neon_nsh93-readonly-audit-and-facade-draft
from: r238i-hel
to: neon
task: NSH-93
type: handoff
status: open
created: 2026-12-31 10:15
---

## 摘要

完成 `[V29-R238I-HEL-NSH-93]` 只读盘点：核对 Flutter 原版 Breeze 章节/零拷贝协议与 NSH 侧现有落地（继承 R226 Neon 的 AC #1–#3 实现），定位 **6 项真实缺口**（含运行时 `__VENIRE_BREEZE_FACADE__` 未注入、`PtiloReaderHost` 同实例切章不重挂、`fetchChapterPages` 字段契约漂移），并给出 Rust Core 下沉边界与 `nshm` Facade 草案。本轮未修改任何源码或共享热点文件。

## 任务卡核对

- **卡名**: `[详情与 Reader] 统一图片详情页漫画模式与 Reader 零拷贝 Breeze 章节链路`（`backlog/tasks/nsh-93 - 统一图片详情页漫画模式与-Reader-零拷贝-Breeze-章节链路.md`）
- **ordinal / milestone / deps**: `93000` / `m-2` / 依赖 `NSH-92`
- **当前状态**: `In Progress`（assignee `@r226-neon`；AC #1/#2/#3 已勾选，AC #4 真机/在线插件与截图验真未完成）
- **既有交接**: `nsh/migration/handoffs/20261231-0405_r226-neon-to-coordinator_nsh93-breeze-reader-chain.md`

## 只读盘点：Flutter 原版 vs NSH 现状

| 链路层级 | Flutter 原版（单一真源） | NSH 侧现状 | 缺口 / 风险 |
|---|---|---|---|
| **虚拟协议 & 零拷贝句柄** | `flutter/packages/venire_source_contracts/lib/src/breeze_plugin_bridge.dart`：`venire-breeze://pic?d=<base64url>`（字段 `p/u/k/c/e/s/t/x`），经 `VenireBreezePluginBridge.resolvePictureFile` 走 Rossi `getCachePicture` | `core/venire_state_core/src/reader_source.rs` 提供 `BREEZE_SCHEME`、`is_breeze_scheme`、`is_valid_breeze_picture_url`、`step_breeze_chapter`、`resolve_image_with_scheme`（零 `breeze-core`/base64 依赖）；`nsh/workbench/ext/venire-reader/src/session.rs` 直接调 `venire_breeze_native::resolve_picture_sync` 返回本地 `PathBuf` 给 `BookHandle::open_files` | 架构边界正确（图片字节不经过 JS）。但 `resolve_picture_sync` 在 `venire-breeze-native` 中依赖 `dlopen(libvenire_breeze_ffi.dylib)`，仅存在 debug dylib（`nsh/workbench/target/debug/libvenire_breeze_ffi.dylib`） |
| **章节页表获取** | `flutter/modules/module_rossi/lib/src/rossi_breeze_plugin_bridge.dart`：`fetchChapterPages` 调 `getPluginReadSnapshot`，解析 `epInfo.docs` 中的 `fileServer` / `path` / `storageChapterId` / `originalName` / `id` / `extern` | `nsh/workbench/src/rossiBackend.ts` 的 `fetchBreezeChapterPages` 直接调 `callPlugin("getChapter")`，仅读 `data.docs` / `data.images` / `data.pages` 的 `obj.url` / `obj.path` | **缺口 #6（契约漂移）**：缺少 `fileServer` 字段兜底与 `getPluginReadSnapshot` 的 `epId/epName/storageChapterId` 归一化；建议下沉至 Rust |
| **Breeze Facade 桥接** | `VenireBreezePluginBridgeRegistry` 注册并广播 `onPluginsChanged` | `nsh/workbench/src/rossiBackend.ts:2` 注释写为 `venire-breeze-nshm`（**目录不存在**），`getFacade()` 读 `globalThis.__VENIRE_BREEZE_FACADE__`；实际模块为 `nsh/workbench/ext/venire-breeze-native`（`#[native_module("venire-breeze-native")]`） | **缺口 #1（P0 运行时断链）**：全仓 `grep` 确认**零生产代码**注入 `__VENIRE_BREEZE_FACADE__` 或调用 `setBreezeFacadeForRuntime(...)`，运行时 `getFacade()` 恒为 `null` |
| **详情页漫画模式** | `MediaWork(kind: chapteredManga, chapters)` 复用统一详情页 | `nsh/packages/venire-ui/src/components/detail/PtiloComicChaptersModule.tsx`（188 行，复用 `nsh-m3` `Button` / `Chip`）已挂载至 `PtiloImageDetailPage`，`DesktopDetailSidebarHost.tsx`（619 行）接线 `onOpenComicChapter` / `onBatchDownloadChapters` / `onBatchMarkChaptersRead` | **缺口 #3 & #4**：`onClose` 仅对 `source.kind === "ptilo"` 刷新页码，未回刷 `breezeComic` 详情已读/续读徽标；`batchDownloadChapters` / `batchMarkChaptersRead` 忽略 `mutateBookshelf` 返回值且无错误反馈 |
| **Reader 内切章 & 进度** | 章节队列步进 + `UnifiedComicHistory` / `ComicReadChapter` 分账回写 | `readerLaunch.ts`（184 行）已支持 `breezeComic` 描述符与 `breeze:<plugin>:<comic>:<chapter>` 进度键；`PtiloReaderHost.tsx`（356 行）渲染上一话/下一话条并调用 `recordBreezeReadingProgress` | **缺口 #2（P0 生命周期 Bug）**：`PtiloReaderHost` 仅在挂载时调用一次 `loadProgress()`，`ReaderOverlay` 捕获静态 `const launch = props.launch` 且 `viewport` 包在 `untracked(...)` 内。`launch.set(next)` 原位切章不会重读进度或重开 `RossiNativeReader` |
| **视觉基线 & 四联图** | `nsh/migration/screenshots/flutter_latest/ptilo/desktop/` 有 Pixiv/Ptilo `detail-*.png` | 已有 Pixiv 详情历史四联图（`nsh/migration/screenshots/compare/*detail*`），无 Breeze 漫画章节模式 + Reader 实机对比图 | **缺口 #5**：缺少 Breeze 漫画详情/Reader 同尺寸同状态 Flutter 基线与四联图（AC #4 未闭环，**不得宣称 `VERIFIED`**） |

## Rust Core 下沉边界与 `nshm` Facade 草案

### 1. Rust Core 下沉边界（零 NSH / 零 FRB / 零 `breeze-core` 侵入 `venire_state_core`）

- **`core/venire_state_core`（保持现状，轻量纯逻辑）**：
  - 保留 `BREEZE_SCHEME`、`is_breeze_scheme`、`is_valid_breeze_picture_url`、`step_breeze_chapter`、`resolve_image_with_scheme`。
  - 可选补充：纯数据结构 `BreezeChapterSummary` / `ComicReadingProgressPatch`（无 SQLite/JS 依赖），统一章节队列排序（正/倒序/分卷）与续读目标解析规则。
- **`nsh/workbench/ext/venire-breeze-ffi`（重逻辑与 SQLite 真源）**：
  - 承担 `getPluginReadSnapshot` 兼容归一化（兼容 `fileServer` / `url` / `path` 与 `storageChapterId`），直接输出结构化 `venire-breeze://pic?d=...` 列表，消除 TS 侧字段猜测。
  - 承担 `histories.put` + `reader.chapter_put` **原子事务**写回与 `download_tasks.put` 批量入队，并返回更新后的 `lastReadChapterId` / `readChapterIds` 快照。
- **`nsh/workbench/ext/venire-reader`（GPU 零拷贝渲染层）**：
  - 保持 `Source::BreezeComic` + `resolve_image_with_scheme` 直调 `venire_breeze_native::resolve_picture_sync`；禁止任何图片字节经 JS。

### 2. `nshm` Facade 草案（统一对齐 `venire-breeze-native` / 未来 `venire-breeze-nshm`）

现状 `venire-breeze-native/src/lib.rs` 已暴露 `#[native_module("venire-breeze-native")] pub struct BreezeFacade`，建议 Neon 收敛为单一主桥接并在 `rossiBackend.ts` 直接绑定（淘汰 `globalThis.__VENIRE_BREEZE_FACADE__` 隐式查找）：

```rust
#[module]
impl BreezeFacade {
    // 既有接口（保留兼容，内部全部委派 venire_breeze_ffi::venire_breeze_dispatch_json）
    pub fn backend_status() -> String;
    pub fn init_storage(config_json: String) -> String;
    pub fn configure_network(config_json: String) -> String;
    pub fn list_plugins() -> String;
    pub async fn install_plugin(payload_json: String) -> String;
    pub fn set_plugin_enabled(uuid: String, enabled: bool) -> String;
    pub fn reorder_plugins(uuids_json: String) -> String;
    pub async fn delete_plugin(uuid: String) -> String;
    pub async fn call_plugin(plugin_id: String, fn_path: String, args_json: String, task_group_key: String) -> String;
    pub async fn cancel_task_group(plugin_id: String, task_group_key: String) -> String;
    pub fn get_plugin_config(plugin_id: String, key: String, fallback_json: String) -> String;
    pub fn set_plugin_config(plugin_id: String, key: String, value_json: String) -> String;
    pub async fn aggregate_search(request_json: String) -> String;
    pub fn bookshelf_query(op: String, params_json: String) -> String;
    pub fn bookshelf_mutate(op: String, payload_json: String) -> String;
    pub async fn resolve_picture_file(breeze_url: String) -> String;

    // 新增建议（消除 TS 侧拼装与非原子双写）
    pub async fn fetch_chapter_pages_normalized(request_json: String) -> String;
    pub fn record_reading_progress_atomic(payload_json: String) -> String;
    pub fn batch_mutate_chapters(payload_json: String) -> String;
}
```

## 实测与验收证据（本轮 `glow-air`）

- **AGENTS.md 行数核对（`wc -l`，exit `0`）**：
  - `nsh/workbench/App.tsx`: **555** 行（满足 `<= 600`）
  - `nsh/workbench/src/ptilo/readerLaunch.ts`: 184 行
  - `nsh/workbench/src/PtiloReaderHost.tsx`: 356 行
  - `nsh/workbench/src/DesktopDetailSidebarHost.tsx`: 619 行
  - `nsh/workbench/src/rossiBackend.ts`: 561 行
  - `core/venire_state_core/src/reader_source.rs`: 280 行
  - `nsh/workbench/ext/venire-reader/src/lib.rs`: 680 行
  - `nsh/workbench/ext/venire-reader/src/session.rs`: 344 行
  - `nsh/packages/venire-ui/src/components/detail/PtiloComicChaptersModule.tsx`: 188 行
- **命令执行记录**：
  - `/Users/glow/.local/zeron-cli/zeron status` → exit **`0`**（`Engine: running (pid 695)`, `Mode: synced`, `IPC: not listening on 127.0.0.1:27654`）
  - `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline src/ptilo/readerLaunch.test.ts`（cwd `nsh/workbench`）→ exit **`0`**，**8 passed, 0 failed (216ms)**（含 `breezeComic launch constructs zero-copy descriptor, chapter key, and opens native session`）
  - `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --offline --manifest-path core/venire_state_core/Cargo.toml --test reader_source` → 当前 `client:run_command` 沙盒 shell 未挂载 `cargo`（exit `127`，`/Users/glow/.cargo/bin/cargo: No such file or directory`）
  - `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --offline Nsh93BreezeComicDetailReader.test.tsx` → exit **`1`**（`error run cargo metadata: No such file or directory (os error 2)`，同因 `cargo` 不可见）
  - 预编译产物确认：`nsh/workbench/target/debug/libvenire_breeze_ffi.dylib` 存在。
- **4-Panel Parity**: `N/A`（缺 Breeze 漫画详情页 + Reader 实机同状态 Flutter 基线与 NSH 截图，**未宣称 `VERIFIED`**）
- **Motion Keyframe Filmstrip**: `N/A`（只读盘点轮）

## 涉及改动文件

- **仅追加本交接文件**：`nsh/migration/handoffs/20261231-1015_r238i-hel-to-neon_nsh93-readonly-audit-and-facade-draft.md`
- **未修改**：任何源码、测试、`backlog/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`。

## 建议 Neon 攻坚优先级

- [ ] **P0**: 在 NSH 启动入口直接注入 `venire-breeze-native` 的 `BreezeFacade`（或迁移 `rossiBackend.ts` 直接 import），消除 `__VENIRE_BREEZE_FACADE__` 运行时恒空问题。
- [ ] **P0**: 修复 `PtiloReaderHost` 切章生命周期：对 `breezeComic` 按 `pluginId:comicId:chapterId` 触发重新 `loadProgress()` + 重建 `RossiNativeReader`，或拆出 key 边界。
- [ ] **P1**: 在 `venire-breeze-ffi` 下沉 `fetch_chapter_pages_normalized`（兼容 `fileServer` 与 `getPluginReadSnapshot`）和 `record_reading_progress_atomic`（原子双写 `histories.put` + `reader.chapter_put`）。
- [ ] **P1**: `PtiloDetailViewHost.onClose` 针对 `breezeComic` 触发已读/续读状态刷新，并为批量下载/标已读补齐结果反馈。
- [ ] **P2**: 在具备 `cargo` 与联网/Metal 环境的非沙盒终端补跑 `venire-reader` GPU 测试与真机在线插件验收，产出桌面与移动端四联图（`compare_parity.py`）后再标 `VERIFIED`。
