# Handoff: NSH-114 只读复核（Crux 同步与配置域：字段级时间戳合并、工作台布局同步与整库备份恢复）

- **任务标记**: `[V29-R239Q-HEL-VERIFY-NSH-114]`
- **From**: `v29-r239q-hel`
- **To**: `coordinator`
- **Task**: `NSH-114` (`ordinal: 114000`, `milestone: m-2`, 卡面 `status: Done`, deps: `NSH-108`, `NSH-96`)
- **复核结论**: **不能标为 `VERIFIED`**（核心 LWW/插件合并切片与脱敏 `RossiSyncConfigView`、TSX 桥接 `rossiSyncState.ts` 已真实落地并通过 Bun 契约测试 5/5；但工作台布局同步编解码、整库 zip/SQLite 备份恢复执行器、HostOperation 真实路由、TSX 侧 `rossi_query` 合并消费、扩展合并不变量单测、`cargo test`/`nsh test`/`compare_parity.py` 四联图证据均存在缺口或环境阻塞）。
- **改动边界**: **零源码、零共享热点文件改动**；仅追加本独立 handoff 文件。未触碰用户原生 Telegram 对话及其远程浏览器/Quill 会话。

## 1. 已核实的真实落地证据

1. **Core 切片与路由（`core/venire_state_core/src/domain/rossi_sync_config.rs`, `app.rs`, `effect.rs`）**
   - 已实现：`flatten_setting_json`、`update_setting_updated_at`、`hydrate_setting_updated_at`、`set_setting_json_value`、`remove_setting_paths`、`merge_settings_lww`、`PluginSyncItem`、`merge_plugin_sync_lists`、`RossiSyncConfigEvent`、`RossiSyncConfigState`、`RossiSyncConfigView`。
   - `RossiSyncConfigView` 字段严格脱敏，仅暴露 `provider`、`endpoint_display`、`auto_sync_enabled`、`sync_phase`、`last_sync_at_ms`、`last_merged_records`、`last_sync_message`、`backup_phase`、`last_backup_message`、`tracked_setting_timestamps`。
   - `core/venire_state_core/src/app.rs` 已将 `VenireEvent::RossiSyncConfig` 中的 `TriggerCloudSync`、`RequestBackupExport`、`RequestBackupRestore` 分别路由至 `HostOperation::{RunRossiCloudSync, RunRossiBackupExport, RunRossiBackupRestore}`（定义于 `core/venire_state_core/src/effect.rs:122-128`）。
   - `core/venire_state_core/src/domain/rossi_sync_config.rs:396-439` 存在单测 `field_level_lww_merge_and_plugin_sync_merge`。
   - `core/venire_state_core/tests/quick_review_zero_rpc_contract_tests.rs:637` 已纳入 `"rossi_sync_config"`。
2. **NSHM 暴露（`nsh/workbench/ext/venire-state-nshm/src/`）**
   - `rossi.rs:23,240,248` 已通过 `RossiQuery::MergeSettingsLww` 与 `RossiQuery::MergePluginSync` 暴露 `merge_settings_lww` 和 `merge_plugin_sync_lists`。
   - `lib.rs:37,924,973` 已重导出 `RossiSyncConfigEvent`/`RossiSyncConfigView`，并在 `rossi_domains_and_query_facade_round_trip` 中断言 `TriggerCloudSync` 产生 1 条 effect。
3. **NSH TSX 真实消费点（`nsh/workbench/src/rossiSyncState.ts`）**
   - 非占位 consume-only 桥接：实现 `redactSyncEndpointDisplay`、`getRossiSyncConfigView`、`configureRedactedRossiSyncProvider`、`triggerRossiCloudSyncEvent`、`finishRossiCloudSyncEvent`、`requestRossiBackupExportEvent`、`requestRossiBackupRestoreEvent`、`finishRossiBackupEvent`、`recordSettingFieldTimestampEvent`、`extractMergedCountFromMessage`、`applyRossiNetworkConfig`。
   - `nsh/workbench/src/venireStateBridge.ts:219` 与 `nsh/workbench/src/rossiCruxBridge.ts:66` 已注册 `"rossi_sync_config"` 域。

## 2. 缺失的真实落地证据与回退路径（防返工清单）

1. **工作台布局同步（`workspace_sync_codec.dart`）完全缺失**：
   - `rossi_sync_config.rs` 顶部注释虽列出 `workspace_sync_codec.dart`，但文件内**无**任何工作台布局编解码、合并函数或数据结构。
2. **整库备份与恢复（`backup_restore.dart` / `data_backup.rs`）仅有 Crux 事件壳，无真实执行器**：
   - `venire-state-nshm/src/lib.rs` 对 `HostOperation::{RunRossiCloudSync, RunRossiBackupExport, RunRossiBackupRestore}` 仅调用 `dispatch_and_resolve` 原地回传 `HostAck::Ok`，**未**接驳 `venire-breeze-ffi::sync_ops::run` 或任何 zip/SQLite 备份导出与事务恢复实现。
   - `nsh/workbench/ext/venire-breeze-ffi/src/`（共 14 个 `.rs` 文件）中**无**备份/恢复导出模块；`sync_ops.rs` 仅负责 WebDAV/S3 云同步且未与 `RossiSyncConfig` HostOperation 统一收口。
