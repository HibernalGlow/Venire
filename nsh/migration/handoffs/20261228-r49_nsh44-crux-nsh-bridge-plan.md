---
id: 20261228-r49_nsh44-crux-nsh-bridge-plan
from: worker-r49
to: coordinator
task: NSH-44
type: handoff
status: open
created: 2026-12-28 02:20
---

## 摘要

完成 `NSH-44`（`core/venire_state_core` / ADR-0028 接入 NSH 嵌入式同进程 Crux 运行时）的**只读全量审计与薄订阅桥接架构草案**。本轮未修改 `App.tsx`、`theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`flutter/` 与 `vendor/`，未执行 `git commit`。

核心结论：
- `core/venire_state_core`（11 个源码文件 / `2,426` 行，4 个测试文件 / `1,118` 行，14 个测试函数）**完全满足 ADR-0028 零框架污染红线**，`Cargo.lock`（60 个包）中零 `flutter_rust_bridge` / `uniffi` / `jni` / `gpui` / `winit` / `cocoa` / `objc` 依赖。
- 现有 `VenireStateRuntime` 已具备同进程 `Tokio` + Crux `0.20.0` `EffectRouter` 三路由（`Buffer` / `Parked` / `Serialized`）、高频进度节流（默认 `75ms`）与单调 `revision: u64` 快照流，可直接嵌入 `nsh/hosts/desktop-gpui` 进程内作为 NSH 单一业务状态真源，**无需独立 HTTP 服务**。
- 发现 3 处实现桥接时需处理的契约细节（`ToggleKeep`/`SetBookmark` 命名映射、`update_serialized` 绕过 `validator_model`、以及 `DownloadQueueView.tasks` 大队列上限护栏），已在下文给出精确处理方案。

## 实测与验证状态

- **任务卡核对**：`backlog/tasks/nsh-44 - Crux-venire_state_core-统一业务状态运行时接入-NSH-嵌入式同进程运行时.md`（status: `To Do`，priority: `high`，dependencies: `['NSH-43']`，labels: `rust-first`, `crux`, `state-core`, `nsh`, `flutter-compat`, `p0`）。
- **前置依赖**：`NSH-43` 当前处于草案阶段（见 `20261228-r48_nsh43-core-frb-decouple-plan.md`）；但 `venire_state_core` 本身**已零 FRB 耦合**，可独立先行落地薄订阅桥接。
- **Zeron 状态检查**：`/Users/glow/.local/zeron-cli/zeron status`（exit code `0`）
  - `Data dir: /Users/glow/.zeron`
  - `Mode: synced`
  - `Engine: running (pid 47117)`
  - `IPC: not listening on 127.0.0.1:27654`（当前无法经 Zeron IPC 转发 `mcp`/`run_command`）
- **Rust 测试基线阻断说明**：
  - 命令：`CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test --manifest-path core/venire_state_core/Cargo.toml` -> exit code `127`（`/bin/sh: line 1: cargo: command not found`）。
  - 原因：受限 shell 无法读取 `/Users/glow/.cargo/bin`（`Operation not permitted`），且 Zeron IPC 未监听 `127.0.0.1:27654`。
  - **状态判定**：因缺少可执行的 `cargo test` 运行日志，本任务**不得标为 `VERIFIED`**，需在非受限终端或恢复 Zeron IPC 后补跑第 6 节验证命令。
- **静态审计脚本验证（exit code `0`）**：
  - 源码规模：`src/` 共 `11` 文件、`2,426` 行；`tests/` 共 `4` 文件、`1,118` 行、`14` 个测试函数。
  - `Cargo.lock` 校验：共 `60` 个包；核心版本 `crux_core 0.20.0`、`crux_macros 0.10.1`、`serde 1.0.230`、`serde_json 1.0.157`、`thiserror 2.0.21`、`tokio 1.54.1`；禁用依赖命中 **0**。
  - 代码禁用词扫描（`Cargo.toml` + `src/**/*.rs`，排除注释/description）：**0** 命中。
- **四联图 / 截图对比**：`N/A`（纯架构审计与桥接草案，无 UI 页面改动，不伪造截图）。

---

## 一、`core/venire_state_core` 源码结构与测试盘点

| 文件 | 行数 | 职责 |
| --- | ---: | --- |
| `src/lib.rs` | 36 | 模块声明与 `pub use` 统一重导出 |
| `src/revision.rs` | 56 | `Revisioned<T>` 与 `StateError`（8 种领域校验错误枚举） |
| `src/effect.rs` | 144 | `HostOperation`（12 种）、`HostAck`、`OpaqueShellOperation`、`ShellBridgeOperation`、`VenireEffect`、`SerializedVenireEffect` |
| `src/app.rs` | 481 | `VenireEvent`（10 种顶层变体）、`VenireModel`、`VenireViewModel`、`VenireApp`（`impl App` + `validate_event`） |
| `src/runtime.rs` | 427 | `VenireRoutes`、`VenireStateRuntime`（`EffectRouter` 三路由、`watch` 广播、高频节流、`AsyncWorker`/`Buffered` 双模式） |
| `src/domain/mod.rs` | 5 | 5 个业务域子模块导出 |
| `src/domain/account_sync.rs` | 177 | `AccountSyncState`（多账号切换、同步状态、确定性回退） |
| `src/domain/library_guard.rs` | 332 | `LibraryGuardState`（Keep/Bookmark/Mute、来源隔离、大小写无关标签屏蔽） |
| `src/domain/download.rs` | 405 | `DownloadQueueState`（6 态下载状态机、进度钳制、汇总统计） |
| `src/domain/novel_progress.rs` | 155 | `NovelProgressState`（章节/偏移/进度/完读状态） |
| `src/domain/artist_workspace.rs` | 208 | `ArtistWorkspaceState`（多站画师工作区、Tab、标签筛选、关注与最近列表） |

### 既有测试覆盖（4 文件 / 14 用例 / 1,118 行）

| 测试文件 | 用例数 | 用例名 |
| --- | ---: | --- |
| `tests/effect_router_tests.rs` | 3 | `buffer_route_handles_host_effects_in_rust_without_crossing_ffi`、`parked_route_handles_non_serializable_opaque_handles`、`serialized_route_roundtrips_events_effects_and_views_for_future_flutter_bridge` |
| `tests/m3_domain_tests.rs` | 2 | `novel_progress_clamping_nan_rejection_and_finish_reset`、`artist_workspace_multi_site_isolation_tabs_and_follow_state` |
| `tests/runtime_async_tests.rs` | 3 | `runtime_executes_host_effects_asynchronously_and_propagates_errors`、`runtime_throttles_high_frequency_progress_but_flushes_terminal_events_immediately`、`runtime_error_atomicity_and_concurrent_dispatch_safety` |
| `tests/state_machine_tests.rs` | 6 | `account_lifecycle_isolation_and_deterministic_fallback`、`mute_isolation_preserves_pixiv_vs_external_contract_and_case_insensitivity`、`library_guard_idempotency_and_hydration_normalization`、`download_queue_full_lifecycle_and_summary_math`、`invalid_transitions_and_bad_inputs_preserve_error_atomicity`、`events_and_revisioned_viewmodel_json_roundtrip` |

---

## 二、Event / Model / Effect / ViewModel 全量审计

### 2.1 `VenireEvent`（JSON 线协议：`#[serde(tag = "domain", content = "payload", rename_all = "snake_case")]`）

