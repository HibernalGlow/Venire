# Handoff: [V29-R243U-HEL-VERIFY-NSH124] NSH-124 只读静态盘点

- **Task**: `NSH-124`（`Crux 子应用组合、按域版本订阅与 Rust 状态契约自动生成`，`ordinal: 123000`，`dependencies: []`，当前卡状态：`Done`）
- **Marker**: `V29-R243U-HEL-VERIFY-NSH124`
- **From**: `hel-r243u`（Gemini）
- **To**: `coordinator`
- **Date**: `2027-01-02`（PST）
- **Mode**: **纯只读静态盘点**（未改任何源码、未触碰共享热点文件、未执行 Cargo/nsh 构建与截图采样）
- **Host / Runner**: `glow-air`；`/Users/glow/.local/zeron-cli/zeron status` 显示 `Engine: running (pid 69143)`，但 `IPC: not listening on 127.0.0.1:27654`
- **Git Commit**: 未执行

## 磁盘与执行边界核验

- `df -h /Users/glow/Base/Code/Freya/Venire` 实测：
  - `/dev/disk3s5`: `Size 460Gi`, `Used 427Gi`, `Avail 4.0Gi`, `Capacity 100%`, `Mounted on /System/Volumes/Data`
- 当前可用空间仅 **`4.0Gi`（100%）**，低于提示中的 `5.8Gi（99%）`。严格遵守任务要求，**未执行任何 `cargo check`/`cargo test`/`nsh test`/截图采样/四联图生成**。
- 未触碰用户原生 Telegram 对话及其远程浏览器/Quill 会话。

## 关键文件行数与历史记录漂移

| 文件 | 实测行数 | 既有交接/卡片记录 | 差异说明 |
| --- | ---: | --- | --- |
| `core/venire_state_core/src/app.rs` | `213` | `208`（`20270101-1358` 交接与卡片笔记） | 并行提交新增第 20 个子应用 `RossiReaderEngine` |
| `core/venire_state_core/src/app/composition.rs` | `206` | — | 声明式 `compose!`、`DomainVersions`、`ViewDelta`、`delta_since` 均已就位 |
| `nsh/workbench/ext/venire-state-nshm/src/lib.rs` | `64` | `476`（`20270101-1358` 交接） | 已拆分为 `facade.rs`、`state.rs`、`contracts.rs`、`wire.rs`、`host.rs` 等模块 |
| `nsh/workbench/ext/venire-state-nshm/src/contracts.rs` | `80` | `80` | 无漂移 |
| `nsh/workbench/src/stateContracts/initial.ts` | `396` | — | 时间戳 `Jan 2 05:37:33 2027`（早于 `app.rs`） |
| `nsh/workbench/src/stateContracts/inputs.d.ts` | `613` | — | 时间戳 `Jan 2 05:37:33 2027`（早于 `app.rs`） |
| `nsh/workbench/src/stateContracts/outputs.d.ts` | `581` | — | 时间戳 `Jan 2 05:37:33 2027`（早于 `app.rs`） |

## 逐项盘点：现状、边界与实测缺口

### 1. Crux 子应用组合（`core/venire_state_core/src/app.rs` & `app/composition.rs`）
- **现状**：`compose!` 宏（`app.rs:42-64`）声明式生成 `VenireEvent`、`VenireModel`、`DomainVersions`、`VenireViewModel`、`ViewDelta`、`validate_event`、`App for VenireApp`；根层保留 `HostAck`、`RequestOpaqueSurface`、`OpaqueSurfaceResolved`、`NotifyShellToast`、`ShellBridgeAck` 与 `AccountContext` 跨域协调（`AccountSync` 移除/切换账号时同步刷新 `library_guard` 版本）。
- **已注册子应用（实测 20 个，卡片笔记仍写 19 个）**：`Bubbles`、`AccountSync`、`LibraryGuard`、`Download`、`NovelProgress`、`ReaderProgress`、`ArtistWorkspace`、`ImageDetail`、`WidgetBoard`、`Reactions`、`FeedDensity`、`RpcCache`、`RossiPolicy`、`RossiShelf`、`RossiPages`、`RossiPlugins`、`RossiDownload`、`RossiReaderSession`、`RossiReaderEngine`（`app.rs:62`，提交 `891a9f7e`）、`RossiSyncConfig`。
- **域模块与 `compose!` 差异**：`core/venire_state_core/src/domain/mod.rs` 共导出 **61 个 `pub mod`**，其中 **41 个未进入 `compose!`**（含近期新增的 `search_workspace`、`platform_services`、`ugoira_player`、`ai_compare`、`shape_config`、`system_material`、`detail_gesture`、`titlebar_gesture`、`scroll_chrome` 等）。部分通过 `StateFacade` 独立 RPC 方法直接暴露（`nsh/workbench/ext/venire-state-nshm/src/facade.rs`），不参与 `VenireViewModel`/`ViewDelta` 按域版本订阅。

