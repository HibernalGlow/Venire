---
id: 20261231-0820_neon-nsh43-to-coordinator_v29-r234-nsh43-core-bindings-decouple
from: neon-nsh43
to: coordinator
task: NSH-43
type: handoff
status: open
created: 2026-12-31 08:20
---

## 摘要

完成 `NSH-43`（`[V29-R234-NEON-NSH43]`）：彻底剥离 `core/venire_bubbles_core` 与 `core/venire_novel_core` 中的 `flutter_rust_bridge` (FRB) 依赖与生成代码，新建独立 `bindings/venire_bubbles_frb`、`bindings/venire_novel_frb` 薄适配 crate 供旧版 Flutter 零改动复用，同时确认 `nsh/workbench/ext/venire-bubbles-nshm` 与 `nsh/workbench/ext/venire-novel-nshm` 复用同一套纯 Core。所有 Rust 依赖树门禁、编译、单测及旧版 Flutter FRB 集成测试均已通过，代码改动已以独立提交 `e31a7675f354b726ff824226852436433dc85012` 落盘。

## 实测与验收证据

- **任务卡与边界核对**：
  - 任务卡：`backlog/tasks/nsh-43 - Rust-Core-与绑定层解耦-剥离-FRB-依赖-拆分-Core-与-FRB-NSH-独立绑定-crate.md`（无前置依赖，P0；AC #1–#4 全部达成）。
  - 边界确认：
    - 纯 Core（零 FRB、零 NSH）：`core/venire_bubbles_core`（`rlib`）、`core/venire_novel_core`（`rlib`）。
    - 旧版 Flutter FRB 薄适配：`bindings/venire_bubbles_frb`（`[lib] name = "venire_bubbles_core"`）、`bindings/venire_novel_frb`（`[lib] name = "venire_novel_core"`），分别通过依赖重命名 `bubbles_core` / `novel_core` 链接纯 Core，保持动态库名与 `frb_generated*.dart` 100% 二进制及 API 兼容。
    - NSH Native Module (`nshm`)：`nsh/workbench/ext/venire-bubbles-nshm`、`nsh/workbench/ext/venire-novel-nshm` 直接链接纯 Core（零 FRB）。
- **Zeron 状态与运行环境**：
  - `/Users/glow/.local/zeron-cli/zeron status`：退出码 `0`（`Engine: running (pid 695)`，`IPC: listening on 127.0.0.1:27654`）。
  - 全部验证通过 Zeron MCP `run_command` 在 `glow-air` 宿主机自主执行，统一构建目标：`CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`。
- **4-Panel Parity / 截图**：`N/A`（纯 Rust Core 与绑定层解耦任务，无 UI 组件或页面改动）。
- **Motion Keyframe Filmstrip**：`N/A`。
- **测试命令与结果**：
  1. **纯 Core 零 FRB / 零 NSH 依赖树门禁**（退出码 `0`）：
     - `cargo tree --offline --manifest-path core/venire_bubbles_core/Cargo.toml -e normal --prefix none`：仅含 `serde` / `serde_json` 传递依赖，零 `flutter_rust_bridge`、零 `nsh-core`。
     - `cargo tree --offline --manifest-path core/venire_novel_core/Cargo.toml -e normal --prefix none`：仅含 `regex` / `serde` / `serde_json` 传递依赖，零 `flutter_rust_bridge`、零 `nsh-core`。
  2. **纯 Core `cargo check` / `cargo test --offline`**（退出码 `0`）：
     - `core/venire_bubbles_core`：`11 passed; 0 failed`（0.00s）
     - `core/venire_novel_core`：`16 passed; 0 failed`（0.06s）
  3. **独立 FRB 薄适配 `cargo check` / `cargo test` / `cargo build --offline`**（退出码 `0`）：
     - `bindings/venire_bubbles_frb`：`1 passed; 0 failed`；产出 `nsh/workbench/target/debug/libvenire_bubbles_core.dylib`（4.4M）
     - `bindings/venire_novel_frb`：`1 passed; 0 failed`；产出 `nsh/workbench/target/debug/libvenire_novel_core.dylib`（7.0M）
  4. **NSH `nshm` 绑定层 `cargo check` / `cargo test --offline`**（退出码 `0`）：
     - `nsh/workbench/ext/venire-bubbles-nshm`：`2 passed; 0 failed`（0.00s）
     - `nsh/workbench/ext/venire-novel-nshm`：`6 passed; 0 failed`（0.00s）
  5. **旧版 Flutter FRB 兼容性回归（`mise exec flutter@3.50.0`）**：
     - `flutter analyze flutter/packages/venire_workspace_bubbles flutter/packages/venire_novel_reader`：`0 errors, 0 warnings`（仅 35 条既有 `flutter/material.dart` 弃用 info，与本任务无关）。
     - `VENIRE_NOVEL_LIB_PATH=$CARGO_TARGET_DIR/debug/libvenire_novel_core.dylib flutter test --no-pub flutter/packages/venire_novel_reader/test/frb_bridge_test.dart`：退出码 `0`（`+2: All tests passed!`）。
     - `VENIRE_BUBBLES_LIB_PATH=$CARGO_TARGET_DIR/debug/libvenire_bubbles_core.dylib flutter test --no-pub flutter/packages/venire_workspace_bubbles/test/rust_ffi_and_widgets_test.dart`：退出码 `0`（`+7: All tests passed!`）。

## 涉及改动文件

已随独立提交 `e31a7675f354b726ff824226852436433dc85012` 落盘：
- `core/venire_bubbles_core/Cargo.toml`、`core/venire_bubbles_core/Cargo.lock`、`core/venire_bubbles_core/src/lib.rs`（移除 `frb_api.rs`、`frb_generated.rs`）
- `core/venire_novel_core/Cargo.toml`、`core/venire_novel_core/Cargo.lock`、`core/venire_novel_core/src/lib.rs`（移除 `frb_api.rs`、`frb_generated.rs`）
- `bindings/rust-toolchain.toml`
- `bindings/venire_bubbles_frb/{Cargo.toml,Cargo.lock,src/lib.rs,src/frb_api.rs,src/frb_generated.rs}`
- `bindings/venire_novel_frb/{Cargo.toml,Cargo.lock,src/lib.rs,src/frb_api.rs,src/frb_generated.rs}`
- `Taskfile.yml`（更新 `rust:bubbles`、`test:bubbles-rust`、`rust:novel`、`test:novel-rust`）

本轮文档与交接更新（未碰共享热点文件 `nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`）：
- `backlog/tasks/nsh-43 - Rust-Core-与绑定层解耦-剥离-FRB-依赖-拆分-Core-与-FRB-NSH-独立绑定-crate.md`
- `nsh/migration/handoffs/20261231-0820_neon-nsh43-to-coordinator_v29-r234-nsh43-core-bindings-decouple.md`

## 需要对方处理的事项 / 共享文件变更单

- [ ] 如需同步账本状态，请由 `coordinator` 统一合入 `nsh/migration/ledger/`，并可将本任务卡与交接单变更单独提交。