| 顶层变体 | 子枚举 / 载荷 | 关键不变量 / 触发行为 | 是否可节流 |
| --- | --- | --- | --- |
| `AccountSync` | `RegisterAccount { profile, activate }`、`SwitchAccount { account_id }`、`RemoveAccount { account_id }`、`RequestSync`、`UpdateSyncStatus { status }` | `account_id` 非空；切换至未注册账号报 `UnknownAccount`；删除激活账号按 `BTreeMap` 字典序确定性回退并同步清理 `library_guard`；`RequestSync` 触发 `HostOperation::TriggerSync` | 否（立即发布） |
| `LibraryGuard` | `SetKept { key, kept }`、`SetBookmarked { artwork_id, bookmarked }`、`Add/RemoveMutedTag`、`Add/RemoveMutedPixivUser`、`Add/RemoveMutedPixivWork`、`Add/RemoveMutedExternalWork { source, work_id }`、`HydrateAccountLibrary { account_id, state }` | 除 `HydrateAccountLibrary` 外均要求 `active_account_id` 存在；标签统一 `to_ascii_lowercase()`；Pixiv 数字 ID 规则**绝不**误伤外部站点；外部屏蔽键规范化为 `<source_lower>:<work_id>`；变更触发 `PersistKeepState` / `PersistBookmarkState` / `PersistMuteRules` | 否（立即发布） |
| `Download` | `Enqueue`、`MarkRunning`、`UpdateProgress`、`Pause`、`Resume`、`Complete`、`Fail`、`Cancel`、`Retry`、`ClearFinished` | 严格合法边校验（`Completed` 不可 `Pause`/`Cancel`；仅 `Failed`/`Cancelled` 可 `Retry`）；`progress` 拒绝 `NaN`/Inf 并钳制到 `[0.0, 1.0]`；幂等 no-op 不递增 `revision` | **仅 `UpdateProgress`**（默认 `75ms` 节流窗口） |
| `NovelProgress` | `UpdateProgress { novel_id, chapter_index, char_offset, total_chars, progress }`、`MarkFinished { novel_id }`、`ResetProgress { novel_id }` | `novel_id` 非空；`progress` 拒绝非有限值并钳制 `[0.0, 1.0]`；达 `1.0` 自动标记 `finished = true`；触发 `PersistNovelProgress`（`progress_bps: u16`） | 否（立即发布） |
| `ArtistWorkspace` | `OpenArtist { source_id, artist_id, display_name }`、`SelectTab { tab }`、`SetTagFilter { tag }`、`SetFollow { source_id, artist_id, following }`、`CloseArtist` | 规范键 `<source_lower>:<artist_id>`；切换画师重置 Tab 为 `Illusts` 并清空 `tag_filter`；`recent_artist_keys` 去重且上限 `20`；`SetFollow` 触发 `PersistArtistFollow` | 否（立即发布） |
| `RequestOpaqueSurface` | `{ surface_key }` | 走 `Parked` 路由申请不透明原生句柄 `OpaqueHandleRef(u64)` | 否 |
| `NotifyShellToast` | `{ message }` | 走 `Serialized` 路由发往前端壳显示 Toast | 否 |
| `HostAck` | `{ operation, ack }` | 内部回执；`Failed` 写入 `last_host_error`，且对 `TriggerSync` 同步置 `SyncStatus::Failed` | 否 |
| `OpaqueSurfaceResolved` | `{ surface_key, handle_id }` | 内部回执；更新 `active_opaque_surface` | 否 |
| `ShellBridgeAck` | `{ ack }` | 内部回执；更新 `last_shell_ack` | 否 |

