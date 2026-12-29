---
id: 20261229-r85_hel-nsh43-core-audit
from: hel-r85
to: coordinator
task: NSH-43
type: handoff
status: open
created: 2026-12-29 07:36
---

## 摘要

已完成 `backlog/tasks/nsh-43 - Rust-Core-与绑定层解耦-剥离-FRB-依赖-拆分-Core-与-FRB-NSH-独立绑定-crate.md` 的全量只读核查：**`core/` 下 15 个直属 crate 中，仅 `venire_bubbles_core` 与 `venire_novel_core` 仍包含真实 `flutter_rust_bridge`（`2.13.0`）依赖、`default = ["frb"]` 特性门控及 `src/frb_{api,generated}.rs`；其余 13 个直属 crate 均为零 FRB、零 NSH 依赖。** 本次未修改任何源码、未执行 `git commit`、未写入 `done_queue.jsonl`。

## 实测与验收证据

- **规则与技能核对**：已读取 `.agents/skills/flutter-to-nsh-migration/SKILL.md`、`AGENTS.md`、`backlog/tasks/nsh-43 - *.md` 及 `nsh/migration/handoffs/TEMPLATE.md`；严守不改源码、不碰 `vendor/`、不碰共享热点（`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`）。
- **Zeron CLI 连接检查**：
  - 命令：`/Users/glow/.local/zeron-cli/zeron status`（exit code `0`）
  - 输出：`Data dir: /Users/glow/.zeron`、`Edge: https://edge.zeron.sh`、`Mode: synced`、`Auth: signed in as 3090253564@qq.com (workspace org_01MARYKRPWRNV4Q64YQ4EPJXKH)`、`Engine: running (pid 695)`、`IPC: not listening on 127.0.0.1:27654`
- **4-Panel Parity / Motion Filmstrip**：`N/A`（纯 Rust Core 只读依赖核查，无 UI 改动）。
- **待宿主复跑项（本轮纯只读未执行构建）**：
  - `cargo check --no-default-features` / `cargo test`（需按规则使用 `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target` 在实施 NSH-43 时验证）
  - 旧版 Flutter 侧 `flutter analyze` / `frb_generated.dart` 兼容验证

## `core/` 全量依赖统计（15 个直属 crate）

根目录核查：`Cargo.toml`（缺失）、`bindings/`（缺失）、`nsh/Cargo.toml`（缺失）、`nsh/crates/`（缺失）；现有 NSH `nshm` 桥接 crate 位于 `nsh/workbench/ext/{venire-bubbles-nshm,venire-novel-nshm}/`。

| Crate | `.rs` 文件数 | `Cargo.toml` FRB/NSH | 代码命中 (FRB / NSH / Flutter·Dart) | 注释命中 (FRB / NSH / Flutter·Dart) | FRB 专项文件 | 状态 |
| --- | ---: | --- | --- | --- | --- | --- |
| `venire_bubbles_core` | 9 | FRB=4 (`default=["frb"]`, `=2.13.0` optional, `frb_expand`) / NSH=0 | 120 / 0 / 0 | 8 / 5 / 2 | `src/frb_api.rs` (89L), `src/frb_generated.rs` (469L) | **待剥离** |
| `venire_novel_core` | 13 | FRB=4 (`default=["frb"]`, `=2.13.0` optional, `frb_expand`) / NSH=0 | 169 / 0 / 0 | 5 / 0 / 2 | `src/frb_api.rs` (203L), `src/frb_generated.rs` (706L) | **待剥离** |
| `freya_core` | 10 | 0 / 0 | 0 / 0 / 7（仅测试 JSON key `flutter.*`） | 0 / 0 / 2 | 无 | 干净 |
| `freya_download_core` | 9 | 0 / 0 | 0 / 0 / 0 | 0 / 0 / 1 | 无 | 干净 |
| `venire_cli_core` | 8 | 0 / 0 | 0 / 0 / 0 | 0 / 0 / 5 | 无 | 干净 |
| `venire_model_runtime` | 4 | 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 | 无 | 干净 |
| `venire_plugin_host` | 7 | 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 | 无 | 干净 |
| `venire_social_core` | 9 | 0 / 0 | 0 / 0 / 0 | 0 / 0 / 1 | 无 | 干净 |
| `venire_source_core` | 9 | 0 / 0 | 0 / 0 / 0 | 0 / 0 / 2 | 无 | 干净 |
| `venire_state_core` | 16 | 仅 `description` 含 `"Zero Flutter/FRB/..."` | 0 / 0 / 0 | 1 / 1（测试注释提 `NSH-71`） / 8 | 无 | 干净 |
| `venire_sync_core` | 3 | 仅 `description` 含 `"(no FRB/JVM deps)"` | 0 / 0 / 0 | 1 / 0 / 0 | 无 | 干净 |
| `venire_timeline_core` | 4 | 仅 `description` 含 `"Zero Flutter/FRB/..."` | 0 / 0 / 0 | 0 / 0 / 2 | 无 | 干净 |
| `venire_translation_core` | 6 | 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 | 无 | 干净 |
| `venire_twikit_adapter` | 4 | 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 | 无 | 干净 |
| `venire_xqt_transport` | 16 | 0 / 0 | 0 / 0 / 2（仅测试 fixture `"#Flutter"`） | 0 / 0 / 0 | 无 | 干净 |

### 附：`core/` 下指向 `vendor/` 的 2 个符号链接（只读记录，不动 `vendor/`）

