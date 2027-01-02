# [V29-R243F-HEL-VERIFY-NSH58] NSH-58 只读静态盘点（同步体系原版兼容移植）

- **From**: `hel` (`[V29-R243F-HEL-VERIFY-NSH58]`)
- **To**: `coordinator`
- **Card**: `NSH-58`（`backlog/tasks/nsh-58 - 同步体系原版兼容移植-一致字段-扩展JSON合并-单数据目录.md`，原状态：`To Do`，`priority: high`，`dependencies: [NSH-32, NSH-48]`）
- **Status**: `INVENTORY_COMPLETE / NOT_VERIFIED`（严格只读静态盘点完成；因本机磁盘仅 **4.9Gi** `<5Gi`，未执行任何 Cargo/nsh 构建或截图采样，严禁标为 `VERIFIED`）
- **Date**: `2027-01-01 18:48`
- **Unique Marker**: `V29-R243F-HEL-VERIFY-NSH58`
- **Write Scope**: 仅新增本独立交接文件，未修改任何源码、任务卡、`App.tsx`、`nsh/theme.json`、`nsh/migration/ledger/`、系统设置或 Telegram/Quill 会话。

## 1. 环境与只读边界核查

| 检查项 | 命令 | 退出码 | 实测结果 |
| --- | --- | ---: | --- |
| 磁盘可用空间 | `df -h /` | `0` | `/dev/disk3s1s1` `460Gi` 总量 / `4.9Gi` 可用（`<5Gi`，严格跳过构建与截图采样） |
| Zeron 状态 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 69143)`；`IPC: not listening on 127.0.0.1:27654` |
| `syncCompatHelpers.ts` 脱敏实测 | `/opt/homebrew/bin/node --experimental-strip-types -e '...'` | `0` | **实测复现** 3 类凭据脱敏漂移（见 §3.2） |
| Cargo / `nsh test` / 四联图截图 | 按本轮硬约束跳过 | N/A | 磁盘可用 `4.9Gi` `<5Gi`，严禁触发构建或截图采样 |

## 2. 最新 OpenSpec 与三条同步栈现状总览

当前仓库内并存 **三条独立同步协议栈**，不可混用：

| 同步栈 | 原版 / OpenSpec 依据 | Rust Core / 适配层现状 | NSH TS / TSX 现状 | 接线状态 |
| --- | --- | --- | --- | --- |
| **Ptilo Canonical v2（NSH-58 主目标）** | `vendor/ptilo/rust/crates/ptilo-engine/src/local_extended/sync_config.rs`、`cloud_and_oauth/privacy.rs` | `core/venire_sync_core/`（525L：仅 WebDAV 传输与路径/XML 工具）；`nsh/workbench/ext/venire-ptilo-native/src/facades.rs`（`PtiloSyncFacade` 暴露 `sync.status` / `sync.test` / `sync.now` / `sync.config.save`） | `syncCompatHelpers.ts`（291L）、`syncCompat.ts`（426L）、`ptiloSyncClient.ts`（202L）、`VenireSyncStatusCard.tsx`（591L）、`ptilo_sync_settings_pane.tsx`（218L） | **局部断开**：`syncCompat.ts` 未被任何运行时模块 import；`ptiloSyncClient.ts` 与原版 schema 漂移 |
| **Rossi / Breeze WebDAV·S3** | `vendor/rossi/lib/network/sync/`、`core/venire_state_core/src/domain/rossi_sync_config.rs`（449L） | `nsh/workbench/ext/venire-breeze-ffi/src/sync_ops.rs`（249L，排除 `breeze-server`）；`nsh/workbench/ext/venire-state-nshm/src/rossi.rs`（暴露 `MergeSettingsLww`、`MergePluginSync`） | `rossiSyncState.ts`（209L）、`RossiCloudSyncSettingsSection.tsx`（319L） | **已接通只读/脱敏桥接**（与 `NSH-114` 协同） |
| **Skwir via Rossi (`settings-sync`)** | `vendor/rossi/openspec/changes/sync-skwir-via-rossi/specs/settings-sync/spec.md`（2026-12-27 提交 `66a5d644`） | `core/venire_state_core/src/domain/skwir_settings_sync.rs`（**1,479L**，纯 Rust 零外部 crate / `std::fs` IO，含 5 个 OpenSpec 场景） | `nsh/workbench/src/skwirSettingsSyncContract.test.ts` | **未接线**：未接入 `app.rs` / `effect.rs` / `venire-state-nshm/src/rossi.rs` 与桌面文件 IO |

另：`core/venire_state_core/src/domain/account_sync.rs`（181L）提供无秘密的账号生命周期与同步状态机（`Idle` / `Syncing` / `Succeeded` / `Failed`）。

## 3. NSH-58 三条兼容铁律逐项盘点

### 3.1 设置字段一致性（`sync_config.rs` vs NSH）

- **`syncCompatHelpers.ts`**（291L）：
  - `DEFAULT_CANONICAL_SYNC_CONFIG` = **28 键**（对齐 `sync_config.rs` 的 26 个默认字面量 + `githubUseCli` / `githubUseVault` 互斥标志），provider 枚举 `"NONE" | "WEBDAV" | "GITHUB"`，conflictPolicy `"MERGE_THREE_WAY" | "PREFER_LOCAL" | "PREFER_REMOTE"`。
  - `SYNC_INCLUDE_KEYS` = **8 个**（均镜像 `cloudSync.<key>`），`CANONICAL_SYNC_DOMAINS` = **23 域**。
  - `intervalMinutes` 统一 clamp `[15, 360]`，默认值 `60`。
- **`ptiloSyncClient.ts`**（202L）**存在 schema 漂移**：
  - 将 provider 映射为 `"local" | "webdav" | "s3"`（而非 `"NONE" | "WEBDAV" | "GITHUB"`）。
  - 读取别名混用 `autoSync ?? enabled`、`remotePath ?? webdavBaseUrl`、`lastSyncedAt ?? lastSyncAt`、`lastError ?? error`，未完整映射 8 个 `syncInclude*` 与 `github*` 字段。
- **`VenireSyncStatusCard.tsx`**（591L）字段与 UI 已对齐 `CanonicalSyncConfig`（`"NONE" | "WEBDAV" | "GITHUB"`、三路合并策略按钮、自动同步开关、`~/.freya` 路径徽章、未知字段保留摘要），但**仅在注释中引用 `syncCompat.ts`**，未发现运行时 import。

### 3.2 扩展 JSON 合并与凭据剥离（`privacy.rs` vs `syncCompatHelpers.ts`）

- **`syncCompat.ts::mergeSyncSnapshotsCompat`**（426L）：支持 `NO_OP` / `PUSH` / `PULL` / `MERGE` 方向、防清空保护（远端空 settings/缺 domain 不擦除本地）、基于 `base` 的删除传播、以及未知顶层/嵌套字段原样保留（`preservedUnknownKeys`）。
- **实时 Node 验证复现 `syncCompatHelpers.ts` 与 `vendor/ptilo/.../privacy.rs` 的 3 类漂移**：

```json
{
  "defaultConfigKeys": 28,
  "domains": 23,
  "includeKeys": 8,
  "isSensitive_ptiloAccount": false,
  "isSensitive_sessionId": false,
  "isSensitive_syncConfig": false,
  "isSensitive_shapeToken": true,
  "stripped": {
    "ptiloAccount": { "user": "alice" },
    "sessionId": "abc",
    "syncConfig": {},
    "settingsJson": "{\"apiKey\":\"k123\",\"theme\":\"dark\"}"
  }
}
```

| 差异项 | 原版 `privacy.rs` | `syncCompatHelpers.ts` 实测 | 风险等级 |
| --- | --- | --- | --- |
| `ptiloAccount` / `sessionId` / `syncConfig` | 精确拦截（小写去 `-`/`_`） | 全部返回 `false`，对象壳/字段原样残留 | P0（破坏指纹一致性 / 泄漏会话元数据） |
| `shapeToken` | 显式豁免（`k != "shapetoken"`） | 返回 `true`，被误删 | P1（丢失 M3E 形状令牌） |
| `settingsJson` 内嵌 JSON 字符串 | 递归解析以 `{`/`[` 开头的字符串（depth `<=128`）并脱敏，仅在变更时写回 | 未递归解析，内嵌 `"apiKey":"k123"` 明文残留 | **P0 高危**（明文密钥可能写入云端快照） |

### 3.3 单一数据目录（`~/.freya/`）

- `FREYA_SHARED_PATHS` 固定 `~/.freya`、`manifest.json`、`projects/ptilo/database/ptilo_rust.db`、`projects/rossi`、`shared/metadata/download_roots.json`、`shared/models/manifest.json`。
- `validateSingleFreyaDataRoot` 拒绝空路径、`..` 穿越及非 `.freya` 平行目录。
- `grep -rn "\.venire-nsh" nsh/workbench/src/ nsh/packages/venire-ui/src/` 返回 **0 命中**（无第二套平行运行时数据目录）。

### 3.4 现有截图核查

仓库内已有的同步截图仅属于 **Rossi 云同步**（`NSH-96`）：
- `nsh/migration/screenshots/r240t_hel_nsh96/compare/rossi_cloud_sync_desktop_dark_4panel.png`
- `nsh/migration/screenshots/r240t_hel_nsh96/compare/rossi_cloud_sync_mobile_dark_4panel.png`
- `nsh/migration/screenshots/r240t_hel_nsh96/nsh/rossi_cloud_sync_{desktop_dark,desktop_light,mobile_dark}.png`

**尚无 Ptilo `VenireSyncStatusCard` / `ptilo_sync_settings_pane` 对应的 Flutter vs NSH 四联图**。

## 4. Rust Core / `nshm` 下沉边界与缺口

| 层级 | 当前已承担职责 | 建议下沉 / 保持边界（遵循纯 Rust Crux 铁律） |
| --- | --- | --- |
| `core/venire_sync_core`（525L） | `WebDavClient`、`normalize_remote_path`、`strip_to_managed_root`、`strip_xml_ns`；依赖极轻（无 FRB/JVM/i18n） | 新增纯 Rust 零 IO 模块作为单一真源：(1) `privacy.rs` 等价脱敏（含 depth `<=128` 与嵌套 JSON 字符串递归脱敏、`shapetoken` 豁免、`ptiloAccount`/`sessionId`/`syncConfig` 拦截）；(2) `is_valid_freya_data_root` 路径校验函数 |
| `core/venire_state_core` | `account_sync.rs`（181L）、`rossi_sync_config.rs`（449L）、`skwir_settings_sync.rs`（1,479L） | 拆解超 1,000 行的 `skwir_settings_sync.rs`（按 schema / merge / validation）；与 `NSH-114` 协同将 `skwir_settings_sync` 接入 `app.rs` / `effect.rs` |
| `nsh/workbench/ext/venire-ptilo-native` | `PtiloSyncFacade`（`sync.status` / `sync.test` / `sync.now` / `sync.config.save`） | 保持 canonical 28 键与 `"NONE" \| "WEBDAV" \| "GITHUB"` 协议直通，禁止在适配层把 Ptilo 字段折算成 `local/s3` |
| `nsh/workbench/ext/venire-state-nshm` | `rossi.rs` 暴露 `MergeSettingsLww`、`MergePluginSync` | 保持只读查询与领域事件分发；后续仅在 Rust Core 切片就绪后增量暴露 `skwir_settings_sync` |
| `nsh/workbench/ext/venire-breeze-ffi` | `sync_ops.rs`（249L）仅服务 Rossi/Breeze WebDAV/S3 | 维持与 Ptilo canonical v2 的协议隔离，不跨栈混写 |
| NSH TSX（`venire-ui`） | `VenireSyncStatusCard.tsx`（591L）、`ptilo_sync_settings_pane.tsx`（218L） | 仅保留展示、布局与交互派发；严禁在 TSX 复制同步状态机或敏感键正则 |

## 5. 可派发任务清单（按优先级排序）

1. **T1（P0 · 凭据脱敏单一真源与回归单测）**：在 `core/venire_sync_core`（或独立纯 Rust 模块）下沉 `strip_cloud_credentials` 规则，并同步修复 `nsh/workbench/src/syncCompatHelpers.ts`（拦截 `ptiloAccount`/`sessionId`/`syncConfig`、豁免 `shapeToken`、递归脱敏 `settingsJson` 内嵌 JSON 字符串）；补齐回归单测覆盖上述 3 类漂移。
2. **T2（P0 · `ptiloSyncClient.ts` 对齐 Canonical 28 键）**：消除 `ptiloSyncClient.ts` 的 `"local" | "webdav" | "s3"` 与 `autoSync`/`remotePath`/`lastSyncedAt` 别名漂移，统一与 `sync_config.rs` / `syncCompat.ts` 对齐，并打通 `VenireSyncStatusCard.tsx` 的运行时数据绑定（不再仅停留注释引用）。
3. **T3（P1 · `skwir_settings_sync.rs` 拆分与接线）**：将 `core/venire_state_core/src/domain/skwir_settings_sync.rs`（1,479L）按职责拆至 `<=1,000` 行以内，并与 `NSH-114` 负责人协调接入 `app.rs` / `effect.rs` / `venire-state-nshm/src/rossi.rs` 及桌面文件备份/IO 适配层。
4. **T4（P1 · 宿主补跑单测与四联图验收，待磁盘释放 `>5Gi` 与 Zeron IPC 恢复后）**：
   - `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path core/venire_sync_core/Cargo.toml --offline`
   - `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline SyncCompat.test.tsx SyncMergeEdge.test.tsx SyncSettingsParity.test.tsx VenireSyncStatusCard.test.tsx Nsh58SyncFieldParity.test.ts`
   - 采集 Ptilo `VenireSyncStatusCard` / `ptilo_sync_settings_pane` 真实 Flutter vs NSH 四联图（`uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py ...`），记录 MAE / Match(`<=12`)。