### 2.2 `VenireModel` 权威状态结构

- `revision: u64`（初始 `0`，仅在真实变更时 `saturating_add(1)`）
- `account_sync: AccountSyncState`（`active_account_id` + `BTreeMap<String, AccountProfile>` + `SyncStatus`）
- `library_guard: LibraryGuardState`（`BTreeMap<String, AccountLibraryState>` 按账号隔离）
- `downloads: DownloadQueueState`（`order: Vec<String>` + `tasks: BTreeMap<String, DownloadTask>`）
- `novel_progress: NovelProgressState`（`last_read_novel_id` + `BTreeMap<String, NovelProgressEntry>`）
- `artist_workspace: ArtistWorkspaceState`（当前画师字段 + `followed_artist_keys: BTreeSet<String>` + `recent_artist_keys: Vec<String>` 上限 `20`）
- 宿主/桥接回执：`last_host_error: Option<String>`、`active_opaque_surface: Option<(String, u64)>`、`last_shell_ack: Option<ShellBridgeAck>`

### 2.3 `VenireEffect` 与 `EffectRouter` 三路由

| 路由 | 承载枚举 | 执行位置 | 是否跨 FFI |
| --- | --- | --- | --- |
| `Buffer` / `AsyncWorker` (`ResolveSink`) | `HostOperation`（12 种：`PersistKeepState`、`PersistBookmarkState`、`PersistMuteRules`、`ScheduleDownload`、`PauseDownload`、`CancelDownload`、`CompleteDownload`、`FailDownload`、`ClearFinishedDownloads`、`TriggerSync`、`PersistNovelProgress`、`PersistArtistFollow`） | Rust 进程内（`HostEffectHandler`） | **否** |
| `Parked` | `OpaqueShellOperation::AcquireSurfaceHandle` | 挂起为 `ParkedEffectId` 返回 `OpaqueHandleRef(u64)` | 仅轻量句柄 ID，零序列化 |
| `Serialized` | `SerializedVenireEffect::{Render, ShellBridge}` | 预留给 Flutter/CMP/Web 序列化字节桥 | **是** |

