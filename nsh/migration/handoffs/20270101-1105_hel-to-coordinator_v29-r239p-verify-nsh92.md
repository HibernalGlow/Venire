# NSH-92 只读复核与独立交接（V29-R239P-HEL-VERIFY-NSH-92）

- **唯一任务标记**：`[V29-R239P-HEL-VERIFY-NSH-92]`
- **任务卡**：`NSH-92` — `[Rust 内核裁剪] 裁剪 breeze-core 与 rquickjs_playground 并新建 venire-breeze-nshm`
- **任务卡元数据**：`ordinal: 92000` | `milestone: m-2` | `priority: high` | `status: In Progress` | `dependencies: [NSH-91]`（`NSH-91` 当前为 `In Progress`，AC #1 已勾选，AC #2 / #3 未勾选）
- **复核结论**：`PARTIAL / NOT VERIFIED`（**严禁标为 `VERIFIED`**：AC #1 仍未转绿；本轮受限 shell 中 `rustup` 报 `os error 17` 且 Zeron IPC 未监听 `127.0.0.1:27654`，未能重跑 live `cargo tree` / `cargo test`；此外 `nsh-core` 已升至 `=0.12.0`、`vendor/rossi` HEAD 已推进至 `45507647`，早先 `r223` 的动态测试结果需重新回归。）
- **工作目录**：`/Users/glow/Base/Code/Freya/Venire`
- **统一构建目标**：`CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`
- **执行设备**：`glow-air`
- **变更边界**：只读复核；**未修改任何源码、未改动 `vendor/`、未改动共享热点文件（`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`）、未改动任务卡**。

## 1. 实测命令、退出码与产物证据

