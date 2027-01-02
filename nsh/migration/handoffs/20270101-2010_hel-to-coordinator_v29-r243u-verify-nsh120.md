---
id: 20270101-2010_hel-to-coordinator_v29-r243u-verify-nsh120
from: hel
to: coordinator
task: NSH-120
type: handoff
status: open
created: 2027-01-01 20:10
---

# V29-R243U-HEL-VERIFY-NSH120 · NSH-120 只读静态盘点与 Rust/nshm 下沉边界审计

- **任务标记**：`V29-R243U-HEL-VERIFY-NSH120`
- **任务卡**：`backlog/tasks/nsh-120 - Skwir-侧栏切换时保留搜索会话和结果.md`（ordinal: `119000`，依赖：`[]`，type: `bug`，assignee: `@coordinator`，状态保持 `In Progress`，AC #1/#2 `[x]`，AC #3 `[ ]`）
- **只读边界**：未修改任何源码、任务卡或共享热点文件（`App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`）；未触碰 Telegram / Quill 会话。
- **磁盘与工具状态（实测，严禁构建/采样）**：
  - `df -h /` → `/dev/disk3s1s1` 可用 **`3.8Gi`**（460Gi 总量，Used 13Gi，Capacity 78%）。本轮严格禁止 Cargo/nsh 构建与截图采样。
  - `/Users/glow/.local/zeron-cli/zeron status` → `Engine: running (pid 69143)`，`Mode: synced`，`IPC: not listening on 127.0.0.1:27654`。

## 1. 对照既有交接与重要勘误

已核对 3 份前置 NSH-120 交接文件：
- `20270101-1035_hel-to-coordinator_v29-r239a-nsh120-skwir-keepalive.md`（引入 `skwirSessionCache.ts` 500 条缓存上限）
- `20270101-1102_hel-to-coordinator_v29-r239m-verify-nsh120.md`（指出 `boot()` 竞态风险）
- `20270101-1340_hel-to-coordinator_v29-r240v-feat-nsh120.md`（新增 `skwir_session.rs`、暴露 `ResolveSkwirPauseCache`、修复 `rootsBootState`）

**关键勘误（纠正 `r240v` 误报）**：
- `r240v` 仅检索了旧路径 `Wulfperl/embed/skwir-macos-view/src/lib.rs`（0 命中），误判原生 dylib 无 `setSuspended` 专有处理。
- 实测活跃 fork 实现位于 **`Wulfperl/vendor/skwir/crates/venire-view/src/lib.rs:369-376`**：已显式处理 `"setSuspended"` 命令并调用 `self.skwir.set_suspended(hidden, window, cx)`。
- 对应的 `EmbeddedHandle::set_suspended` 位于 **`Wulfperl/vendor/skwir/crates/ui/src/embed/visibility.rs:38-72`**：隐藏时不卸载 shell、不清空导航，调用 `set_panes_visible`（触发 `open.set_host_visible(!suspended)`，并在隐藏时通过 `pane.take_background_searches()` 回收后台推测搜索），同时释放缩略图/图标/隐藏预览 GPU 资源；恢复时唤醒 `thumbnails`、`cx.notify()`、`self.app.wake()`。

## 2. 对照 OpenSpec 与 Flutter 原版源码

| 维度 | 最新规范 / 原版源码依据 | 当前 NSH / Rust 现状 | 结论 |
| --- | --- | --- | --- |
| 顶层工作区保活 | `Venire/backlog/docs/specs/navigation.md` (`doc-7`)：顶层切换 SHALL 为 IndexedStack 式保活，不销毁/重载，不重初始化 | `AppWorkspacePages.tsx:162,217-225` 通过 `createSkwirMount` 懒挂载一次；`WulfperlSkwirTabView.tsx:669-676` 用 `display: active() ? undefined : "none"` 与 `pointerEvents` 保活隔离 | 已对齐 |
| 搜索结果与内存保留 | `Wulfperl/openspec/changes/retain-skwir-search-results`（2026-12-27，`skwir-recent-results` 20 条搜索、每作用域 1024 路径快照）及最新 `reduce-skwir-search-memory`（2027-01-01，可见性感知取消/恢复、GPU 纹理释放、`setSuspended`） | 原生侧由 `venire-view/src/lib.rs:369` → `embed/visibility.rs:38` 承接；备用浏览器由 `skwirSessionCache.ts`（500 条预算）+ `skwir_session.rs` 承接 | 基本对齐，需隔离图形实测 |
| Flutter 原版封装 | `flutter/modules/module_rossi/lib/src/skwir_file_view.dart`：挂载 `GpuiView(viewType: 'dev.venire/skwir')`，仅发送 `setOptions` / `openTab`，**未发送 `setSuspended`** | `venire-skwir-native/src/lib.rs:432-438` 在 `suspended` 变更时执行 `setHidden`、`self.blur()` 并下发 `setSuspended` | NSH 生命周期控制优于 Flutter 包装 |
| 键盘焦点恢复 | AC #3 要求隔离图形环境验证「原生搜索中切走、结果返回和键盘焦点」 | `embed/visibility.rs:38-72` 仅处理可见性与资源释放，**未显式保存/恢复搜索输入框键盘焦点**；隐藏时由 `venire-skwir-native/src/lib.rs:436-438` 调用 `self.blur()` | **存在缺口（需实测确认）** |

