---
id: 20261228-r53_neon-nsh58-sync-engine
from: neon-r53
to: coordinator
task: NSH-58
type: handoff
status: open
created: 2026-12-28 03:05
---

## 摘要

已完成 `NSH-58`（同步体系原版 100% 兼容核心模块与测试，Neon 冲刺 R53）的**真实 `~/.freya/` 数据库逐键核对、缺口补齐、前向兼容 JSON 双向合并验证及单数据目录读写校验**。

本轮在上一轮 r51 产出的基础上，直接以只读方式核对了真实 `/Users/glow/.freya/projects/ptilo/database/ptilo_rust.db` 中的 `__sync_config__`、`__sync_base_snapshot__` 及 8 条 `cloudSync.syncInclude*` KV 镜像，发现并修复了 **`syncCompat.ts` 缺失的 2 个真实原版字段**：`githubUseCli` 与 `githubUseVault`。修复后与真实 `~/.freya/` 配置键实现 **28 / 28 100% 精确对齐**。

严格遵守 `AGENTS.md`：未修改 `App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`，未执行 `git commit`。

## 三大兼容铁律核对与实测结果

### 1. 同步设置字段 100% 对齐（28 / 28 精确一致）

对照来源：
- `vendor/ptilo/rust/crates/ptilo-engine/src/local_extended/sync_config.rs`
- 真实 `/Users/glow/.freya/projects/ptilo/database/ptilo_rust.db`（`ptilo_settings_kv` 表 `__sync_config__`，共 **28** 键，只读校验未输出任何凭据/私密值）

本轮补齐：
- `githubUseCli: boolean`（默认 `false`；真实 `~/.freya/` 当前值为 `true`）
- `githubUseVault: boolean`（默认 `false`；真实 `~/.freya/` 当前值为 `false`）
- 在 `normalizeSyncConfig()` 中增加两个字段的布尔类型归一化保护。

全部 28 个字段与真实数据库逐项一致：
`autoEnabled`, `conflictPolicy`, `githubBranch`, `githubFilePath`, `githubRepo`, `githubUseCli`, `githubUseVault`, `hasGithubToken`, `hasWebDavPassword`, `includeAccount`, `includeDownloadsInZip`, `includeWidgetLayouts`, `intervalMinutes`, `lastSummary`, `lastTimestamp`, `provider`, `syncIncludeCollections`, `syncIncludeEmojiReactions`, `syncIncludeHistory`, `syncIncludeMutes`, `syncIncludeSearchPresets`, `syncIncludeSettings`, `syncIncludeTagDictionary`, `syncIncludeWatchLater`, `webDavRemotePath`, `webDavUrl`, `webDavUsername`, `widgetBoardCount`。

8 条 `cloudSync.*` KV 镜像在真实 `~/.freya/` 中全部存在并通过校验：`cloudSync.syncIncludeCollections`, `cloudSync.syncIncludeEmojiReactions`, `cloudSync.syncIncludeHistory`, `cloudSync.syncIncludeMutes`, `cloudSync.syncIncludeSearchPresets`, `cloudSync.syncIncludeSettings`, `cloudSync.syncIncludeTagDictionary`, `cloudSync.syncIncludeWatchLater`。

### 2. 前向兼容 JSON 双向合并（未知字段原样保留、零丢失）

- 真实 `~/.freya/` 的 `__sync_base_snapshot__` 共 **28 个顶层键**：
  - 元数据（7 键，另加可选 `exportedAt`）：`version`, `timestamp`, `settings`, `settingsJson`, `settingsUpdatedAt`, `widgetBoards`, `widgetBoardsUpdatedAt`
  - 标准域（21 键，另加 `curationFolders`, `discoveryProfile` 共 23 个）：`bookmarkStates`, `collections`, `emojiReactions`, `favoriteTags`, `feedLayouts`, `feedProgress`, `history`, `keeps`, `mutes`, `presetCollections`, `presetInspector`, `providerVisibility`, `quickReviewStates`, `readerArchive`, `searchHistory`, `searchPresets`, `subscriptions`, `tagDictionaryUser`, `watchLater`, `workspaceBubbles`, `workspaces`
