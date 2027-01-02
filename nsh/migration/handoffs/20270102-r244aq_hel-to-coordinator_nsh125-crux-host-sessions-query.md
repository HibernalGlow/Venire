# Handoff: [V29-R244AQ-HEL-IMP-NSH125] Crux 宿主副作用真实回执、会话隔离与 Rossi 查询契约

- **Task**: `NSH-125`（`Crux 宿主副作用真实回执、会话隔离与 Rossi 查询契约`，`ordinal: 124000`，`dependencies: []`）
- **Marker**: `V29-R244AQ-HEL-IMP-NSH125`
- **From**: `hel-r244aq`（Gemini）
- **To**: `coordinator`
- **Date**: `2027-01-02`（PST）
- **Host / Runner**: `glow-air`；`/Users/glow/.local/zeron-cli/zeron status` 显示 `Engine: running (pid 82803)`、`IPC: not listening on 127.0.0.1:27654`
- **Git Commit**: 未执行

## 磁盘与约束核验

- `df -h /Users/glow/Base/Code/Freya/Venire`：`/dev/disk3s5`，`Size 460Gi`，`Used 412Gi`，`Avail 19Gi`，`Capacity 96%`。
- 遵守 `AGENTS.md`：未启动 GUI / `--headless` 宿主、未触碰 `nsh/theme.json` / `nsh/packages/venire-ui/src/index.ts` / `nsh/migration/ledger/` 等共享热点文件、未触碰用户原生 Telegram / 远程浏览器 / Quill 会话。
- 本任务为纯无界面 Rust Crux 宿主、会话注册表与 TS 查询契约闭环，无 UI 界面变更，无 Flutter/NSH 截图与 `compare_parity.py` 四联图。

## 实际代码改动

1. **`nsh/workbench/ext/venire-state-nshm/src/sessions.rs`**
   - 在 `SessionRegistry<T>` 新增 `insert(&self, session: T) -> u64`、`dispose_checked(&self, id: u64) -> bool`、`with_session<R>(&self, id: u64, update: impl FnOnce(&mut T) -> R) -> Option<R>`，保留现有 `create`、`dispose`、`dispatch` 签名不变。
   - 所有句柄均通过 `AtomicU64::try_update` 单调分配，释放后不再复用，晚到事件被忽略；`dispatch` 在释放锁之后才执行 `serde_json::to_string`。
2. **`nsh/workbench/ext/venire-state-nshm/src/quick_review.rs`**
   - 移除残留的独立 `static NEXT_SESSION_ID` 与 `static SESSIONS: LazyLock<Mutex<BTreeMap<u64, QuickReviewState>>>`，改为复用共用 `SessionRegistry<QuickReviewState>`（使用 `insert`、`dispose_checked`、`with_session`）。
   - 配合已使用 `SessionRegistry<T>` 的 `detail_gesture.rs`、`titlebar_gesture.rs`、`scroll_chrome.rs`、`mobile_adapt.rs`，消除最后一处平行会话注册表。
3. **`nsh/workbench/src/rossiQueryClient.test.ts`**（新增）
   - 回归测试 `queryRossi` 对 `{ ok: true, op, data }` 信封解包、对 `ok: false` / 错 `op` / 缺 `data` / 非法 JSON / 空 facade 的拒绝逻辑、对旧版裸响应的兼容及旧版 `{ error }` 的拒绝。
   - 回归测试 `createStateClient` 的 `subscribeDelta`（`snapshot` → `delta` → `unchanged` → `null` 清空）以及旧宿主 `subscribe(sinceRevision)` 回退路径。
4. **`backlog/tasks/nsh-125 - Crux-宿主副作用真实回执、会话隔离与-Rossi-查询契约.md`**
   - 更新验收清单与实现/验证记录，明确标出沙箱阻塞的 Rust 校验命令（不伪标 `VERIFIED`）。

## 逐项架构核对

