# [V29-R238G-HEL-NSH-58] NSH-58 只读盘点与独立交接（同步体系原版 100% 兼容移植）

- **From**: `hel` (`[V29-R238G-HEL-NSH-58]`)
- **To**: `coordinator` / `neon`
- **Card**: `NSH-58` (`backlog/tasks/nsh-58 - 同步体系原版兼容移植-一致字段-扩展JSON合并-单数据目录.md`)
- **Status**: `AUDIT_COMPLETE / NOT_VERIFIED`（只读盘点完成；缺 `cargo` / `nsh test` 通过及真实截图对比证据，不得标为 `VERIFIED`）
- **Date**: `2026-12-31 09:14`
- **Dependencies**: `NSH-32`, `NSH-48`（卡片原状态：`To Do`, `priority: high`, `labels: [nsh, sync, webdav, freya, compat, p0]`）
- **Write Scope**: 仅新增本独立交接文件，未修改 `vendor/`、`App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/` 或任何源码文件；未执行 `git commit`。

## 1. 关键发现与逐字段差异清单

### 1.1 配置模型对比（`vendor/ptilo/.../sync_config.rs` vs NSH）

- **基准来源**：
  - `vendor/ptilo/rust/crates/ptilo-engine/src/local_extended/sync_config.rs`
  - `nsh/workbench/src/syncCompatHelpers.ts`（r177 从 `syncCompat.ts` 拆分出 18 个 helper 导出）
  - `nsh/workbench/src/syncCompat.ts`（保留 3-way 合并与 `~/.freya/` 单目录校验）
  - `nsh/workbench/src/ptiloSyncClient.ts`（简化版客户端适配层）
  - `nsh/workbench/ext/venire-breeze-ffi/src/sync_ops.rs`（**Rossi/Breeze** WebDAV/S3 同步适配器，与 Ptilo canonical 协议不同）

| 维度 | `vendor/ptilo` `sync_config.rs` | `syncCompatHelpers.ts` | `ptiloSyncClient.ts` | `venire-breeze-ffi/src/sync_ops.rs` | 结论 / 风险 |
| --- | --- | --- | --- | --- | --- |
| 默认配置键数 | 26 个默认字面量键（`save()`/`load_sync_config()` 另处理 `githubUseCli`/`githubUseVault` 互斥；`flags()` 移除明文密码/token 并注入 `hasWebDavPassword`/`hasGithubToken`） | **28 个键**（`DEFAULT_CANONICAL_SYNC_CONFIG` = 26 个字面量 + `githubUseCli: false` + `githubUseVault: false`） | 简化子集，混用别名 | 走 `breeze_core::sync::SyncConfig`（`syncSettings`, `syncPlugins`, `autoSync`, `intervalSeconds`） | `syncCompatHelpers.ts` 覆盖完整；`sync_ops.rs` 属 Rossi/Breeze 协议，不可与 Ptilo 混用 |
| Provider 枚举 | `"NONE" \| "WEBDAV" \| "GITHUB"` | 与原版对齐 | `"local" \| "webdav" \| "s3"` | `breeze_core` service（WebDAV / S3，排除 `breeze-server`） | **`ptiloSyncClient.ts` 存在明显 schema 漂移**，需与原版枚举对齐 |
| 自动同步与路径键 | `autoEnabled`, `webDavRemotePath`, `webDavUrl`, `lastTimestamp`, `lastSummary` | 与原版对齐 | 读取 `config.autoSync ?? config.enabled`、`config.remotePath ?? config.webdavBaseUrl`、`obj.lastSyncedAt ?? obj.lastSyncAt`、`obj.lastError ?? obj.error` | `autoSync` / `intervalSeconds` | 需在 Rust 适配边界或 `ptiloSyncClient.ts` 统一映射到 canonical 键，避免双写/丢字段 |
| `syncInclude*` 开关 | 8 个（默认全 `true`，镜像至 `cloudSync.<key>`）：`syncIncludeSettings`, `syncIncludeSearchPresets`, `syncIncludeHistory`, `syncIncludeWatchLater`, `syncIncludeMutes`, `syncIncludeCollections`, `syncIncludeTagDictionary`, `syncIncludeEmojiReactions` | 8 个（Node 实测 `includeKeys: 8`） | 未完整映射 | N/A（仅 `syncSettings`/`syncPlugins`） | 一致 |
| 同步域 (`domains`) | 含 `curationFolders` 等 23 域 | **23 域**（Node 实测 `domains: 23`） | N/A | N/A | 一致 |
| `CANONICAL_SYNC_META_KEYS` | 8 元数据键（`version`, `timestamp`, `exportedAt`, `settings`, `settingsUpdatedAt`, `settingsJson`, `widgetBoards`, `widgetBoardsUpdatedAt`） | Node 实测 `syncCompatHelpers.ts` 未直接导出（`metaKeys: undefined`），位于 `syncCompat.ts` | N/A | N/A | 保持单源导出即可，无需重复搬迁 |

