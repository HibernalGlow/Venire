---
id: 20270101-1948_v29-r243t-hel-to-coordinator_nsh114-static-inventory
from: v29-r243t-hel
to: coordinator
task: NSH-114
type: handoff
status: open
created: 2027-01-01 19:48
---

## 摘要

完成 `NSH-114`（`ordinal: 114000`, `milestone: m-2`, 卡面 `status: Done`, 依赖 `NSH-108`、`NSH-96`）的**只读静态盘点**。对照 Flutter/Rust 原版源码、`backlog/docs/specs/{shared-data,backend-contracts}.md` 与最新并行交接，确认核心字段级 LWW 骨架、插件简化合并、脱敏 `RossiSyncConfigView` 与 `rossiSyncState.ts` 消费桥接已落地；但**工作台布局同步编解码、整库 zip/SQLite 备份恢复执行器、`HostOperation` 真实接驳、`localOnlySettingPaths` 过滤、插件脚本组/元数据组分离 LWW、以及 Freya 偏好后端迁移**仍存在明确缺口，**当前不可标为 `VERIFIED`**。本轮零代码改动、零共享热点改动、未执行任何 Cargo/`nsh` 构建或截图采样（磁盘 `5.8Gi / 99%`）。

## 实测与验收证据

- **任务卡核对**：`backlog/tasks/nsh-114 - Crux-同步与配置域-字段级时间戳合并-工作台布局同步与整库备份恢复.md`（`id: NSH-114`, `ordinal: 114000`, `milestone: m-2`, `priority: medium`, `status: Done`, `dependencies: [NSH-108, NSH-96]`, AC #1–#3 均已勾选）。
- **OpenSpec / DESIGN 核对**：
  - `backlog/docs/specs/shared-data.md`（`doc-12`）：要求 `.freya` 作为单一真源，跨项目平级隔离（`projects/{venire,rossi,ptilo,quill}`），启动安装 Freya 偏好后端（`registerVenire: true`），页面/组件不得另建偏好存储，密钥不进入共享偏好或同步区。
  - `backlog/docs/specs/backend-contracts.md`（`doc-1`）：Rust 优先路由，Rust 能力失败不得静默回退旧实现。
  - 既有并行切片 `core/venire_state_core/src/domain/skwir_settings_sync.rs`（来自 `20270101-1145_v29-r239z-hel-to-coordinator_spec-settings-sync.md`）：按 `vendor/rossi/openspec/changes/sync-skwir-via-rossi/specs/settings-sync/spec.md` 实现了 Skwir 桌面数据保留切片，但**尚未**接入 `app.rs` / `effect.rs` / `venire-state-nshm`。
- **磁盘与仓库约束（只读实测）**：
  - `df -h /Users/glow`（exit `0`）：`/dev/disk3s5  460Gi  427Gi  5.8Gi  99%  /System/Volumes/Data`（严格遵守禁令，未执行 Cargo/`nsh` 构建或截图采样）。
  - `wc -l nsh/workbench/App.tsx`（exit `0`）：`711` 行（高于 `AGENTS.md` `<= 600` 行上限；本轮未触碰）。
- **4-Panel Parity / Motion Keyframe Filmstrip / 构建测试**：
  - 本轮为**只读静态盘点**且磁盘可用 `5.8Gi (99%)`，按任务指令**未运行** `cargo test`、`nsh test`、截图采样与 `compare_parity.py`。
  - 仅索引到相邻任务 `NSH-96` 已有云同步截图（非 `NSH-114` 专属证据，未计为本卡 `VERIFIED`）：
    - `nsh/migration/screenshots/r240t_hel_nsh96/nsh/rossi_cloud_sync_{desktop_dark,desktop_light,mobile_dark}.png`
    - `nsh/migration/screenshots/r240t_hel_nsh96/compare/rossi_cloud_sync_{desktop_dark,mobile_dark}_4panel.png`

## 一、逐项源码对照盘点（Flutter 原版 vs NSH 现状 vs 缺口）

