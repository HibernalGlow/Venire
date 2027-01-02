# NSH-92 架构攻坚、裁剪边界门禁补齐与实时验证交接（V29-R242A-NEON-ARCH-NSH92）

- **唯一任务标记**：`[V29-R242A-NEON-ARCH-NSH92]`
- **任务卡**：`NSH-92` — `[Rust 内核裁剪] 裁剪 breeze-core 与 rquickjs_playground 并新建 venire-breeze-nshm`
- **任务卡元数据**：`ordinal: 92000` | `milestone: m-2` | `priority: high` | `status: In Progress` | `dependencies: [NSH-91]`
- **验证状态**：`IN PROGRESS / PARTIAL`（**严禁标为 `VERIFIED`**：AC #2、AC #3、AC #4 及新增 `cargo tree` + `core/*` + Facade 契约门禁集成测试全部实时通过；AC #1 在 `vendor/rossi/rust/rquickjs_playground/` 只读边界内实测仍为 `170 passed; 31 failed; 5 ignored`，未转绿）
- **工作目录**：`/Users/glow/Base/Code/Freya/Venire`
- **统一构建目标**：`CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`
- **执行设备与执行器**：`glow-air`；`/Users/glow/.local/zeron-cli/zeron status` 显示 `IPC: not listening on 127.0.0.1:27654`，按「验证不可逃避铁律」在 Paseo 创建独立可见会话 `NSH-92 Rust Kernel Trim & Breeze NSHM (V29-R242A)`（终端标签 `nsh92-verify`）完成全部实时 Cargo 核验与测试。
- **磁盘状态**：初始 `df -h /` 可用 `7.9Gi`（62%），全部验证结束后可用 `4.0Gi`（77%），全程无 `no space left on device` 错误。
- **UI 截图与四联图说明**：`N/A` — NSH-92 为纯 Rust 内核裁剪与 `nshm` FFI 桥接任务，不涉及 TSX UI 组件与 Flutter 视觉基线，不适用 `nsh test` / `compare_parity.py` 像素四联图。

---

## 1. 本轮新增变更（零热点文件冲突、零 `vendor/` 改动）

| 文件路径 | 变更类型 | 说明 |
| --- | --- | --- |
| `nsh/workbench/ext/venire-breeze-ffi/tests/trim_boundary_gate.rs` | 新增（集成测试门禁，259 行） | 补齐 4 项可执行门禁测试：<br>1. `cargo_tree_gate_enforces_trimmed_breeze_ffi_boundaries`：执行 `cargo tree --offline -e normal --prefix none`，断言禁入 crate 零出现且 QJS/WebDAV/S3/SQLite 关键 crate 全量保留。<br>2. `cargo_tree_gate_enforces_native_featherweight_isolation`：断言 `venire-breeze-native` 仅依赖 `libc` + `nsh-core`，零链接 `breeze-core` / `rquickjs` / `windcore`。<br>3. `pure_core_manifests_have_zero_framework_or_legacy_pollution`：扫描全部纯 `core/*/Cargo.toml`，断言零 UI 框架 / FFI 桥接 / ObjectBox 污染。<br>4. `c_abi_dispatch_contract_and_native_facade_commands_stay_in_sync`：直接调用 `venire_breeze_dispatch_json` / `venire_breeze_free_string` 校验 `status`、WebDAV/S3 `validate_cloud_sync`、非法命令错误包，并核对 `venire-breeze-native` 全部 21 个命令在 `venire-breeze-ffi/src/lib.rs` 中均有派发分支。 |
| `nsh/migration/handoffs/20270101-1735_neon-arch-to-coordinator_v29-r242a-nsh92.md` | 新增（独立交接文件） | 本交接文档。 |

---

## 2. 逐文件裁剪边界、零框架污染与 Facade 契约核对

### 2.1 四份 `Cargo.toml` 与源码边界
- `vendor/rossi/rust/breeze-core/Cargo.toml` & `src/lib.rs` & `src/db/mod.rs` & `src/decode/segmentation.rs`：
  - `default` 保留全部 7 项 feature 兼容上游与旧 `windcore`。
  - `legacy-objectbox`（`breeze-lmdb`、`sevenz-rust`、`db::obx_reader`、`db::obx_archive`）、`archive-pack`（`rars`、`tar`、`tokio-tar`、`zip`、`comic_archive`）、`builtin-plugins` 均为严格 `#[cfg(feature = ...)]` 门控。
  - `decode/segmentation.rs` 已内联 APNG/WebP 动图头嗅探，完全切断 `breeze-core -> wulfperl` 依赖。
- `vendor/rossi/rust/rquickjs_playground/Cargo.toml`：
  - `axum = "0.8.9"` 严格位于 `[dev-dependencies]`，`[dependencies]` 无 `axum`。
