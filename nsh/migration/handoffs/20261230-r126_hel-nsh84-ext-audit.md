# V29-R126-HEL-NSH84-EXT-AUDIT — `venire-reader` 只读审计

- **Task**: `V29-R126-HEL-NSH84-EXT-AUDIT` (`57b6e875171e7051`, Helium `--neon-limited`)
- **Date**: 2026-12-30（网页端完成输出后因 `REMOTE_TOOL_DEVICE_UNREACHABLE` 未直写，由调度端原样落盘）
- **Scope**: 仅读取 `nsh/workbench/ext/venire-reader/Cargo.toml` 与 `nsh/workbench/ext/venire-reader/src/lib.rs`（未改源码、未跑 `nsh test`/`cargo build`）。

## 1. Crate 与依赖概览（`Cargo.toml`）

- **Crate**: `venire-reader 0.1.0`，`edition = "2024"`，`publish = false`，独立 `[workspace]`。
- **NSH 绑定**: `nsh-core = "=0.11.1"`、`nsh-gpu = "=0.11.1"`；`dev-dependencies` 为 `nsh-core = { version = "=0.11.1", features = ["declarations"] }` 与 `pollster = "0.4"`。
- **内部路径依赖**:
  - `rossi-reader-engine = { path = "../../../../vendor/rossi/rust/reader_engine" }`（注释提示 `rosier_backend/build.rs` 依赖相对父目录解析上游 checkout）
  - `venire_state_core = { path = "../../../../core/venire_state_core" }`
  - `venire-ptilo-native = { path = "../venire-ptilo-native" }`
- **基础依赖**: `anyhow = "1"`、`bytemuck = "1"`、`serde = { version = "1", features = ["derive"] }`、`serde_json = "1"`、`url = "2"`。
- **构建配置**: `[profile.dev] debug = 0`；未声明 `[features]` 段。

## 2. `nshm` 注册与 `Reader` 导出方法（`src/lib.rs`）

- **注册**: `#[native_module("venire-reader")]`，包含 `registry.module::<Reader>()` 与 `registry.gpu_renderer("venire-reader/viewport", viewport::Viewport::default)`。
- **声明子模块**: `controls`、`gpu`、`session`、`#[cfg(test)] tests`、`trace`、`viewport`。
- **全局会话**: `static SESSION: Mutex<Option<Arc<session::Session>>> = Mutex::new(None);`

| 方法签名 | 内部行为 / Command | 参数校验与返回值 |
| --- | --- | --- |
| `open(source_descriptor: JsonValue) -> u32` | `Open::parse` → `Session::new(id, source)`，替换全局 `SESSION` 并向旧会话发 `Command::Close` | `Local { path }` 需 `/` 或 `file:///` 开头；`Ptilo { artworkId, pages }` 需非空且每页 `src`/可选 `thumbnailUrl` 为 `/`、`http://`、`https://` 或 `file:///`；非法返回 `0`，合法返回自增 `u32` ID（1 起，`AtomicU32::Relaxed`）。另收可选 `page`、`sourceId`、`initialPageName`。 |
| `go_to(page: u32)` | `Command::Go(page as usize)` | 返回 `()`，fire-and-forget |
| `next()` | `Command::Next` | 返回 `()` |
| `prev()` | `Command::Prev` | 返回 `()` |
| `set_sort(order: String)` | `Sort::parse(&order)` → `Command::Sort(order)` | 注释列出 `original` / `name` / `name_desc` / `reverse`，非法静默忽略 |
| `set_slideshow(interval_ms: u32)` | `Command::Slideshow(interval_ms)` | `0` 停止 |
| `pause_slideshow(paused: bool)` | `Command::Pause(paused)` | 不改变间隔 |
| `set_mode(mode: String)` | `Command::Mode(Paged \| Double \| Vertical)` | 仅 `paged`、`double`、`vertical`，其余静默返回 |
| `set_direction(direction: String)` | `Command::Rtl(false \| true)` | 仅 `ltr`、`rtl`，其余静默忽略 |
| `set_fit(fit: String)` | `Command::Fit(Contain \| Width \| Height \| Original)` | 仅 `contain`、`fit_width`、`fit_height`、`original`，其余静默返回 |
| `zoom_to(zoom: f64)` | `Command::Zoom(zoom.clamp(0.5, 8.) as f32)` | 仅 `zoom.is_finite()` 时发送 |
| `rotate(degrees: i32)` | `Command::Rotate(degrees / 90)` | 仅 `degrees % 90 == 0` 时发送 |
| `memory_pressure()` | `Command::Pressure` | 请求释放可选缓存，无确认返回 |
| `close()` | `SESSION.lock().unwrap().take()` 后发 `Command::Close` | 解绑命令目标；不等待异步销毁完成 |

## 3. `VENIRE_OPTRACE` 零开销控制

- `Cargo.toml` 无 `[features]` 段，不存在编译期 Cargo feature 裁剪门控。
- `src/lib.rs` 未出现 `VENIRE_OPTRACE` 字面量，仅声明 `mod trace;`；开关读取、缓存与关闭态零分配/零格式化保证需在 `src/trace.rs` 或依赖 crate 中确认。

## 4. G1–G3 实机缺口（供 `05:57` `Neon` `NSH-84` 接力）

- **G1（接口与诊断面）**: 除 `open() -> u32` 外其余 13 个方法均为 `-> ()`，无页码/总数/排序/缩放/旋转/幻灯片状态回读接口，也无 `open()` 失败原因或 `memory_pressure()`/`close()` 完成回执。
- **G2（`VENIRE_OPTRACE` 闭环）**: 需 `NSH-84` 直读 `src/trace.rs` 与调用点确认：① 环境变量是否只读一次并缓存；② 关闭态是否跳过格式化与锁竞争；③ 无编译期 feature 门控下热路径开销是否可接受。
- **G3（GPU Viewport 与会话生命周期）**: 多页 `Ptilo`/本地 `file:///` 解码、`memory_pressure()` 实际释放效果及快速切书覆盖旧 `SESSION` 时的异步 `Close`/GPU fencing 需在 `viewport.rs`、`gpu.rs`、`session.rs` 与实机路径下验证。