| 能力子项 | 原版源码依据 | 当前 Rust Core / nshm / TSX 现状 | 缺口 / 风险评级 |
|---|---|---|---|
| **1. 设置项时间戳工具** | `vendor/rossi/lib/config/global/setting_updated_at.dart`（`flattenSettingJson`, `updateSettingUpdatedAt`, `hydrateSettingUpdatedAt`, `settingTimestampsForBlock`, `settingTimestampsFromPayload`, `removeSettingPaths`, `setSettingJsonValue`） | `core/venire_state_core/src/domain/rossi_sync_config.rs` 已实现 `flatten_setting_json`、`update_setting_updated_at`、`hydrate_setting_updated_at`、`set_setting_json_value`、`remove_setting_paths`、`merge_settings_lww`；忽略路径 `settingUpdatedAt` 与 `syncSetting.settingsSyncTime` 与原版一致。 | **P2**：缺少 `settingTimestampsForBlock` 与 `settingTimestampsFromPayload`（旧版块级 `updatedAt` 回退逻辑）；`update_setting_updated_at`/`hydrate_setting_updated_at`/`remove_setting_paths` 无模块外调用且无单测；`field_level_lww_merge_and_plugin_sync_merge` 未测平局、时钟回退、嵌套空对象、忽略路径。 |
| **2. 设置同步逐项协议** | `vendor/rossi/lib/network/sync/settings_sync_payload.dart`（`localOnlySettingPaths`、`isLocalOnlySettingPath`、`extractSyncableSettingsData`、`SyncedSettingItem`、`buildSyncedSettingItems`、`parseSyncedSettingItems`、`mergeSyncedSettingItems`、`settingItemsDiffer`、`applySyncedSettingItems`、`maxSyncedItemUpdatedAt`） | `rossi_sync_config.rs` 仅提供通用 `merge_settings_lww`，**未**定义 `localOnlySettingPaths`（如 `syncSetting`/`appLockSetting`/`cacheSetting`/`window*`/`eInkSetting.enabled`/`showRestrictedSources` 等 20+ 本地专属字段排除清单）与 `SyncedSettingItem` 编解码。 | **P1**：直接全树 `merge_settings_lww` 存在把设备专属/隐私/窗口字段混入同步合并的风险。 |
| **3. 插件同步字段组合并** | `vendor/rossi/lib/network/sync/plugin_sync_merge.dart`（脚本组 `version`/`originScript`/`scriptUpdatedAt`/`getInfoJson` 与元数据组分离 LWW、`preferRemoteOnConflict`、`resolvePluginInfoForApply` 保留 `insertedAt`/非空 `sortOrder`/非空 `getInfoJson`、`mergePluginBlockData` 含 `pluginConfigs` 与 `isDeleted` 过滤） | `rossi_sync_config.rs` 仅实现简化版 `PluginSyncItem { uuid, enabled, sort_order, deleted, updated_at_ms }` + `merge_plugin_sync_lists`（按单一 `updated_at_ms` 覆盖、按 `(sort_order, uuid)` 排序）；`venire-state-nshm/src/rossi.rs` 已暴露 `RossiQuery::MergePluginSync`。 | **P1**：未区分脚本组与元数据组时间戳（晚加载设备可能覆盖更新脚本）；未处理 `deleted` 墓碑过滤与 `pluginConfigs` 合并；无 `preferRemoteOnConflict` 参数；TSX 侧未见对 `merge_plugin_sync` / `merge_settings_lww` 的消费调用（`grep_search` 在 `nsh/workbench/src/` 超时未完，需宿主机复查）。 |
| **4. 工作台布局同步编解码** | `vendor/rossi/lib/network/sync/workspace_sync_codec.dart`（`WorkspaceSyncCodec.encode/decode/isUsableBlock`、`localOnlySnapshotKeys: [version, activeLaneId]`、`localOnlyLayoutKeys: [edgeLeftOpen, edgeRightOpen, edgeTopOpen, edgeBottomOpen]`、`adoptDesktopGeometry` / `_keepLocalGeometry`、丢弃本机不存在泳道的 `activePanel`） | `rossi_sync_config.rs` 顶部注释引用了 `workspace_sync_codec.dart`，但**文件内零实现**；`venire-state-nshm` 与 `venire-breeze-ffi` 亦无对应编解码器。 | **P0**：核心能力完全缺失，跨桌面/移动端同步会面临瞬态抽屉开关与桌面绝对宽度污染手机视口的风险。 |
| **5. 云端同步 HostOperation 与 FFI 接驳** | `vendor/rossi/lib/network/sync/sync_service.dart`、`comic_sync_core.dart`、`sync_service_rossi_part.dart`；`nsh/workbench/ext/venire-breeze-ffi/src/sync_ops.rs` | `core/venire_state_core/src/app/rossi_sync_config.rs` 已将 `TriggerCloudSync`、`RequestBackupExport`、`RequestBackupRestore` 映射为 `HostOperation::{RunRossiCloudSync, RunRossiBackupExport, RunRossiBackupRestore}`（定义于 `effect.rs`）；但 `venire-state-nshm/src/lib.rs` 中 **0 处匹配 `RunRossi*`**，`dispatch_and_resolve` 仅原地回传 `HostAck::Ok`。同时 `venire-breeze-ffi/src/sync_ops.rs` 已被 `lib.rs`、`bookshelf.rs`（`sync.get`/`sync.save`）、`catalog.rs`、`rossi_shelf.rs` 直接调用，形成旁路。 | **P0**：Crux `HostOperation` 与真实 `sync_ops::run` 双轨割裂，事件派发后不会真实触发云同步。 |
| **6. 整库 zip / SQLite 备份与恢复** | `vendor/rossi/lib/database/backup_restore.dart`（`restoreBackupDataInTransaction` 调用 `rust.dbRestoreBackupData`）、`vendor/rossi/rust/src/api/data_backup.rs`（`9388` bytes） | `nsh/workbench/ext/venire-breeze-ffi/src/` 共 14 个 `.rs` 文件，`grep_search("backup")` 为 **0 命中**；无导出/校验/事务恢复执行器；`rossi_sync_config.rs` 仅有 `RequestBackupExport`/`RequestBackupRestore`/`FinishBackup` 状态机壳。 | **P0**：整库备份恢复无任何真实后端执行器。 |
| **7. Freya 偏好与路径契约** | `vendor/rossi/lib/service/app_identity/freya_preferences.dart`（`isFreyaLocalOnlyKey`、`FreyaFilePreferences` 文件锁 + 原子临时文件写入 + 损坏 JSON 抢救隔离 `.corrupt-<mtime>`、`FreyaChannelPreferences`） | `rossi_sync_config.rs` 与 `venire-breeze-ffi` 均未承接该偏好读写与损坏抢救契约；`doc-12`（`shared-data`）要求 `.freya` 单一真源与隔离。 | **P1**：NSH 侧缺少统一的 Rust `prefs.json` 原子读写/本地键过滤/损坏恢复后端。 |
| **8. NSH TSX 与 UI 层** | `nsh/workbench/src/rossiSyncState.ts`、`nsh/workbench/src/rossiCruxBridge.ts`、`nsh/packages/venire-ui/src/components/settings/RossiCloudSyncSettingsSection.tsx` | `rossiSyncState.ts` 已实现脱敏端点显示、状态读取与事件派发（零凭据进 Core）；`RossiCloudSyncSettingsSection.tsx` 已复用 `nsh-m3`（`Button`/`Chip`/`Switch`/`TextField`）并展示 `sync-core-status-chip` 与 `sync-core-summary`。`quick_review_zero_rpc_contract_tests.rs:639` 已登记 `"rossi_sync_config"`。 | **P2**：UI 尚未暴露整库备份导出/恢复交互入口（虽 `RossiCloudSyncViewSummary` 已有 `backup_phase` 与 `last_backup_message`）；`rossiSyncState.ts` 与 `rossiCruxBridge.ts` 无 `rossi_query`（`merge_settings_lww` / `merge_plugin_sync`）调用。 |