## 3. Rust Core / nshm 下沉边界与缺口盘点

1. **已完成下沉部分**：
   - `core/venire_state_core/src/domain/skwir_session.rs`（**928 行**）已定义完整的纯 Rust Crux 切片 `SkwirSessionState`（`SkwirSessionEvent` → `SkwirSessionEffect` → `SkwirSessionView`，单调递增 `revision: u64`），包含 `SetViewport`、`UpdateSearch`、`SelectTag`、`SetViewMode`、`RequestBootRoots`、`RootsLoaded`/`RootsFailed`、`RequestDirectory`、`DirectoryLoaded`/`DirectoryFailed`、`TagIndexLoaded`、`SetFileOperationsEnabled`、`SetTabOpenerAvailable`、`Dispose`。
   - `nsh/workbench/ext/venire-state-nshm/src/rossi.rs:42,286` 已暴露无状态查询 `RossiQuery::ResolveSkwirPauseCache` → `resolve_skwir_pause_cache_action`。
2. **未完成下沉缺口（核心架构债务）**：
   - `venire-state-nshm` 中检索 `SkwirSession` 为 **0 命中**：有状态的 `SkwirSessionState` **尚未接入 `StateFacade` / `nshm`**。
   - `nsh/workbench/WulfperlSkwirTabView.tsx`（**744 行**）仍持有大量平行 TSX 状态：`roots`、`currentDir`、`parentDir`、`entries`、`dirLoading`、`dirError`、`tagIndex`、`selectedTag`、`searchQuery`、`viewMode`、`dirSeq`、`pendingDirectory`、`rootsBootState`、`disposed`。
   - `nsh/workbench/src/skwirSessionCache.ts`（**127 行**）仍保留 TS 侧 `resolve_skwir_pause_cache_action` 镜像回退逻辑供离线 `bun test` 使用。
3. **热点与行数基线（AGENTS.md）**：
   - `nsh/workbench/App.tsx`：**711 行**（既有超 600 行基线，本轮未改动）。
   - `nsh/workbench/WulfperlSkwirTabView.tsx`：**744 行**。
4. **截图与验收证据缺口**：
   - `nsh/migration/screenshots/` 下仅存在 `group_nsh32_skwir_native/target/...` 构建产物，无 NSH-120 同尺寸/同主题/同状态 Flutter 与 NSH Skwir 搜索会话对照原图或四联图（无 MAE / `Match(<=12)` 实测值）。
   - **结论**：维持 **`In Progress`**，不得标为 `VERIFIED`。

## 4. 可派发任务清单（按优先级）

1. **【P0 · 图形验收 / 磁盘释放后执行】补齐 AC #3 真实运行与四联图**
   - 依赖：释放本机磁盘空间（当前仅 `3.8Gi`），并解决 `r240v` 记录的 `nsh 0.12.0` + `ort-sys` / `ORT_LIB_PATH` 链接阻塞。
   - 动作：跑 `nsh test --target macos --offline WulfperlSkwirNative.test.tsx`，并在隔离图形环境中验证「原生搜索进行中切走侧栏 → 返回 → 结果保留且无重复导航 → 搜索输入框键盘焦点行为」，按需用 `compare_parity.py` 产出四联图与 MAE / `Match(<=12)`。
2. **【P1 · 架构下沉】将 `SkwirSessionState` 全量接入 `venire-state-nshm`**
   - 目标文件：`nsh/workbench/ext/venire-state-nshm/src/rossi.rs`（或独立切片桥接）、`nsh/workbench/WulfperlSkwirTabView.tsx`、`nsh/workbench/src/skwirSessionCache.ts`。
   - 动作：通过 `StateFacade` 暴露 `SkwirSessionEvent` / `SkwirSessionView`（带单调 `revision`），逐步将 `WulfperlSkwirTabView.tsx` 中的 `dirSeq`、`pendingDirectory`、`rootsBootState`、`selectedTag`、`searchQuery`、`viewMode` 收敛为纯视图投影，消除 TSX 平行状态机。
3. **【P2 · 原生焦点与可见性核验】确认 `EmbeddedHandle::set_suspended` 焦点恢复语义**
   - 目标文件：`Wulfperl/vendor/skwir/crates/ui/src/embed/visibility.rs`、`Wulfperl/vendor/skwir/crates/venire-view/src/lib.rs`。
   - 动作：在图形验收中确认切回 Skwir 后是否需要显式恢复此前聚焦的搜索输入框 FocusHandle；若需增强，按 Skwir 上游流程先查上游再评估最小补丁。
4. **【P3 · 清理与规范】核对旧版 `Wulfperl/embed/skwir-macos-view` 遗留引用**
   - 动作：在文档或交接中明确活跃原生宿主路径为 `Wulfperl/vendor/skwir/crates/venire-view`，避免后续任务再次误查旧 `embed/skwir-macos-view`。

## 5. 变更与交接文件

- 新增（仅本独立交接文件）：`nsh/migration/handoffs/20270101-2010_hel-to-coordinator_v29-r243u-verify-nsh120.md`
- 源码修改：无（只读盘点）
- 截图 / 四联图：无（本机磁盘可用 `3.8Gi`，严禁构建与采样）

任务唯一标记：`V29-R243U-HEL-VERIFY-NSH120`