### 1.2 隐私与凭据剥离差异（`privacy.rs` vs `syncCompatHelpers.ts` — Node 实测确认）

`vendor/ptilo/rust/crates/ptilo-engine/src/cloud_and_oauth/privacy.rs` 与 `syncCompatHelpers.ts` 存在 **3 项实质漂移**，已通过 Node 26.15.0 直接导入 `syncCompatHelpers.ts` 实测复现：

| 检查项 | `privacy.rs` 规则 | `syncCompatHelpers.ts` 实测结果 | 影响 |
| --- | --- | --- | --- |
| `ptiloAccount` | 精确拦截（小写去 `-`/`_`） | `isSensitiveSyncKey("ptiloAccount") === false`；对象壳 `{"user":"alice"}` 残留 | 账号非敏感元信息可能随快照泄漏 |
| `sessionId` | 精确拦截 | `isSensitiveSyncKey("sessionId") === false`；`"sessionId":"abc"` 残留 | 会话 ID 未被剥离 |
| `syncConfig` | 精确拦截 | `isSensitiveSyncKey("syncConfig") === false`；空对象 `"syncConfig":{}` 残留 | 配置壳残留，破坏与原版内容指纹一致性 |
| `shapeToken` | 显式豁免（`k != "shapetoken"`） | `isSensitiveSyncKey("shapeToken") === true`；被误删 | 误删 M3E 形状令牌，导致样式同步丢失 |
| `settingsJson` 内嵌 JSON 字符串 | 递归解析以 `{`/`[` 开头的 JSON 字符串并脱敏，仅在发生变更时写回（保持指纹） | 原样保留 `"settingsJson":"{\"apiKey\":\"k123\",\"theme\":\"dark\"}"` | **高风险**：内嵌 `apiKey` 明文未被剥离 |
| `hasWebDavPassword` / `hasGithubToken` | `flags()` 显式注入 | 均返回 `false`（豁免） | 一致 |

实测原始输出：
```text
helperExports: 18
defaultConfigKeys: 28
domains: 23
metaKeys: undefined
includeKeys: 8
isSensitive_ptiloAccount: false
isSensitive_sessionId: false
isSensitive_syncConfig: false
isSensitive_shapeToken: true
isSensitive_hasWebDavPassword: false
isSensitive_hasGithubToken: false
stripped: {"ptiloAccount":{"user":"alice"},"sessionId":"abc","syncConfig":{},"settingsJson":"{\"apiKey\":\"k123\",\"theme\":\"dark\"}"}
```

## 2. 合并与快照不变量（`sync_snapshot.rs` vs `syncCompat.ts`）

- **`vendor/ptilo/.../sync_snapshot.rs` 不变量**：
  - 写入前强制 `pre_sync_apply` 安全备份。
  - 增量应用走 `DELTA_APPLY_KEY`，并保留 `local_dirty_during_sync` in-flight CAS 保护与 `overwritten_settings` 追踪。
  - 三方基准元数据：`__sync_base_snapshot__`、`__sync_local_base_snapshot__`、`__sync_hlc_watermark__`。
  - `settingsJson` 仅在 `captured_local.is_none()` 时作为回退。
  - v4 别名回退：`browseHistory` -> `history`；`mutedTags`/`mutedUsers`/`mutedWorks` -> `mutes`。
  - 哈希与导出前统一执行 `strip_cloud_credentials`。
- **`syncCompat.ts::mergeSyncSnapshotsCompat` 不变量**：
  - 固定输出 `version: 2`、`timestamp: nowMs`，支持 `NO_OP` / `PUSH` / `PULL` / `MERGE` 方向。
  - 防覆盖保护：远端省略 settings/domains 时不清空本地。
  - 仅当字段等于 `base` 时允许对端删除生效。
  - `widgetBoardsUpdatedAt` 仅在 `widgetBoards` 存在时写入。
  - 前向兼容：完整保留未知顶层/嵌套键（含 12 个 v4 CMP 信封键：`schemaVersion`, `app`, `deviceId`, `contentFingerprint`, `browseHistory`, `mutedTags`, `allowTags`, `mutedUsers`, `mutedWorks`, `gestureCommandsJson`, `pinnedAuthors`, `comicReaderArchive`）。

## 3. 单数据目录（`~/.freya/`）核查

- `FREYA_SHARED_PATHS` 约定单根 `~/.freya`（含 `manifest.json`、`projects/ptilo/database/ptilo_rust.db`、`projects/rossi`、`shared/metadata/download_roots.json`、`shared/models/manifest.json`）。
- `validateSingleFreyaDataRoot` 拒绝空路径、`..` 遍历、`.freya2`、`.freya-backup`、`.venire-nsh`，兼容 `~/.freya`、`*/.freya` 及 Windows 反斜杠子路径。
- Grep 核查结果：
  - `nsh/workbench/src` 搜索 `.venire-nsh` -> **0 命中**。
  - `nsh/workbench/src` 搜索 `.nsh/` -> **4 命中**（全部为类型声明注释 `.nsh/types/nsh/*.d.ts`，无运行时数据目录）。
  - `nsh/packages/venire-ui/src` 搜索 `.nsh/` -> **5 命中**（全部为类型声明注释与 `media_player_controls_contract.ts` 注释引用，无运行时数据目录）。