## 二、可派发任务清单（按优先级与模块边界拆分）

1. **Task-114A（P0 · 纯 Rust Core，`core/venire_state_core/src/domain/`）**：补齐 `workspace_sync_codec.rs`（或并入 `rossi_sync_config.rs`）实现 `encode`/`decode`/`is_usable_block`/`keep_local_geometry`，严格复刻 `localOnlySnapshotKeys`、`localOnlyLayoutKeys`、`adoptDesktopGeometry` 与孤儿 `activePanel` 过滤，并补齐单元测试（桌面↔移动、抽屉状态保留、无效块跳过、MD5/JSON 归一化幂等）。
2. **Task-114B（P0 · Rust 执行层，`nsh/workbench/ext/venire-breeze-ffi/src/`）**：参考 `vendor/rossi/rust/src/api/data_backup.rs` 新增 `backup_ops.rs`，接通整库 `config.json` + SQLite 单事务导出/校验/恢复（失败自动回滚）与 zip 打包解压。
3. **Task-114C（P0 · NSHM 接线，`nsh/workbench/ext/venire-state-nshm/src/`）**：在 `dispatch_and_resolve` 之外或宿主执行器中真实处理 `HostOperation::{RunRossiCloudSync, RunRossiBackupExport, RunRossiBackupRestore}`，收口 `venire-breeze-ffi::sync_ops::run` 与 `backup_ops` 旁路（避免静默返回 `HostAck::Ok`）。
4. **Task-114D（P1 · 纯 Rust Core，`core/venire_state_core/src/domain/rossi_sync_config.rs`）**：
   - 补齐 `local_only_setting_paths`（对齐 `settings_sync_payload.dart`）、`setting_timestamps_for_block`、`setting_timestamps_from_payload` 与 `SyncedSettingItem` 编解码；
   - 升级 `merge_plugin_sync_lists` 区分脚本组（`script_updated_at`）与元数据组（`updated_at`）、支持 `prefer_remote_on_conflict` 与 `is_deleted` 过滤、`pluginConfigs` 合并；
   - 补齐 `update_setting_updated_at` / `hydrate_setting_updated_at` / `remove_setting_paths` 及平局/时钟回退/嵌套空对象/墓碑/排序不变量单测。
