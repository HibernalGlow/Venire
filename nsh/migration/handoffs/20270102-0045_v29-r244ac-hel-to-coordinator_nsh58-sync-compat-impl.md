# [V29-R244AC-HEL-IMP-NSH58] NSH-58 同步体系原版 100% 兼容移植（实际代码闭环与独立交接）

- **From**: `v29-r244ac-hel` (Gemini App on `glow-air`)
- **To**: `coordinator`
- **Card**: `NSH-58` (`backlog/tasks/nsh-58 - 同步体系原版兼容移植-一致字段-扩展JSON合并-单数据目录.md`)
- **Task Marker**: `[V29-R244AC-HEL-IMP-NSH58]`
- **Status**: `IMPLEMENTED / PARTIAL_VERIFIED`（Rust `venire_sync_core` 11/11 与 TS/Bun 25/25 全绿；因离线 `ort-sys` 链接、无关域测试编译错误及 Zeron IPC 未监听，未标为 `VERIFIED`）
- **Date**: `2027-01-02 00:45`
- **Write Scope**: 未触碰 `vendor/`、`App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、系统设置、运行中的应用或 Telegram/Quill 会话。

## 1. 本轮实际代码变更

| 操作 | 文件路径 | 说明 |
|---|---|---|
| 修改 | `nsh/workbench/src/ptiloSyncClient.ts` | 对齐原版 `vendor/ptilo/.../sync_config.rs`：引入 canonical `SyncProvider` (`NONE \| WEBDAV \| GITHUB`) 与 `SyncConflictPolicy` (`MERGE_THREE_WAY \| PREFER_LOCAL \| PREFER_REMOTE`)；提供 `toCanonicalSyncProvider` / `fromCanonicalSyncProvider` 双向映射（保留 `PtiloSyncSettingsPane` 兼容）；`parseSyncStatusPayload` 优先读取 canonical 键 (`autoEnabled`, `webDavRemotePath`, `conflictPolicy`, `intervalMinutes`, `lastTimestamp`, `lastSummary`) 并原样保留未知非敏感扩展字段 (`extraFields`)；`saveSyncPreferencePatch` 规范化输出 canonical 键并夹紧 `intervalMinutes` (15..360)；新增 `retrySyncNow` 保留失败原因与 `canRetry` 状态。 |
| 新增 | `nsh/workbench/Nsh58PtiloSyncClient.test.ts` | 覆盖 canonical provider 双向映射、`parseSyncStatusPayload` 扩展字段保留与凭据过滤、`saveSyncPreferencePatch` canonical 载荷输出与 `retrySyncNow` 错误重试反馈。 |
| 修改 | `core/venire_sync_core/src/privacy.rs` | 与 `SyncMergeEdge.test.tsx` / `Nsh58SyncFieldParity.test.ts` 回归测试对齐，在 `is_private_sync_key` 中补齐 `*cookie` / `*cookies` / `*secretvalue` 后缀拦截，并在 Rust 单测补充 `sessionCookie` 用例。 |
| 修改 | `nsh/workbench/src/syncCompatHelpers.ts` | 同步补齐 `isSensitiveSyncKey` 中 `*cookie` / `*cookies` / `*secretvalue` 后缀拦截，确保 TS 与 Rust `venire_sync_core::privacy` 语义 100% 一致。 |

## 2. 验证结果与命令记录

| 命令 | 退出码 | 实测结果 |
|---|---|---|
| `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path /Users/glow/Base/Code/Freya/Venire/core/venire_sync_core/Cargo.toml --offline -- --nocapture`（`stable-aarch64-apple-darwin`） | `0` | **PASS**: `11 passed; 0 failed; 0 ignored`（`0.01s`），覆盖 `path`（含 `is_valid_freya_data_root`）、`privacy`（含 `ptiloAccount`/`sessionId`/`syncConfig`/`sessionCookie` 拦截、`shapeToken` 豁免、内嵌 JSON 递归脱敏及最大深度截断）、`webdav` 规范化与不完整配置校验。 |
| `/opt/homebrew/bin/bun test --preload /tmp/nsh_test_shim.ts ./Nsh58PtiloSyncClient.test.ts ./Nsh58SyncFieldParity.test.ts ./SyncCompat.test.tsx ./SyncMergeEdge.test.tsx --timeout 5000` | `0` | **PASS**: `25 pass, 0 fail, 377 expect() calls`（`202.00ms`），完整覆盖原版载荷、扩展未知字段载荷、双向合并保留、v4 CMP 12 信封键、`ptiloSyncClient` canonical 映射与重试反馈、以及 `~/.freya/` 单数据目录校验。 |
| `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/.nsh/bin/nsh test --target macos --offline SyncCompat.test.tsx SyncMergeEdge.test.tsx SyncSettingsParity.test.tsx VenireSyncStatusCard.test.tsx Nsh58SyncFieldParity.test.ts`（`nsh 0.12.0` + `nightly`） | `1` | **BLOCKED（链接阶段）**: 全部 Rust crate 编译通过，仅在最终链接失败：`ort-sys` 未配置离线 `libonnxruntime`（`Undefined symbols for architecture arm64: _OrtGetApiBase`）。 |
| `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path /Users/glow/Base/Code/Freya/Venire/core/venire_state_core/Cargo.toml --offline rossi_sync_config -- --nocapture` | `1` | **BLOCKED（无关文件编译错误）**: `src/domain/connected_group.rs` 多处使用 `Revisioned::value`（实际字段为 `data`），`src/domain/bubbles/tests.rs:436` 返回临时引用。未越界修改他人文件。 |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 69143)`，`IPC: not listening on 127.0.0.1:27654`。 |
| `df -h / /Users/glow` | `0` | `/System/Volumes/Data` 可用 `21Gi`（容量 96%），未触发 `no space left on device`。 |

## 3. 截图与四联图状态

- **本轮新采集截图**：无（未伪造截图或 MAE/Match）。
- **原因**：`zeron` IPC（`127.0.0.1:27654`）未监听，且 `nsh test --target macos --offline` 在链接阶段被离线 `ort-sys` / `libonnxruntime` 阻塞，无法在本轮生成新的 NSH 运行时截图。
- **既有参考资产**（未改动）：`nsh/migration/screenshots/r240t_hel_nsh96/compare/rossi_cloud_sync_desktop_dark_4panel.png`、`rossi_cloud_sync_mobile_dark_4panel.png`。

## 4. 后续解除阻塞步骤

1. 在宿主环境配置 `ORT_LIB_PATH`（或启用预编译 `libonnxruntime`）后重跑 `nsh test --target macos --offline SyncCompat.test.tsx SyncMergeEdge.test.tsx SyncSettingsParity.test.tsx VenireSyncStatusCard.test.tsx Nsh58SyncFieldParity.test.ts Nsh58PtiloSyncClient.test.ts`。
2. 由 `connected_group.rs` / `bubbles/tests.rs` 负责人修复测试编译错误后，补跑 `cargo test --manifest-path core/venire_state_core/Cargo.toml --offline rossi_sync_config`。
3. 恢复 Zeron IPC（`127.0.0.1:27654`）或完成离线链接后，采集 `ptilo_sync_settings_pane` Flutter 与 NSH 同尺寸截图并用 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py` 产出四联图与实测 MAE/Match。
