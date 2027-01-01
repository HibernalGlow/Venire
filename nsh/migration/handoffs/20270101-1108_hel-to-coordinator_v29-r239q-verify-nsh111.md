---
id: 20270101-1108_hel-to-coordinator_v29-r239q-verify-nsh111
from: hel-verify-nsh-111
to: coordinator
task: NSH-111
type: verify-audit
status: not-verified-gaps-found
created: 2027-01-01T11:08:00-08:00
marker: V29-R239Q-HEL-VERIFY-NSH-111
---

# NSH-111 只读复核（防返工）：Crux 插件与发现域

## 1. 结论
- 复核结论：**NOT `VERIFIED`**（虽然任务卡 `backlog/tasks/nsh-111 - Crux-插件与发现域-云端更新-字节码缓存-动态筛选Schema与追更订阅巡检.md` 当前标为 `status: Done` 且 AC #1..#3 已勾选，但实测存在真实消费缺口、`updates.rs` 旁路未消除、Rust 沙盒测试阻塞与视觉基线缺失）。
- 写操作边界：**未修改任何源码、任务卡或共享热点文件**；仅追加本独立交接文件。

## 2. 任务卡核对
- 卡名：`backlog/tasks/nsh-111 - Crux-插件与发现域-云端更新-字节码缓存-动态筛选Schema与追更订阅巡检.md`
- 字段：`status: Done`、`milestone: m-2`、`priority: medium`、`ordinal: 111000`、`dependencies: [NSH-108, NSH-109]`
- 既有交接：`nsh/migration/handoffs/20270101-1042_hel-to-coordinator_v29-r239c-nsh111-rossi-plugins.md`（`status: blocked-on-rustup-sandbox`）

## 3. 已真实落地的切片（非占位）
1. `core/venire_state_core/src/domain/rossi_plugins.rs`（工作区状态 `M`）：
   - 纯同步实现了 `compare_version`、`SearchSubscriptionRecord`、`resolve_search_subscription_check`、`resolve_search_subscription_read`、`PluginRegistryEntry`、`CloudPluginCatalogItem`、`DynamicFilterField`、`WebLoginStatus`、`RossiPluginsEvent`、`RossiPluginsState`（含 `validate` 空标识拦截、`apply` no-op 去重以保持 `revision` 单调、`view` 聚合 `updatable_count` 与 `unread_subscription_count`）。
   - 文件内含 8 条单元测试/Crux 集成测试（但受沙盒限制本轮未编译执行）。
2. `core/venire_state_core/src/domain/rossi_plugins/discover.rs`：
   - 纯同步 `shortcuts(raw: &str) -> Vec<Value>`（含 3 条单测），且已被 `nsh/workbench/ext/venire-breeze-ffi/src/lib.rs:172` 真实调用。
3. `core/venire_state_core/src/app.rs`：
   - 已接入 `VenireEvent::RossiPlugins`、`model.rossi_plugins`、`VenireViewModel.rossi_plugins`，并路由 `ShellBridgeOperation::OpenPluginWebLogin`、`HostOperation::PersistRossiPluginState`、`HostOperation::InvalidateRossiPluginBytecode`、`HostOperation::PersistRossiPluginCookies`。
4. `nsh/workbench/ext/venire-state-nshm/src/rossi.rs` & `lib.rs`：
   - 已暴露 `RossiQuery::CompareVersion` 调用 `compare_version`，并有 `rossi_domains_and_query_facade_round_trip`（`lib.rs:989`）覆盖。

## 4. 缺失的真实落地证据与回退/旁路路径
1. **NSH 前端零真实消费 `rossi_plugins` 域**：
   - `nsh/workbench/src/rossiCruxBridge.ts:63` 与 `venireStateBridge.ts:216` 仅在联合类型中列出 `"rossi_plugins"`；全仓库 `nsh/workbench/{src,pages}/` **无任何** `rossi_plugins` 事件派发或 `compare_version` 查询封装与调用点。
   - `nsh/workbench/pages/rossi/RossiPluginsPage.tsx`（工作区 `M`）仍直接调用 `rossiBackend.ts`（`pluginCatalog`、`listInstalledBreezePlugins`、`installBreezePlugin`、`reorderBreezePlugins`、`setBreezePluginEnabled`、`deleteBreezePlugin`）。
   - `nsh/workbench/pages/rossi/RossiUpdatesPage.tsx`（工作区 `M`）仍直接调用 `checkBreezeUpdates()` 与 `queryBookshelf("follows.list" | "subscriptions.list")`。
