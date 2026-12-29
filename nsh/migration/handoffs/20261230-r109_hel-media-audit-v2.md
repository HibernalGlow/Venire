# V29-R109-HEL-MEDIA-AUDIT-V2: `venire_media_core` 极简只读核查

- 日期：2026-12-30（本地执行时间 2026-12-29）
- 任务标签：`V29-R109-HEL-MEDIA-AUDIT-V2`
- 模式：只读核查（未修改业务代码、未运行 `nsh test` / `cargo build`、未 `git commit`、未写 `done_queue.jsonl`）
- 核查范围：
  - `core/venire_media_core/Cargo.toml`
  - `core/venire_media_core/src/lib.rs`
  - `core/venire_media_core/src/mpv_ffi.rs`

## 1. 零 `nsh` / FRB 依赖确认

`core/venire_media_core/Cargo.toml` 声明如下：

- Crate：`venire_media_core` (`version = "0.1.0"`, `edition = "2024"`, `publish = false`, `license = "GPL-3.0-or-later"`)
- Crate 类型：`rlib`
- `[dependencies]`：`serde = { version = "1.0", features = ["derive"] }`、`serde_json = "1.0"`
- `[target.'cfg(unix)'.dependencies]`：`libc = "0.2"`
- 无 `[dev-dependencies]`、无 `[build-dependencies]`

结论：**零 `nsh`、零 `flutter_rust_bridge`（FRB）、零 GUI、零编译期 `libmpv` 链接依赖**。`lib.rs` 与 `mpv_ffi.rs` 仅使用标准库、`libc`（Unix 分支）以及 crate 内部模块（`contracts`、`engine`、`mpv_commands`、`mpv_ffi`）。

## 2. 对外公共导出与公共函数清单

### 2.1 `src/lib.rs` 顶层导出

- 公共模块：`contracts`、`engine`、`mpv_commands`、`mpv_ffi`
- 顶层 `pub use`：
  - `contracts::*`（未在本次清单内展开）
  - `engine::MediaPlayerSession`（未在本次清单内展开）
  - `mpv_commands::{MpvOp, build_open_ops, clamp_playback_rate, classify_mpv_network_failure, format_mpv_sub_color, is_fatal_mpv_http_status, resolve_media_route, to_mpv_filter_delta, to_mpv_sub_back_color, to_mpv_sub_pos, translate_transport_command}`
  - `mpv_ffi::{MockMpvDriver, MpvDriver, default_libmpv_candidates, probe_libmpv}`

注：`format_mpv_api_version`、`DynamicLibMpv`、`LiveMpvDriver` 未在 `lib.rs` 顶层 re-export，外部调用方需经由 `venire_media_core::mpv_ffi::...` 访问。

### 2.2 `src/mpv_ffi.rs` 公共 API

- Trait `MpvDriver: Send`：
  - `fn backend_id(&self) -> &'static str`
  - `fn apply_op(&mut self, op: &MpvOp) -> Result<(), String>`
  - `fn bind_wid(&mut self, _wid: i64) -> Result<(), String>`（默认 `Ok(())`）
  - `fn close_media(&mut self) -> Result<(), String>`（默认下发 `MpvOp::Command { args: vec!["stop"] }`）
- Struct `MockMpvDriver`（公开字段：`ops: Vec<MpvOp>`、`bound_wid: Option<i64>`、`fail_next: Option<String>`）：
  - `pub fn new() -> Self`
  - `MpvDriver::backend_id` 返回 `"rossi.mpv.mock"`
- 公共函数：
  - `pub fn default_libmpv_candidates() -> Vec<PathBuf>`（搜索顺序：`VENIRE_LIBMPV_PATH` -> `<exe_parent>/../Frameworks/libmpv.{2.,}dylib` -> `<exe_parent>/Frameworks/libmpv.2.dylib` -> macOS Homebrew/usr/local 路径 -> Linux 标准库路径）
  - `pub fn format_mpv_api_version(version: u64) -> String`（高 48 位为 major，低 16 位为 minor）
  - `pub fn probe_libmpv(custom_paths: Option<&[PathBuf]>) -> MpvProbeResult`（Unix 走动态加载探测；非 Unix 返回 `available: false` 与未实现说明）
- Unix 平台重导出（`#[cfg(unix)] pub use unix_ffi::{DynamicLibMpv, LiveMpvDriver, probe_libmpv}`）：
  - `MpvHandle`（`#[repr(C)]` 不透明句柄）
  - `DynamicLibMpv`（`Clone, Copy`, `unsafe impl Send + Sync`）：
    - `pub fn load_from_path(path: &Path) -> Result<Self, String>`
    - `pub fn api_version(&self) -> u64`
    - 绑定 10 个 C-API 符号：`mpv_client_api_version`、`mpv_error_string`、`mpv_create`、`mpv_initialize`、`mpv_terminate_destroy`、`mpv_set_option_string`、`mpv_set_property`、`mpv_set_property_string`、`mpv_command`、`mpv_wakeup`
  - `LiveMpvDriver`（`unsafe impl Send`）：
    - `pub fn open_default() -> Result<Self, String>`（先 `probe_libmpv(None)`，再加载 dylib、`mpv_create`、预设 `terminal=no` / `input-default-bindings=no` / `input-vo-keyboard=no` / `osc=no` / `vo=libmpv`、最后 `mpv_initialize`）
    - `MpvDriver::backend_id` 返回 `"rossi.mpv"`；`apply_op` 覆盖 `SetOptionString` / `SetPropertyString` / `SetPropertyDouble` / `SetPropertyFlag` / `Command`；`bind_wid` 通过 `MPV_FORMAT_INT64` 设置 `wid`

## 3. 释放契约核查

1. **`LiveMpvDriver` 正常销毁**：实现 `Drop`，当 `!self.handle.is_null()` 时先调用 `mpv_wakeup(handle)` 再调用 `mpv_terminate_destroy(handle)`，随后置 `self.handle = ptr::null_mut()` 防止双重释放。
2. **`open_default` 初始化失败回收**：若 `mpv_initialize` 返回负值错误码，在返回 `Err(err)` 前立即调用 `mpv_terminate_destroy(handle)`，不泄漏 `MpvHandle`。
3. **媒体级停止与句柄生命周期分离**：`MpvDriver::close_media()` 默认发送 `"stop"` 命令，仅停止当前媒体，不销毁 `MpvHandle`。
4. **只读观察（非阻断，本次未改）**：
   - `DynamicLibMpv` 持有 `_dl_handle`（`dlopen(..., RTLD_NOW | RTLD_LOCAL)`）且实现 `Clone, Copy`，未实现 `Drop` 调用 `libc::dlclose`；在 `load_from_path` 若某次 `dlsym` 失败提前返回 `Err`，也不会 `dlclose` 该次打开的句柄。
   - `LiveMpvDriver::open_default()` 在 `probe_libmpv(None)` 成功后再调用了一次 `DynamicLibMpv::load_from_path`。
