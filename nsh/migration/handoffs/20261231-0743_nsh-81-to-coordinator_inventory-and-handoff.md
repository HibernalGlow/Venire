---
id: 20261231-0743_nsh-81-to-coordinator_inventory-and-handoff
from: nsh-81
to: coordinator
task: NSH-81
type: handoff
status: open
created: 2026-12-31 07:43
---

## 摘要

完成 `[V29-R237J-HEL-NSH-81]`（NSH-81 `[总控] Ptilo NSH 点图进入 Rosier 级性能 Reader 重构（Rust nsh-gpu 视口 + Rossi 顶栏底栏 + 全功能迁移）`，`ordinal: 81000`，`status: To Do`）的**无冲突只读盘点与独立交接**。因依赖 `NSH-82`~`NSH-87` 尚未全部 `Done`（当前 `NSH-82/83/84/85/86` 为 `In Progress`，`NSH-87` 为 `To Do`），本轮严格未改动任何源码或共享热点文件，仅核对当前 Ptilo NSH 点图入口链路、Rosier Reader 目标架构、依赖关键路径、实测阻塞与验收步骤。

## 卡片状态与依赖关键路径

| 卡片 | Ordinal | 当前状态 | 依赖 | 角色与当前核对结论 |
| :--- | ---: | :--- | :--- | :--- |
| `NSH-81` | 81000 | `To Do` | `NSH-82`~`NSH-87` | 总控卡；`AC #1`~`#5` 均未满足 |
| `NSH-82` | 82000 | `In Progress` | 无 | **先行硬门禁**：Rosier 对标性能基准 Harness（`tools/perf/rosier_parity/`）与参考基线；缺隔离图形呈现与 A/A 噪声基线 |
| `NSH-83` | 83000 | `In Progress` | `NSH-82` | `rossi-reader-engine`（`vendor/rossi/rust/reader_engine/`）：框架无关 Rust 核心、默认 1:1 原像素、邻页编码预取；待正式基线与跨端实测 |
| `NSH-84` | 84000 | `In Progress` | `NSH-82`, `NSH-83` | `nsh/workbench/ext/venire-reader`：`nsh-gpu` 视口渲染器与 `nshm` Reader Facade（`gpuView("venire-reader/viewport")`）；待 G1/G2/G3 实机闭环 |
| `NSH-85` | 85000 | `In Progress` | `NSH-84` | `RossiNativeReader.tsx` 与顶栏/底栏 1:1 + 全功能迁移；功能账本草案 `105` 项中 `28 PARTIAL / 77 NOT_STARTED / 0 VERIFIED` |
| `NSH-86` | 86000 | `In Progress` | `NSH-84`, `NSH-85` | Ptilo NSH 全入口接入、`reader_progress` 持久化与在线原图链路；待实机滚动恢复、网络命中/未命中耗时与截图 |
| `NSH-87` | 87000 | `To Do` | `NSH-82`~`NSH-86` | **最终验收门禁**：数据集 A 全渲染链路对比、数据集 B 读屏校验、10 分钟 soak 与 `task perf:reader-parity` |

### 关键路径

`NSH-82（正式基准与 A/A 噪声） → NSH-83（Rust 核心）/ NSH-84（nsh-gpu 视口 + nshm Facade + G1–G3） → NSH-85（TSX 控件与全功能账本） → NSH-86（Ptilo 全入口联调） → NSH-87（全链路不回归终验） → NSH-81 收口`

## 当前 Ptilo NSH 点图入口清单（已对照源码）

所有入口最终收敛到统一宿主 `nsh/workbench/src/PtiloReaderHost.tsx` → `RossiNativeReader`（`nsh/packages/reader-kit/src/rossi/RossiNativeReader.tsx`）→ `Reader` Facade（`venire-reader` / `nsh/workbench/ext/venire-reader`）→ `rossi-reader-engine`（`vendor/rossi/rust/reader_engine`）：

