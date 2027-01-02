---
id: NSH-10
title: '[Infra] 解除 reader-gpu-spike-native 依赖并用预编译 NSH CLI 验收'
status: In Progress
assignee:
  - '@coordinator'
created_date: '2026-12-27T14:06:00Z'
labels:
  - infra
  - prebuilt-cli
milestone: m-0
dependencies: []
references:
  - nsh/spikes/reader-gpu/nsh.json
  - nsh/spikes/reader-gpu/App.tsx
  - nsh/spikes/reader-gpu/ext/reader-gpu-spike-native/
priority: medium
ordinal: 10000
workflow_history:
  - at: '2026-12-27T14:06:00Z'
    status: To Do
  - at: '2026-12-27T14:06:00Z'
    status: In Progress
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
为避免开发阶段无谓触发 `nsh-gpu` / `wgpu` / `wulfperl` 的 `nshm` 本地重编译，按用户决策暂时解除 `nsh/spikes/reader-gpu` 对 `reader-gpu-spike-native` 的依赖（保留 `ext/reader-gpu-spike-native/` 源码目录不删除，便于后续按需恢复）。

已完成：
- `nsh/spikes/reader-gpu/nsh.json`：移除 `dependencies.reader-gpu-spike-native`。
- `nsh/spikes/reader-gpu/App.tsx`：移除 `reader-gpu-spike-native` 与 `gpuView("reader-gpu-spike/page")` 导入，替换为纯 TSX 占位页。

注意：`nsh/workbench` 仍保留轻量的 `venire-ptilo-native`（仅 `libc` + `nsh-core`，`dlopen` 加载 `libptilo_uniffi.dylib`），主应用开发不受影响。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 从 `nsh/spikes/reader-gpu/nsh.json` 与 `App.tsx` 解除 `reader-gpu-spike-native` 依赖并保留 `ext/` 源码
- [x] #2 在宿主环境确认 `which -a nsh` 来源，必要时切换为官方预编译版（`brew install longbridge/tap/nsh` 或 `https://nsh.dev/install.sh`）
  - 已确认：`/Users/glow/.local/bin/nsh -> /Users/glow/.nsh/bin/nsh`（`nsh 0.11.1 (9b9260c)`），`~/.nsh/runtime/{macos,android}` 均已在位，本身就是官方预编译版，无需重装。
- [x] #3 使用预编译 NSH Runtime 跑通 `nsh/spikes/reader-gpu` 且不再触发 `nshm` Rust 编译
<!-- AC:END -->

## V28-CORE-NSH10-INFRA-R24 只读核查与解除清单（2026-12-28）

- 见 handoff `20261228-1545_infra-to-coordinator_v28-core-nsh10-infra-r24.md`。
- **只读核查现状**：
  - `nsh/workbench/nsh.json`：仅依赖 `venire-ptilo-native`、`venire-wulfperl-native`、`venire-skwir-native`（均为 `ext/*` 本地路径）与 `nsh-m3: "0.3.3"`，**不含** `reader-gpu-spike-native`。
  - `nsh/workbench/ext/`：`venire-ptilo-native`、`venire-skwir-native`、`venire-wulfperl-ffi`、`venire-wulfperl-native`。
  - `nsh/workbench/scripts/`：`package_android_nsh.sh`、`package_macos_skwir.sh`。
  - `nsh/spikes/reader-gpu/nsh.json`：无 `dependencies` 字段，已解除 `reader-gpu-spike-native`；源码目录 `nsh/spikes/reader-gpu/ext/reader-gpu-spike-native/` 仍完整保留。
  - `grep` 核查 `nsh/workbench/{ext,scripts,src}/` 与 `nsh/packages/venire-ui/src/`：`NO_READER_GPU_SPIKE_REFS`（零残留引用）。
  - 预编译 NSH CLI：`build/nsh/nsh-latest/bin/nsh --version` → `nsh 0.11.1 (9b9260c)`。
- **预编译 CLI 实测**：Zeron CLI（`glow-air`）执行 `cd nsh/spikes/reader-gpu && nsh check --offline && nsh build --offline` → **`exit 0`**（`422 ms`，`No type errors in .`，`3.5 KB js, 7.7 KB bytecode, 35ms`，**未触发 `nshm` Rust 编译**）。
- **解除清单（按需恢复时参考）**：
  1. 确认目标宿主与外置构建目录（`/Volumes/BOX/rossi-target`）可用后再决定是否重新引入 `reader-gpu-spike-native`。
  2. 在 `nsh/spikes/reader-gpu` 补跑一次预编译 Runtime 启动/无头测试（`nsh test --offline`）以最终闭环 AC #3。

## V29-R241K-HEL-FEAT-NSH10 闭环验收（2027-01-01）

- 见 handoff `nsh/migration/handoffs/20270101-1515_infra-to-coordinator_v29-r241k-hel-feat-nsh10.md`。
- **修复**：更新 `nsh/spikes/reader-gpu/App.test.tsx` 断言以匹配解耦后的 TSX 占位页（`pages/001.png (stub)` / `pages/002.png (stub)` 及 `TSX chrome · reader-gpu-spike-native temporarily detached`）。
- **零污染与替代路径**：
  - `rg -n "nsh-core|nsh-gpu|nsh_core|nsh_gpu|reader-gpu-spike|wgpu" core/` → `CORE_ZERO_POLLUTION`。
  - `nsh/workbench/nsh.json`、`nsh/workbench/ext/`、`nsh/packages/`、`nsh/workbench/src/` 零 `reader-gpu-spike-native` 残留；正式 GPU Reader 替代路径为 `nsh/workbench/ext/venire-reader/`（`NSH-84`）。
  - 版本漂移备注：`ext/reader-gpu-spike-native/Cargo.toml` 当前声明 `nsh-core = "0.12.0"`、`nsh-gpu = "0.12.0"`，预编译 CLI 为 `0.11.1 (9b9260c)`，恢复 spike 前需对齐版本。
- **Paseo 无沙箱终端 `nsh10-verify` 实测（`CARGO_TARGET_DIR=.../nsh/workbench/target`）**：
  - `build/nsh/nsh-latest/bin/nsh check --offline` → `exit 0`（`No type errors in .`）。
  - `build/nsh/nsh-latest/bin/nsh build --offline` → `exit 0`（`3.5 KB js, 7.7 KB bytecode, 4ms`，零 `nshm` Rust 编译）。
  - `build/nsh/nsh-latest/bin/nsh test --target macos --offline App.test.tsx` → `exit 0`（`1 passed, 0 failed, 855ms`）。
  - `cargo test --offline --lib --manifest-path nsh/workbench/ext/venire-state-nshm/Cargo.toml facade_tests` → `exit 0`（`2 passed; 0 failed`）。
- **截图说明**：纯 Infra 占位页无 Flutter 基线，未伪造四联图/MAE/Match。
