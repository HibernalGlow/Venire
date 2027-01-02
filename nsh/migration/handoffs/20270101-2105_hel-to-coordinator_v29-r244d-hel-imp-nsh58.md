# [V29-R244D-HEL-IMP-NSH58] NSH-58 真实功能实现交接（同步脱敏单一真源与单数据目录校验）

- **From**: `hel` (`[V29-R244D-HEL-IMP-NSH58]`)
- **To**: `coordinator`
- **Card**: `NSH-58`（`backlog/tasks/nsh-58 - 同步体系原版兼容移植-一致字段-扩展JSON合并-单数据目录.md`）
- **Status**: `IMPLEMENTED_PARTIAL / NOT_VERIFIED`（已完成 P0 T1 多文件闭环代码改动、`core/venire_sync_core` 11/11 离线单测与 Node 脱敏回归通过；`nsh test` 仍在构建 10 个 Rust crate、Ptilo `VenireSyncStatusCard` / `ptilo_sync_settings_pane` 真实 Flutter vs NSH 四联图尚未采样，故严禁标为 `VERIFIED`）
- **Date**: `2027-01-01 21:05`
- **Unique Marker**: `V29-R244D-HEL-IMP-NSH58`
- **Write Scope**: 仅修改 `core/venire_sync_core/{Cargo.toml,src/lib.rs,src/path.rs,src/privacy.rs}`、`nsh/workbench/src/syncCompatHelpers.ts`、`nsh/workbench/Nsh58SyncFieldParity.test.ts` 并新增本独立交接文件；未修改 `App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、任务卡、系统设置或原生 Telegram/Quill 会话。

## 1. 环境与验证记录

| 检查项 | 命令 | 退出码 | 实测结果 |
| --- | --- | ---: | --- |
| 磁盘可用空间 | `df -h /` | `0` | `/dev/disk3s1s1` `460Gi` 总量 / `13Gi` 已用 / **`21Gi` 可用**（38%） |
| Zeron 状态 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 69143)`；`IPC: not listening on 127.0.0.1:27654` |
| `venire_sync_core` 离线单测 | `RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path core/venire_sync_core/Cargo.toml --offline` | `0` | **`11 passed; 0 failed`**（含新增 `privacy::tests::*` 3 项、`path::tests::validates_single_freya_data_root` 1 项，耗时 0.01s） |
| Node 脱敏回归校验 | `/opt/homebrew/bin/node --experimental-strip-types -e '...'` | `0` | **`ALL_NODE_PRIVACY_CHECKS_PASSED`**（`28` 配置键 / `23` 域 / `8` `syncInclude*`；`ptiloAccount`/`sessionId`/`syncConfig` 拦截、`shapeToken` 豁免、`settingsJson` 内嵌 JSON 字符串递归脱敏、`cleanJson` 字节级保持不变） |
| `nsh 0.12.0` 离线单测 | `/Users/glow/.nsh/bin/nsh test --target macos --offline Nsh58SyncFieldParity.test.ts SyncCompat.test.tsx SyncMergeEdge.test.tsx SyncSettingsParity.test.tsx VenireSyncStatusCard.test.tsx` | 后台运行中 | 正在编译 10 个 Rust crates（`Building 10 Rust crates…`）；注：仓库内 `build/nsh/nsh-latest/bin/nsh` 为 `0.11.1`，与 `nsh-m3` 要求 `nsh 0.12.0` 不匹配，已改用 `/Users/glow/.nsh/bin/nsh` (`0.12.0 (7b4d3a7)`) |
| 四联图截图 (`compare_parity.py`) | 未执行 | N/A | 后台桌面隔离限制 + Zeron IPC `127.0.0.1:27654` 未监听；且仓库暂无 Ptilo `VenireSyncStatusCard` / `ptilo_sync_settings_pane` 真实 Flutter 原图基准 |

## 2. 本轮实际代码改动（多文件闭环 · T1 完成）