### 2.4 `Revisioned<VenireViewModel>` 轻量投影审计

| 字段 | 投影内容 | 是否含大列表风险 |
| --- | --- | --- |
| `account_sync` | `active_account_id`、`accounts: Vec<AccountProfile>`、`sync_status` | 否（账号数极少，无 token/secret） |
| `library_guard` | 当前账号的 `kept_count`、`bookmarked_count`、`muted_tag_count` 与有序键集合 | 否（注：若单账号长期累积数万 `kept_keys`，未来可增设 `is_kept`/`is_bookmarked` O(1) 查询或增量 patch） |
| `downloads` | `summary: DownloadSummary` + `tasks: Vec<DownloadTask>` | **低风险观察点**：当前靠 `ClearFinished` 清理，建议在 NSH 桥接层保持摘要优先、明细按需订阅，或设定活跃窗口上限 |
| `novel_progress` | `last_read_novel_id`、`total_tracked`、`finished_count`、`entries: Vec<NovelProgressEntry>` | 否（仅进度标量，不含小说正文） |
| `artist_workspace` | `active: Option<ActiveArtistSummary>`、`followed_artist_keys`、`recent_artist_keys`（<=20） | 否（不含作品瀑布流） |
| `last_host_error` / `active_opaque_surface_handle` / `last_shell_ack` | 轻量错误字符串 / `u64` 句柄 / 确认状态 | 否 |

> **关键审计发现（实现前须知）**
> 1. **AC #1 命名映射**：`NSH-44` AC 提及 `SetBookmark` / `ToggleKeep`，而 `venire_state_core` 现有枚举为 `LibraryGuardEvent::SetBookmarked { artwork_id, bookmarked }` 与 `LibraryGuardEvent::SetKept { key, kept }`。为保持旧版 Flutter 完全兼容，**不改 Rust 枚举名**，而在 NSH 薄桥接层提供 `setBookmark(artworkId, bookmarked)` 与 `toggleKeep(key)`（从当前 `snapshot.data.library_guard.kept_keys` 读取布尔态后派发 `SetKept`）。
> 2. **`update_serialized` 与 `validator_model` 同步风险**：`src/runtime.rs:344-348` 的 `update_serialized()` 直接调用 `self.router.routes.serialized.update(event_bytes)` 而未同步更新 `coordinator.validator_model`。在 NSH 同进程嵌入式桥接中应**优先直接调用类型化 `dispatch(event)`**，而非绕经 `update_serialized`；若后续启用 `Serialized` 路径，应补上同步校验。
> 3. **双份 `update()` 开销提示**：`dispatch()` 会先在 `validator_model` 执行 `VenireApp.update()` 以保持原子校验，再调用 `self.router.update(event)`。由于全部 domain `apply()` 均纯同步、轻量，当前完全可接受；但严禁把大列表塞入 `VenireModel`。

---

## 三、NSH 同进程嵌入式 Crux 薄订阅桥接草案

### 3.1 总体拓扑（零独立 HTTP 服务、零 FRB 污染）

