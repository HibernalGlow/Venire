---
id: 20261228-r62_nsh58-sync-parity
from: r62-nsh58-sync-parity
to: coordinator
task: NSH-58
type: handoff
status: open
created: 2026-12-28 05:45
---

# 【V28-R62-NSH58-SYNC-SETTINGS-PARITY】`VenireSyncStatusCard.tsx` 与 `syncCompat.ts` 全部原版字段键名与未知扩展字段保留核对交接

- **Task**: `NSH-58`（同步体系原版 100% 兼容移植：一致设置字段、兼容扩展 JSON 合并、单数据目录）
- **Dependencies**: `NSH-32`, `NSH-48`（来自 `backlog/tasks/nsh-58 - 同步体系原版兼容移植-一致字段-扩展JSON合并-单数据目录.md`）
- **Round**: `R62`
- **Date**: `2026-12-28`
- **Status**: `IN_PROGRESS`（已完成只读 `~/.freya/` 实时数据库核对、原版 Rust/Flutter 源码逐键核对、`VenireSyncStatusCard.tsx` `GITHUB` provider 标签修复与端到端单测 `SyncSettingsParity.test.tsx` 编写；当前沙盒无 `nsh` CLI 可执行权限且 Zeron IPC `127.0.0.1:27654` 未监听，未能执行 `nsh test` / `nsh check` 与四联图截图对比，**缺运行证据，未标为 `VERIFIED`**）

## 摘要与核心核对结论

### 1. Live `~/.freya/` 只读实测核对（零凭据泄露）

直接通过 SQLite `mode=ro` 核对 `/Users/glow/.freya/projects/ptilo/database/ptilo_rust.db`：

- `__sync_config__` 实有 **28 个键**（`updatedAt: 1798370742605`），与 `nsh/workbench/src/syncCompat.ts` 的 `DEFAULT_CANONICAL_SYNC_CONFIG` **28 / 28 完全一致**（类型与默认值全对齐）：
  - 提供方与目标：`provider`（实时库为 `'GITHUB'`，默认 `'NONE'`）、`webDavUrl`、`webDavRemotePath`（`'/Ptilo/ptilo-sync.json'`）、`webDavUsername`、`hasWebDavPassword`、`githubRepo`、`githubBranch`（`'main'`）、`githubFilePath`（`'ptilo-sync.json'`）、`githubUseCli`（实时库 `true`，默认 `false`）、`githubUseVault`（实时库 `false`，默认 `false`）、`hasGithubToken`
  - 策略与调度：`conflictPolicy`（`'MERGE_THREE_WAY'`）、`autoEnabled`（实时库 `true`，默认 `false`）、`intervalMinutes`（实时库 `15`，夹紧区间 `[15, 360]`）
  - 备份开关：`includeDownloadsInZip`（`false`）、`includeAccount`（实时库 `true`，默认 `false`）、`includeWidgetLayouts`（`true`）
  - 8 个分域开关（实时库中全部 8 条 `cloudSync.syncInclude*` KV 镜像行均存在且为 `'true'`）：`syncIncludeSettings`、`syncIncludeSearchPresets`、`syncIncludeHistory`、`syncIncludeWatchLater`、`syncIncludeMutes`、`syncIncludeCollections`、`syncIncludeTagDictionary`、`syncIncludeEmojiReactions`
  - 元数据：`lastTimestamp`、`lastSummary`、`widgetBoardCount`（实时库为 `5`）
- 实时库中已存在 `__unknown_settings__`（`3881` bytes）、`__widget_boards__`（`4564` bytes）与 `__sync_secrets__`（未读取内容），证实真实 Flutter 实例持续使用未知扩展设置存储。

### 2. 对照原版 `vendor/ptilo` Rust 源码核对结果

- **`local_extended/sync_config.rs`**：`save()` 写入 `githubUseCli`/`githubUseVault` 并在保存 `syncInclude*` 时镜像至 `cloudSync.<key>`；新鲜默认分支未显式列出 `githubUseCli`/`githubUseVault`，`syncCompat.ts` 显式补全为 `false` 以匹配实时库全部 28 键。
- **`cloud_and_oauth.rs::merge_sync_snapshots` vs `syncCompat.ts`**：
  - `cloud_and_oauth.rs` 内联域列表含 **22 个域**；经 `grep` 核实 `curationFolders` 在 `curation_folders.rs:6`、`ptilo_compat_sync/envelope.rs:186,192,712`、`local_extended/sync_snapshot.rs:97,382,695,699` 均作为独立顶层同步域使用，因此 `syncCompat.ts` 的 **23 个 `CANONICAL_SYNC_DOMAINS`** 完整覆盖且更准确。
  - `syncCompat.ts::isSensitiveSyncKey()` 严格覆盖 `settings_compat.rs::is_sensitive_key()` 全部敏感模式（`token`、`password`、`secret`、`cookie` 及 `passwd`/`apikey`/`api_key`/`authorization`/`refreshtoken`/`accesstoken`），并显式豁免 `hasWebDavPassword`/`hasGithubToken`。
  - `syncCompat.ts::mergeSyncSnapshotsCompat()` 保留全部未知顶层字段与 `settings` 内未知嵌套键，支持防误删守卫（anti-clobber）及深层三路合并。

### 3. 本轮代码与端到端单测改动

