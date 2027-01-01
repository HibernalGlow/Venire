# Handoff: `[V29-R239Z-HEL-SPEC-SETTINGS-SYNC]` Rossi Settings-Sync (Skwir 桌面数据保留) 独立 Rust Core 切片

- **From**: `v29-r239z-hel` (Gemini App)
- **To**: `coordinator`
- **Date**: `2027-01-01 11:45`
- **Task Marker**: `[V29-R239Z-HEL-SPEC-SETTINGS-SYNC]`
- **Status**: **IMPLEMENTED / NOT VERIFIED**（Bun 契约测试已通过；`cargo test` 与 Paseo/Zeron 执行受当前会话沙箱阻塞，需宿主机终端补跑 `cargo test` 后方可标为 `VERIFIED`）
- **Spec Source**:
  - `vendor/rossi/openspec/changes/sync-skwir-via-rossi/proposal.md`
  - `vendor/rossi/openspec/changes/sync-skwir-via-rossi/design.md`
  - `vendor/rossi/openspec/changes/sync-skwir-via-rossi/specs/settings-sync/spec.md`
  - `vendor/rossi/rust/skwir_sync/src/{schema.rs, lib.rs, files.rs, tests.rs}`

## 1. 变更文件与边界确认

| 操作 | 路径 | 说明 |
|---|---|---|
| 新增 | `core/venire_state_core/src/domain/skwir_settings_sync.rs` | 纯 Rust Crux 独立切片（零新增 crate 依赖、reducer 内零 `std::fs` I/O），覆盖 `SkwirScope`、`SkwirHostProfile`、`SkwirSettingsSyncEvent`、`SkwirSettingsSyncEffect`、`SkwirSettingsSyncState`、`SkwirSettingsSyncView`、`update_skwir_settings_sync()` 及 7 个单元测试 |
| 修改 | `core/venire_state_core/src/domain/mod.rs` | 仅追加 1 行 `pub mod skwir_settings_sync;` |
| 新增 | `nsh/workbench/src/skwirSettingsSyncContract.test.ts` | Bun 契约测试，校验导出符号、5 个 OpenSpec 场景覆盖、允许列表/守卫常量及零外部 crate/fs IO |
| 新增 | `nsh/migration/handoffs/20270101-1145_v29-r239z-hel-to-coordinator_spec-settings-sync.md` | 本交接文件（仅追加，不覆盖任何现有文件） |

`git status --short core/venire_state_core/src/domain/ nsh/workbench/src/skwirSettingsSyncContract.test.ts`（exit `0`）输出确认仅包含上述 3 处代码/测试变更：
- 未修改 `NSH-114` 认领的共享文件：`core/venire_state_core/src/domain/rossi_sync_config.rs`、`core/venire_state_core/src/app.rs`、`core/venire_state_core/src/effect.rs`、`nsh/workbench/ext/venire-state-nshm/src/rossi.rs`、`nsh/workbench/ext/venire-state-nshm/src/lib.rs`、`nsh/workbench/src/rossiSyncState.ts`。
- 未修改 `App.tsx`、系统设置、运行中的应用或任何原生 Telegram / 远程浏览器 / Quill 会话。

## 2. OpenSpec `settings-sync` 逐项复刻映射

