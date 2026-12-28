---
id: 20261228-r51_nsh58-sync-compat
from: worker-r51
to: coordinator
task: NSH-58
type: handoff
status: open
created: 2026-12-28 02:51
---

## 摘要

已完成 `NSH-58`（同步体系原版 100% 兼容移植）的**源码逐项核对、纯函数契约与前向兼容三路合并模块、单数据目录校验器及完整单元测试**。本轮新增文件严格遵循 `AGENTS.md`（未修改 `App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`*.gen.ts`、`vendor/`、`flutter/`，未执行 `git commit`）。

## 三大兼容铁律核对结果

### 1. 设置字段完全一致（对照 `vendor/ptilo/rust/crates/ptilo-engine/src/local_extended/sync_config.rs`）

已在 `nsh/workbench/src/syncCompat.ts` 的 `DEFAULT_CANONICAL_SYNC_CONFIG` / `normalizeSyncConfig()` 中 1:1 对齐原版全部 **26 个**同步配置字段、类型、默认值与校验规则：

- 提供方与目标：`provider` (`"NONE"`), `webDavUrl` (`""`), `webDavRemotePath` (`"/Ptilo/ptilo-sync.json"`), `webDavUsername` (`""`), `hasWebDavPassword` (`false`), `githubRepo` (`""`), `githubBranch` (`"main"`), `githubFilePath` (`"ptilo-sync.json"`), `hasGithubToken` (`false`)
- 策略与调度：`conflictPolicy` (`"MERGE_THREE_WAY"`), `autoEnabled` (`false`), `intervalMinutes` (`60`, 严格 clamp 至 `[15, 360]`)
- 备份开关：`includeDownloadsInZip` (`false`), `includeAccount` (`false`), `includeWidgetLayouts` (`true`)
- 8 个分域开关（同步镜像至 KV `cloudSync.<key>`）：`syncIncludeSettings`, `syncIncludeSearchPresets`, `syncIncludeHistory`, `syncIncludeWatchLater`, `syncIncludeMutes`, `syncIncludeCollections`, `syncIncludeTagDictionary`, `syncIncludeEmojiReactions`（默认值均为 `true`）
- 状态元数据：`lastTimestamp` (`0`), `lastSummary` (`""`), `widgetBoardCount` (`0`)
- 凭据保护：`webDavPassword` 与 `githubToken` 永不落入配置/同步 JSON，仅保留只读布尔标志 `hasWebDavPassword` / `hasGithubToken`。
- **已记录历史 UI 占位差异**：现有 `nsh/packages/venire-ui/src/components/settings/ptilo_sync_settings_pane.tsx` 中仍存在占位默认路径 `"/venire/ptilo-sync"` 与 provider 联合类型 `"local" | "webdav" | "s3"`，后续接线 `sync.*` RPC 时应统一切换至 `CanonicalSyncConfig` 与 `"/Ptilo/ptilo-sync.json"`。

### 2. 同步 JSON 字段一致 + 额外未知字段原样保留不影响合并

对照 `vendor/ptilo/rust/crates/ptilo-engine/src/local_extended/sync_snapshot.rs` 与 `cloud_and_oauth.rs::merge_sync_snapshots`：

- 完整覆盖 v2 元数据字段（`version: 2`, `timestamp`, `exportedAt`, `settings`, `settingsUpdatedAt`, `settingsJson`, `widgetBoards`, `widgetBoardsUpdatedAt`）与全部 **23 个**标准域（`searchPresets`, `searchHistory`, `favoriteTags`, `history`, `watchLater`, `mutes`, `collections`, `curationFolders`, `presetCollections`, `quickReviewStates`, `workspaces`, `feedProgress`, `keeps`, `bookmarkStates`, `subscriptions`, `readerArchive`, `workspaceBubbles`, `discoveryProfile`, `providerVisibility`, `feedLayouts`, `presetInspector`, `tagDictionaryUser`, `emojiReactions`）。
- **发现并修复原版 `cloud_and_oauth.rs::merge_sync_snapshots` 的前向兼容缺口**：原版合并函数仅遍历固定 22 个域并丢弃未知顶层键；`syncCompat.ts::mergeSyncSnapshotsCompat()` 在保持标准域合并与防误删（anti-clobber）语义的同时：
  - **未知顶层字段**：本地/远端任一侧新增的未知字段原样保留；双方均存在的未知纯对象做深层三路合并，保留双方不冲突的新增子键；
  - **未知嵌套字段**：`settings` 及扩展对象内未知键原样保留，不受白名单截断；
  - **显式删除与冲突策略**：尊重 `MERGE_THREE_WAY` / `PREFER_LOCAL` / `PREFER_REMOTE`，并在 `MERGE_THREE_WAY` 下通过 `base` 区分「显式删除」与「单边新增」；
  - **凭据脱敏**：递归剥离 `password`/`token`/`secret`/`apiKey`/`cookie`/`authorization` 等敏感键及 `__*` 内部键。

### 3. 单一 `~/.freya/` 数据目录

- 所有同步配置、快照缓存、共享模型与下载根统一锚定 `~/.freya/`（`FREYA_SHARED_PATHS`：`~/.freya/manifest.json`、`~/.freya/projects/ptilo/database/ptilo_rust.db`、`~/.freya/projects/rossi`、`~/.freya/shared/metadata/download_roots.json`、`~/.freya/shared/models/manifest.json`）。
- 已提供纯函数校验器 `validateSingleFreyaDataRoot(path)`，明确拒绝任何平行 NSH 数据目录（如 `~/.venire-nsh`、`~/.nsh-data`）。

## 实测与验收证据

- **Zeron CLI 状态**：`/Users/glow/.local/zeron-cli/zeron status`（exit code `0`，Data dir `/Users/glow/.zeron`，Mode `synced`，Engine `running (pid 47117)`，IPC `not listening on 127.0.0.1:27654`）。
- **只读边界核查**：`git status --short -- flutter vendor`（exit code `0`）仅输出既有未跟踪条目 `? vendor/ptilo`，零改动 `flutter/` 与 `vendor/`。
- **行数检查**：`wc -l nsh/workbench/src/syncCompat.ts nsh/workbench/SyncCompat.test.tsx`（exit code `0`）：
  - `nsh/workbench/src/syncCompat.ts`：`605` 行（`<= 1000`）
  - `nsh/workbench/SyncCompat.test.tsx`：`198` 行（`<= 1000`）
- **工具链阻塞说明（缺运行证据，不得标为 `VERIFIED`）**：当前本地沙盒 `PATH` 未暴露 `nsh`、`cargo`、`bun`、`node`（`command -v` 均未命中），`/Volumes/BOX/rossi-target` 在初始运行期未连接。需在具备完整 `nsh` + `cargo` 工具链的 runner 上执行：
  1. `nsh test nsh/workbench/SyncCompat.test.tsx`
  2. `nsh check --offline`
  3. `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test --manifest-path core/venire_sync_core/Cargo.toml --offline`
- **4-Panel Parity / Motion Keyframe Filmstrip**：`N/A`（纯契约与合并逻辑任务，无 UI 改动）。

## 涉及改动文件

- `nsh/workbench/src/syncCompat.ts`（新建，605 行）
- `nsh/workbench/SyncCompat.test.tsx`（新建，198 行）
- `nsh/migration/handoffs/20261228-r51_nsh58-sync-compat.md`（新建只追加交接报告）

## 需要对方处理的事项

- [ ] 在具备 `nsh` 与 `cargo` 工具链的 runner 补跑 `nsh test nsh/workbench/SyncCompat.test.tsx`、`nsh check --offline` 与 `cargo test --manifest-path core/venire_sync_core/Cargo.toml --offline`。
- [ ] 将 `syncCompat.ts` 中的未知顶层字段保留逻辑同步回灌至 Rust Core（`core/venire_sync_core` 或 `ptilo-engine/src/cloud_and_oauth.rs`），实现跨 Flutter / NSH 的单一真源。
- [ ] 在接线 `sync.*` RPC 时，将 `ptilo_sync_settings_pane.tsx` 的占位路径 `"/venire/ptilo-sync"` 与 provider 枚举对齐为 `"/Ptilo/ptilo-sync.json"` 与 `"NONE" | "WEBDAV" | "GITHUB"`。