```mermaid
flowchart LR
  subgraph NSH["NSH 进程内前端 (TSX, @venire/ui + nsh-m3 0.3.3)"]
    UI["业务页面 / 工作台"]
    TS["VenireStateBridge (薄订阅适配器, revision 去重)"]
    LOCAL["纯前端瞬态信号 (Popover / Hover / Scroll / 动画 / 未提交输入)"]
  end

  subgraph HOST["同进程 Rust Host (nsh/hosts/desktop-gpui + bindings/venire_state_nsh)"]
    ADAPTER["VenireNshStateHost (Arc<VenireStateRuntime>)"]
    TOKIO["进程内 Tokio Runtime"]
    HANDLER["HostEffectHandler (SQLite/Freya/Download/Sync)"]
  end

  subgraph CORE["纯 Rust 状态核心 (core/venire_state_core, ADR-0028)"]
    ROUTER["Crux 0.20 EffectRouter"]
    APP["VenireApp + VenireModel (5 业务域)"]
  end

  UI -->|"业务意图: setBookmark / toggleKeep / switchAccount"| TS
  UI <-->|"零 FFI 开销"| LOCAL
  TS -->|"in-process dispatch(VenireEvent)"| ADAPTER
  ADAPTER -->|"dispatch()"| ROUTER
  ROUTER --> APP
  ROUTER -->|"Buffer / AsyncWorker (零跨端)"| TOKIO
  TOKIO --> HANDLER
  HANDLER -->|"HostAck"| ROUTER
  ROUTER -->|"watch::Receiver<Revisioned<VenireViewModel>> (75ms 节流进度)"| ADAPTER
  ADAPTER -->|"仅 revision 严格递增时推送"| TS
  TS -->|"领域切片 signal 增量更新"| UI
```

### 3.2 Rust 侧薄宿主层草案（建议新建 `bindings/venire_state_nsh/`，不改 `core/venire_state_core`）

遵循 `NSH-43` 的 `core/` + `bindings/` 分离模式，`bindings/venire_state_nsh` 仅依赖 `venire_state_core`、`tokio`、`serde`、`serde_json`，**零 FRB**：

```rust
// bindings/venire_state_nsh/src/lib.rs (草案，本轮未落盘)
pub struct VenireNshStateHost {
    runtime: VenireStateRuntime<JsonFfiFormat>,
}

impl VenireNshStateHost {
    pub fn new(handler: Arc<dyn HostEffectHandler>, config: RuntimeConfig) -> Self {
        Self { runtime: VenireStateRuntime::new(handler, config) }
    }

    /// 同步原子校验并派发强类型事件，返回最新 monotonic revision。
    pub fn dispatch(&self, event: VenireEvent) -> Result<u64, StateError> {
        self.runtime.dispatch(event)
    }

    /// 返回当前轻量投影快照（不含作品瀑布流大列表）。
    pub fn snapshot(&self) -> Revisioned<VenireViewModel> {
        self.runtime.view()
    }

    /// 供宿主渲染线程/NSH signal 绑定的轻量 watch 订阅句柄。
    pub fn subscribe(&self) -> tokio::sync::watch::Receiver<Revisioned<VenireViewModel>> {
        self.runtime.subscribe()
    }

    /// 切出前台/窗口恢复时强制刷出被节流的最新进度帧。
    pub fn flush_deferred_render(&self) -> bool {
        self.runtime.flush_deferred_render()
    }
}
```

> 关键约束：`nsh/hosts/desktop-gpui` 启动时直接持有 `Arc<VenireNshStateHost>`，并与后台下载/同步/Freya 存储共用同一 `Tokio` runtime；关闭桌面窗口仅取消前端 `watch` 订阅，后台任务继续运行，重开窗口调用 `snapshot()` 即刻恢复最新 `revision` 状态。

### 3.3 NSH TSX 薄订阅桥接草案（建议后续落盘于 `nsh/packages/venire-ui/src/state/` 或 `nsh/workbench/state/`）

> 注意：按 NSH 0.11 响应式规则，组件 JSX 中直接使用 `slice()`，**禁止**双重包裹 `() => slice()`。

