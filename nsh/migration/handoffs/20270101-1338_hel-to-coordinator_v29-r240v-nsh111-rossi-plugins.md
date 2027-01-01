---
id: 20270101-1338_hel-to-coordinator_v29-r240v-nsh111-rossi-plugins
from: hel-nsh-111
to: coordinator
task: NSH-111
type: handoff
status: implemented-and-unit-verified-visual-baseline-missing
created: 2027-01-01T13:38:00-08:00
marker: V29-R240V-HEL-FEAT-CRUX-111
---

# NSH-111 独立交接：Crux 插件与发现域闭环（消除 `updates.rs` 旁路、前端真消费与 Rust 单测实证）

## 1. 结论与状态
- 当前状态：**NOT `VERIFIED`**（代码闭环与 Rust/TS 双侧单元测试全部实测通过，但 `nsh/migration/screenshots/` 下尚无 Rossi 插件/发现/更新页的同尺寸 Flutter 与 NSH 基线截图，无法产出四联对照图与 MAE/Match(<=12)；按铁律缺视觉证据不得标为 `VERIFIED`）。
- 写操作边界：未修改 `nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/workbench/App.tsx` 等共享热点文件，未覆盖并行工作，仅追加本独立交接文件。

## 2. 本轮关闭的 `r239q` 缺口与文件变更
1. **消除 `venire-breeze-ffi/src/updates.rs` 独立旁路**
   - 文件：`nsh/workbench/ext/venire-breeze-ffi/src/updates.rs`
   - 变更：新增 `row_to_subscription_record` 与 `apply_subscription_record`，将搜索订阅（`sub == true`）的 `check` 与 `acknowledge`/`mark_read` 统一路由到 `venire_state_core::domain::rossi_plugins::{resolve_search_subscription_check, resolve_search_subscription_read}`，保留 `follows`（追更漫画）既有事务语义与首次空基准自动确认行为。
2. **补齐 NSH TSX 桥接封装（零业务规则复制）**
   - 文件：`nsh/workbench/src/rossiCruxBridge.ts`
   - 变更：新增第 5 节（`rossi_plugins` 域与 `compare_version` 查询），导出 `compareRossiPluginVersions`、`hydrateRossiPluginRegistry`、`applyRossiCloudCatalog`、`setRossiPluginEnabledCrux`、`reorderRossiPluginsCrux`、`invalidateRossiPluginBytecodeCrux`、`hydrateRossiSubscriptions`、`markRossiSubscriptionReadCrux`、`requestRossiWebLoginCrux`、`completeRossiWebLoginCrux`、`failRossiWebLoginCrux`、`getRossiPluginsView`。
3. **打通 `RossiPluginsPage.tsx` 与 `RossiUpdatesPage.tsx` 真实消费**
   - 文件：`nsh/workbench/pages/rossi/RossiPluginsPage.tsx`
   - 变更：列表加载/刷新时同步 `hydrateRossiPluginRegistry`；商店浏览后调用 `applyRossiCloudCatalog` 并通过 `compareRossiPluginVersions` 显示「更新 vX.Y.Z」按钮；启用切换、排序与网页登录分别派发 `setRossiPluginEnabledCrux`、`reorderRossiPluginsCrux`、`requestRossiWebLoginCrux`。
   - 文件：`nsh/workbench/pages/rossi/RossiUpdatesPage.tsx`
   - 变更：读取订阅列表时同步 `hydrateRossiSubscriptions`；点击带更新标记的订阅时派发 `markRossiSubscriptionReadCrux`。
4. **补齐前端桥接单测**
   - 文件：`nsh/workbench/src/rossiCruxBridge.test.ts`
   - 变更：新增第 5 条用例，验证 `compare_version` 查询、`rossi_plugins` 8 类事件派发与 `getRossiPluginsView()` 读取，并断言 `RossiPluginsPage.tsx` / `RossiUpdatesPage.tsx` 已接线。

## 3. 实测验证记录与退出码
1. **磁盘与 Zeron 状态**：
   - 命令：`df -h && /Users/glow/.local/zeron-cli/zeron status`
   - 退出码：`0`（`/System/Volumes/Data` 可用 `25Gi`；`Engine: running (pid 69143)`，`IPC: not listening on 127.0.0.1:27654`）。
2. **Rust Crux 核心单测（全部通过）**：
   - 命令：`CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo cargo test --offline --manifest-path core/venire_state_core/Cargo.toml -- rossi_plugins`
   - 退出码：`0`（**11 passed; 0 failed**，含 `rossi_plugins::tests` 8 条 + `rossi_plugins::discover::tests` 3 条，0.01s）。
3. **`venire-breeze-ffi` 编译校验（通过）**：
   - 命令：`CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo cargo check --offline --manifest-path nsh/workbench/ext/venire-breeze-ffi/Cargo.toml --lib`
   - 退出码：`0`（`Finished dev profile [unoptimized] target(s) in 1m 52s`，`updates.rs` 无错误无新增警告）。
4. **NSH TSX 桥接单测（通过）**：
   - 命令：`PATH="/opt/homebrew/bin:/Users/glow/.local/bin:/Users/glow/.bun/bin:$PATH" bun test --cwd /Users/glow/Base/Code/Freya/Venire/nsh/workbench src/rossiCruxBridge.test.ts`
   - 退出码：`0`（**6 pass / 0 fail / 33 expect()**，1.11s）。

## 4. 尚未完成的核验与后续项
1. **视觉四联对照图（缺失）**：`nsh/migration/screenshots/` 下当前无 Rossi 插件/发现/更新页的同尺寸 Flutter 与 NSH 基线原图，因此本轮未生成四联对照图，无 MAE / Match(<=12) 数值。
2. **4 个 Effect 真实宿主执行器**：`OpenPluginWebLogin`、`PersistRossiPluginState`、`InvalidateRossiPluginBytecode`、`PersistRossiPluginCookies` 当前仍在 `venire-state-nshm/src/lib.rs` 中直接返回内存 `HostAck::Ok`，待后续统一宿主路由接入 SQLite / QJS / 平台 WebView。