- `mergeSyncSnapshotsCompat()` 实测验证：
  - 双向合并不丢失任意未知顶层字段（`unknownLocalTop`、`unknownRemoteTop` 原样保留）；
  - 嵌套未知对象 `extObj` 深度三路合并，双方新增不冲突子键（`localAdded`, `remoteAdded`, `nested.x`, `nested.y`）全部保留；
  - `settings` 内未知键值（`future.v1`, `local.extra`, `remote.extra`）原样保留并按三路合并/时间戳胜出；
  - 敏感键（`webDavPassword`, `githubToken`, `apiKey` 等）递归脱敏，永不泄漏至同步载荷。

### 3. 单一 `~/.freya/` 数据目录核验

- 实测读取真实 `/Users/glow/.freya/manifest.json`（`product: "Freya"`, `data_layout_version: 1`, `projects.ptilo.schema_version: 14`, `projects.rossi.schema_version: 5`, `projects.venire.schema_version: 1`）与 `/Users/glow/.freya/projects/ptilo/database/ptilo_rust.db`。
- `validateSingleFreyaDataRoot()` 放行 `~/.freya` 与真实子路径，拒绝平行数据目录 `/Users/glow/.venire-nsh` 与 `/Users/glow/.nsh-data`。

## 实测命令与退出码

- **Zeron CLI 状态**：`/Users/glow/.local/zeron-cli/zeron status` → exit code `0`（Data dir `/Users/glow/.zeron`, Mode `synced`, Engine `running (pid 47117)`, IPC `not listening on 127.0.0.1:27654`）。
- **Bun + 真实 `~/.freya/` SQLite 只读全量验证**：exit code `0`：
  - `ok: true`
  - `liveConfigKeyCount: 28` / `canonicalKeyCount: 28`
  - `liveSnapshotKeyCount: 28` / `canonicalDomainCount: 23`
  - `kvMirrorsVerified: 8`
  - `preservedUnknownKeys: ["extObj", "unknownLocalTop", "unknownRemoteTop"]`
  - `freyaRoot: "~/.freya"`
  - `clampChecks: [15, 60, 360]`
  - `strippedCheck: true`
- **只读边界检查**：`git status --short -- flutter vendor` → exit code `0`（仅既有 `? vendor/ptilo`，零改动 `flutter/` 与 `vendor/`）。
- **行数检查**：`nsh/workbench/src/syncCompat.ts`（615 行）、`nsh/workbench/SyncCompat.test.tsx`（237 行），均 `<= 1000` 行。
- **阻塞项（缺运行证据，不得标为 `VERIFIED`）**：
  1. 当前环境未找到 `nsh` 可执行文件（`/Users/glow/.local/bin/nsh` 与 `/Users/glow/.nsh/bin/nsh` 均不存在），未执行 `nsh test` 与 `nsh check --offline`。
  2. `cargo test --manifest-path core/venire_sync_core/Cargo.toml --offline` 受本地沙盒 `RUSTUP_HOME` 目录约束失败（exit code `1`：`could not create home directory: '/Users/glow/.rustup': File exists (os error 17)`）。
- **4-Panel Parity / Motion Keyframe Filmstrip**：`N/A`（纯同步契约、JSON 合并与单测任务，无 UI 改动）。

## 涉及改动文件

- `nsh/workbench/src/syncCompat.ts`（补齐 `githubUseCli`、`githubUseVault` 及布尔归一化保护）
- `nsh/workbench/SyncCompat.test.tsx`（补充 28 个真实 `~/.freya/` 配置键精确断言）
- `nsh/migration/handoffs/20261228-r53_neon-nsh58-sync-engine.md`（新建只追加交接报告）

## 待后续处理事项

- [ ] 在具备 `nsh` 与完整 `rustup`/`cargo` 权限的本地 runner 补跑：
  1. `nsh test nsh/workbench/SyncCompat.test.tsx`
  2. `nsh check --offline`
  3. `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test --manifest-path core/venire_sync_core/Cargo.toml --offline`
- [ ] 将 `syncCompat.ts` 中已验证的未知字段保留三路合并语义回灌至 `core/venire_sync_core` / `ptilo-engine`，实现 Rust 单一真源。
- [ ] 后续接线 `sync.*` RPC 时，将 `nsh/packages/venire-ui/src/components/settings/ptilo_sync_settings_pane.tsx` 中的占位默认路径 `"/venire/ptilo-sync"` 与枚举 `"local" | "webdav" | "s3"` 切换为 `CanonicalSyncConfig`。