1. **旧数据首次同步**：按 `SkwirScope`（`Embedded` / `Standalone` / `Shared`）区分独立版与内嵌版偏好及共享偏好（`ui.view_buttons`、`reading.grammar_for`）；旧覆盖数据以 `timestamp = 1` 导入，若 `rows` 已有键则跳过，避免新设备默认值或缺失块/文件清空已有手工数据。
2. **分开恢复**：下载含两套偏好的快照时，分别恢复回对应宿主（独立版 vs 内嵌版），并保留本机窗口几何、凭证、缓存及 `favorites.items` 中的非可移植本地提示字段（如 `dev`、`ino`、`unknown`）；导出时仅保留可移植字段（`path`、`added_at`）。
3. **取消收藏**：支持 `tags.pinned`、`tags.exclusive`、`query.saved`、`favorites.items`、`core.orders`、`core.chooser_orders`、`tags.colors` 的逐条 LWW 合并；移除操作以显式 `Value::Null` tombstone 传播，同时间戳按 `(!is_null, value.to_string())` 稳定决胜，避免旧值复活并保留其他设备新加项。
4. **其他设备保留桌面数据**：`SkwirHostProfile` 区分 `Mobile`、`NoDesktopHost`、`Desktop { sync_enabled }`；`is_desktop_sync_active()` 返回 `false` 时不创建桌面配置文件，原样透传远端桌面数据块。
5. **保护已有手工数据**：定义 `SKWIR_BACKUP_SUFFIX = ".before-rossi-sync"` 与 `SKWIR_FILE_LIMIT = 16 << 20`（16 MiB）；首次替换本机现有文件前生成备份 Effect；解析失败（`SkwirSyncError::ParseFailed`）、文件超限（`SkwirSyncError::FileTooLarge`）或并发改写（`SkwirSyncError::ConcurrentModification`）时中止覆盖。
6. **Crux 不可变快照**：状态变更通过 `update_skwir_settings_sync()` 执行，`state.revision = state.revision.saturating_add(1)` 单调递增，输出不可变 `SkwirSettingsSyncView` 与待执行 `SkwirSettingsSyncEffect`。

## 3. 已执行验证与实测结果

| 命令 | 退出码 | 结果 |
|---|---|---|
| `/opt/homebrew/bin/bun test ./src/skwirSettingsSyncContract.test.ts --timeout 5000`（`Cwd: nsh/workbench`） | `0` | `4 pass, 0 fail, 41 expect() calls`（`410.00ms`） |
| `git status --short core/venire_state_core/src/domain/ nsh/workbench/src/skwirSettingsSyncContract.test.ts` | `0` | 仅 `M mod.rs`、`?? skwir_settings_sync.rs`、`?? skwirSettingsSyncContract.test.ts` |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 69143)`，`IPC: not listening on 127.0.0.1:27654` |
| `cargo test --manifest-path core/venire_state_core/Cargo.toml --offline skwir_settings_sync -- --nocapture` | `1`（阻塞） | 使用 `RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo` 时报 `error: could not create home directory: '/Users/glow/.rustup': File exists (os error 17)`；默认环境尝试写入沙箱 `.rustup` 并下载 `channel-rust-stable.toml.sha256`（DNS 阻断） |
| `/Users/glow/.local/paseo-cli/node_modules/.bin/paseo --host 127.0.0.1:6767 workspace ls --json` | `0`（命令输出被拒） | `/bin/sh: line 2: /Users/glow/.local/paseo-cli/node_modules/.bin/paseo: Operation not permitted` |
| `/Users/glow/.nsh/bin/nsh` | 受阻 | `Operation not permitted`；仓库内 `build/nsh/nsh-latest/bin/nsh` 为 `0.11.1 (9b9260c)`，与 `nsh-m3` 要求的 `0.12.0` 不匹配 |

## 4. 截图核验状态

- **截图路径**：无（未采集，未生成四联图，未伪造 `MAE` / `Match`）。
- **原因**：
  1. 本任务复刻范围为纯 Rust Core 数据同步切片（`settings-sync`），无独立 UI 页面可供截图对照。
  2. 当前会话受沙箱限制：`zeron` IPC（`127.0.0.1:27654`）未监听，`paseo` CLI 返回 `Operation not permitted`，且仓库内 `build/nsh/nsh-latest/bin/nsh` 版本为 `0.11.1`（低于 `nsh-m3` 要求的 `0.12.0`）。

## 5. 宿主机待补跑验证命令

在不受沙箱限制的宿主机终端执行以下命令，补齐 Rust 单元测试证据后再评估标记 `VERIFIED`：

```bash
cd /Users/glow/Base/Code/Freya/Venire
CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
  cargo test --manifest-path core/venire_state_core/Cargo.toml --offline skwir_settings_sync -- --nocapture
```

若后续将 `skwir_settings_sync` 接入 `app.rs` / `effect.rs` / `venire-state-nshm`，请与 `NSH-114` 负责人通过 `nsh/migration/handoffs/` 协调合并。