1. **`core/venire_sync_core/Cargo.toml`**
   - 新增 `serde_json = "1"`，保持零 FRB / 零 JVM / 零 i18n / 零 UI 框架依赖。
2. **`core/venire_sync_core/src/privacy.rs`**（新增）
   - 完整下沉原版 `vendor/ptilo/rust/crates/ptilo-engine/src/cloud_and_oauth/privacy.rs` 脱敏单一真源：
     - `is_private_sync_key(key: &str) -> bool`：小写去 `-`/`_` 并按 `.` 拆分分段匹配；精确拦截 `ptiloaccount`、`authorization`、`sessionid`、`syncsecrets`、`syncconfig`、`cookie`、`cookies`；后缀拦截 `password`、`apikey`、`secret`、`token`（显式豁免 `shapetoken`）；显式豁免 `haswebdavpassword` / `hasgithubtoken`。
     - `strip_cloud_credentials(value: &mut Value) -> bool`：递归处理对象、数组与 `{`/`[` 开头的内嵌 JSON 字符串（深度上限 `128`，超限置 `Null`），仅在发生修改时重新序列化以保持相等性与内容指纹一致。
   - 新增 3 项单元测试：`matches_ptilo_privacy_key_rules_and_exemptions`、`strips_nested_and_embedded_json_secrets_without_mutating_clean_strings`、`truncates_values_beyond_max_depth`。
3. **`core/venire_sync_core/src/path.rs` & `core/venire_sync_core/src/lib.rs`**
   - 新增 `is_valid_freya_data_root(resolved_path: &str) -> bool` 与单元测试 `validates_single_freya_data_root`，拒绝空路径、`..` 穿越与 `.venire-nsh` / `.freya2` 等平行目录。
   - 从 `lib.rs` 导出 `is_private_sync_key`、`strip_cloud_credentials`、`is_valid_freya_data_root`。
4. **`nsh/workbench/src/syncCompatHelpers.ts`**
   - 彻底修复 r238g / r243f / r244a 复核发现的 3 类脱敏漂移：
     - `isSensitiveSyncKey` 与 `core/venire_sync_core/src/privacy.rs::is_private_sync_key` 完全一致（拦截 `ptiloAccount`/`sessionId`/`syncConfig`，豁免 `shapeToken`/`hasWebDavPassword`/`hasGithubToken`）。
     - `stripSyncCredentials` 支持深度上限 `128` 并递归脱敏内嵌 `{`/`[` JSON 字符串，未变更字符串原样保留。
5. **`nsh/workbench/Nsh58SyncFieldParity.test.ts`**
   - 将 `Slice1 #3` 中原 R81 漂移基线断言更新为修复后的严格原版 parity 断言（含 `cleanJson` 字节级保持不变）。

## 3. 未完成项与后续接力建议（不得标为 `VERIFIED`）

1. **等待/重跑 `nsh 0.12.0` 离线单测**：确认后台任务 `Nsh58SyncFieldParity.test.ts`、`SyncCompat.test.tsx`、`SyncMergeEdge.test.tsx`、`SyncSettingsParity.test.tsx`、`VenireSyncStatusCard.test.tsx` 退出码 `0`。
2. **T2（P0）**：`nsh/workbench/src/ptiloSyncClient.ts` 对齐 `sync_config.rs` 的 28 键与 `"NONE" | "WEBDAV" | "GITHUB"`（消除 `"local" | "webdav" | "s3"` 与别名漂移），并打通 `VenireSyncStatusCard.tsx` 的运行时数据绑定。
3. **T3（P1）**：协同 `NSH-114` 拆分 `core/venire_state_core/src/domain/skwir_settings_sync.rs`（`1,479L` → `<=1,000L`）并接入 `app.rs` / `effect.rs`。
4. **T4（P1 · 四联图验收）**：在恢复 Zeron IPC（或隔离 GUI 环境）后采集 Ptilo `VenireSyncStatusCard` / `ptilo_sync_settings_pane` 真实 Flutter vs NSH 截图并用 `compare_parity.py` 产出四联图、记录实测 MAE / Match(`<=12`)。
