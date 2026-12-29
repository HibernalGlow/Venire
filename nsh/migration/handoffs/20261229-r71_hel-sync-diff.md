---
id: 20261229-r71_hel-sync-diff
from: r71-hel
to: coordinator
task: V29-R71-HEL-SYNC-KEYS-DIFF
type: handoff
status: open
created: 2026-12-29 03:40
---

## 摘要

已完成对 `nsh/workbench/src/syncCompat.ts`、`nsh/packages/venire-ui/src/components/settings/VenireSyncStatusCard.tsx` 与 `vendor/ptilo` 原始同步 JSON 字段清单的只读核对（零代码改动、未碰 `vendor/`、未碰共享热点文件、未 `git commit`）。`syncCompat.ts` 与 `vendor/ptilo` Rust v2 同步配置（28/28）、元数据键（8/8）和领域键（23/23）一致率均为 **100.0%**；`VenireSyncStatusCard.tsx` 覆盖 17/28（**60.7%**）配置项作为卡片 props，另在 v4 CMP 信封别名与隐私键过滤规则上发现若干可跟踪差异。

## 实测与验收证据

- 约束核对：
  - 未修改 `vendor/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`App.tsx`。
  - 未执行 `git commit`。
- 目标文件规模（只读统计）：
  - `nsh/workbench/src/syncCompat.ts`: 672 lines
  - `nsh/packages/venire-ui/src/components/settings/VenireSyncStatusCard.tsx`: 569 lines
  - `vendor/ptilo/rust/crates/ptilo-engine/src/local_extended/sync_config.rs`: 236 lines
  - `vendor/ptilo/rust/crates/ptilo-engine/src/local_extended/sync_snapshot.rs`: 875 lines
  - `vendor/ptilo/rust/crates/ptilo-engine/src/cloud_and_oauth.rs`: 878 lines
  - `vendor/ptilo/rust/crates/ptilo-engine/src/cloud_and_oauth/delta.rs`: 332 lines
  - `vendor/ptilo/rust/crates/ptilo-engine/src/cloud_and_oauth/privacy.rs`: 73 lines
  - `vendor/ptilo/rust/crates/ptilo-engine/src/ptilo_compat_sync/envelope.rs`: 717 lines
- Zeron 连接检查：
  - 命令：`/Users/glow/.local/zeron-cli/zeron status`
  - 退出码：`0`
  - 结果：`Data dir: /Users/glow/.zeron` / `Mode: synced` / `Engine: running (pid 695)` / `IPC: not listening on 127.0.0.1:27654`
- 4-Panel Parity / Motion Keyframe Filmstrip：`N/A`（纯只读 JSON 字段契约核对任务，无 UI 改动）。
- 校验状态：`VERIFIED`（针对只读字段核对证据完整；不涉及运行时 UI 构建验证）。

## 总体一致率汇总

| 核对维度 | `vendor/ptilo` 基准来源 | 基准字段数 | `syncCompat.ts` 一致率 | `VenireSyncStatusCard.tsx` 一致率 | 备注 |
| --- | --- | --- | --- | --- | --- |
| 同步配置键（非敏感） | `sync_config.rs` (`load_sync_config` 26 默认 + `save` 2 条件键) | 28 | **28/28 (100.0%)** | **17/28 (60.7%)** | 卡片未暴露 11 个 `include*`/`syncInclude*` 勾选开关 |
| v2 快照元数据键 | `sync_snapshot.rs` + `cloud_and_oauth.rs` | 8 | **8/8 (100.0%)** | N/A（UI 不直接解析快照） | 完全一致 |
| v2 快照领域键 | `sync_snapshot.rs::build_cloud_sync_snapshot_json_with_dict` | 23 | **23/23 (100.0%)** | N/A | 反而比 `cloud_and_oauth.rs` / `delta.rs` 多包含 `curationFolders`（后者 22/23） |
| v4 CMP 信封顶层键 | `ptilo_compat_sync/envelope.rs::build_cmp_sync_envelope_value` | 37 | **25/37 (67.6%)** | N/A | 其余 12 键未被列入规范集合，但会经 `preservedUnknownKeys` 原样保留 |

> 注：旧 Kotlin `CloudSyncSettings.kt`（`vendor/ptilo/core/domain/.../CloudSyncSettings.kt`）的默认值（`WEBDAV`、`autoEnabled=true`、`intervalMinutes=15`、`includeAccount=true`、`https://dav.jianguoyun.com/dav/`）与现行 Rust `sync_config.rs`（`NONE`、`false`、`60`、`false`、`""`）不同；`syncCompat.ts` 与 Rust 权威实现 `sync_config.rs` 100% 对齐。

## 逐字段核对明细

### 1. 同步配置字段（`sync_config.rs` vs `syncCompat.ts` vs `VenireSyncStatusCard.tsx`）

