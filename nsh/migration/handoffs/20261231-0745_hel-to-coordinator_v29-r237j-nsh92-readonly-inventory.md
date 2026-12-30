# NSH-92 无冲突只读盘点与独立交接（V29-R237J-HEL-NSH-92）

- **唯一任务标记**：`[V29-R237J-HEL-NSH-92]`
- **任务卡**：`NSH-92` — `[Rust 内核裁剪] 裁剪 breeze-core 与 rquickjs_playground 并新建 venire-breeze-nshm`
- **元数据**：`ordinal: 92000` | `milestone: m-2` | `priority: high` | `status: In Progress` | `dependencies: [NSH-91]`
- **依赖状态**：`NSH-91` 仍为 `In Progress`（AC #1 已勾选，AC #2 / AC #3 未勾选），本轮严格按只读盘点执行，**未修改任何源码、未改动共享热点文件、未宣称 `VERIFIED`**。
- **验证状态**：`PARTIAL / INVENTORY-ONLY`（**非 `VERIFIED`**）
- **工作目录**：`/Users/glow/Base/Code/Freya/Venire`
- **统一构建目标**：`CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`
- **执行设备**：`glow-air`

## 1. `core/`、`vendor/rossi/rust/` 与 `venire-breeze-nshm` 现状核对

- **符号链接拓扑**：
  - `core/rossi_rust -> ../vendor/rossi/rust`
  - `core/ptilo_rust -> ../vendor/ptilo/rust`
  - `core/` 下无独立 `venire-breeze-nshm` 目录；实际 NSHM 桥接 crate 位于 `nsh/workbench/ext/`（双 crate 隔离模式）。
- **`vendor/rossi` 子模块状态（只读核验）**：
  - 分支/HEAD：`venire` @ `fec56ccc`（`2026-12-31 01:24:33 +0800`，`chore(rossi): update Cargo.lock for feature-gated breeze-core`）。
  - 既有未跟踪项：`rust/reader_engine/`、`rust/wulfperl/rustc-ice-2026-12-29T16_41_21-73549.txt`（本轮零改动）。
- **核心 crate 核对表**：

| 路径 | Cargo 包名 / 库名 | 现状摘要 |
| --- | --- | --- |
| `vendor/rossi/rust/breeze-core/Cargo.toml` | `breeze-core` (`breeze_core`) | `default` 保留全部 7 项 feature（含上游兼容）；**零 `wulfperl` 依赖**；`host-fronting` 默认关闭；`legacy-objectbox`（`breeze-lmdb`、`sevenz-rust`）与 `archive-pack`（`rars`、`tar`、`tokio-tar`、`zip`、`sevenz-rust`）已做可选 feature 门控。 |
| `vendor/rossi/rust/rquickjs_playground/Cargo.toml` | `rquickjs_playground` | `axum = "0.8.9"` 严格位于 `[dev-dependencies]`，`[dependencies]` 无 `axum`；`[patch.crates-io]` 将 `rquickjs-sys` 锁定至 `deretame/breeze-rquickjs-sys` rev `e26cb76ba763f398cd3187c8bd1b508b23af3816`。 |
| `nsh/workbench/ext/venire-breeze-ffi/Cargo.toml` | `venire-breeze-nshm` (`venire_breeze_ffi`, `cdylib` + `rlib`) | 独立 `[workspace]` + `[patch.crates-io]`，以 `default-features = false, features = ["qjs-runtime", "decode", "db-core", "breeze-sync"]` 依赖 `breeze-core`；源码 7 个文件：`bookshelf.rs`、`image_cache.rs`、`lib.rs`、`search.rs`、`storage.rs`、`sync_ops.rs`、`tests.rs`。 |
| `nsh/workbench/ext/venire-breeze-native/Cargo.toml` | `venire-breeze-native` | 仅依赖 `libc = "0.2"` 与 `nsh-core = "=0.11.1"`，单文件 `src/lib.rs`，以 `RTLD_LOCAL` 动态加载 `libvenire_breeze_ffi.dylib`。 |

## 2. 裁剪边界与 QJS / WebDAV / S3 保留清单

### 2.1 必须保留（启用 feature：`qjs-runtime,decode,db-core,breeze-sync`）
- **QJS 插件运行时（`qjs-runtime`）**：`rquickjs_playground`（依赖 `rquickjs` + `breeze-rquickjs-sys` patch）、`ferrous-opencc`（`japanese-conversion`）、`brotli`、`ciborium`、`dashmap`、`lazy_static`、`md5`、`xxhash-rust`（`xxh3`）、`uuid`（`v4`）、`reqwest`、`reqwest-middleware`、`url`、`tokio`。
- **图片解码与动图嗅探（`decode`）**：`image`（`jpeg`/`png`/`webp`）、`webp`、`md5`（APNG/WebP 动图头嗅探内联实现，无 `wulfperl` 硬依赖）。
- **SQLite 存储核心（`db-core`）**：`rusqlite`（`bundled`/`hooks`）、`freya_core`、`chrono`、`uuid`、`xxhash-rust`。
- **WebDAV / S3 云同步（`breeze-sync`）**：`reqwest_dav`、`serde-xml-rs`、`aes`、`ctr`、`sha2`、`hmac`、`base64`、`flate2`、`zstd`、`reqwest`、`reqwest-middleware`、`url`、`tokio`（覆盖 AES-256-CTR 加密与 S3 SigV4 签名，**不含 `breeze-server`**）。

