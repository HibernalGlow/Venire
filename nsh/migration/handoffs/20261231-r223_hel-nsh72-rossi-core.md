---
task_id: NSH-72
dispatch_id: V29-R223-HEL-NSH72
tier: Helium
date: 2026-12-31
mode: audit-and-verify
status: PARTIAL (CARGO_LOCK_BUSY; NOT_VERIFIED)
author: r223_hel
touches_vendor: false
touches_shared_files: false
git_commit: false
---

# NSH-72 Rossi Reader 领域逻辑下沉 Rust Core 与零拷贝句柄桥接（R223 Helium 核对与验证交接）

> **状态声明**：本轮仅执行核对、依赖边界校验、`zeron-cli` 测试触发与独立追加交接，**未修改源码、`vendor/`、`flutter/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/` 或 `nsh/workbench/App.tsx`**，亦未执行 `git commit`。由于共享构建目录 `/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target` 正被并行构建占用（`Blocking waiting for file lock on build directory`），本轮**不标为 `VERIFIED`**。

## 1. 任务卡与已有交接核对结果

- **任务卡**：`backlog/tasks/nsh-72 - Rossi-Reader-领域逻辑下沉-Rust-Core-与零拷贝句柄桥接-含放大镜与径向菜单.md`（`id: NSH-72`, `status: To Do`, `dependencies: [NSH-60, NSH-61]`, `priority: high`）。
- **路线更新**：任务卡底部注明 2026-12-29 路线已切至「Rust `nsh-gpu` 视口 + TSX Rossi 顶栏底栏」（见 `nsh-83` / `nsh-84` / `nsh-85` / `nsh-86` / `nsh-87` 交接）。
- **已有相关交接**：
  - `nsh/migration/handoffs/20261229-r72_neon-nsh72-rossi-core.md`（架构梳理）
  - `nsh/migration/handoffs/20261229-r88_hel-nsh72-rossi-test.md`（独立契约单测 `nsh/workbench/Nsh72RossiMagnifier.test.ts`）
  - `nsh/migration/handoffs/nsh-83-reader-api.md` / `nsh-83-reader-validation.md`
  - `nsh/migration/handoffs/nsh-84-reader-api.md`
  - `nsh/migration/handoffs/nsh-85-reader-api.md` / `nsh-85-reader-validation.md`
  - `nsh/migration/handoffs/nsh-86-reader-api.md`

## 2. 纯 Rust Core 与 `nshm` Facade 现状核查

| AC 项 | 现状与证据路径 | 结论 |
|---|---|---|
| AC #1 纯 Rust 领域层零 `nsh-core` / `gpui` / `frb` 依赖 | `vendor/rossi/rust/reader_engine/Cargo.toml` 经 `grep` 核验无 `nsh-core` / `gpui` / `flutter_rust_bridge` / `frb` 依赖。`src/layout.rs` 已包含 `spread`、`Rect`、`ViewState::placement`、`anti_bleed_pad`、`rotated_size`、`loupe`、`Column`；`src/sorting.rs` 已包含 `PageOrder` / `SortMode`；`nsh/workbench/ext/venire-reader/src/math_core.rs` 含纯 Rust 视口二分、预取窗口（前 8/后 4）、并发去重与跨页索引及 `nsh83_boundary_tests` 单测。 | 已就绪，待锁释放后跑通 `cargo test` |
| AC #2 `nshm` 零拷贝句柄桥接 | `nsh/workbench/ext/venire-reader/src/lib.rs` 仅通过 `Reader` 模块传递 `session: u32` 及轻量命令（`go_to` / `next` / `prev` / `set_mode` / `set_direction` / `set_fit` / `zoom_to` / `rotate` / `set_sort` / `set_slideshow` / `pause_slideshow` / `memory_pressure` / `close`），`Open::parse` 显式拒绝 `data:image/...` 二进制 URI（`tests.rs::descriptor_rejects_binary_payloads`）。 | 已就绪，待锁释放后跑通 `cargo test` |
| AC #3 放大镜几何与手势冲突 | Rust 侧 `reader_engine/src/layout.rs::loupe` 与原生 `gpuView("venire-reader/viewport")` 的 `loupeX`/`loupeY`/`loupeSize` 属性已存在；独立 TS 契约单测在 `nsh/workbench/Nsh72RossiMagnifier.test.ts`。 | 需配合真机/NSH 截图与手势冲突实测 |
| AC #4 `FabMenu` vs 多环 `RadialMenu` 归属与单测 | `nsh/workbench/ext/venire-reader/src/bindings.rs` 通过 `OperationBinding` 薄封装暴露 `wulfperl::operation_binding`（含 9 宫格、预设、冲突检测、包迁移、`radial_layout`、`radial_hit_test`）并自带 5 个单测；TSX 侧 `nsh/packages/reader-kit/src/rossi/RossiRadialMenuOverlay.tsx` 直接消费 `OperationBinding.radialLayout`。 | 已就绪，待锁释放后跑通 `cargo test` |

## 3. 本轮实际执行命令与退出码

| # | 命令 | 执行器 | 退出码 / 状态 | 关键输出 |
|---|---|---|---|---|
| 1 | `/Users/glow/.local/zeron-cli/zeron status` | `client:run_command` | `0` | `Engine: running (pid 695)`、`Mode: synced`、`IPC: not listening on 127.0.0.1:27654` |
| 2 | `grep -E "nsh-core|gpui|flutter_rust_bridge|frb" vendor/rossi/rust/reader_engine/Cargo.toml` | `client:run_command` | `0`（无匹配，输出 `ZERO_NSH_GPUI_FRB_DEPS_IN_READER_ENGINE`） | 确认零 NSH/GPUI/FRB 依赖 |
| 3 | `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path /Users/glow/Base/Code/Freya/Venire/nsh/workbench/ext/venire-reader/Cargo.toml --offline --lib` | `zeron MCP run_command`（同步） | `CLIENT_TIMEOUT` | 触发编译但超时（未在客户端窗口内返回） |
| 4 | `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path /Users/glow/Base/Code/Freya/Venire/vendor/rossi/rust/reader_engine/Cargo.toml --offline --lib -- --nocapture` | `zeron MCP run_command`（后台 `cmd-e107ac60d16e@bfbf4bcc-56ab-4202-afb8-864f86446650`） | `running`（持续 >55s） | `Blocking waiting for file lock on build directory` |

## 4. 后续复跑步骤（锁释放后）

```bash
CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
  cargo test --manifest-path /Users/glow/Base/Code/Freya/Venire/vendor/rossi/rust/reader_engine/Cargo.toml --offline --lib

CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
  cargo test --manifest-path /Users/glow/Base/Code/Freya/Venire/nsh/workbench/ext/venire-reader/Cargo.toml --offline --lib
```
完成后补充 `nsh test --target macos --offline` 与 `compare_parity.py` 四联图（MAE / Match(<=12)）证据，方可推进 `VERIFIED`。