1. **推荐流 / 发现流点图**：`nsh/workbench/src/AppWorkspacePages.tsx`（`openImage` → `artworkReaderLaunch` → `<PtiloReaderHost />`；`PtiloDiscoverPage`、`PtiloRecommendPage` 均传 `onOpenReader={openImage}`）。
2. **作品详情主图 / 多图与 Breeze 漫画**：`nsh/workbench/src/DesktopDetailSidebarHost.tsx`（`openReader` → `artworkReaderLaunch` / `breezeComicReaderLaunch` → `<PtiloReaderHost />`）。
3. **系列 / 漫画章节选择**：`nsh/workbench/src/ReaderSeriesOverlay.tsx`（消费 `illust.series` → `artworkReaderLaunch` → `<PtiloReaderHost />`）。
4. **下载中心已完成任务**：`nsh/workbench/pages/ptilo_me_page_sections_parts.tsx`（`downloadReaderLaunch` → `<PtiloReaderHost />`）。
5. **Skwir 文件 / 归档 / 目录**：`nsh/workbench/WulfperlSkwirTabView.tsx` + `nsh/workbench/src/skwirReaderBridge.ts`（`SkwirReaderSessionController`）→ `nsh/workbench/src/WulfperlSkwirReaderPane.tsx`（`<PtiloReaderHost launch={{ source: { kind: "local", ... } }} footer={...} />`）。
6. **图片详情侧栏（NSH-62 复用）**：`nsh/workbench/src/PtiloReaderHost.tsx` 内以 `PtiloReaderDetailAdapter` 包裹 `viewport`，保持阅读视口不重挂，并与顶栏共用 `reader_progress` 书签。

### 原图与原像素约束（已核对 `readerLaunch.ts`）

- `artworkReaderLaunch`：Pixiv 仅接受 `/img-original/` URL；外站仅接受未回退的 `originalFileUrls`；缺页或 display-sized URL 直接返回 `null`。
- `downloadReaderLaunch`：仅接受 `status === "completed"` 且本地绝对路径匹配图片/归档后缀（`avif|jxl|heic|heif|png|jpe?g|bmp|webp|gif|tiff?|cbz|zip|rar|cbr`）。
- 默认显示约束（2026-12-30 决策更新）：首次打开与重置按 **1:1 原像素**（1 源像素 = 1 物理像素），保留全部图像、禁止默认裁边或低清占位冒充就绪画面。

## Rosier Reader 目标架构核对

| 层级 | 目标位置 | 职责 | 状态 / 约束 |
| :--- | :--- | :--- | :--- |
| 参考上游（只读） | `vendor/rossi/vendor/rosier` | Rosier v0.23.0 算法/性能基线参考 | `git status --short` 为空 |
| 框架无关 Rust 引擎 | `vendor/rossi/rust/reader_engine` | `BookHandle`、分层解码、局部裁剪、`crisp`、翻页/预取队列、多格式归档 | 零 `gpui` / `nsh-core` / `flutter_rust_bridge` / `libmpv`；需补本机 `cargo tree` 复核 |
| GPU 视口与 nshm | `nsh/workbench/ext/venire-reader` | `gpuView("venire-reader/viewport")`、分块上传、接缝补边、低频事件、`VENIRE_OPTRACE` | `src/` 共 11 个 `.rs` 文件（含 `viewport.rs`、`session.rs`、`gpu.rs`、`trace.rs`、`original_archive.rs`） |
| TSX 控件层 | `nsh/packages/reader-kit/src/rossi/` | `RossiNativeReader`、`RossiReaderTopBar`、`RossiReaderBottomBar`、`RossiRadialMenuOverlay` | 复用 `nsh-m3@0.3.3`；连续手势走 `AnimatedNode`，禁止 JS 逐帧调用 |
| 宿主页与入口 | `nsh/workbench/src/PtiloReaderHost.tsx` + 各入口 | 统一 `Overlay` 挂载、Crux `reader_progress` 持久化、详情侧栏共存 | `nsh/workbench/App.tsx` 当前 **555 行**（满足 `<= 600` 行） |

## 实测与验收证据（本轮只读执行）

- **Repo HEAD**：`7cd14953 docs(nsh): archive stable R234-R236 handoff receipts`
- **`App.tsx` 行数**：`555`（符合 `AGENTS.md` `<= 600` 行）；`exit_code: 0`
- **`vendor/rossi/vendor/rosier` 干净度**：`git -C vendor/rossi/vendor/rosier status --short` 输出为空；`exit_code: 0`
- **`nsh/workbench/nsh.json`**：确认 `"nsh-m3": "0.3.3"`、`"venire-reader": { "path": "ext/venire-reader" }`
- **工具路径检查**：
  - `compare_parity.py` 存在：`/Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py`
  - `rosier_parity` harness 存在：`/Users/glow/Base/Code/Freya/Venire/tools/perf/rosier_parity/`（`Driver.swift`、`RossiSequence.swift`、`flutter_compare.py`、`latency.py`、`reference.py`、`samples.py` 等）
  - `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh` 存在可执行
