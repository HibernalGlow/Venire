# [V29-R244A-HEL-VERIFY-NSH58] NSH-58 交接复核与缺口收敛（同步体系原版兼容移植）

- **From**: `hel` (`[V29-R244A-HEL-VERIFY-NSH58]`)
- **To**: `coordinator`
- **Card**: `NSH-58`（`backlog/tasks/nsh-58 - 同步体系原版兼容移植-一致字段-扩展JSON合并-单数据目录.md`，`status: To Do`，`priority: high`，`dependencies: [NSH-32, NSH-48]`）
- **Status**: `REVIEW_COMPLETE / NOT_VERIFIED`（只读交接复核与缺口收敛完成；本机磁盘可用空间已降至 **2.1Gi**，严格遵守禁令未执行 Cargo/nsh 构建或截图采样，缺构建单测与真实四联图证据，**严禁标为 `VERIFIED`**）
- **Date**: `2027-01-01 20:23`
- **Unique Marker**: `V29-R244A-HEL-VERIFY-NSH58`
- **Write Scope**: 仅新增本独立交接文件，未修改任何源码、任务卡、`App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、系统设置或原生 Telegram/Quill 会话。

## 1. 环境、版本与只读核查记录

| 检查项 | 命令 | 退出码 | 实测结果 |
| --- | --- | ---: | --- |
| 磁盘可用空间 | `df -h /` | `0` | `/dev/disk3s1s1` `460Gi` 总量 / `13Gi` 已用 / **`2.1Gi` 可用**（较 r243f 的 `4.9Gi` 进一步下降，严禁触发构建/截图） |
| Zeron 状态 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 69143)`；`IPC: not listening on 127.0.0.1:27654` |
| 主仓与子模块 HEAD | `git log -1 --oneline` 等 | `0` | Venire `936dc115`；`vendor/ptilo` `ac43ba8b3`；`vendor/rossi` `45507647` |
| `syncCompatHelpers.ts` 实测 | `/opt/homebrew/bin/node --experimental-strip-types -e '...'` | `0` | 独立复现 3 类脱敏漂移与键数（`28` 配置键 / `23` 域 / `8` `syncInclude*`） |
| `.venire-nsh` 平行目录检查 | `grep -rn "\.venire-nsh" nsh/workbench/src/ nsh/packages/venire-ui/src/` | `0` | `0 hits` |
| Cargo / `nsh test` / 四联图截图 | 按本轮硬约束跳过 | N/A | 磁盘仅 `2.1Gi`，严格禁止构建与截图采样 |

## 2. 既有同号交接与 OpenSpec 逐项复核结论

### 2.1 已独立确认的结论（对 `r238g` / `r243f` 源码级核验）

1. **三条独立同步栈并存，边界清晰**：
   - **Ptilo Canonical v2（NSH-58 主目标）**：基准在 `vendor/ptilo/rust/crates/ptilo-engine/src/local_extended/sync_config.rs` 与 `cloud_and_oauth/privacy.rs`；适配入口为 `nsh/workbench/ext/venire-ptilo-native/src/facades.rs:510`（`PtiloSyncFacade` 实际暴露 **6 个方法**：`sync_status`、`sync_test`、`sync_now`、`sync_config_save`、`sync_export_zip`、`sync_import_zip`，补充了 r243f 仅列前 4 个的遗漏）。
   - **Rossi / Breeze WebDAV·S3**：`core/venire_state_core/src/domain/rossi_sync_config.rs`（`450L`）+ `nsh/workbench/ext/venire-breeze-ffi/src/sync_ops.rs`（`249L`），不与 Ptilo canonical 协议混用。
   - **Skwir via Rossi (`settings-sync`)**：最新 OpenSpec `vendor/rossi/openspec/changes/sync-skwir-via-rossi/specs/settings-sync/spec.md`（Dec 27 04:28，5 个场景完好）对应 `core/venire_state_core/src/domain/skwir_settings_sync.rs`（`1,479L`）。