```ts
// 草案：VenireStateBridge（严禁在此层复制任何业务状态机）
export interface Revisioned<T> {
  revision: number;
  data: T;
}

export interface VenireViewModel {
  account_sync: AccountSyncView;
  library_guard: LibraryGuardView;
  downloads: DownloadQueueView;
  novel_progress: NovelProgressView;
  artist_workspace: ArtistWorkspaceView;
  last_host_error: string | null;
  active_opaque_surface_handle: number | null;
  last_shell_ack: { status: "delivered" | "dismissed" } | null;
}

export interface VenireHostTransport {
  snapshot(): Revisioned<VenireViewModel>;
  dispatch(event: VenireEvent): Promise<number>; // returns new revision or throws StateError
  subscribe(onSnapshot: (next: Revisioned<VenireViewModel>) => void): () => void;
}

export function createVenireStateBridge(transport: VenireHostTransport) {
  let latest = transport.snapshot();
  let lastRevision = latest.revision;

  // 只做 O(1) revision 去重与领域切片通知，不在 TSX 计算业务不变量
  const listeners = new Set<(snap: Revisioned<VenireViewModel>) => void>();

  const applySnapshot = (next: Revisioned<VenireViewModel>) => {
    if (next.revision <= lastRevision) return; // AC #1: 严格按 revision 增量去重
    lastRevision = next.revision;
    latest = next;
    for (const fn of listeners) fn(next);
  };

  const unsubscribeHost = transport.subscribe(applySnapshot);

  return {
    getSnapshot: () => latest,
    getRevision: () => lastRevision,
    subscribe: (fn: (snap: Revisioned<VenireViewModel>) => void) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    dispose: () => {
      unsubscribeHost();
      listeners.clear();
    },
    // --- 薄意图转发（命名兼容 AC #1，内部直映现有 VenireEvent）---
    switchAccount: (accountId: string) =>
      transport.dispatch({ domain: "account_sync", payload: { type: "switch_account", account_id: accountId } }),
    setBookmark: (artworkId: string, bookmarked: boolean) =>
      transport.dispatch({ domain: "library_guard", payload: { type: "set_bookmarked", artwork_id: artworkId, bookmarked } }),
    toggleKeep: (key: string) => {
      const currentlyKept = latest.data.library_guard.kept_keys.includes(key);
      return transport.dispatch({ domain: "library_guard", payload: { type: "set_kept", key, kept: !currentlyKept } });
    },
    enqueueDownload: (taskId: string, source: string, title: string, targetPath: string) =>
      transport.dispatch({ domain: "download", payload: { type: "enqueue", task_id: taskId, source, title, target_path: targetPath } }),
    updateNovelProgress: (novelId: string, progress: number, chapterIndex = 0, charOffset = 0, totalChars?: number) =>
      transport.dispatch({ domain: "novel_progress", payload: { type: "update_progress", novel_id: novelId, chapter_index: chapterIndex, char_offset: charOffset, total_chars: totalChars, progress } }),
    setArtistFollow: (sourceId: string, artistId: string, following: boolean) =>
      transport.dispatch({ domain: "artist_workspace", payload: { type: "set_follow", source_id: sourceId, artist_id: artistId, following } }),
  };
}
```

### 3.4 状态职责硬边界（严禁越界）

| 归属 | 状态清单 | 原因 |
| --- | --- | --- |
| **Rust (`venire_state_core`)** | 账号注册/切换/隔离、同步状态、Keep/Bookmark/Mute 集合与来源隔离、下载队列 6 态状态机、小说阅读进度、画师工作区 Tab/Tag 筛选/关注/最近 20 条 | 含严格业务不变量、持久化语义、需跨 NSH / Flutter / CMP / CLI 共享 |
| **NSH 前端壳（TSX 本地信号）** | Popover/Dialog/Sheet 开关、hover/pressed/focus 态、滚动偏移量、弹簧动画进度、未提交表单输入、分页瀑布流作品数组缓存 | 60/120fps 瞬态或大列表视口缓存，严禁跨 FFI 序列化 |

---

## 四、老版 Flutter 完全兼容策略

