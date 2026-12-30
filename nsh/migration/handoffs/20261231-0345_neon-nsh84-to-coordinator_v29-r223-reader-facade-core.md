# [V29-R223-NEON-NSH84] NSH-84 框架无关 Reader Core 状态与稳定 nshm Facade 交接

- **From**: `neon-nsh84` (`V29-R223-NEON-NSH84`)
- **To**: `coordinator`
- **Date**: `2026-12-31 03:45 +08:00`
- **Task Card**: `backlog/tasks/nsh-84 - nsh-gpu-阅读视口渲染器与-nshm-Reader-Facade.md`（`id: NSH-84`, `ordinal: 84000`, `milestone: m-2`, `priority: high`, `dependencies: NSH-82, NSH-83`, `status: In Progress`）
- **Status**: **PARTIAL**（核心状态机、稳定 `nshm` Facade、`cargo check`/`cargo test`、`nsh test` 均已实测闭环；缺真实双端呈现/数据集 A 截图四联图与 NSH-82 全链路对比，**不标 `VERIFIED`**）

## 1. 任务卡与既有交接核对

已核对以下上游/历史文档：
- `backlog/tasks/nsh-84 - nsh-gpu-阅读视口渲染器与-nshm-Reader-Facade.md`
- `nsh/migration/handoffs/nsh-84-reader-api.md`
- `nsh/migration/handoffs/nsh-84-controls.md`
- `nsh/migration/handoffs/nsh-84-controls-evidence.md`
- `nsh/migration/handoffs/20261230-r126_hel-nsh84-ext-audit.md`（指出 G1 缺口：除 `open() -> u32` 外其余 13 个方法均为 `-> ()`，无状态回读、`open()` 失败原因或 `memory_pressure()`/`close()` 回执）
- `nsh/migration/handoffs/20261230-r135_hel-nsh84-trace.md`（确认 `VENIRE_OPTRACE` 通过 `OnceLock` 只读一次并缓存，关闭态零格式化、无锁原子读）
- `nsh/migration/handoffs/20261230-r142_hel-nsh84-doc-plan.md`

## 2. 本轮落地内容（仅操作 `nsh/workbench/ext/venire-reader/`）

未引入任何平行 TS 状态机，未触碰 `nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`App.tsx` 或 `vendor/`：

1. **新增框架无关核心状态机**：`nsh/workbench/ext/venire-reader/src/reader_core.rs`
   - 零 `nsh-core` / `nsh-gpu` 依赖（纯 Rust + `serde`），可直接复用于任意宿主。
   - 定义轻量 `ReaderViewModel`（`session`, `loadState`, `page`, `sourcePage`, `pageCount`, `order`, `mode`, `direction`, `fit`, `sort`, `zoom`, `rotation`, `slideshowIntervalMs`, `slideshowPaused`, `memoryPressureCount`, `lastError`）与 `RevisionedReaderViewModel { revision, data }`，严禁携带像素/归档字节或 UI 瞬态字段。
   - 实现单调递增且幂等防抖的 `ReaderCore`（仅真实状态变化时递增 `revision`；过时 `session` 的视口更新会被拦截）。
   - 定义稳定 Facade 契约类型：`ReaderEvent`、`ReaderFacadeCommand`、`ReaderDispatchResult`、`ReaderSubscribeResult`、`ReaderExecuteResult`。
2. **落地稳定 `nshm` Reader Facade**：`nsh/workbench/ext/venire-reader/src/lib.rs`
   - 在 `#[module] impl Reader` 上新增 4 个稳定 Facade 接口（向后兼容保留既有 14 个命令方法）：
     - `Reader.dispatch(eventJson: string): string` — 校验并派发结构化 `ReaderEvent`，更新 `ReaderCore` 并转发命令至活动 `Session`，返回 `{ ok, changed, revision, session, error? }`。
     - `Reader.subscribe(sinceRevision: number): string` — 增量 revision 订阅（`u32` 无损拓宽至 `u64` 比较），仅变化时返回 `view_model`。
     - `Reader.execute(commandJson: string): string` — 执行 `ping` / `open` / `memory_pressure` / `close` / `reset_for_test` 并返回明确回执（补齐 `r126` 提出的 G1 诊断与回执缺口）。
     - `Reader.getViewModel(): string` — 返回当前轻量 `RevisionedReaderViewModel` 快照。
   - 所有既有 `Reader.*` 命令同步更新同一个 `CORE` 单一真相源，且严格遵守单锁顺序（`SESSION` 与 `CORE` 永不嵌套持锁）。