- **单一执行路径与真实回执（`host.rs`）**：`RunRossiCloudSync`、`RunRossiBackupExport`、`RunRossiBackupRestore` 均经有界工作线程（`sync_channel(1)`）和 `HostExecutor` 单次执行并回填 `HostAck::Ok` / `HostAck::Failed` 与终态事件；外部伪造 `HostAck` / `FinishCloudSync` / `FinishBackup` 及并发忙提交均被拒绝；非 Rossi 宿主操作使用 `HostAck::Delegated` 交回适配器且不覆盖既有 `last_host_error`。
- **锁收窄与序列化外移（`state.rs` / `sessions.rs`）**：`subscribe_delta`、`get_domain`、`subscribe`、`get_view_model`、`dispatch`、`image_detail`、`execute` 均在锁内完成迁移或取投影，释放锁后再执行 JSON 编码。
- **Rossi 查询契约（`rossi.rs` / `tools/state-contracts/` / `rossiQueryClient.ts`）**：`nsh/workbench/src/stateContracts/` 已包含 `initial.ts`、`inputs.d.ts`、`outputs.d.ts`、`rossiQueries.d.ts`、`rossiResults.d.ts`（均生成自 Rust 契约，时间戳 `Jan 2 17:59`），兼容旧版裸响应逻辑集中于 `rossiQueryClient.ts`。
- **纯 Rust Core 零污染**：本次未向 `core/venire_state_core` 引入任何框架或序列化桥接依赖，未在 TSX 新增平行业务状态。

## 验证命令与实测结果

| 命令 | 退出码 | 实测结果 |
| --- | ---: | --- |
| `df -h /Users/glow/Base/Code/Freya/Venire` | `0` | `Avail 19Gi`（`96%`） |
| `bun test nsh/workbench/src/rossiQueryClient.test.ts nsh/workbench/src/rossiCruxBridge.test.ts nsh/workbench/src/wulfperlSessionKeepAlive.test.ts` | `0` | `19 pass, 0 fail, 178 expect()` |
| `npx --prefix tools/state-contracts tsc -p tools/state-contracts/tsconfig.json --noEmit` | `0` | `TSC OK`（含正反例与 `rossiQuery` 只读类型校验） |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 82803)`，`IPC: not listening on 127.0.0.1:27654` |
| `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path nsh/workbench/ext/venire-state-nshm/Cargo.toml --lib --tests` | `1`（沙箱阻塞） | `error: could not create home directory: '/Users/glow/.rustup': File exists (os error 17)`（沙箱禁止访问 `/Users/glow/.rustup` 与 `/Users/glow/.cargo`） |
| `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target npm --prefix tools/state-contracts run check` | `1`（沙箱阻塞） | `node generate.cjs --check` 内部调用 `cargo run --features schema --example state_contracts` 时同样受 `/Users/glow/.rustup` 沙箱权限阻塞 |
| Paseo CLI fallback (`/Users/glow/.local/paseo-cli/node_modules/.bin/paseo`) | `0`（stderr 拒绝） | `Operation not permitted`（沙箱禁止执行 `/Users/glow/.local/paseo-cli`） |

## 剩余补跑命令（无沙箱终端执行即可闭环）

```bash
cd /Users/glow/Base/Code/Freya/Venire
CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
  cargo test --manifest-path nsh/workbench/ext/venire-state-nshm/Cargo.toml --lib --tests
CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
  npm --prefix tools/state-contracts run check
```

## 状态说明

- 未标 `VERIFIED`：因本机 `client:run_command` 沙箱同时阻止访问 `/Users/glow/.rustup`、`/Users/glow/.cargo`、`/Users/glow/.local/paseo-cli`，且 `zeron` IPC 未监听 `127.0.0.1:27654`，上述两条 Cargo 校验命令需在无沙箱终端补跑通过后再将 `NSH-125` 标记为 `Done` / `VERIFIED`。
- 本卡为纯无界面状态/宿主/契约改动，不涉及 UI 截图采样。