- `nsh/workbench/ext/venire-breeze-ffi/Cargo.toml` & `src/*.rs`（14 文件，最大 `lib.rs` 587 行，均远低于 1000 行红线）：
  - 包名 `venire-breeze-nshm`，库名 `venire_breeze_ffi`（`cdylib` + `rlib`），独立 `[workspace]` + `[patch.crates-io]`（`rquickjs-sys` 锁定 `deretame/breeze-rquickjs-sys#e26cb76b`）。
  - 以 `default-features = false, features = ["qjs-runtime", "decode", "db-core", "breeze-sync"]` 依赖 `breeze-core`；`nsh-core = "=0.12.0"`。
  - 源码全文检索禁入关键字（`windcore`/`objectbox`/`obx_reader`/`breeze_lmdb`/`breeze_server`/`sevenz`/`rars`/`wulfperl`/`flutter_rust_bridge`）：零代码引用（仅 `sync_ops.rs:3` 文档注释声明刻意排除 `breeze-server`）。
  - 通过 `#[path = "../../../../../vendor/rossi/rust/src/freya_sync.rs"]` 复用共享 `device_id` 与文件租约锁，不链接 `windcore`。
- `nsh/workbench/ext/venire-breeze-native/Cargo.toml` & `src/lib.rs`（440 行）：
  - 直接依赖仅 `libc v0.2.192` 与 `nsh-core v0.12.0`，以 `RTLD_NOW | RTLD_LOCAL` 动态加载 `libvenire_breeze_ffi.dylib`，隔离 `quickjs-ng` 与 NSH 内置 `quickjs-jit-sys` 符号。

### 2.2 纯 `core/*` 零框架污染核验（实时 `cargo tree --offline`）
- 全部 15 个独立纯 Rust `core/*` crate（`freya_core`、`freya_download_core`、`venire_bubbles_core`、`venire_cli_core`、`venire_media_core`、`venire_model_runtime`、`venire_novel_core`、`venire_plugin_host`、`venire_social_core`、`venire_source_core`、`venire_state_core`、`venire_sync_core`、`venire_timeline_core`、`venire_translation_core`、`venire_xqt_transport`）实时 `cargo tree --offline -e normal --prefix none` 均为 **`EXIT=0 CLEAN`**，零 `nsh-core`/`flutter_rust_bridge`/`uniffi`/`jni`/`windcore`/`breeze-lmdb`/`sevenz-rust`/`rars`/`breeze-server`/`gpui`/`winit`/`cocoa`/`objc2-app-kit`。
- `core/venire_twikit_adapter` 离线缓存缺 `alloc-stdlib v0.2.2`，但直接审阅其 `Cargo.toml` 确认仅依赖 `async-trait`、`serde`、`serde_json`、`thiserror`、`twikit-rs`、`venire_social_core`（零框架污染）。
- `core/ptilo_rust`、`core/rossi_rust` 为指向 `../vendor/*/rust` 的符号链接，非独立 `core/*` crate。

---

## 3. 实时自主验证命令、退出码与实测结果

全部 Cargo 命令均在 `/Users/glow/Base/Code/Freya/Venire` 下显式设置 `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`（`rustc 1.103.0-nightly (6f5af70d5 2026-12-25)`，`vendor/rossi` HEAD `45507647`）：