3. **GPU 视口状态回写同步**：`nsh/workbench/ext/venire-reader/src/viewport.rs`
   - 在 `status`（`loadState`）、`replies`（`orderChanged` / `error`）、`publish`（`settingsChanged`）与 `update`（`pageChanged`）发射 GPU 事件时同步回写 `ReaderCore`，保证 `get_view_model()` 与 GPU 视口渲染器一致。
4. **契约与离屏集成单测**：`nsh/workbench/ext/venire-reader/src/tests.rs`
   - `generated_facade_contract` 增补断言自动生成声明包含 `dispatch`、`subscribe`、`execute`、`getViewModel`。
   - 新增 `reader_facade_dispatch_subscribe_execute_and_get_view_model` 集成测试，覆盖 `reset_for_test`/`ping`、非法 `open` 诊断回读、合法 `open` + `subscribe` 增量防抖、离屏 `Viewport` 渲染至 `ready` 后 `get_view_model()` 核对、非法枚举拒绝、幂等去重以及 `memory_pressure`/`close` 回执。

## 3. `glow-air` 实测命令、退出码与证据（均经 `zeron-cli` 执行）

| # | 命令 | 退出码 | 结果摘要 |
| --- | --- | --- | --- |
| 1 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 695)`, `IPC: listening on 127.0.0.1:27654`, device `glow-air` |
| 2 | `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo check --offline --manifest-path nsh/workbench/ext/venire-reader/Cargo.toml` | `0` | `Finished dev profile [unoptimized] target(s)`，零错误零告警 |
| 3 | `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --lib --offline --manifest-path nsh/workbench/ext/venire-reader/Cargo.toml -- --skip bindings::tests` | `0` | **`22 passed; 0 failed; 2 ignored; 6 filtered out`**（含 `reader_core::tests::*` 2/2、`tests::generated_facade_contract`、`tests::reader_facade_dispatch_subscribe_execute_and_get_view_model`、离屏 GPU CBZ/分块/排序/幻灯片全部通过） |
| 4 | `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --lib --offline --manifest-path nsh/workbench/ext/venire-reader/Cargo.toml`（全量未过滤） | `101` | `27 passed; 1 failed; 2 ignored`；唯一失败为本任务未触碰的既有 NSH-94 用例 `bindings::tests::nine_grid_maps_all_nine_cells_accurately`（`src/bindings.rs:224: expected null for (-0.05, 0.5), got {"area":"middle-left"}`） |
| 5 | `cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench && /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh70AReaderOriginalContract.test.ts` | `0` | `Built 9 Rust crates` + `4 tests: 4 passed, 0 failed` |
| 6 | `cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench && /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh86ReaderStorage.test.ts` | `0` | `Built 9 Rust crates` + `1 test: 1 passed, 0 failed` |

> 说明：因 `nsh/workbench/ext/venire-reader/Cargo.toml` 此前已加入本地依赖 `wulfperl`/`venire-breeze-native` 而 `Cargo.lock` 尚未同步，`--locked` 会提示更新 lockfile；改用 `--offline`（未联网）在统一 `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target` 下编译与测试均通过。

## 4. 阻塞与未闭环项（供调度者与后续轮次接力）

1. **视觉四联图（`compare_parity.py`）未生成**：NSH-84 为底层 Rust `nsh-gpu` 视口渲染器与 `nshm` Facade（无独立 UI 页面组件），且本次未执行带窗口实机抓取，数据集 A 200%/400%/1:1 真实截图与双端（macOS + Android）呈现验收仍待实机/NSH-85 联调补齐。
2. **既有 NSH-94 单测失败**：`src/bindings.rs:224` 的 `bindings::tests::nine_grid_maps_all_nine_cells_accurately` 属于 NSH-94 认领范围，本次按安全边界未修改 `src/bindings.rs`。
3. **其余 AC 缺口**：G1 双端实机呈现、G2 Instruments/零 JS 热路径实测证据、G3 数据集 A 60 MP 实机分块无卡顿截图、NSH-82 全链路回归对比，均保持未勾选，待后续轮次闭环。

## 5. 唯一标记与文件路径

- **唯一标记**：`[V29-R223-NEON-NSH84]`
- **源码变更**：
  - `nsh/workbench/ext/venire-reader/src/reader_core.rs`（新增）
  - `nsh/workbench/ext/venire-reader/src/lib.rs`（修改）
  - `nsh/workbench/ext/venire-reader/src/viewport.rs`（修改）
  - `nsh/workbench/ext/venire-reader/src/tests.rs`（修改）
- **新增交接文件**：
  - `nsh/migration/handoffs/20261231-0345_neon-nsh84-to-coordinator_v29-r223-reader-facade-core.md`