- **`nsh/packages/venire-ui/src/components/settings/VenireSyncStatusCard.tsx`（467 行，微调修复）**：
  - 修复 `resolveVenireSyncStatusMeta()` 在 `provider === "GITHUB"`（匹配实时 `~/.freya/` 当前配置）时 `syncing` / `success` / `error` / `unconfigured` 标题仍硬编码为 `"WebDAV"` 的问题，改为动态使用 `providerLabel`（`GitHub` / `WebDAV`），并新增可选 `githubRepo` 参数参与未配置态判定。
  - 零硬编码色扫描通过（`ZERO_HARDCODED_COLORS`），严格复用 `nsh-m3@0.3.3` 与 `useVenireExpressiveTheme()`。
- **`nsh/workbench/SyncSettingsParity.test.tsx`（新建，242 行）**：
  - `#1`：校验 `DEFAULT_CANONICAL_SYNC_CONFIG` 与实时 `~/.freya/` `__sync_config__` 28 键及 8 条 `cloudSync.syncInclude*` KV 镜像 1:1 对齐。
  - `#2`：校验 23 个 `CANONICAL_SYNC_DOMAINS`（`cloud_and_oauth.rs` 22 域 + `curationFolders`）与 8 个 `CANONICAL_SYNC_META_KEYS`。
  - `#3`：端到端串联 `normalizeSyncConfig`（实时 `GITHUB` 形状 + 未知配置项 + 凭据剥离）→ `stripSyncCredentials` → `mergeSyncSnapshotsCompat`（含 `curationFolders`、`unknownTopExt`、`localPluginData`、`remotePluginData`、`settings["unknown.*"]`）→ `VenireSyncStatusCard` 元数据与格式化器（`resolveVenireSyncStatusMeta`、`formatVenireSyncDirectionLabel`、`formatVenireSyncTimestamp`、`validateSingleFreyaDataRoot`）。
- 保留既有 `SyncCompat.test.tsx`（237 行）、`SyncMergeEdge.test.tsx`（481 行）、`VenireSyncStatusCard.test.tsx`（140 行）未覆盖。

## 后续建议（非阻塞）

- `VenireSyncStatusCard` 当前详情栏仍以 WebDAV 字段（`webDavUrl` / `webDavRemotePath` / `webDavUsername`）为主；若后续需要在卡片内直接展示实时库 `GITHUB` 分支详情，可补充可选 `githubRepo` / `githubBranch` / `githubFilePath` / `githubUseCli` / `githubUseVault` / `widgetBoardCount` 展示属性。
- 可将 `syncCompat.ts` 的未知顶层字段保留逻辑同步回灌至 `core/venire_sync_core` 或 `ptilo-engine/src/cloud_and_oauth.rs`。

## 实测与验收证据

- **Zeron CLI 状态**：`/Users/glow/.local/zeron-cli/zeron status`（exit code `0`，`Engine: running (pid 47117)`，`IPC: not listening on 127.0.0.1:27654`）。
- **实时 `~/.freya/` 只读校验**：`python3` SQLite `mode=ro`（exit code `0`，确认 28 键、`cloudSync.*` 8 行、`__unknown_settings__` 存在、`__widget_boards__` 存在、`__sync_secrets__` 存在，零凭据输出）。
- **硬编码颜色扫描**：`ZERO_HARDCODED_COLORS`（exit code `0`）。
- **文件行数核对**（均 `<= 1000` 行）：
  - `VenireSyncStatusCard.tsx`: `467` 行
  - `SyncSettingsParity.test.tsx`: `242` 行
  - `src/syncCompat.ts`: `615` 行
- **只读边界核对**：`git status --short -- flutter vendor nsh/workbench/App.tsx nsh/packages/venire-ui/src/components/settings/VenireSyncStatusCard.tsx nsh/workbench/SyncSettingsParity.test.tsx`（exit code `0`）：未改动 `vendor/`、`flutter/`（`M nsh/workbench/App.tsx` 为仓库既有改动，本轮未触碰），未执行 `git commit`。
- **四联图 Parity**：`N/A`（缺真实 Flutter vs NSH 截图与 `nsh` CLI 权限）。

## 阻塞项与剩余步骤

1. **沙盒内 `nsh` CLI 不可访问**：
   - `ls -la /Users/glow/.local/bin/nsh /Users/glow/.nsh/bin/nsh` 返回 `Operation not permitted`；
   - `cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench && CARGO_TARGET_DIR=/Volumes/BOX/nsh-target nsh test SyncSettingsParity.test.tsx SyncCompat.test.tsx SyncMergeEdge.test.tsx VenireSyncStatusCard.test.tsx` 返回 `/bin/sh: nsh: command not found`（exit code `0` 因管道 `tail -n 60`）。
2. **Zeron IPC 未监听**：`127.0.0.1:27654` 未监听，无法经由 `zeron mcp` 代跑。
3. **`done_queue.jsonl` 沙盒写入受限**：`/Users/glow/.local/state` 未在本会话关联目录中，执行 `mkdir -p /Users/glow/.local/state/gemini-nsh-dispatch` 返回 `Operation not permitted`（exit code `1`）。
4. **待具备 `nsh` 权限的 runner 执行**：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
   CARGO_TARGET_DIR=/Volumes/BOX/nsh-target nsh check --offline
   CARGO_TARGET_DIR=/Volumes/BOX/nsh-target nsh test SyncSettingsParity.test.tsx SyncCompat.test.tsx SyncMergeEdge.test.tsx VenireSyncStatusCard.test.tsx
   ```
   待上述测试与四联图截图全部通过后再将 `NSH-58` 标为 `VERIFIED`。