| 序号 | 检查项 | 命令 | 退出码 | 实测结果 |
| --- | --- | --- | --- | --- |
| 1 | Zeron 状态 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 69143)`，`IPC: not listening on 127.0.0.1:27654`（切换 Paseo 独立终端执行以下全部命令） |
| 2 | `venire-breeze-ffi` 依赖树门禁 (AC #3) | `cargo tree --offline --manifest-path nsh/workbench/ext/venire-breeze-ffi/Cargo.toml -e normal --prefix none` | `0` | 禁入依赖 **`NONE`**；保留 `breeze-core`、`rquickjs v0.12.2`、`rquickjs-sys v0.12.2 (deretame/breeze-rquickjs-sys#e26cb76b)`、`rquickjs_playground`、`reqwest_dav v0.3.3`、`rusqlite v0.43.0`、`aes`/`aes-gcm`/`ctr`/`hmac`/`sha2`、`serde-xml-rs`、`ferrous-opencc`、`venire_state_core`、`freya_core` |
| 3 | `venire-breeze-native` 依赖树门禁 (AC #3) | `cargo tree --offline --manifest-path nsh/workbench/ext/venire-breeze-native/Cargo.toml -e normal --depth 1` | `0` | 仅 `libc v0.2.192` 与 `nsh-core v0.12.0`，禁入依赖 **`NONE`** |
| 4 | `venire-breeze-ffi` 单测回归 (AC #4) | `cargo test --offline --manifest-path nsh/workbench/ext/venire-breeze-ffi/Cargo.toml --lib` | `0` | **`19 passed; 0 failed; 0 ignored`**（覆盖 SQLite v5、插件配置、聚合搜索 OpenCC 过滤、`venire-breeze://` 缓存、WebDAV/S3 校验、共享设备身份/租约锁、书架/下载/阅读器设置往返） |
| 5 | `venire-breeze-ffi` 动态库与 C ABI (AC #4) | `cargo build --offline --manifest-path nsh/workbench/ext/venire-breeze-ffi/Cargo.toml --lib` + `nm -gU` | `0` | 产出 `nsh/workbench/target/debug/libvenire_breeze_ffi.dylib`（67M）；确认导出 `_venire_breeze_dispatch_json` 与 `_venire_breeze_free_string` |
| 6 | `venire-breeze-native` 单测回归 (AC #4) | `VENIRE_BREEZE_FFI_LIB=$CARGO_TARGET_DIR/debug/libvenire_breeze_ffi.dylib cargo test --offline --manifest-path nsh/workbench/ext/venire-breeze-native/Cargo.toml --lib` | `0` | **`2 passed; 0 failed; 0 ignored`**（含显式 dylib 加载校验） |
| 7 | 新增 `cargo tree` + `core/*` + Facade 门禁集成测试 | `cargo test --offline --manifest-path nsh/workbench/ext/venire-breeze-ffi/Cargo.toml --test trim_boundary_gate` | `0` | **`4 passed; 0 failed; 0 ignored`**（0.60s） |
| 8 | `breeze-core` 裁剪特性编译 (AC #2) | `cargo check --offline --manifest-path vendor/rossi/rust/breeze-core/Cargo.toml --no-default-features --features qjs-runtime,decode,db-core,breeze-sync` | `0` | 通过（仅 2 条既有 `rquickjs_playground` `filetime::set_file_times` 弃用告警） |
| 9 | `breeze-core` 动图头嗅探单测 (AC #2) | `cargo test --offline --manifest-path vendor/rossi/rust/breeze-core/Cargo.toml --no-default-features --features qjs-runtime,decode,db-core,breeze-sync --lib decode::segmentation::tests -- --test-threads=1` | `0` | **`2 passed; 0 failed`**（APNG 与动图 WebP） |
| 10 | `breeze-core` 默认全开编译 (AC #2) | `cargo check --offline --manifest-path vendor/rossi/rust/breeze-core/Cargo.toml` | `0` | 通过（兼容上游与旧 `windcore`） |
| 11 | 格式检查 | `cargo fmt --manifest-path nsh/workbench/ext/venire-breeze-{ffi,native}/Cargo.toml -- --check` | `1` / `0` | `venire-breeze-native` 通过；`venire-breeze-ffi` 有既有 6 处换行格式差异（未动旧文件以防合并冲突） |
| 12 | `rquickjs_playground` 单测 (AC #1) | `cargo test --offline --manifest-path vendor/rossi/rust/rquickjs_playground/Cargo.toml --lib -- --test-threads=1` | `101` | **FAILED**：`170 passed; 31 failed; 5 ignored`（详见第 4 节阻塞项） |

---

## 4. 明确阻塞路径（AC #1）与停下等待处理项

- **阻塞位置**：`vendor/rossi/rust/rquickjs_playground/`（按子模块隔离与本轮只读 `vendor/` 边界，未修改 `vendor/rossi`）。
- **实测失败分类（共 31 项，与 `r223` 一致，HEAD `45507647` 尚未修复）**：
  1. **29 项回环内网拦截失败**：`tests::compat::*`（2 项）、`tests::fetch::*`（15 项，含 `fetch_allow_private_network_when_config_enabled`）、`tests::fetch_timeout::*`（12 项），指向 `127.0.0.1` 的测试请求被私有网络守卫拦截。
  2. **2 项 HTTP 响应元数据断言失败**：`web_runtime::http::tests::response_host_meta_is_exposed_to_js` 与 `web_runtime::http::tests::response_payload_carries_timing_and_size`。
- **需调度者/用户授权后执行的收口动作**：
  1. 获准在 `vendor/rossi` 的 `venire` 分支修复 `rquickjs_playground` 的私有网络拦截开关传递与 `web_runtime::http` 响应元数据暴露。
  2. 重跑 `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --offline --manifest-path vendor/rossi/rust/rquickjs_playground/Cargo.toml --lib -- --test-threads=1` 至 `0 failed`。
  3. 转绿后由 `coordinator` 更新 `backlog/tasks/nsh-92` 与 `nsh/migration/ledger/` 为 `VERIFIED`。

## 5. 合规确认

- 未修改 `vendor/`、未修改共享热点文件（`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`App.tsx`、任务卡原文）。
- 未修改系统设置、未主动重启应用、未打开新标签、未触碰 Telegram 对话及远程浏览器/Quill 会话。
