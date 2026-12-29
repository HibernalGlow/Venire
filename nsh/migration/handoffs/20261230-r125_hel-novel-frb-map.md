# V29-R125-HEL-NOVEL-FRB-MAP：`venire_novel_core` `frb` 依赖与行号清单

- **日期**: 2026-12-30（本地采集时间 2026-12-29T13:11-08:00）
- **任务目标**: 为 `05:57` `Neon` 窗口的 `NSH-43` 剥离 `default = ["frb"]` 准备精确文件与行号清单（保留 `flutter_rust_bridge = "=2.13.0"` 可选依赖兼容适配）。
- **执行模式**: 极简只读（仅读取 `core/venire_novel_core/Cargo.toml`、`core/venire_novel_core/src/lib.rs`，并对 `core/venire_novel_core/src/` 搜索 `frb`；未改任何源码，未跑 `nsh test`/`cargo build`，未写 `done_queue.jsonl`，未 `git commit`）。

## 1. 宿主机基线提醒（来自任务输入）

- `CHECK_RC=0, ok=True, errors=0, warnings=0`
- `SiteSwitchCoordinator.test.ts` 7/7 全绿（合计 35/35 套件 210/210 PASS）
- 约束：`App.tsx` 保持 448 行（<=600）、不动 `vendor/`、不碰共享热点 `theme.json` / `venire-ui/src/index.ts` / `ledger/`

## 2. `core/venire_novel_core/Cargo.toml` 关键行号清单

| 行号 | 内容 | 剥离 `default = ["frb"]` 处理建议 |
|---:|---|---|
| 12 | `[features]` | 保留 feature 段 |
| 13 | `default = ["frb"]` | **核心改动点**：改为 `default = []`，避免 NSH/纯 Rust 消费方默认拉入 FRB |
| 14 | `frb = ["dep:flutter_rust_bridge"]` | 保留，供 Flutter 端显式开启 `--features frb` |
| 17 | `flutter_rust_bridge = { version = "=2.13.0", optional = true }` | **保留**（精确锁定 `=2.13.0`，且已是 `optional = true`） |
| 23 | `unexpected_cfgs = { level = "warn", check-cfg = ['cfg(frb_expand)'] }` | 保留，避免关闭 `frb` 或运行 `frb_expand` 时产生 cfg 警告 |

其余关键配置确认：
- 第 1–6 行：`[package]`，`name = "venire_novel_core"`，`version = "0.1.0"`，`edition = "2024"`
- 第 8–10 行：`[lib]`，`name = "venire_novel_core"`，`crate-type = ["rlib", "cdylib", "staticlib"]`
- 第 18–20 行：非可选依赖 `regex = "1.13"`、`serde = { version = "1.0", features = ["derive"] }`、`serde_json = "1.0"`
- 第 25–26 行：`[dev-dependencies]`：`insta = "1.49.0"`

## 3. `core/venire_novel_core/src/lib.rs` 关键行号清单

| 行号 | 内容 | 门控状态 |
|---:|---|---|
| 4–5 | `pub mod anchor;` / `pub mod document;` | 无 feature 门控 |
| 6 | `#[cfg(feature = "frb")]` | 已门控 |
| 7 | `pub mod frb_api;` | 仅 `feature = "frb"` 启用 |
| 8 | `#[cfg(feature = "frb")]` | 已门控 |
| 9 | `mod frb_generated;` | 仅 `feature = "frb"` 启用 |
| 10–15 | `layout` / `marks` / `model` / `parse` / `prefs` / `search` | 无 feature 门控 |
| 17–24 | `pub use` 核心类型与函数 | 无 `frb` 符号 re-export |
| 26–29 | `#[cfg(test)] mod layout_tests;` / `#[cfg(test)] mod tests;` | 测试模块 |

结论：`lib.rs` **无需修改**，`frb_api` 与 `frb_generated` 已完全位于 `#[cfg(feature = "frb")]` 之后。