1. **零破坏 `core/venire_state_core` 契约**：不修改任何既有 `VenireEvent` / `VenireViewModel` / `HostOperation` 字段名与 `#[serde]` tag；新增 NSH 薄宿主放在独立 crate `bindings/venire_state_nsh`。
2. **Strangler Fig 并行共存**：老版 Flutter `PtiloWorkspaceController` / `PtiloBulkDownloadManager` 保持原样可用；待 `NSH-43` 完成 `bindings/*-frb` 拆分后，Flutter 仍可通过 `VenireStateRuntime` 的 `watch` + `StreamSink`（或预留的 `Serialized` 通道）无缝接入同一套状态机。
3. **UI 组件红线**：后续接入下载队列条、同步状态胶囊、画师关注按钮等 UI 时，统一在 `nsh/packages/venire-ui/` 用 **TSX** 封装并复用 **`nsh-m3 0.3.3`** 与 **`nsh-base`** 模板，不平行手搓通用 M3 组件。

---

## 五、分步实施计划与待补跑验证命令

### 实施拆包（建议独立提交）

1. **Step 1（Rust 薄宿主）**：新建 `bindings/venire_state_nsh`（`Cargo.toml` + `src/lib.rs` + `HostEffectHandler` 适配接口 + 单元测试），在 `nsh/hosts/desktop-gpui` 预留 `Arc<VenireNshStateHost>` 挂载点。
2. **Step 2（NSH TSX 薄订阅适配器）**：在独立目录（不碰 `venire-ui/src/index.ts` 与 `App.tsx`）新增 `VenireStateBridge` 类型定义、revision 去重器与 mock transport 单元测试（覆盖 `setBookmark`、`toggleKeep`、`switchAccount`、重复 revision 丢弃、`StateError` 原子透传）。
3. **Step 3（`validator_model` 修复建议）**：如后续启用 `update_serialized()`，在 `core/venire_state_core/src/runtime.rs` 补齐 `validator_model` 校验与同步更新，避免与 `dispatch()` 状态分叉。
4. **Step 4（Coordinator 汇合）**：由 `coordinator` 审阅后合入 `nsh/packages/venire-ui/src/index.ts` 与 `App.tsx`。

### 待补跑验证命令（非受限终端或恢复 Zeron IPC 后）

```bash
export CARGO_TARGET_DIR=/Volumes/BOX/rossi-target

# 1. 零框架污染门禁（ADR-0028）
cargo tree --manifest-path core/venire_state_core/Cargo.toml -e normal | grep -iE 'flutter_rust_bridge|uniffi|jni|gpui|winit|cocoa|objc' && exit 1 || echo "OK: clean"

# 2. 现有纯 Rust 状态机与异步运行时测试（应 14/14 通过）
cargo test --manifest-path core/venire_state_core/Cargo.toml

# 3. 实施 Step 1 后补充 NSH 桥接 crate 测试
cargo test --manifest-path bindings/venire_state_nsh/Cargo.toml

# 4. 旧版 Flutter 兼容回归（抽检既有工作区/下载测试）
flutter test flutter/packages/venire_workspace_bubbles/test/rust_ffi_and_widgets_test.dart
```

## 涉及改动文件

- `nsh/migration/handoffs/20261228-r49_nsh44-crux-nsh-bridge-plan.md`（新建只追加交接文档）

## 需要对方处理的事项 / 阻塞项

- [ ] 在非受限 macOS 终端或恢复 Zeron IPC（`127.0.0.1:27654`）后补跑 `cargo test --manifest-path core/venire_state_core/Cargo.toml` 与 `cargo tree` 门禁。
- [ ] `coordinator` 确认 `bindings/venire_state_nsh/` crate 目录归属及 `VenireStateBridge` 的落盘路径（`nsh/packages/venire-ui/src/state/` 或 `nsh/workbench/state/`），本轮按强约束未编辑 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`flutter/` 与 `vendor/`。
- [ ] 后续实施 PR 完成并拿到 `cargo test` + NSH 桥接测试绿灯后，再勾选 `backlog/tasks/nsh-44` AC #1–#4 并单独提交。