5. **Task-114E（P1 · Freya 偏好契约，需与 `shared-data` / `coordinator` 协调）**：将 `freya_preferences.dart` 的 `isFreyaLocalOnlyKey`、原子临时文件写入、文件锁及损坏 JSON 抢救隔离（`.corrupt-<mtime>`）收敛到共享 Rust 层（避免与 `core/freya_core` 重复实现）。
6. **Task-114F（P2 · 协同收敛 & UI 补完）**：
   - 协调 `core/venire_state_core/src/domain/skwir_settings_sync.rs` 接入 `app.rs` / `effect.rs` / `venire-state-nshm`；
   - 在 `nsh/packages/venire-ui/src/components/settings/RossiCloudSyncSettingsSection.tsx` 补齐备份导出/恢复按钮与脱敏状态提示，在 TSX 侧消费 `rossi_query` 而非旁路；
   - 宿主机磁盘清理且具备 `nsh 0.12.0` + `~/.rustup` 可写后，补跑：
     - `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path core/venire_state_core/Cargo.toml --offline rossi_sync_config`
     - `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path core/venire_state_core/Cargo.toml --offline --test quick_review_zero_rpc_contract_tests`
     - `nsh test --target macos --offline` + `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py` 产出桌面与移动端四联图并记录 `MAE` / `Match(<=12)`。

## 涉及改动文件

- **仅新增本独立交接文件**：`nsh/migration/handoffs/20270101-1948_v29-r243t-hel-to-coordinator_nsh114-static-inventory.md`
- 零源码、零配置、零共享热点文件改动（未修改 `App.tsx`、`theme.json`、`index.ts`、`ledger/` 或 `backlog/tasks/`）。

## 需要对方处理的事项 / 共享文件变更单

- [ ] **磁盘清理告警**：当前 `/System/Volumes/Data` 仅余 `5.8Gi (99%)`，需释放空间后再派发 Cargo/`nsh` 构建与截图任务。
- [ ] **卡面状态校准**：建议将 `NSH-114` 的验收口径与上述 P0 缺口（`workspace_sync_codec`、整库备份恢复执行器、`HostOperation` 真实路由）对齐，在 P0 完成并补齐实测证据前不得在 `ledger/` 标为 `VERIFIED`。
- [ ] **`App.tsx` 行数超限提醒**：`nsh/workbench/App.tsx` 当前 `711` 行（高于 `<= 600` 行约束），请由 `coordinator` 统筹拆分。
- [ ] **与 `skwir_settings_sync` 协调**：`core/venire_state_core/src/domain/skwir_settings_sync.rs` 尚待合入 `app.rs` / `effect.rs` / `venire-state-nshm`。

标记：`[V29-R243T-HEL-VERIFY-NSH114]`