| 字段名 | `vendor/ptilo` 默认值/来源 | `syncCompat.ts` | `VenireSyncStatusCard.tsx` | 一致性 |
| --- | --- | --- | --- | --- |
| `provider` | `"NONE"` | `"NONE"` | `provider` prop | 一致 |
| `webDavUrl` | `""` | `""` | `webDavUrl?` prop | 一致 |
| `webDavRemotePath` | `"/Ptilo/ptilo-sync.json"` | `"/Ptilo/ptilo-sync.json"` | `webDavRemotePath?` prop | 一致 |
| `webDavUsername` | `""` | `""` | `webDavUsername?` prop | 一致 |
| `hasWebDavPassword` | `false`（`flags()` 计算） | `false` | `hasWebDavPassword?` prop | 一致 |
| `githubRepo` | `""` | `""` | `githubRepo?` prop | 一致 |
| `githubBranch` | `"main"` | `"main"` | `githubBranch?` prop | 一致 |
| `githubFilePath` | `"ptilo-sync.json"` | `"ptilo-sync.json"` | `githubFilePath?` prop | 一致 |
| `githubUseCli` | 条件键（`save()` 写入） | `false` | `githubUseCli?` prop | 一致 |
| `githubUseVault` | 条件键（`save()` 写入，开启时清 `githubUseCli`） | `false`（同规则） | `githubUseVault?` prop | 一致 |
| `hasGithubToken` | `false`（`flags()` 计算） | `false` | `hasGithubToken?` prop | 一致 |
| `conflictPolicy` | `"MERGE_THREE_WAY"` | `"MERGE_THREE_WAY"` | `conflictPolicy` prop | 一致 |
| `autoEnabled` | `false` | `false` | `autoEnabled` prop | 一致 |
| `intervalMinutes` | `60`（钳制 `[15, 360]`） | `60`（钳制 `[15, 360]`） | `intervalMinutes` prop（钳制 `[15, 360]`） | 一致 |
| `includeDownloadsInZip` | `false` | `false` | **缺失** | 卡片缺失 |
| `includeAccount` | `false` | `false` | **缺失** | 卡片缺失 |
| `includeWidgetLayouts` | `true` | `true` | **缺失** | 卡片缺失 |
| `syncIncludeSettings` | `true` | `true` | **缺失** | 卡片缺失 |
| `syncIncludeSearchPresets` | `true` | `true` | **缺失** | 卡片缺失 |
| `syncIncludeHistory` | `true` | `true` | **缺失** | 卡片缺失 |
| `syncIncludeWatchLater` | `true` | `true` | **缺失** | 卡片缺失 |
| `syncIncludeMutes` | `true` | `true` | **缺失** | 卡片缺失 |
| `syncIncludeCollections` | `true` | `true` | **缺失** | 卡片缺失 |
| `syncIncludeTagDictionary` | `true` | `true` | **缺失** | 卡片缺失 |
| `syncIncludeEmojiReactions` | `true` | `true` | **缺失** | 卡片缺失 |
| `lastTimestamp` | `0` | `0` | `lastTimestamp?` prop | 一致 |
| `lastSummary` | `""` | `""` | `lastSummary?` prop | 一致 |
| `widgetBoardCount` | `count_widget_boards()` | `0` | `widgetBoardCount?` prop | 一致（注：卡片未在 UI 渲染该计数） |

> 密钥输入键 `webDavPassword` / `githubToken` 在 `sync_config.rs::save()` 中写入 `__sync_secrets__` 并由 `flags()` 移除，在 `syncCompat.ts::normalizeSyncConfig()` 中同样被显式剥离，语义一致。

### 2. v2 快照元数据键（8/8 = 100.0%）

| 字段名 | `vendor/ptilo` | `syncCompat.ts` (`CANONICAL_SYNC_META_KEYS`) | 一致性 |
| --- | --- | --- | --- |
| `version` | 写入 `2` | 集合内，输出写 `2` | 一致 |
| `timestamp` | 写入 `now_ms` | 集合内，输出写 `nowMs` | 一致 |
| `exportedAt` | `read`/比较兼容时间戳 | 集合内，`readTimestamp()` 兼容 | 一致 |
| `settings` | 对象 map | 集合内，逐键三路合并 | 一致 |
| `settingsUpdatedAt` | `settings` 键级时间戳 map | 集合内，逐键保留最大值 | 一致 |
| `settingsJson` | 旧版兼容设置 JSON 字符串 | 集合内 | 一致 |
| `widgetBoards` | 小组件布局对象 | 集合内，参与合并 | 一致 |
| `widgetBoardsUpdatedAt` | 小组件布局时间戳 | 集合内，取 `Math.max` | 一致 |

### 3. v2 快照领域键（23/23 = 100.0%）