### 2.2 裁剪剔除（默认关闭 / 禁入 `venire-breeze-ffi`）
- `legacy-objectbox`：`breeze-lmdb`、`sevenz-rust`
- `archive-pack`：`rars`、`tar`、`tokio-tar`、`zip`、`sevenz-rust`
- `builtin-plugins`：默认关闭
- 绝对禁入项：`breeze-server`、`wulfperl`、`axum`（生产依赖）、`windcore`、`flutter_rust_bridge`、`ort`

## 3. 本轮实测命令、退出码与环境阻塞

| 检查项 | 命令 / 方式 | 退出码 | 结果摘要 |
| --- | --- | --- | --- |
| Zeron 状态 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 695)`，`IPC: not listening on 127.0.0.1:27654` |
| 动态库与导出符号 | `ls -la` + `nm -gU nsh/workbench/target/debug/libvenire_breeze_ffi.dylib` | `0` | 产物存在（`64403288` 字节，`Dec 31 03:43`），确认导出 `_venire_breeze_dispatch_json` 与 `_venire_breeze_free_string` |
| `cargo tree` / `cargo test` | 受限 shell 下调用 `cargo` | `127` / 未找到 | 沙箱内 `PATH` 及 `/Users/glow/.cargo/bin/cargo`、`/opt/homebrew/bin/cargo` 均不可见，无法在本轮沙箱内重跑 `cargo tree` 与 `cargo test`（`/Users/glow/.rustup/toolchains` 提示 `Operation not permitted`） |
| UI 截图与四联图 | `nsh test` / `compare_parity.py` | `N/A` | NSH-92 为纯 Rust 内核裁剪与 FFI 桥接任务，无 TSX UI 组件及 Flutter 视觉基线，不适用四联图 MAE/Match |

### 既有实测基线引用（来源：`nsh/migration/handoffs/20261231-r223_neon-nsh92.md`，供调度者核对）
- AC #2 / #3 / #4 已在 `r223` 记录通过（`venire-breeze-ffi` 禁入依赖零命中、5/5 单测通过、`venire-breeze-native` 2/2 单测通过、`breeze-core` 裁剪与默认双模式 `cargo check` 通过、动图头嗅探 2/2 通过）。
- **AC #1 仍阻塞**：`vendor/rossi/rust/rquickjs_playground` 单测 `170 passed; 31 failed; 5 ignored`（29 项 `127.0.0.1` 回环内网拦截失败 + 2 项 `web_runtime::http::tests` 响应元数据断言失败）。

## 4. 验收步骤（待 `NSH-91` 推进及获准改动 `vendor/rossi` 后执行）

1. 在具备完整 Rust 工具链的 `glow-air` 本地终端（或恢复 Zeron IPC `127.0.0.1:27654` 后）执行禁入/保留依赖核验：
   ```bash
   CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
     cargo tree --offline --manifest-path nsh/workbench/ext/venire-breeze-ffi/Cargo.toml -e normal --prefix none
   ```
   确认零命中 `breeze-lmdb`、`sevenz-rust`、`rars`、`breeze-server`、`wulfperl`、`flutter_rust_bridge`、`ort`、`axum`、`windcore`、`tar`、`tokio-tar`、`zip`，并确认保留 `rquickjs`、`rquickjs-sys`、`reqwest_dav`、`rusqlite`、`aes`/`ctr`/`hmac`/`sha2`。
2. 获准修改 `vendor/rossi/rust/rquickjs_playground` 后，修复本地回环测试 `127.0.0.1` 私有网络拦截开关传递与 `web_runtime::http` 的 host meta / timing & size 暴露逻辑。
3. 重跑 AC #1 验证：
   ```bash
   CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
     cargo test --manifest-path vendor/rossi/rust/rquickjs_playground/Cargo.toml --lib -- --test-threads=1
   ```
   要求 `0 failed`。
4. 回归 `venire-breeze-ffi`、`venire-breeze-native` 单测与 `breeze-core` 双特性编译（裁剪 + 默认）。
5. 全部通过后由调度者统一更新 `backlog/tasks/nsh-92` 与 `nsh/migration/ledger/` 状态为 `VERIFIED`。

## 5. 合规确认

- 未修改任何源码文件（`core/`、`vendor/`、`nsh/workbench/ext/`）。
- 未修改共享热点文件（`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`）。
- 未修改系统设置、未重启应用、未打开新标签。
- 仅追加本独立交接文件。