## 4. `core/venire_novel_core/src/` 中 `frb` 关键字搜索结果（大小写不敏感，工具上限 50 条）

### 4.1 `src/lib.rs`（4 处）
- `lib.rs:6`: `#[cfg(feature = "frb")]`
- `lib.rs:7`: `pub mod frb_api;`
- `lib.rs:8`: `#[cfg(feature = "frb")]`
- `lib.rs:9`: `mod frb_generated;`

### 4.2 `src/frb_generated.rs`（返回结果中 41 处，已由 `lib.rs:8-9` 门控）
- `frb_generated.rs:36`: `flutter_rust_bridge::frb_generated_boilerplate!(`
- `frb_generated.rs:46`: `flutter_rust_bridge::frb_generated_default_handler!();`
- `frb_generated.rs:50`: `fn wire__crate__frb_api__anchor_at_impl(`
- `frb_generated.rs:77`: `let output_ok = Ok::<_, ()>(crate::frb_api::anchor_at(api_handle, api_offset))?;`
- `frb_generated.rs:84`: `fn wire__crate__frb_api__anchor_resolve_impl(`
- `frb_generated.rs:112`: `Ok::<_, ()>(crate::frb_api::anchor_resolve(api_handle, api_anchor_json))?;`
- `frb_generated.rs:119`: `fn wire__crate__frb_api__block_texts_impl(`
- `frb_generated.rs:145`: `let output_ok = Ok::<_, ()>(crate::frb_api::block_texts(api_handle))?;`
- `frb_generated.rs:152`: `fn wire__crate__frb_api__dispose_document_impl(`
- `frb_generated.rs:177`: `crate::frb_api::dispose_document(api_handle);`
- `frb_generated.rs:184`: `fn wire__crate__frb_api__document_info_impl(`
- `frb_generated.rs:210`: `let output_ok = Ok::<_, ()>(crate::frb_api::document_info(api_handle))?;`
- `frb_generated.rs:217`: `fn wire__crate__frb_api__init_venire_novel_frb_impl(`
- `frb_generated.rs:225`: `debug_name: "init_venire_novel_frb",`
- `frb_generated.rs:243`: `crate::frb_api::init_venire_novel_frb();`
- `frb_generated.rs:251`: `fn wire__crate__frb_api__layout_measure_requests_impl(`
- `frb_generated.rs:279`: `let output_ok = Ok::<_, ()>(crate::frb_api::layout_measure_requests(`
- `frb_generated.rs:290`: `fn wire__crate__frb_api__paginate_impl(`
- `frb_generated.rs:320`: `let output_ok = Ok::<_, ()>(crate::frb_api::paginate(`
- `frb_generated.rs:333`: `fn wire__crate__frb_api__parse_document_impl(`
- `frb_generated.rs:361`: `Ok::<_, ()>(crate::frb_api::parse_document(api_source, api_local_txt))?;`
- `frb_generated.rs:368`: `fn wire__crate__frb_api__prefs_normalize_impl(`
- `frb_generated.rs:392`: `let output_ok = Ok::<_, ()>(crate::frb_api::prefs_normalize(api_json))?;`
- `frb_generated.rs:398`: `fn wire__crate__frb_api__search_impl(`
- `frb_generated.rs:427`: `let output_ok = Ok::<_, ()>(crate::frb_api::search(`
- `frb_generated.rs:439`: `fn wire__crate__frb_api__speech_from_impl(`
- `frb_generated.rs:467`: `let output_ok = Ok::<_, ()>(crate::frb_api::speech_from(`
- `frb_generated.rs:562`: `1 => wire__crate__frb_api__anchor_at_impl(port, ptr, rust_vec_len, data_len),`
- `frb_generated.rs:563`: `2 => wire__crate__frb_api__anchor_resolve_impl(port, ptr, rust_vec_len, data_len),`
- `frb_generated.rs:564`: `3 => wire__crate__frb_api__block_texts_impl(port, ptr, rust_vec_len, data_len),`
- `frb_generated.rs:565`: `5 => wire__crate__frb_api__document_info_impl(port, ptr, rust_vec_len, data_len),`
- `frb_generated.rs:566`: `6 => wire__crate__frb_api__init_venire_novel_frb_impl(port, ptr, rust_vec_len, data_len),`
- `frb_generated.rs:567`: `7 => wire__crate__frb_api__layout_measure_requests_impl(port, ptr, rust_vec_len, data_len),`
- `frb_generated.rs:568`: `8 => wire__crate__frb_api__paginate_impl(port, ptr, rust_vec_len, data_len),`
- `frb_generated.rs:569`: `9 => wire__crate__frb_api__parse_document_impl(port, ptr, rust_vec_len, data_len),`
- `frb_generated.rs:570`: `11 => wire__crate__frb_api__search_impl(port, ptr, rust_vec_len, data_len),`
- `frb_generated.rs:571`: `12 => wire__crate__frb_api__speech_from_impl(port, ptr, rust_vec_len, data_len),`
- `frb_generated.rs:584`: `4 => wire__crate__frb_api__dispose_document_impl(ptr, rust_vec_len, data_len),`
- `frb_generated.rs:585`: `10 => wire__crate__frb_api__prefs_normalize_impl(ptr, rust_vec_len, data_len),`
- `frb_generated.rs:679`: `flutter_rust_bridge::frb_generated_boilerplate_io!();`
- `frb_generated.rs:703`: `flutter_rust_bridge::frb_generated_boilerplate_web!();`