全部 23 键在 `sync_snapshot.rs` 与 `syncCompat.ts::CANONICAL_SYNC_DOMAINS` 中均 1:1 对应：
`searchPresets`、`searchHistory`、`favoriteTags`、`history`、`watchLater`、`mutes`、`collections`、`curationFolders`、`presetCollections`、`quickReviewStates`、`workspaces`、`feedProgress`、`keeps`、`bookmarkStates`、`subscriptions`、`readerArchive`、`workspaceBubbles`、`discoveryProfile`、`providerVisibility`、`feedLayouts`、`presetInspector`、`tagDictionaryUser`、`emojiReactions`。

- **额外发现（`vendor/ptilo` 内部漂移）**：`curationFolders` 已在 `sync_snapshot.rs` 的导出与恢复路径中出现，且已纳入 `syncCompat.ts`，但在 `vendor/ptilo/.../cloud_and_oauth.rs::merge_sync_snapshots` 循环和 `cloud_and_oauth/delta.rs::domains` 中均缺失（仅列 22 个领域）。

## 缺失字段与差异汇总表

| 层级 | 字段 / 规则 | 现状 | 风险等级 | 建议处理 |
| --- | --- | --- | --- | --- |
| `VenireSyncStatusCard.tsx` props | `includeDownloadsInZip`, `includeAccount`, `includeWidgetLayouts`, `syncIncludeSettings`, `syncIncludeSearchPresets`, `syncIncludeHistory`, `syncIncludeWatchLater`, `syncIncludeMutes`, `syncIncludeCollections`, `syncIncludeTagDictionary`, `syncIncludeEmojiReactions`（共 11 项） | 状态卡未声明/渲染这些开关 | 低（状态卡定位为概览与快速操作） | 若后续需要完整同步域配置，新建独立的 Domain Toggles 子卡或扩展 settings 页面，勿塞满 `VenireSyncStatusCard` |
| `VenireSyncStatusCard.tsx` 渲染 | `widgetBoardCount` | 已声明 prop 但组件内部未渲染 | 低 | 可在 `~/.freya` 摘要或状态行按需展示 |
| `syncCompat.ts` vs v4 CMP 信封 | `schemaVersion`, `app`, `deviceId`, `contentFingerprint`, `browseHistory`, `mutedTags`, `allowTags`, `mutedUsers`, `mutedWorks`, `gestureCommandsJson`, `pinnedAuthors`, `comicReaderArchive`（共 12 项） | 未在 `CANONICAL_SYNC_META_KEYS` / `CANONICAL_SYNC_DOMAINS` 显式声明，但合并时会作为未知顶层键原样保留并计入 `preservedUnknownKeys` | 中（`browseHistory` / `mutedTags` / `mutedUsers` / `mutedWorks` 是 v2 领域 `history` / `mutes` 的 v4 别名） | 若未来直接在 TSX 侧读写 v4 信封，应补别名归一化；仅经 Rust `ptilo_compat_sync` 时已由 Rust 归一化 |
| `syncCompat.ts` 敏感键过滤 (`isSensitiveSyncKey`) | `ptiloAccount`, `sessionId`, `syncSecrets`, `syncConfig`（漏网） | `vendor/ptilo/.../privacy.rs` 会剔除，但 `syncCompat.ts::SENSITIVE_KEY_PATTERNS` 未收录 | **中-高** | 建议在 `syncCompat.ts` 补齐 `ptiloaccount`、`sessionid`、`syncsecrets`、`syncconfig` |
| `syncCompat.ts` 敏感键过滤误伤 | `shapeToken` | `privacy.rs` 显式放行 `shapeToken`（UI 形状令牌非凭证），但 `syncCompat.ts` 因包含子串 `"token"` 会误删 | **中** | 建议在 `isSensitiveSyncKey()` 增加 `lower === "shapetoken"` 豁免（对齐 `privacy.rs`） |
| `vendor/ptilo` 内部一致性 | `curationFolders` | `sync_snapshot.rs` 有导出/恢复，但 `cloud_and_oauth.rs` 合并循环与 `delta.rs::domains` 缺失 | 中（仅记录，遵循不动 `vendor/` 约束） | 由上游 `vendor/ptilo` 维护者在独立 PR 中补入 |

## 涉及改动文件

- 新增：`nsh/migration/handoffs/20261229-r71_hel-sync-diff.md`

## 需要对方处理的事项 / 共享文件变更单

- [ ] 如需修复 `syncCompat.ts` 的 `isSensitiveSyncKey` 漏网（`ptiloAccount`/`sessionId`/`syncSecrets`/`syncConfig`）与 `shapeToken` 误伤，请派发后续修复任务。
- [ ] `vendor/ptilo` 中 `curationFolders` 在 `cloud_and_oauth.rs` / `delta.rs` 的缺失由上游维护侧评估处理。