| 检查项 | 命令 / 方式 | 退出码 | 结果摘要 |
| --- | --- | --- | --- |
| Zeron 状态 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 69143)`，`IPC: not listening on 127.0.0.1:27654` |
| `vendor/rossi` 状态与 HEAD | `git -C vendor/rossi status --short && git -C vendor/rossi log -1 --format="%ci %h %d %s"` | `0` | HEAD `45507647`（`2027-01-01 21:18:24 +0800`，`chore(rossi): pin ort to rc.12 and enable wulfperl legacy-fm`）；仅含既有的 2 个未跟踪 ICE txt 文件 |
| 动态库与 C ABI 导出 | `ls -lh` + `nm -gU nsh/workbench/target/debug/libvenire_breeze_ffi.dylib \| grep venire_breeze_` | `0` | `36M`（`Jan 2 02:30`），确认导出 `000000000011c958 T _venire_breeze_dispatch_json` 与 `000000000011dc64 T _venire_breeze_free_string` |
| `cargo tree --offline` 门禁 | `RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo tree --offline --manifest-path nsh/workbench/ext/venire-breeze-ffi/Cargo.toml -e normal --prefix none` | `1`（外层管道 `0`） | 沙箱拦截：`error: could not create home directory: '/Users/glow/.rustup': File exists (os error 17)`（未设 `RUSTUP_HOME` 时则尝试联网同步 stable channel 并报 DNS 错误） |
| `Cargo.lock` 零污染与保留核验（回退证据） | `python3` + `tomllib` 解析 `venire-breeze-ffi/Cargo.lock`（565 包）与 `venire-breeze-native/Cargo.lock`（161 包） | `0` | 禁入依赖与敏感子串命中 **`[]`（零污染）**；QJS / WebDAV / S3 / SQLite 保留包 **全部存在，缺失 `[]`** |
| UI 截图与四联图 | `nsh test` / `compare_parity.py` | `N/A` | 纯 Rust 内核裁剪与 FFI 桥接任务，无 TSX UI 组件与 Flutter 视觉基线 |

## 2. 依赖裁剪、框架无关零污染与保留清单核对

### 2.1 四份 `Cargo.toml` 核验结果
- **`nsh/workbench/ext/venire-breeze-ffi/Cargo.toml`**：包名 `venire-breeze-nshm`（`cdylib` + `rlib`，库名 `venire_breeze_ffi`），独立 `[workspace]` + `[patch.crates-io]`（`rquickjs-sys` 锁定 `deretame/breeze-rquickjs-sys` rev `e26cb76ba763f398cd3187c8bd1b508b23af3816`）；以 `default-features = false, features = ["qjs-runtime", "decode", "db-core", "breeze-sync"]` 依赖 `breeze-core`。
  - **版本漂移提示**：`nsh-core` 当前为 `=0.12.0`（早先 `r223` / `r237j` 报告记录为 `=0.11.1`）。
  - 额外依赖：`venire_state_core`、`skwir-sync`（`vendor/rossi/rust/skwir_sync`）、`brotli`、`reqwest`（`rustls` + `stream`）、`base64`、`serde`、`serde_json`、`tokio`、`xxhash-rust`、`tempfile`。
- **`nsh/workbench/ext/venire-breeze-native/Cargo.toml`**：仅 `libc = "0.2"` 与 `nsh-core = "=0.12.0"`，严格轻量化隔离。
- **`vendor/rossi/rust/breeze-core/Cargo.toml`**：`default` 保留全部 7 项 feature（兼容上游/`windcore`）；`legacy-objectbox`（`breeze-lmdb`、`sevenz-rust`）、`archive-pack`（`rars`、`tar`、`tokio-tar`、`zip`、`sevenz-rust`）、`builtin-plugins` 均为可选门控；**零 `wulfperl` 依赖**；`host-fronting` 默认关闭。
- **`vendor/rossi/rust/rquickjs_playground/Cargo.toml`**：`axum = "0.8.9"` 严格位于 `[dev-dependencies]`，`[dependencies]` 无 `axum`。

### 2.2 `Cargo.lock` 实测校验结果
- **`nsh/workbench/ext/venire-breeze-ffi/Cargo.lock`（565 packages）**：
  - 禁入精确包名检查（`breeze-lmdb`、`sevenz-rust`、`rars`、`breeze-server`、`wulfperl`、`flutter_rust_bridge`、`ort`、`axum`、`windcore`、`tar`、`tokio-tar`、`zip`）：**`FORBIDDEN_PRESENT: []`**。
  - 禁入子串检查（`objectbox`、`lmdb`、`windcore`、`wulfperl`、`breeze-server`、`sevenz`、`rars`、`axum`、`flutter_rust_bridge`、`ort`）：**`SUBSTRING_HITS: []`**。
  - 保留核心包核对（**`PRESERVED_MISSING: []`**）：
    - `breeze-core 0.1.0 [local]`
    - `rquickjs 0.12.2`
    - `rquickjs-sys 0.12.2 [git+https://github.com/deretame/breeze-rquickjs-sys?rev=e26cb76ba763f398cd3187c8bd1b508b23af3816#e26cb76ba763f398cd3187c8bd1b508b23af3816]`
    - `rquickjs_playground 0.1.0 [local]`
    - `reqwest_dav 0.3.3`
    - `rusqlite 0.43.0`
    - `aes 0.8.4`、`aes-gcm 0.10.3`、`ctr 0.9.2`、`hmac 0.12.1`、`sha2 0.10.9` & `0.11.3`
    - `serde-xml-rs 0.6.0` & `0.8.2`
    - `ferrous-opencc 0.4.0`
- **`nsh/workbench/ext/venire-breeze-native/Cargo.lock`（161 packages）**：`SUBSTRING_HITS: []`（仅含 `sha2 0.11.3`）。

### 2.3 QJS 与 WebDAV/S3 代码路径核对
- `nsh/workbench/ext/venire-breeze-ffi/src/lib.rs`：`BreezeFacade` 与 C ABI `venire_breeze_dispatch_json` 完整暴露并分发 QJS（`install_plugin`、`call_plugin`、`cancel_task_group`、`configure_network`、`delete_plugin`、`aggregate_search`）及云同步（`validate_cloud_sync`、`test_cloud_sync`、`run_cloud_sync`）。
- `nsh/workbench/ext/venire-breeze-ffi/src/sync_ops.rs`：复用 `breeze_core::sync`（`SyncConfig`、`SyncEnv`、`SyncGate`、`SyncMode`、`run_sync`、`test_connection`）配合 `freya_sync::SyncState` 文件租约锁与共享 `device_id`（通过 `#[path = "../../../../../vendor/rossi/rust/src/freya_sync.rs"]` 复用，不链接 `windcore`，不含 `breeze-server`）。
- `nsh/workbench/ext/venire-breeze-ffi/src/` 共 14 个 `.rs` 文件（较 `r237j` 新增 `catalog.rs`、`offline.rs`、`offline_center.rs`、`rossi.rs`、`rossi_download.rs`、`rossi_shelf.rs`、`updates.rs`）。

## 3. 缺失证据、阻塞项与回退路径

1. **实时 `cargo tree` / `cargo test` 被当前沙箱环境阻断**：
   - `cargo` 位于 `/opt/homebrew/opt/rustup/bin/cargo`，但受限 shell 访问 `/Users/glow/.rustup` 触发 `os error 17`，且 `zeron status` 显示 `IPC: not listening on 127.0.0.1:27654`。
   - **已执行回退路径**：直接用 `python3` + `tomllib` 解析两个 `Cargo.lock` 并对 `libvenire_breeze_ffi.dylib` 执行 `nm -gU` 核验符号，确认静态依赖树零污染与保留完整。
2. **版本推进导致旧单测证据过期（防返工重点）**：
   - `r223` 报告的 `venire-breeze-ffi`（5/5）与 `venire-breeze-native`（2/2）单测通过记录基于 `nsh-core = "=0.11.1"` 与 `vendor/rossi` `fec56ccc`。当前仓库已推进至 `nsh-core = "=0.12.0"` 与 `vendor/rossi` `45507647`（且 `venire-breeze-ffi/src/` 扩至 14 个文件），必须重新执行回归测试。
3. **AC #1 仍阻塞（`vendor/rossi` 只读边界）**：
   - 据 `r223` 既有记录，`vendor/rossi/rust/rquickjs_playground` 单测为 `170 passed; 31 failed; 5 ignored`（29 项 `127.0.0.1` 回环内网拦截失败 + 2 项 `web_runtime::http::tests` 元数据断言失败）。本轮未获准改动 `vendor/`，也无法重跑确认是否随 `45507647` 变化。

## 4. 待执行补齐步骤（恢复 Zeron IPC 或在非沙箱终端执行）

```bash
export CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target
# 1. live cargo tree 门禁
cargo tree --offline --manifest-path nsh/workbench/ext/venire-breeze-ffi/Cargo.toml -e normal --prefix none
# 2. breeze-ffi / breeze-native 单测回归（覆盖 nsh-core 0.12.0 与 HEAD 45507647）
cargo test --manifest-path nsh/workbench/ext/venire-breeze-ffi/Cargo.toml --lib
VENIRE_BREEZE_FFI_LIB=$CARGO_TARGET_DIR/debug/libvenire_breeze_ffi.dylib \
  cargo test --manifest-path nsh/workbench/ext/venire-breeze-native/Cargo.toml --lib
# 3. AC #1：授权修复 vendor/rossi/rust/rquickjs_playground 后重跑至 0 failed
cargo test --manifest-path vendor/rossi/rust/rquickjs_playground/Cargo.toml --lib -- --test-threads=1
```

## 5. 合规确认

- 未修改任何源码文件、共享热点文件或任务卡；未触碰 Telegram 对话及远程浏览器/Quill 会话。
- 未修改系统设置、未重启应用、未打开新标签。
- 仅追加本独立交接文件。
