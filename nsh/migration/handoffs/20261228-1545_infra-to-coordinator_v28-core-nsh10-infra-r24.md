# V28-CORE-NSH10-INFRA-R24 Handoff — NSH-10 Infra Dependency Audit

- **Task**: `NSH-10` (`V28-CORE-NSH10-INFRA-R24`)
- **Date**: `2026-12-28`
- **Status**: `In Progress`（未改构建锁或共享入口；`check`/`build` 已通过且零 `nshm` 编译，待 Runtime 启动测试闭环 AC #3）

## 只读核查现状

- **`nsh/workbench/nsh.json`**：
  - `venire-ptilo-native` (`ext/venire-ptilo-native`)
  - `venire-wulfperl-native` (`ext/venire-wulfperl-native`)
  - `venire-skwir-native` (`ext/venire-skwir-native`)
  - `nsh-m3`: `"0.3.3"`
  - 无 `reader-gpu-spike-native`。
- **`nsh/workbench/ext/`**：`venire-ptilo-native`、`venire-skwir-native`、`venire-wulfperl-ffi`、`venire-wulfperl-native`。
- **`nsh/workbench/scripts/`**：`package_android_nsh.sh`（7151B）、`package_macos_skwir.sh`（3029B）。
- **`nsh/spikes/reader-gpu/nsh.json`**：已无 `dependencies` 字段；`ext/reader-gpu-spike-native/` 源码目录完整保留。
- **残留引用扫描**（排除 `.nsh/`、`target/`、`node_modules/`）：`nsh/workbench/{ext,scripts,src}/` 与 `nsh/packages/venire-ui/src/` 内零匹配（`NO_READER_GPU_SPIKE_REFS`）。
- **预编译 NSH CLI**：`build/nsh/nsh-latest/bin/nsh --version` → `nsh 0.11.1 (9b9260c)`。

## 命令与退出码

- `ls` / `cat` / `nsh --version` 只读核查 → **`exit 0`**
- `grep -rn`（排除缓存目录）→ **`exit 0`**（`NO_READER_GPU_SPIKE_REFS`）
- Zeron CLI（`glow-air`）`cd nsh/spikes/reader-gpu && nsh check --offline && nsh build --offline` → **`exit 0`**（`durationMs: 422`，`✓ No type errors in .`，`Built App.tsx into .nsh/out (3.5 KB js, 7.7 KB bytecode, 35ms)`，零 `nshm` Rust 编译）。

## 解除清单（后续按需执行）

1. 当前开发主链已完全解耦 `reader-gpu-spike-native`，无需修改构建锁或共享入口。
2. 如需彻底闭环 `NSH-10` AC #3，可在宿主用预编译 Runtime 对 `nsh/spikes/reader-gpu` 执行一次无头运行/冒烟测试确认无 `nshm` 编译。
3. 未来若恢复 GPU 阅读器实验，需确认 `nsh-gpu`/`wgpu` 编译目标外置至 `/Volumes/BOX/rossi-target` 后再挂回 `nsh/spikes/reader-gpu/nsh.json`。