### 4.3 `src/frb_api.rs`（截断前可见 5 处，已由 `lib.rs:6-7` 门控）
- `frb_api.rs:1`: `//! FRB 2.13.0 入口（ADR-0025 §2.3）。`
- `frb_api.rs:2`: `//! 解析/分页/搜索/朗读/锚点均为非 sync 函数，FRB 生成为异步调用并运行在 Rust 线程池；`
- `frb_api.rs:35`: `#[flutter_rust_bridge::frb(init)]`
- `frb_api.rs:36`: `pub fn init_venire_novel_frb() {`
- `frb_api.rs:56`: `#[flutter_rust_bridge::frb(sync)]`

> **截断说明**: `grep_search` 工具返回上限为 50 条（`lib.rs` 4 + `frb_generated.rs` 41 + `frb_api.rs` 5 = 50）。`frb_api.rs:56` 之后的命中以及其他非 `frb_*` 文件（如有）未被此次搜索返回，建议 `Neon` 在 `05:57` 执行 `NSH-43` 时补跑一次无上限 `rg -in frb core/venire_novel_core/src/ --glob '!frb_generated.rs'` 复核非 `frb_*` 模块。

## 5. `05:57` `Neon` `NSH-43` 最小兼容适配计划

1. **改 `core/venire_novel_core/Cargo.toml:13`**：`default = ["frb"]` → `default = []`。
2. **保持不变**：
   - `Cargo.toml:14` `frb = ["dep:flutter_rust_bridge"]`
   - `Cargo.toml:17` `flutter_rust_bridge = { version = "=2.13.0", optional = true }`
   - `Cargo.toml:23` `unexpected_cfgs = { level = "warn", check-cfg = ['cfg(frb_expand)'] }`
   - `src/lib.rs:6-9`（已有 `#[cfg(feature = "frb")]`）
3. **下游依赖核对（不在本轮只读范围内）**：执行 `NSH-43` 时检查所有引用 `venire_novel_core` 的 `Cargo.toml`：
   - Flutter 侧消费方需显式声明 `features = ["frb"]`（因为不再是 default feature）；
   - NSH / 纯 Rust 侧消费方默认即可剥离 `flutter_rust_bridge` 依赖。
4. **验证命令（留待 `05:57` `Neon` 执行，本轮未跑）**：
   - 无 `frb`：`cargo check -p venire_novel_core --no-default-features`（默认空后等价 `cargo check -p venire_novel_core`）
   - 有 `frb`：`cargo check -p venire_novel_core --features frb`