3. **TSX 侧未消费 `rossi_query` 合并接口**：
   - 全仓搜索 `nsh/workbench/src/`、`nsh/workbench/pages/`、`nsh/packages/` 确认对 `merge_settings_lww` / `merge_plugin_sync` **零调用**；`rossiCruxBridge.ts` 注释仅列出 `project_cards` 和 `resolve_context_menu`。
4. **部分 LWW 函数与边界不变量缺少调用及单测覆盖**：
   - `update_setting_updated_at`、`hydrate_setting_updated_at`、`remove_setting_paths` 在 `rossi_sync_config.rs` 之外零调用，且未纳入模块单测。
   - 现有 `field_level_lww_merge_and_plugin_sync_merge` 未覆盖时间戳平局、时钟回退、嵌套空对象、忽略路径（`settingUpdatedAt` / `syncSetting.settingsSyncTime`）、插件 `deleted` 墓碑语义及 `(sort_order, uuid)` 排序不变量。
5. **Freya 偏好管理（`freya_preferences.dart`）未在切片内落地**：
   - `rossi_sync_config.rs` 与 `venire-breeze-ffi` 均无对应实现。
6. **AGENTS.md 约束提醒**：
   - `nsh/workbench/App.tsx` 当前为 **697 行**（高于 `<= 600` 行约束；本轮只读复核未触碰）。

## 3. 本轮实际执行命令与结果

| 命令 | 退出码 | 关键结果 |
|---|---|---|
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 69143)`，`IPC: not listening on 127.0.0.1:27654` |
| `/opt/homebrew/bin/bun test nsh/workbench/Nsh96SearchSyncContract.test.tsx` | `0` | **`5 pass, 0 fail, 46 expect()`**（51.48s） |
| `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path core/venire_state_core/Cargo.toml --offline rossi_sync_config -- --nocapture`（默认 env） | `1` | 尝试写沙盒 `.rustup` 并联网拉取 `channel-rust-stable.toml.sha256` 失败（DNS） |
| `RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path core/venire_state_core/Cargo.toml --offline rossi_sync_config -- --nocapture` | `1` | `error: could not create home directory: '/Users/glow/.rustup': File exists (os error 17)`（沙盒限制） |
| `RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path core/venire_state_core/Cargo.toml --offline --test quick_review_zero_rpc_contract_tests -- --nocapture` | `1` | 同上：`os error 17` |
| `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh --version` | `0` | `nsh 0.11.1 (9b9260c)` |
| `/Users/glow/.nsh/bin/nsh --version` | `1` | `Operation not permitted`（沙盒限制） |
| `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh96SearchSyncContract.test.tsx` | 非零（被 `\|\| true` 吞掉，实际报错） | `error nsh-m3: Cargo.toml: nsh-core requires nsh 0.12.0; this is nsh 0.11.1: update nsh` |
| `wc -l nsh/workbench/App.tsx` | `0` | `697 nsh/workbench/App.tsx` |

## 4. 截图与像素对比

- **本轮未产出四联图**（无原图路径、无四联图路径、无 `MAE` / `Match(<=12)` 数值）。
- **阻塞原因**：`build/nsh/nsh-latest/bin/nsh` 为 `0.11.1` 与 `nsh-m3` 所需的 `0.12.0` 不匹配；`/Users/glow/.nsh/bin/nsh` 与 `~/.rustup` 受沙盒限制；`zeron` IPC 未监听（`127.0.0.1:27654`）。

## 5. 剩余步骤与建议后续

1. 在具备 `nsh 0.12.0` 且开放 `~/.rustup`/`~/.cargo` 的宿主终端执行：
   - `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path core/venire_state_core/Cargo.toml --offline rossi_sync_config`
   - `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path core/venire_state_core/Cargo.toml --offline --test quick_review_zero_rpc_contract_tests`
   - `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target <nsh-0.12.0> test --target macos --offline Nsh96SearchSyncContract.test.tsx`
2. 补齐真实实现后再评估将 `NSH-114` 标为 `VERIFIED`：
   - 补齐 `workspace_sync_codec` Rust 编解码/合并及单测；
   - 将 `HostOperation::{RunRossiCloudSync, RunRossiBackupExport, RunRossiBackupRestore}` 接通真实 `sync_ops::run` 与整库 zip/SQLite 备份恢复执行器；
   - 补充 `update_setting_updated_at` / `hydrate_setting_updated_at` / `remove_setting_paths` 及平局/时钟回退/墓碑/排序不变量单测；
   - 若本域包含 UI 展示，采集同尺寸同主题同状态桌面与移动端 Flutter vs NSH 截图，并用 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py <flutter.png> <nsh.png> <out_4panel.png> "<title>"` 回填 `MAE` / `Match(<=12)`。