- **Zeron CLI 状态**：
  - 命令：`/Users/glow/.local/zeron-cli/zeron status`
  - 退出码：`0`
  - 结果：`Engine: running (pid 695)`，但 **`IPC: not listening on 127.0.0.1:27654`**（无法通过 Zeron MCP/IPC 转发命令）
- **NSH 离线测试 1（错误位置探测）**：
  - 命令：`/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline /Users/glow/Base/Code/Freya/Venire/nsh/packages/reader-kit/src/rossi/RossiReader.test.tsx`
  - 退出码：`1`
  - 输出：`error nsh/packages/reader-kit/src/rossi/RossiReader.test.tsx: no app around it (an App.tsx or nsh.json)`
- **NSH 离线测试 2（workbench 目录内执行）**：
  - 命令：`cd nsh/workbench && /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline /Users/glow/Base/Code/Freya/Venire/nsh/workbench/Nsh86ReaderStorage.test.ts`
  - 退出码：`1`
  - 输出：`error run cargo metadata: No such file or directory (os error 2)`（本机受限 shell 的 `PATH` 找不到 `cargo`，`/Users/glow/.cargo/bin/cargo` 在当前 sandbox 中不可见）
- **`cargo tree` 检查**：
  - 命令：`CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo tree --offline --locked -p rossi-reader-engine --manifest-path vendor/rossi/rust/reader_engine/Cargo.toml`
  - 实际退出码：`127`（`/bin/sh: line 1: cargo: command not found`）→ **本轮未完成真实 `cargo tree` 验证，不得视为通过**。
- **截图与四联图（`compare_parity.py`）**：
  - **N/A（本轮未采集）**。因本卡为依赖未闭环的只读总控盘点、且 Zeron IPC 未监听、`cargo` 在当前受限 shell 不可见，未产生新 Flutter/NSH 原图、四联图、`MAE` 或 `Match(<=12)`。
- **总控结论**：**未达成 `VERIFIED`**（保持 `To Do` / `BLOCKED by dependencies & runner environment`）。

## 涉及改动文件

- 新增独立交接文件：`nsh/migration/handoffs/20261231-0743_nsh-81-to-coordinator_inventory-and-handoff.md`
- 未修改任何源码、`backlog/tasks/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts` 或 `nsh/migration/ledger/`。

## 后续验收步骤与需要调度者处理的事项

- [ ] 在具备 `cargo` + `uv` + Zeron IPC 的终端环境执行 `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo tree --offline --locked -p rossi-reader-engine --manifest-path vendor/rossi/rust/reader_engine/Cargo.toml`，确认零 `gpui` / `nsh-core` / `flutter_rust_bridge` / `libmpv`。
- [ ] 在同一终端恢复 Zeron IPC（或使用可用本地 runner），从 `nsh/workbench` 跑通 `nsh test --target macos --offline Nsh86ReaderStorage.test.ts` 与 `Nsh62ReaderDetailContract.test.ts` / `Nsh63SkwirReaderBridge.test.ts` / `Nsh70AReaderOriginalContract.test.ts` / `Nsh93BreezeComicDetailReader.test.tsx`。
- [ ] 推进 `NSH-82`：在隔离图形环境补齐数据集 A（`/Volumes/BOX/1Hub/EH/艾西-刻晴.zip`）Rosier 正式基线与 A/A 噪声，并确认数据集 B 读屏误差 `<= 1` 帧。
- [ ] 推进 `NSH-84`：闭环 G1（macOS/Android 实机 `present`）、G2（零 JS 热路径手势/动画值实证）、G3（60 MP 分块上传无卡顿与接缝截图）。
- [ ] 推进 `NSH-85`：补齐 `reader-feature-ledger.json` 的 `VERIFIED` 项，并用 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py <flutter.png> <nsh.png> <out.png> <title>` 生成桌面两档与移动端四联图，记录 `MAE` 与 `Match(<=12)`。
- [ ] 推进 `NSH-86`：在 macOS/Android 实机验证 6 类入口打开新 Reader、在线原图命中/未命中耗时、返回原列表滚动位置与进度恢复。
- [ ] 推进 `NSH-87`：完成全链路对比与 10 分钟 soak，全部判定「不回归」后，再更新决策文档为「已采纳」并收口 `NSH-81`。
