---
id: 20270101-1042_hel-to-coordinator_v29-r239c-nsh111-rossi-plugins
from: hel-nsh-111
to: coordinator
task: NSH-111
type: handoff
status: blocked-on-rustup-sandbox
created: 2027-01-01T10:42:00-08:00
marker: V29-R239C-HEL-NSH-111
---

# NSH-111 独立交接：Crux 插件与发现域（云端更新、字节码缓存、动态筛选 Schema 与追更订阅巡检）

## 1. 结论与状态
- 当前状态：**NOT `VERIFIED`**（代码补齐与 `bun test` 薄适配验证已完成，但 `cargo test` 受沙盒 `.rustup` 限制未执行通过，且缺少 Rossi 插件/发现/更新页的同尺寸 Flutter/NSH 基线截图，无法产出四联图与 MAE/Match）。
- 修改边界：仅编辑 `core/venire_state_core/src/domain/rossi_plugins.rs` 并追加本独立交接文件；未触碰共享热点文件（`app.rs`、`lib.rs`、`effect.rs`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`），未与书架域 `NSH-110` 或核心/阅读器域产生写冲突。

## 2. 任务卡与现有切片核对
- 任务卡：`backlog/tasks/nsh-111 - Crux-插件与发现域-云端更新-字节码缓存-动态筛选Schema与追更订阅巡检.md`（`status: Done`、`milestone: m-2`、`priority: medium`、`ordinal: 111000`、`dependencies: [NSH-108, NSH-109]`）。
- `core/venire_state_core/src/domain/rossi_plugins.rs`：已导出 `compare_version`、`SearchSubscriptionRecord`、`SubscriptionFirstComic`、`SearchSubscriptionCheckResult`、`resolve_search_subscription_check`、`resolve_search_subscription_read`、`PluginRegistryEntry`、`CloudPluginCatalogItem`、`DynamicFilterField`、`WebLoginStatus`、`RossiPluginsEvent`、`RossiPluginsState`、`RossiPluginsView` 与子模块 `discover`。
- `core/venire_state_core/src/domain/rossi_plugins/discover.rs`：`shortcuts(raw: &str) -> Vec<Value>` 纯同步解析 manifest `functions`/`function`，无 I/O，含 3 条单元测试。
- `core/venire_state_core/src/app.rs`：已接入 `VenireEvent::RossiPlugins`、`model.rossi_plugins`、`VenireViewModel.rossi_plugins`，以及 `ShellBridgeOperation::OpenPluginWebLogin`、`HostOperation::PersistRossiPluginState`、`HostOperation::InvalidateRossiPluginBytecode`、`HostOperation::PersistRossiPluginCookies`。
- `nsh/workbench/ext/venire-state-nshm/src/rossi.rs`：已暴露 `RossiQuery::CompareVersion`。
- NSH 薄适配层：`nsh/workbench/src/rossiCruxBridge.ts` 的 `dispatchRossiDomainEvent` 已包含 `"rossi_plugins"` 域；`RossiPluginsPage.tsx` 与 `RossiUpdatesPage.tsx` 当前仍直接调用 `rossiBackend.ts`（`pluginCatalog`、`listInstalledBreezePlugins`、`reorderBreezePlugins`、`setBreezePluginEnabled`、`checkBreezeUpdates`、`queryBookshelf`），本轮保持未改以避免与并行任务写冲突。

## 3. 本轮代码变更
仅修改：`core/venire_state_core/src/domain/rossi_plugins.rs`

- 补齐 `RossiPluginsState::validate` 对空标识符的校验：`ReorderPlugins`、`SetSceneFilters`、`ApplySubscriptionCheck`、`MarkSubscriptionRead`、`CompleteWebLogin`、`FailWebLogin`（与既有 `SetPluginEnabled`、`InvalidateBytecodeCache`、`RequestWebLogin` 对齐）。
- 修复 `RossiPluginsState::apply` 的 no-op 与 `revision` 单调不变量：
  - `HydrateRegistry` / `HydrateSubscriptions`：与当前 `BTreeMap` 相等时返回 `false`。
  - `ReorderPlugins`：仅在至少一个插件的 `sort_order` 实际变化时返回 `true`。
  - `SetSceneFilters`：`scene_key` 执行 `trim()`，若已有 `fields` 完全一致则返回 `false`。
  - `ApplySubscriptionCheck`：结果 `SearchSubscriptionRecord` 与旧记录相等时返回 `false`。
  - `RequestWebLogin` / `CompleteWebLogin` / `FailWebLogin`：`self.web_login` 已等于目标 `WebLoginStatus` 时返回 `false`。
- 新增 6 条单元测试与 Crux 集成测试（`rossi_plugins.rs` 测试数 `2 -> 8`）：
  - `validate_rejects_empty_identifiers_without_mutation`
  - `hydrate_and_cloud_catalog_track_updates_and_skip_noops`
  - `enable_reorder_and_bytecode_invalidation_respect_noop_invariants`
  - `scene_filters_and_web_login_deduplicate_identical_state`
  - `subscription_events_handle_chapters_deleted_and_read_noop`
  - `crux_venire_app_rossi_plugins_revision_monotonic_and_effects`（验证 `VenireApp::update` 同步无 I/O、`revision` 单调 `0 -> 1 -> 2 -> 3 -> 4 -> 5`、no-op 不递增，并正确发出对应 `HostOperation` 与 `ShellBridgeOperation`）

## 4. 验证记录与退出码
1. Zeron 状态检查：
   - 命令：`/Users/glow/.local/zeron-cli/zeron status`
   - 退出码：`0`（`Engine: running (pid 69143)`，`IPC: not listening on 127.0.0.1:27654`，`Mode: synced`，`Auth: signed in`）。
2. NSH 薄适配层测试：
   - 命令：`PATH="/opt/homebrew/bin:/Users/glow/.local/bin:/Users/glow/.bun/bin:$PATH" bun test --cwd /Users/glow/Base/Code/Freya/Venire/nsh/workbench src/rossiCruxBridge.test.ts`
   - 退出码：`0`（`5 pass / 0 fail / 24 expect()`，`7.42s`，Bun v1.4.5）。
3. Rust 单元测试（阻塞）：
   - 命令：`CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo cargo test --offline --manifest-path core/venire_state_core/Cargo.toml -- rossi_plugins --nocapture`
   - 退出码：`1`
   - 错误：`error: could not create home directory: '/Users/glow/.rustup': File exists (os error 17)`（沙盒内 `/Users/glow/.rustup/toolchains` 返回 `Operation not permitted`，导致新增/修改的 Rust 代码本轮**尚未编译与运行测试**）。
4. 视觉四联图（缺失）：
   - `nsh/migration/screenshots/flutter_latest/` 下尚无 Rossi 插件/发现/更新页的同尺寸、同主题、同状态、同时间 Flutter 与 NSH 原图，因此未生成四联图，无 MAE / Match(<=12) 数值。
5. Git 状态核对：
   - `git status --short core/venire_state_core/src/domain/rossi_plugins.rs nsh/migration/handoffs` 确认源码仅 `M core/venire_state_core/src/domain/rossi_plugins.rs`。

## 5. 待调度者 / 非沙盒 runner 补跑步骤
1. 在非沙盒终端执行（确认 `rossi_plugins` 8 条 + `discover` 3 条全部通过）：
   ```bash
   CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
     cargo test --offline --manifest-path core/venire_state_core/Cargo.toml -- rossi_plugins
   ```
2. 若本轮需要 UI 视觉验收，补充 Rossi 插件/发现/更新页真实 Flutter 与 NSH 同尺寸同主题同状态截图，再用：
   ```bash
   uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py <flutter.png> <nsh.png> <out_quad.png> "<title>"
   ```
   记录 MAE、Match(<=12) 与差异后再将状态更新为 `VERIFIED`。