- `core/ptilo_rust -> ../vendor/ptilo/rust`（14 个 `Cargo.toml`）：FRB 已隔离在 `bindings/ptilo-frb/Cargo.toml`（另有 `bindings/ptilo-uniffi/`），根 `Cargo.toml` 及所有 `crates/*` 均 `FRB=False, NSH=False`。
- `core/rossi_rust -> ../vendor/rossi/rust`（12 个 `Cargo.toml`）：根 `Cargo.toml` 含 `FRB=True`；其余 11 个子 crate（`breeze-core`, `rosier_backend`, `gpu_present`, `ocr_core`, `skwir_sync` 等）均 `FRB=False, NSH=False`。

## 剩余待剥离清单（对应 NSH-43 AC #1–#4）

1. **`core/venire_bubbles_core`（当前 `default = ["frb"]`，已预留 `#[cfg(feature = "frb")]` 与 `src/ffi.rs` 726 行共享入口）**
   - 移除 `Cargo.toml` 中的 `default = ["frb"]`、`frb = ["dep:flutter_rust_bridge"]`、`flutter_rust_bridge = { version = "=2.13.0", optional = true }` 与 `check-cfg = ['cfg(frb_expand)']`（并可视情况清理 `crate-type` 中的 `cdylib`/`staticlib` 到独立 binding crate，以及 `description` 中的 `Flutter/Rust` 字样）。
   - 移除 `src/lib.rs` 中 `#[cfg(feature = "frb")] pub mod frb_api;` / `mod frb_generated;`，将 `src/frb_api.rs`（89 行）与 `src/frb_generated.rs`（469 行）迁出至独立 `bindings/venire_bubbles_frb/`。
   - 保留 `src/ffi.rs` 的 5 个纯 Rust JSON 契约入口（当前 `nsh/workbench/ext/venire-bubbles-nshm` 已通过 `default-features = false` 复用）。
2. **`core/venire_novel_core`（当前 `default = ["frb"]`，已预留 `#[cfg(feature = "frb")]`，无 `src/ffi.rs`）**
   - 移除 `Cargo.toml` 中的 `default = ["frb"]`、`frb = ["dep:flutter_rust_bridge"]`、`flutter_rust_bridge = { version = "=2.13.0", optional = true }` 与 `check-cfg = ['cfg(frb_expand)']`。
   - 移除 `src/lib.rs` 中 `#[cfg(feature = "frb")] pub mod frb_api;` / `mod frb_generated;`，将 `src/frb_api.rs`（203 行）与 `src/frb_generated.rs`（706 行）迁出至独立 `bindings/venire_novel_frb/`。
   - 当前 `nsh/workbench/ext/venire-novel-nshm` 已通过 `default-features = false` 直接复用 `venire_novel_core::{anchor,document,layout,model,prefs}`。
3. **落位独立绑定层与避免双份 NSH 桥接**
   - 新建 `bindings/venire_bubbles_frb/` 与 `bindings/venire_novel_frb/` 承载 FRB 2.13.0 兼容薄层。
   - 对 `bindings/venire_*_nsh/` 与现有 `nsh/workbench/ext/venire-*-nshm/` 做统一落位决策（迁移或保持单一 `nshm` 入口，避免平行两份 NSH 桥接）。
4. **旧版 Flutter 侧兼容路径同步（AC #2 / #3）**
   - `flutter/packages/venire_workspace_bubbles/` 相关加载器：
     - `flutter/packages/venire_workspace_bubbles/lib/src/rust/frb_generated.dart:81-82` 硬编码 `stem: 'venire_bubbles_core'` 与 `ioDirectory: '../../../core/venire_bubbles_core/target/release/'`
     - `flutter/packages/venire_workspace_bubbles/lib/src/rust_bubble_ffi_native.dart:65-67,97-98` 硬编码 `libvenire_bubbles_core.{dylib,so}` / `venire_bubbles_core.dll` 与 `core/venire_bubbles_core/target/{release,debug}/`
   - `flutter/packages/venire_novel_reader/` 相关加载器：
     - `flutter/packages/venire_novel_reader/lib/src/rust/frb_generated.dart:81-82` 硬编码 `stem: 'venire_novel_core'` 与 `ioDirectory: '../../../core/venire_novel_core/target/release/'`
     - `flutter/packages/venire_novel_reader/lib/src/rust_novel_native.dart:43-45,69-70` 硬编码 `libvenire_novel_core.{dylib,so}` / `venire_novel_core.dll` 与 `core/venire_novel_core/target/{release,debug}/`
   - 若拆分后产出的动态库 stem 或目录变更，必须同步更新上述 loader 或保持 `lib` name / stem 兼容。
5. **验收与提交边界（AC #4）**
   - 保持 NSH-43 为独立内聚提交（不含 UI 重写、`.gen.tsx` 或无关 `vendor/` 改动）。

## 涉及改动文件

- `nsh/migration/handoffs/20261229-r85_hel-nsh43-core-audit.md`（仅新增本只读核查 handoff，无任何源码改动）

## 需要对方处理的事项 / 共享文件变更单

- [ ] 协调器确认 `bindings/venire_*_nsh/` 是否直接复用/迁入现有 `nsh/workbench/ext/venire-*-nshm/`，避免重复建设。
- [ ] 分派实施回合完成 `venire_bubbles_core` 与 `venire_novel_core` 的 FRB 剥离、建立 `bindings/*_frb/`，并同步更新上述 4 处 Flutter 加载器路径或保留动态库 stem 兼容。
- [ ] 实施回合在宿主使用 `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target` 跑通 `cargo check`、`cargo test` 与旧版 Flutter 回归验证。