## 4. 最小 Rust Core 下沉建议

`core/venire_sync_core`（`edition = "2024"`, `GPL-3.0-or-later`）当前依赖极轻（`reqwest`, `reqwest-middleware`, `reqwest_dav`, `serde-xml-rs`, `url`, `thiserror`, `tokio`），无 FRB/JVM/i18n 依赖，仅包含 WebDAV 传输与路径/XML 工具（`lib.rs`, `path.rs`, `webdav.rs`）。建议最小下沉范围：

1. **凭据剥离单一真源（优先级 P0）**：将 `privacy.rs::private(key)` 与 `strip_cloud_credentials`（含 depth `<= 128` 限制与嵌套 `{`/`[` JSON 字符串递归脱敏、`shapetoken` 豁免、`ptiloAccount`/`sessionId`/`syncConfig` 精确拦截）抽离至纯 Rust 模块（或 `core/venire_sync_core` 新增 feature-gated/零 IO 模块），NSH 端复用同一语义，避免 TS 手写正则继续漂移。
2. **明确双协议边界**：保持 `nsh/workbench/ext/venire-breeze-ffi/src/sync_ops.rs` 仅服务 Rossi/Breeze WebDAV/S3 协议；Ptilo 侧 `ptiloSyncClient.ts` 对齐 `sync_config.rs` 的 28 键模型与 `"NONE" | "WEBDAV" | "GITHUB"` 枚举，禁止用 `autoSync`/`remotePath`/`s3` 隐式覆盖 canonical 键。
3. **单数据目录常量下沉**：在 `core/venire_sync_core::path` 补充纯函数 `is_valid_freya_data_root`，供桌面/移动端与 NSH 测试共用同一路径校验规则。
4. **TS 侧最小修复（交由 Neon/落地组实施）**：补齐 `syncCompatHelpers.ts` 对 `ptiloAccount`/`sessionId`/`syncConfig` 的拦截、豁免 `shapeToken`、以及对 `settingsJson` 的递归脱敏，并补充回归单测。

## 5. 可执行验证记录与阻塞

| 命令 | 退出码 | 结果 / 阻塞说明 |
| --- | --- | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 695)`，但 `IPC: not listening on 127.0.0.1:27654`（无法通过 Zeron IPC 驱动宿主终端/截图） |
| `ls -la /Users/glow/.cargo /Users/glow/.rustup` | `0` | 沙箱返回 `Operation not permitted`，无法在 `client:run_command` 内直接调用 `cargo` |
| `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline SyncCompat.test.tsx SyncMergeEdge.test.tsx SyncSettingsParity.test.tsx VenireSyncStatusCard.test.tsx Nsh58SyncFieldParity.test.ts` | `1` | `error run cargo metadata: No such file or directory (os error 2)` |
| `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path /Users/glow/Base/Code/Freya/Venire/core/venire_sync_core/Cargo.toml --offline` | `127` | `/bin/sh: cargo: command not found` |
| `/opt/homebrew/bin/node --experimental-strip-types -e '... import * as compat from ".../syncCompat.ts"'` | `1` | `ERR_MODULE_NOT_FOUND`（`syncCompat.ts` 内部相对导入 `./syncCompatHelpers` 无 `.ts` 后缀） |
| `/opt/homebrew/bin/node --experimental-strip-types -e '... import * as h from ".../syncCompatHelpers.ts"'` | `0` | **实测通过**，复现上述 3 项敏感键/递归脱敏漂移 |

- **四联图截图 (`compare_parity.py`)**：`N/A`（本任务为只读盘点与独立交接，且 Zeron IPC `127.0.0.1:27654` 未监听，未采集真实 Flutter/NSH 截图）。
- **其他工具超时说明**：`find_by_name *VenireSyncStatusCard*` 与 `grep_search "function VenireSyncStatusCard"` 在 25s 客户端超时后未重试。

## 6. 剩余步骤（供 Neon / 调度者落地）

1. 在宿主非沙箱环境（或 Zeron IPC 恢复监听后）执行：
   - `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path /Users/glow/Base/Code/Freya/Venire/core/venire_sync_core/Cargo.toml --offline`
   - `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline SyncCompat.test.tsx SyncMergeEdge.test.tsx SyncSettingsParity.test.tsx VenireSyncStatusCard.test.tsx Nsh58SyncFieldParity.test.ts`
2. 修复 `syncCompatHelpers.ts` 的 3 项脱敏漂移（拦截 `ptiloAccount`/`sessionId`/`syncConfig`、豁免 `shapeToken`、递归脱敏 `settingsJson`）并对齐 `ptiloSyncClient.ts` 与 canonical 键。
3. 视需要采集真实 Flutter/NSH 同步设置页四联图（`uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py ...`），记录 MAE / Match(<=12)，再决定是否更新 `NSH-58` 状态。