2. **`syncCompatHelpers.ts` 与原版 `privacy.rs` 的 3 类漂移再次实测复现**：
   - 精确拦截缺失：`isSensitiveSyncKey("ptiloAccount") === false`、`isSensitiveSyncKey("sessionId") === false`、`isSensitiveSyncKey("syncConfig") === false`，对象壳与会话字段原样保留。
   - 令牌误删：`isSensitiveSyncKey("shapeToken") === true`（原版 `privacy.rs` 显式豁免 `k != "shapetoken"`），实测输出中 `shapeToken` 被删除。
   - 嵌套 JSON 字符串未递归脱敏：`settingsJson: "{\"apiKey\":\"k123\",\"theme\":\"dark\"}"` 原样残留明文 `apiKey`（原版 `privacy.rs` 递归解析以 `{`/`[` 开头的字符串，depth `<=128`，仅变更时写回以保持内容指纹）。
   - 豁免一致：`hasWebDavPassword` / `hasGithubToken` 均返回 `false`。
3. **设置字段与运行时接线现状确认**：
   - `syncCompatHelpers.ts`（`291L`）：`DEFAULT_CANONICAL_SYNC_CONFIG` 共 **28 键**（26 个原版默认字面量 + `githubUseCli` / `githubUseVault` 互斥），`intervalMinutes` clamp `[15, 360]` 默认 `60`，`SYNC_INCLUDE_KEYS` 共 **8 项**，`CANONICAL_SYNC_DOMAINS` 共 **23 域**。
   - `ptiloSyncClient.ts`（`202L`）：仍将 provider 映射为 `"local" | "webdav" | "s3"`（而非 `"NONE" | "WEBDAV" | "GITHUB"`），并混用 `autoSync ?? enabled`、`remotePath ?? webdavBaseUrl`、`lastSyncedAt ?? lastSyncAt`、`lastError ?? error` 等别名，未完整覆盖 `syncInclude*` 与 `github*`。
   - `syncCompat.ts`（`426L`）：`grep` 确认**无任何运行时模块 import**（仅 `syncCompatHelpers.ts` 内部引用与 `VenireSyncStatusCard.tsx:4` 注释引用）。
4. **单数据目录（`~/.freya/`）确认**：`nsh/workbench/src/` 与 `nsh/packages/venire-ui/src/` 对 `.venire-nsh` 均为 `0 hits`。
5. **`skwir_settings_sync.rs` 未接线且超千行确认**：`grep` 确认仅 `core/venire_state_core/src/domain/mod.rs:47` 与 `nsh/workbench/src/skwirSettingsSyncContract.test.ts` 引用，未接入 `app.rs` / `effect.rs` / `venire-state-nshm/src/rossi.rs`，文件行数 `1,479L`。

## 3. Rust Core / `nshm` 下沉边界（纯 Rust Crux 铁律）

| 层级 | 文件 / 行数 | 现状职责 | 收敛后的下沉边界 |
| --- | --- | --- | --- |
| `core/venire_sync_core` | `lib.rs` (34L)、`path.rs` (140L)、`webdav.rs` (351L) | 纯 WebDAV 传输、路径规范化、XML 命名空间剥离（无 FRB/JVM/i18n） | 新增纯 Rust 零 IO 单一真源：(1) `strip_cloud_credentials` / `is_private_sync_key`（等价 `privacy.rs`，depth `<=128`、递归脱敏 JSON 字符串、`shapetoken` 豁免、`ptiloAccount`/`sessionId`/`syncConfig` 拦截）；(2) `is_valid_freya_data_root`（单数据目录校验） |
| `core/venire_state_core` | `account_sync.rs` (181L)、`rossi_sync_config.rs` (450L)、`skwir_settings_sync.rs` (1,479L) | 账号同步状态机、Rossi 同步配置切片、Skwir 设置同步切片 | 将 `skwir_settings_sync.rs` 拆分至 `<=1,000L`（schema / merge / validation），协同 `NSH-114` 接入 `app.rs` / `effect.rs` |
| `nsh/workbench/ext/venire-ptilo-native` | `facades.rs:510` (`PtiloSyncFacade`) | 透传 `sync.status` / `sync.test` / `sync.now` / `sync.config.save` / `sync.export_zip` / `sync.import_zip` 并统一包装 `{ok,data}` 信封 | 保持 canonical 28 键与 `"NONE" \| "WEBDAV" \| "GITHUB"` 直通，禁止在适配层把 Ptilo 字段折算成 `local/s3` |
| `nsh/workbench/ext/venire-state-nshm` | `rossi.rs` | 暴露 Rossi 侧 LWW / PluginSync 事件 | 仅在 `skwir_settings_sync` 完成拆分与 `app.rs` 接线后增量暴露 |
| `nsh/workbench/ext/venire-breeze-ffi` | `sync_ops.rs` (249L) | Rossi/Breeze WebDAV·S3 专用桥 | 保持与 Ptilo canonical v2 隔离，不跨栈混写 |
| NSH TSX (`venire-ui`) | `ptilo_sync_settings_pane.tsx` (218L)、`VenireSyncStatusCard.tsx` | 绘制、布局、交互派发 | 禁止复制同步状态机、敏感键正则或平行业务状态 |