### 2. 按域版本订阅与 `nshm` 桥接（`venire-state-nshm`）
- **现状**：`state.rs` 使用 `GENERATION: AtomicU64` + `RUNTIME: LazyLock<RwLock<VenireStateRuntime>>` 维护 `"{generation}:{revision}"` 字符串游标；`subscribe_delta` 在空游标、无效游标或代次变化时回退完整 `Snapshot`，版本相同返回 `Unchanged`，否则返回 `guard.delta_since(prev)` 的 `Delta`。同时保留 `get_domain(key)` 与旧 `subscribe(u32)` / `get_view_model()` 兼容。
- **契约生成入口**：`nsh/workbench/ext/venire-state-nshm/examples/state_contracts.rs` 与 `tools/state-contracts/generate.cjs` 通过 `--features schema` 导出 `Inputs`/`Outputs` JSON Schema，经 `ajv` 校验真实 Rust 样本并生成只读 TS 契约。

### 3. 【实测缺口 P0】Rust → TS 状态契约已发生漂移（`rossi_reader_engine` 缺失）
- **源码证据**：
  - `core/venire_state_core/src/app/rossi_reader_engine.rs` mtime：`Jan 2 09:28:54 2027`
  - `core/venire_state_core/src/app.rs` mtime：`Jan 2 12:17:38 2027`（第 62 行已注册 `RossiReaderEngine`）
  - `nsh/workbench/src/stateContracts/{initial.ts,inputs.d.ts,outputs.d.ts}` mtime：`Jan 2 05:37:33 2027`
  - `rg -n 'rossi_reader_engine' nsh/workbench/src/stateContracts/` **0 匹配**；`rossi_sync_config` 存在匹配。
- **影响**：一旦磁盘恢复并运行 `npm --prefix tools/state-contracts run check`，预期将报 `inputs.d.ts` / `outputs.d.ts` / `initial.ts` 陈旧（stale）。

### 4. 【实测缺口 P1】TS 领域适配器与消费侧覆盖不全
- `nsh/workbench/src/venireStateClient.ts`：完整实现 `subscribeDelta` 游标追赶、按域 `signal` 精细化通知、显式 `null` 清空校验与旧 `subscribe`/`getViewModel` 回退。
- `nsh/workbench/src/venireStateDomainAdapters.ts`：仅封装 **5/20** 个已注册领域（`accountSync`、`libraryGuard`、`downloads`、`novelProgress`、`artistWorkspace`）。
- 独立桥接 `rpcCacheCruxBridge.ts:178`、`feedDensityCruxBridge.ts:327`、`ptilo/readerLaunch.ts:310`、`rossiSyncState.ts:84`、`rossiCruxBridge.ts:112` 已优先使用 `facade.getDomain?.(...) ?? facade.getViewModel()`。
- **待收敛消费点**：`nsh/packages/reader-kit/src/rossi/RossiNativeReader.tsx:233` 与 `:334` 仍直接调用 `Reader.getViewModel()`，未走 `getDomain` / `subscribeDelta`。

### 5. 文档与 ADR-0028 同步情况
- `docs/adr/0028-crux-framework-agnostic-rust-state-core.md` 第 6 节（NSH-124，2027-01-02）已准确记录 `compose!`、`RuntimeApp`、`subscribeDelta(cursor)`、`getDomain(key)` 及 `tools/state-contracts` 校验机制，但未列明当前 20 个子应用清单及与 61 个 `domain/*.rs` 的边界。

## 可派发任务清单（待磁盘释放至安全阈值后执行）

1. **P0（磁盘恢复后立即执行）**：运行 `npm --prefix tools/state-contracts run generate && npm --prefix tools/state-contracts run check`，补齐 `rossi_reader_engine` 在 `nsh/workbench/src/stateContracts/{initial.ts,inputs.d.ts,outputs.d.ts}` 的只读契约并复核 `test.cjs` 样本校验。
2. **P1**：更新 `backlog/tasks/nsh-124` 笔记（20 子应用、`app.rs` 213 行、`lib.rs` 64 行）与 `docs/adr/0028`，消除与实际源码行数/数量的不一致。
3. **P1**：在 `nsh/packages/reader-kit/src/rossi/RossiNativeReader.tsx`（第 233、334 行）迁移 `getViewModel()` 至 `getDomain` / `subscribeDelta`。
4. **P2**：按需评估是否将 `StateFacade` 独立 RPC 的业务域（如 `search_workspace`、`platform_services`、`ugoira_player`、`ai_compare`、`shape_config`）分批纳入 `compose!` 或在 ADR-0028 显式声明「无状态查询/会话句柄直连例外清单」。
5. **P2**：按业务需要补齐 `venireStateDomainAdapters.ts` 对剩余 15 个已注册领域的轻量类型适配器（保持零本地平行状态）。

## 未验证项与阻塞说明

- 本轮受 **磁盘可用仅 `4.0Gi`（100%）** 硬约束与只读盘点定位限制，**未执行** Cargo 编译/测试、`npm --prefix tools/state-contracts run check`、`nsh test --target macos`、真实 Flutter/NSH 截图采样与 `compare_parity.py` 四联图（无实测 MAE/Match 值）。
- 本卡为纯无界面状态架构/契约基建，**不标记为 UI `VERIFIED`**。
- 外部状态备注：`/Users/glow/.local/zeron-cli/zeron status` 报告 `IPC: not listening on 127.0.0.1:27654`（引擎 pid 69143 在运行但 IPC 未监听）。
