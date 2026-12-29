---
id: 20261229-r81_hel-nsh58-sync-audit
from: r81-hel
to: coordinator
task: NSH-58
type: handoff
status: open
created: 2026-12-29 07:17
---

## 摘要

已完成对 `backlog/tasks/nsh-58 - 同步体系原版兼容移植-一致字段-扩展JSON合并-单数据目录.md` 的只读全面核查（零源码改动、未碰 `vendor/`、未碰共享热点 `theme.json` / `venire-ui/src/index.ts` / `ledger/`、未 `git commit`）。`syncCompat.ts` 的 28 个同步配置键、8 个 v2 元数据键、23 个领域键及单数据目录 `~/.freya/` 约束均已对齐，但通过 Node 实测复现了 `isSensitiveSyncKey` 漏网/误伤、`settingsJson` 嵌套 JSON 字符串未递归脱敏、`VenireSyncStatusCard.tsx` 11 项开关缺口，以及 `nsh` / `cargo` 工具链受沙盒拦截待宿主复跑等剩余缺口。

## 实测与验收证据

- 约束核对：
  - 未修改任何源码文件、`vendor/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`App.tsx`。
  - 未执行 `git commit`，未写 `done_queue.jsonl`。
- 文件行数核对（`wc -l`，均满足 `App.tsx <= 600` 与自有文件 `<= 1000`）：
  - `nsh/workbench/App.tsx`: `437` 行
  - `nsh/workbench/src/syncCompat.ts`: `672` 行
  - `nsh/packages/venire-ui/src/components/settings/VenireSyncStatusCard.tsx`: `569` 行
  - `nsh/workbench/SyncCompat.test.tsx`: `237` 行
  - `nsh/workbench/SyncMergeEdge.test.tsx`: `481` 行
  - `nsh/workbench/SyncSettingsParity.test.tsx`: `381` 行
  - `nsh/workbench/VenireSyncStatusCard.test.tsx`: `140` 行
- Zeron CLI 状态检查：
  - 命令：`/Users/glow/.local/zeron-cli/zeron status`（exit code `0`）
  - 输出：`Data dir: /Users/glow/.zeron` / `Mode: synced` / `Engine: running (pid 695)` / `IPC: not listening on 127.0.0.1:27654`
- 沙盒工具链可用性探测：
  - `ls -la /Users/glow/.nsh/bin/nsh /Users/glow/.cargo/bin/cargo`：`~/.nsh/bin/nsh` 返回 `Operation not permitted`；`~/.cargo/bin/cargo` 为 `No such file or directory`；`which nsh cargo` 无结果。
  - 因此 `nsh check --offline`、`nsh test ...` 与 `cargo test --manifest-path core/venire_sync_core/Cargo.toml --offline` **待宿主复跑**。
- Node v26.15.0 原生 TypeScript 实测（`/opt/homebrew/bin/node --experimental-strip-types` 直接导入 `nsh/workbench/src/syncCompat.ts`，exit code `0`）：
  - `configKeyCount`: `28`、`metaKeyCount`: `8`、`domainCount`: `23`。
  - `mergeSyncSnapshotsCompat` 双向合并实测通过：`settings["ext.localOnly"]`、`settings["ext.remoteOnly"]`、`extTop`（`{a:1,b:2,c:3}`）、`futureLocal`、`futureRemote`、`curationFolders` 均完整保留；`direction: "MERGE"`。
  - `normalizeSyncConfig({ provider: "GITHUB", githubUseVault: true, githubUseCli: true, unknownFutureCfg: 42 })` 实测通过：`githubUseVault: true`、`githubUseCli: false`（与 `sync_config.rs` 互斥语义一致）、`unknownFutureCfg: 42` 原样保留。
  - `isSensitiveSyncKey` 实测（对照 `vendor/ptilo/rust/crates/ptilo-engine/src/cloud_and_oauth/privacy.rs`）：
    - `ptiloAccount`: `false`（**漏网**；虽嵌套 `accessToken` 被剥离，但顶层 `ptiloAccount: {}` 空壳仍留在 `merged` 与 `preservedUnknownKeys`）
    - `sessionId`: `false`（**漏网**）
    - `syncConfig`: `false`（**漏网**）
    - `syncSecrets`: `true`（**已命中** `"secret"` 子串；更正 R71 静态核查将其列入漏网的表述）
    - `shapeToken`: `true`（**误伤**；`privacy.rs` 显式豁免 `shapetoken`）
    - `hasWebDavPassword`: `false`、`hasGithubToken`: `false`、`webDavPassword`: `true`（正确）
  - `validateSingleFreyaDataRoot` 实测通过：`~/.freya` 与 `~/.freya/projects/ptilo/database/ptilo_rust.db` 返回 `valid: true`；`/Users/glow/.freya/../.venire-nsh`、`/Users/glow/.venire-nsh` 与空字符串均返回 `valid: false`。
- 平行 NSH 数据目录源码扫描（`nsh/workbench/src`、`nsh/packages/venire-ui/src`）：
  - 仅 1 处命中 `/.nsh/`，位于 `nsh/packages/venire-ui/src/components/media/media_player_controls_contract.ts:6` 注释中（引用类型文件 `nsh/workbench/.nsh/types/nsh-m3.d.ts`），**无平行运行时数据目录**。
- `VenireSyncStatusCard.tsx` 键覆盖核对（Python 正则实测）：
  - 覆盖 `17/28`（`60.7%`）；缺失 11 项 `include*`/`syncInclude*` 开关：`includeDownloadsInZip`、`includeAccount`、`includeWidgetLayouts`、`syncIncludeSettings`、`syncIncludeSearchPresets`、`syncIncludeHistory`、`syncIncludeWatchLater`、`syncIncludeMutes`、`syncIncludeCollections`、`syncIncludeTagDictionary`、`syncIncludeEmojiReactions`。
  - `widgetBoardCount` 仅出现 `1` 次（声明为 prop，组件 UI 未渲染）。
- 4-Panel Parity / Motion Keyframe Filmstrip：`N/A`（只读核查任务，且当前沙盒拦截 `~/.nsh` 与 Zeron IPC 未监听）。

## 三条兼容铁律剩余缺口盘点

### 1. 字段一致（配置键 / 卡片 props / 敏感键过滤）

| 位置 | 缺口 | 严重度 | 实测依据 |
| --- | --- | --- | --- |
| `syncCompat.ts::isSensitiveSyncKey` | 未拦截 `ptiloAccount`、`sessionId`、`syncConfig`（注意：`syncSecrets` 实测已命中） | 中-高 | Node 实测 `ptiloAccount: {}` 空壳残留于 `merged` 与 `preservedUnknownKeys` |
| `syncCompat.ts::isSensitiveSyncKey` | 误删 `shapeToken` | 中 | `privacy.rs:14` 显式豁免 `k != "shapetoken"`，但 TS 命中 `"token"` |
| `VenireSyncStatusCard.tsx` | 缺少 11 项 `include*`/`syncInclude*` 开关 props/UI | 低 | 状态卡定位为概览；若需完整配置建议另建 Domain Toggles 子卡 |
| `VenireSyncStatusCard.tsx` | `widgetBoardCount` 仅声明未渲染 | 低 | Python 扫描全文件仅 1 处命中 |

### 2. 扩展 JSON 合并（前向兼容 / 嵌套脱敏 / v4 信封）

| 位置 | 缺口 | 严重度 | 说明 |
| --- | --- | --- | --- |
| `syncCompat.ts::stripSyncCredentials` | 未递归解析 JSON 字符串值（如 `settingsJson`、嵌套序列化对象） | 中-高 | 对照 `privacy.rs:42-50`，原版会反序列化 `{...}` / `[...]` 字符串并脱敏后重编码 |
| `syncCompat.ts` vs v4 CMP 信封 | 未声明 12 个 v4 键（`schemaVersion`、`app`、`deviceId`、`contentFingerprint`、`browseHistory`、`mutedTags`、`allowTags`、`mutedUsers`、`mutedWorks`、`gestureCommandsJson`、`pinnedAuthors`、`comicReaderArchive`） | 中 | 合并时经 `preservedUnknownKeys` 原样保留，但若 TSX 直读 v4 信封需补别名映射 |
| `vendor/ptilo` 内部漂移 | `curationFolders` 在 `cloud_and_oauth.rs` 与 `delta.rs` 缺失（仅记录，不动 `vendor/`） | 中 | `syncCompat.ts` 已包含全部 23 域，高于前者 22 域 |

### 3. 单数据目录（`~/.freya/`）

| 检查项 | 状态 | 备注 |
| --- | --- | --- |
| `FREYA_SHARED_PATHS` 路径真源 | 通过 | 统一指向 `~/.freya/`（含 `manifest.json`、`ptilo_rust.db`、`rossi/`、`download_roots.json`、`models/manifest.json`） |
| 路径穿越与平行目录守卫 | 通过 | `validateSingleFreyaDataRoot` 实测拦截 `..`、`.venire-nsh`、空路径 |
| 源码平行数据目录扫描 | 通过 | 仅 1 处类型路径注释，零运行时第二目录 |
| `venire_sync_core` 实接状态 | 待核验 | `core/venire_sync_core` 已有 `path.rs` / `webdav.rs`；本轮未在 `nsh/workbench/src` 命中直接引用，需在宿主确认真实 NSH ↔ Rust 桥接与按钮触发链路 |

## 验证清单（待后续修复与宿主复跑）

- [ ] **AC #1 敏感键与字段收口**：在 `nsh/workbench/src/syncCompat.ts` 补齐 `ptiloaccount`、`sessionid`、`syncconfig` 拦截，增加 `lower === "shapetoken"` 豁免，并补充对应单测（同步校验 `syncSecrets` 保持拦截）。
- [ ] **AC #2 嵌套 JSON 字符串脱敏与合并单测**：评估是否在 `stripSyncCredentials` 对 `settingsJson` 等 JSON 字符串递归脱敏，并保留「原版载荷」「扩展未知字段」「双向合并保留未知字段不丢失」全量测试。
- [ ] **AC #3 单数据目录运行态复核**：在宿主运行态确认读写仅命中 `~/.freya/`，并确认 WebDAV / GitHub 同步按钮、冲突策略、自动同步开关、状态/错误/上次同步时间与重试反馈走通 `venire_sync_core`（或 Rust 同步引擎）。
- [ ] **AC #4 宿主必跑命令（沙盒拦截 `~/.nsh` 与缺少 `cargo`）**：
  ```bash
  cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
  CARGO_TARGET_DIR=/Volumes/BOX/nsh-target nsh check --offline
  CARGO_TARGET_DIR=/Volumes/BOX/nsh-target nsh test SyncCompat.test.tsx SyncMergeEdge.test.tsx SyncSettingsParity.test.tsx VenireSyncStatusCard.test.tsx
  CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test --manifest-path /Users/glow/Base/Code/Freya/Venire/core/venire_sync_core/Cargo.toml --offline
  ```
- [ ] **视觉门禁**：待宿主/Zeron IPC 就绪后补齐 `VenireSyncStatusCard` 真实 Flutter vs NSH 四联图对比（`Match(<=12px) >= 95%`），通过前 `NSH-58` 暂不标为 `VERIFIED`。

## 涉及改动文件

- 新增：`nsh/migration/handoffs/20261229-r81_hel-nsh58-sync-audit.md`

## 需要对方处理的事项 / 共享文件变更单

- [ ] 由后续修复任务处理 `syncCompat.ts` 的 `isSensitiveSyncKey`（漏网 3 项 + `shapeToken` 误伤）及 `settingsJson` 嵌套 JSON 字符串脱敏。
- [ ] 由具备 `~/.nsh` 与 `cargo` 权限的宿主环境执行上述 `nsh check --offline`、`nsh test` 与 `cargo test` 验证清单。