2. **`venire-breeze-ffi/src/updates.rs` 独立旁路未消除**：
   - `updates.rs` 仍在 SQLite 事务内自行计算 `hasUpdate` 与 `acknowledge()`，未调用 `rossi_plugins::resolve_search_subscription_check` / `resolve_search_subscription_read`。
3. **4 个 Effect 缺少真实宿主执行器**：
   - `OpenPluginWebLogin`、`PersistRossiPluginState`、`InvalidateRossiPluginBytecode`、`PersistRossiPluginCookies` 仅在 `app.rs` 发出并在 `venire-state-nshm/src/lib.rs` 内存 `Buffer` 中直接 `HostAck::Ok`；`core/` 与 `nsh/` 中未见真实持久化、字节码失效或 WebView 登录桥接实现。
4. **单元测试证据缺失 / 覆盖不足**：
   - `cargo test --offline --manifest-path core/venire_state_core/Cargo.toml -- rossi_plugins --nocapture` 在当前沙盒失败（exit `1`）：`error: could not create home directory: '/Users/glow/.rustup': File exists (os error 17)`，因此工作区已修改的 `rossi_plugins.rs` 尚未真实编译或跑通。
   - `bun test`（`src/rossiCruxBridge.test.ts`）虽通过 `5 pass / 0 fail`，但 5 条用例仅覆盖 `project_cards`、`resolve_context_menu`、`rossi_reader_session`、`rossi_download`，**未覆盖 `rossi_plugins` 或 `compare_version`**。
5. **视觉四联图证据缺失**：
   - `nsh/migration/screenshots/` 下无 Rossi 插件/发现/更新页同尺寸 Flutter 与 NSH 原图，无法产出四联图及 MAE/Match(<=12)。
6. **规范附加观察**：
   - `nsh/workbench/App.tsx` 当前为 `697` 行（低于硬上限 `1000`，高于目标 `<= 600`），本轮未改动。

## 5. 验证命令与退出码
1. `/Users/glow/.local/zeron-cli/zeron status`
   - exit `0`（`Engine: running (pid 69143)`，`IPC: not listening on 127.0.0.1:27654`，`Mode: synced`）。
2. `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo cargo test --offline --manifest-path core/venire_state_core/Cargo.toml -- rossi_plugins --nocapture`
   - exit `1`（`error: could not create home directory: '/Users/glow/.rustup': File exists (os error 17)`）。
3. `PATH="/opt/homebrew/bin:/Users/glow/.local/bin:/Users/glow/.bun/bin:$PATH" bun test --cwd /Users/glow/Base/Code/Freya/Venire/nsh/workbench src/rossiCruxBridge.test.ts`
   - exit `0`（`5 pass / 0 fail / 24 expect()`，`21.58s`）。
4. `git status --short core/venire_state_core/src/domain/rossi_plugins.rs nsh/workbench/pages/rossi/RossiPluginsPage.tsx nsh/workbench/pages/rossi/RossiUpdatesPage.tsx nsh/workbench/src/rossiCruxBridge.ts nsh/workbench/ext/venire-state-nshm/src/rossi.rs`
   - exit `0`（以上 3 个文件本轮前已处于 `M` 状态，本轮未编辑）。

## 6. 给调度者 / 后续轮次的补齐建议
1. 非沙盒终端补跑：
   ```bash
   CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
     cargo test --offline --manifest-path core/venire_state_core/Cargo.toml -- rossi_plugins
   ```
2. 在 `rossiCruxBridge.ts` 补齐 `rossi_plugins` 与 `compare_version` 封装并让 `RossiPluginsPage.tsx` / `RossiUpdatesPage.tsx` 真正消费 Crux，消除 `updates.rs` 旁路并接通 4 个 Effect 的真实宿主执行器。
3. 补齐 Rossi 插件/发现/更新页同尺寸 Flutter 与 NSH 原图后，用 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py` 产出四联图并记录 MAE / Match(<=12)，达标前勿标 `VERIFIED`。