## 4. 可直接派发的闭环任务清单

| 编号 | 优先级 | 目标文件 | 闭环改动内容 | 验收条件 |
| --- | --- | --- | --- | --- |
| **T1** | **P0** | `core/venire_sync_core/src/`、`nsh/workbench/src/syncCompatHelpers.ts`、对应单测 | 下沉 `privacy.rs` 等价脱敏单一真源至 `venire_sync_core`（同时在 `path.rs` 增加 `is_valid_freya_data_root`）；同步修复 `syncCompatHelpers.ts` 的 3 类漂移（拦截 `ptiloAccount`/`sessionId`/`syncConfig`、豁免 `shapeToken`、递归脱敏 `settingsJson` 等内嵌 JSON 字符串） | Node 与 `cargo test` 均断言：`private` 密钥不残留、`shapeToken` 保留、`hasWebDavPassword`/`hasGithubToken` 保留 |
| **T2** | **P0** | `nsh/workbench/src/ptiloSyncClient.ts`、`VenireSyncStatusCard.tsx` 接线 | 移除 `"local" \| "webdav" \| "s3"` 与 `autoSync`/`remotePath`/`lastSyncedAt` 别名漂移，统一对齐 `sync_config.rs` 的 28 键与 `"NONE" \| "WEBDAV" \| "GITHUB"`；打通 `syncCompat.ts`（或 Rust 下沉契约）到 `VenireSyncStatusCard.tsx` 的真实运行时绑定 | `grep` 可确认无仅注释引用；覆盖 `sync_config_save` / `sync_export_zip` / `sync_import_zip` 参数映射单测 |
| **T3** | **P1** | `core/venire_state_core/src/domain/skwir_settings_sync.rs`（协同 `NSH-114`） | 将 `1,479L` 拆分为 `<=1,000L` 的模块集，并接入 `app.rs` / `effect.rs` / `venire-state-nshm/src/rossi.rs` 与桌面文件备份/IO 适配层 | 满足 `vendor/rossi/openspec/changes/sync-skwir-via-rossi/specs/settings-sync/spec.md` 全部 5 个场景契约测试 |
| **T4** | **P1** | 宿主验证（**前置：释放磁盘 `>5Gi` 且恢复 Zeron IPC `127.0.0.1:27654`**） | 依次跑 `cargo test --manifest-path core/venire_sync_core/Cargo.toml --offline`、`nsh test --target macos --offline SyncCompat.test.tsx SyncMergeEdge.test.tsx SyncSettingsParity.test.tsx VenireSyncStatusCard.test.tsx Nsh58SyncFieldParity.test.ts`；补采 Ptilo `VenireSyncStatusCard` / `ptilo_sync_settings_pane` 真实 Flutter vs NSH 四联图（`compare_parity.py`） | 记录退出码、原图与四联图路径、实测 MAE / Match(`<=12`)；全部达标后方可更新 `NSH-58` 为 `VERIFIED` |
