# [V29-R239H-HEL-NSH-93] NSH-93 详情页漫画模式与 Reader 零拷贝 Breeze 章节链路执行交接

- **From**: `r239h-hel`
- **To**: `coordinator`
- **Task**: `NSH-93`（`backlog/tasks/nsh-93 - 统一图片详情页漫画模式与-Reader-零拷贝-Breeze-章节链路.md`，ordinal `93000`，依赖 `NSH-92`）
- **Status**: `IN_PROGRESS / PARTIAL_UNVERIFIED`（不得标为 `VERIFIED`：缺 `nsh 0.12.0` 完整 runtime 下的 `Nsh93BreezeComicDetailReader.test.tsx` 通过记录、Rust `reader_source` 测试结果与四联图 MAE/Match 证据）
- **Date**: `2027-01-01 10:55 -08:00`

## 一、边界核对（Strict Do-Not-Touch）

- 未修改任何 NSH-102 在跑文件：`nsh/workbench/src/ptiloBackendCodec.ts`、`nsh/workbench/src/ptilo/readerLaunch.ts`、`core/venire_state_core/src/playback.rs`、`core/venire_media_core/*`、`nsh/workbench/ext/venire-reader/*`。
- 未修改共享热点文件：`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`。
- 未触碰 Telegram、远程浏览器或 Quill 会话；未执行 `git commit`；未重启应用或修改系统设置。
- `App.tsx` 未改动。

## 二、代码审阅与实际修复

1. **修复 `nsh/workbench/src/PtiloReaderHost.tsx` 原位切换 Breeze 章节生命周期缺陷**
   - 原状：`PtiloReaderHost` 仅在首次挂载时调用一次 `loadProgress()`，`ReaderOverlay` 静态捕获 `props.launch` 与 `props.progress`；从 `DesktopDetailSidebarHost.openComicChapter` 原位调用 `launch.set(next)` 切换章节时不会重新加载进度或重建 `RossiNativeReader` 会话。
   - 变更：新增 `readerLaunchIdentity(launch)`（按 `breezeComic:<pluginId>:<comicId>:<chapterId>` / `ptilo:<sourceId>:<artworkId>` / `local:<path>` 生成会话标识），并在 `PtiloReaderHost` 内用 `effect` 监听该标识变化；切换时先 `progress.set(null)` 卸载旧 `ReaderOverlay`（触发 `closeRossiReaderSession()` 清理），再重新调用 `loadProgress()` 为新章节挂载阅读器。

2. **修复 `nsh/workbench/src/DesktopDetailSidebarHost.tsx` 批量标记已读静默失败与徽章未刷新缺陷**
   - 原状：`batchMarkChaptersRead` 循环调用 `mutateBookshelf("reader.mark", ...)` 后未检查布尔返回值，也未刷新 `historyRevision` 或已读章节状态，失败无提示。
   - 变更：新增 `markedReadIds` 按 `pluginId:comicId` 记录成功写入的章节 ID；`currentDetail` 合并 `markedReadIds` 与 `histories.get` 返回值刷新 `readChapterIds`；`batchMarkChaptersRead` 检查每次 `mutateBookshelf` 返回值，有成功项时更新 `markedReadIds` 并递增 `historyRevision`，有失败项时调用 `props.inspector?.actionError.set("标记已读失败")`。
   - 注：工作区内该文件在本次编辑前已存在无关未提交改动（`SystemMaterial`、`sharedReactionsBridge` 等），本次未回退或修改这些既有行。

3. **运行期 Breeze Facade 注入审计**
   - `grep_search` 确认 `nsh/workbench/src` 内 `setBreezeFacadeForRuntime` 仅在测试文件（`rossiIntegration.test.ts`、`rossiCruxBridge.test.ts`、`rossiFeed.test.ts`）调用；`__VENIRE_BREEZE_FACADE__` 仅在 `rossiBackend.ts:115` 读取。
   - `rossiBackend.ts` 当前已包含 `obj.url ?? obj.fileServer ?? ""` 回退、离线章节优先、视频 `mediaHints` 探测以及 `MAX_CARD_DETAILS = 48` 有界 LRU 缓存。

## 三、验证命令与真实退出码

| 命令 | 退出码 | 结果 |
| --- | --- | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 69143)`，`Mode: synced`，`IPC: not listening on 127.0.0.1:27654` |
| `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline src/ptilo/readerLaunch.test.ts`（cwd `nsh/workbench`） | `0` | **9 passed, 0 failed (210ms)**（含 `breezeComic launch constructs zero-copy descriptor, chapter key, and opens native session` 与 `external Reader originals keep the provider key and per-file request context`） |
| `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh93BreezeComicDetailReader.test.tsx` | `1` | 阻塞：`error nsh-m3: Cargo.toml: nsh-core requires nsh 0.12.0; this is nsh 0.11.1: update nsh` |
| `/Users/glow/.nsh/bin/nsh test --target macos --offline Nsh93BreezeComicDetailReader.test.tsx` | `1` | `nsh 0.12.0 (7b4d3a7)` 阻塞：沙盒默认 `HOME` 触发离线 DNS 同步 `nightly-aarch64-apple-darwin` 失败；改为 `HOME=/Users/glow NSH_HOME=/Users/glow/.nsh` 后返回 `error File exists (os error 17)`（且 `src/ptilo/readerLaunch.test.ts` 返回 `error nsh has no runtimes`） |
| `RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --offline --manifest-path core/venire_state_core/Cargo.toml --test reader_source` | `9`（已主动终止） | 阻塞：`Blocking waiting for file lock on build directory`（共享 `target/` 被其他并发构建占用） |

## 四、截图与四联图 Parity 状态

- 已检查：`nsh/migration/screenshots/flutter_latest/ptilo/desktop/` 下存在常规 Pixiv 详情页基线（`detail-center.png`、`detail-dockedLeft.png`、`detail-dockedRight.png` 等），但无对应 Breeze 漫画章节模式基线图。
- 受 `nsh 0.12.0` runtime 缺失/沙盒 `HOME` 冲突阻塞，本轮未产出 NSH 截图与 `compare_parity.py` 四联图，因此**未提供 MAE / Match(<=12)**，不可标为 `VERIFIED`。

## 五、剩余步骤（交调度者/下一轮接手）

1. 在具备完整 `nsh 0.12.0` macOS runtime 且未占用 `CARGO_TARGET_DIR` 文件锁的宿主终端上运行：
   - `nsh test --target macos --offline Nsh93BreezeComicDetailReader.test.tsx`
   - `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --offline --manifest-path core/venire_state_core/Cargo.toml --test reader_source`
2. 补齐 `PtiloReaderHost` 原位切换 Breeze 章节（`ch-1` → `ch-2` 重新恢复进度并重建 `RossiNativeReader` 会话）与 `batchMarkChaptersRead` 失败回传/徽章刷新的回归测试。
3. 采集同尺寸同主题同状态的 Flutter 与 NSH 漫画详情页/Reader 截图，用 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py` 生成四联图并回填 MAE 与 `Match(<=12)` 后再评估是否升级为 `VERIFIED`。
