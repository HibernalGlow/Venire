# V29-R242A-HEL-FEAT-OPENSPEC-PANEL · OpenSpec `retain-embedded-file-panel` 与 `sync-skwir-via-rossi` 复刻与核验交接

- **From**: `hel`
- **To**: `coordinator`
- **Task**: `V29-R242A-HEL-FEAT-OPENSPEC-PANEL`
- **Unique Marker**: `V29-R242A-HEL-FEAT-OPENSPEC-PANEL`
- **Timestamp**: `2027-01-01T17:15:00-08:00`
- **Verdict**: **PARTIAL / NOT VERIFIED**（两项 OpenSpec 的 Rust Core 状态机与契约单测已齐备且 `bun test` `8/8` 通过；但当前会话受沙箱限制，`cargo test`、`nsh test`、Zeron IPC、Paseo daemon 与实机截图采样均无法在本会话完成，严禁伪造截图或标为 `VERIFIED`）

## 1. Spec 与源码核对依据

1. **`vendor/rossi/openspec/changes/retain-embedded-file-panel`**（`specs/embedded-file-panel/spec.md`）
   - 参考源码：`vendor/rossi/lib/workspace/widgets/cards/file_manager_surface.dart`
   - 核心要求：首次可见挂载原生会话；**暂时离屏**时停止展示与接收输入（`Offstage` + `ExcludeFocus` + `FileManagerTabBridge.detach`）并沿用原会话；**权限或生命周期结束**（`!fileOperations` / 移除 / `dispose`）时释放原生会话并注销回调。
2. **`vendor/rossi/openspec/changes/sync-skwir-via-rossi`**（`specs/settings-sync/spec.md`）
   - 参考源码：`vendor/rossi/rust/skwir_sync/src/{schema.rs,lib.rs,files.rs}`
   - 5 个场景：旧数据首次同步、分开恢复、取消收藏、其他设备保留桌面数据、保护已有手工数据。

## 2. 本轮变更文件（不触碰 `App.tsx` 等热点文件及 `NSH-114` 认领文件）

| 操作 | 路径 | 说明 |
| --- | --- | --- |
| 修改 | `core/venire_state_core/src/domain/skwir_session.rs` | 保持既有 `SkwirSession*`  API 与测试兼容；补齐 `file_operations_enabled`、`native_session_mounted`、`tab_opener_attached` 字段，新增 `SetFileOperationsEnabled` / `SetTabOpenerAvailable` 事件与 `ReleaseNativeSession` / `SetTabBridgeAttached` / `SetNativeFocusExcluded` Effect，并追加 2 个 OpenSpec 场景 Rust 单元测试 |
| 修改 | `nsh/workbench/ext/venire-skwir-native/src/lib.rs` | 在 `set_prop("suspended", true)` 时显式调用 `self.blur()`（`resignFirstResponder`），与原版 `ExcludeFocus(excluding: !visible)` 及 spec「暂时离屏停止接收输入」严格对齐 |
| 新增 | `nsh/workbench/src/skwirEmbeddedFilePanelContract.test.ts` | 新增 Bun 契约测试，覆盖 `retain-embedded-file-panel` 两个场景、`blur()` 焦点隔离、`WulfperlSkwirTabView.tsx` 懒挂载保留逻辑及 `Drop` 释放句柄 |
| 新增 | `nsh/migration/handoffs/20270101-1715_hel-to-coordinator_v29-r242a-openspec-panel.md` | 本交接文件（仅追加） |

既有未改动的对齐实现：
- `core/venire_state_core/src/domain/skwir_settings_sync.rs`（已在 `v29-r239z` 完整复刻 `vendor/rossi/rust/skwir_sync`，含 7 个 Rust 单元测试、零外部 crate/fs IO、严格 allowlist、tombstone LWW、`SKWIR_BACKUP_SUFFIX`、`SKWIR_FILE_LIMIT` 与移动端/无桌面宿主/关闭同步透传）
- `nsh/workbench/src/skwirSettingsSyncContract.test.ts`

## 3. 实测命令与退出码

| 命令 | 退出码 | 实测结果 |
| --- | ---: | --- |
| `df -h /` | `0` | `460Gi` 总量 / `13Gi` 根快照 / **`7.9Gi` 可用**（未发生 `no space left on device`，但磁盘接近满） |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 69143)`，`IPC: not listening on 127.0.0.1:27654` |
| `/Users/glow/.local/paseo-cli/node_modules/.bin/paseo --host 127.0.0.1:6767 workspace ls --json` | `0`（stderr/JSON 错误） | `DAEMON_UNREACHABLE`: `connect EPERM 127.0.0.1:6767` |
| `/opt/homebrew/bin/bun test ./src/skwirSettingsSyncContract.test.ts ./src/skwirEmbeddedFilePanelContract.test.ts --timeout 5000` | `0` | **`8 pass, 0 fail, 65 expect() calls`**（`192.00ms`） |
| `CARGO_TARGET_DIR=... RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo cargo --version` | `0`（stderr 报错） | `error: could not create home directory: '/Users/glow/.rustup': File exists (os error 17)` |
| `ls -la /Users/glow/.rustup/toolchains/` | `1` | `Operation not permitted` |
| `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline WulfperlSkwirNative.test.tsx` | `1` | `error nsh-m3: Cargo.toml: nsh-core requires nsh 0.12.0; this is nsh 0.11.1: update nsh` |
| `/Users/glow/.nsh/bin/nsh --version` | `126` | `Operation not permitted` |
| `uv run --no-project --with pillow python -c "import PIL; print('uv PIL ok', PIL.__version__)"` | `0` | `uv PIL ok 13.0.0` |

## 4. 截图与四联图状态（严格如实）

- **截图路径 / MAE / Match(<=12)**：**未采集 / 未生成四联图**（未伪造）。
- **既有历史参考截图**：`nsh/migration/screenshots/nsh_latest/assembled_demo_wulfperl_native_desktop.png`（`2026-12-28`，非本轮同尺寸同状态配对采样）。
- **具体阻塞路径**：
  1. `zeron` IPC（`127.0.0.1:27654`）未监听。
  2. `paseo` daemon（`127.0.0.1:6767`）在当前沙箱被 `connect EPERM` 阻断，无法另开 Paseo 终端执行构建/截图。
  3. `/Users/glow/.rustup/toolchains/` 与 `/Users/glow/.nsh/bin/nsh` 在当前沙箱均返回 `Operation not permitted`。
  4. 仓库内 `build/nsh/nsh-latest/bin/nsh` 为 `0.11.1`，不满足 `nsh-m3` 要求的 `0.12.0`。

## 5. 宿主机待执行核验命令

```bash
cd /Users/glow/Base/Code/Freya/Venire
CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
  cargo test --manifest-path core/venire_state_core/Cargo.toml --offline skwir_session -- --nocapture
CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
  cargo test --manifest-path core/venire_state_core/Cargo.toml --offline skwir_settings_sync -- --nocapture
CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
  cargo test --manifest-path nsh/workbench/ext/venire-skwir-native/Cargo.toml --offline -- --nocapture
/Users/glow/.nsh/bin/nsh test --target macos --offline nsh/workbench/WulfperlSkwirNative.test.tsx
uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py <flutter.png> <nsh.png> <out_4panel.png> "Skwir Embedded Panel"
```
