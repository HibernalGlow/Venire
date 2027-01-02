# V29-R241K-HEL-FEAT-NSH10 Handoff — NSH-10 Dependency Boundary, nshm Facade & Prebuilt CLI Acceptance

- **Task**: `NSH-10` (`[V29-R241K-HEL-FEAT-NSH10]`)
- **Date**: `2027-01-01T15:15-08:00`
- **Status**: `AC #1-#3 PASSED`（**Infra 解耦、零污染核对、nshm Facade 单测与预编译 CLI `check/build/test` 全通过**；本卡为纯 Infra 占位页解耦任务，无对应 Flutter 基线页面，故不伪造四联图/MAE/Match，亦未代改共享账本 `nsh/migration/ledger/`）
- **Boundary**:
  - 仅修改 `nsh/spikes/reader-gpu/App.test.tsx` 与任务卡 `backlog/tasks/nsh-10 - Infra-解除-reader-gpu-spike-native-依赖并用预编译-NSH-CLI-验收.md`。
  - 未修改 `vendor/`、`core/`、共享热点文件（`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`）、未覆盖其他交接文件、未重启应用或修改系统设置、未触碰 Telegram / Quill 会话。

## 1. 磁盘与运行环境

- `df -h / /Users/glow` → `/System/Volumes/Data` 可用 `8.5Gi`（容量 `460Gi`，已用 `423Gi` / `99%`）。
- `/Users/glow/.local/zeron-cli/zeron status` → `exit 0`：`Engine: running (pid 69143)`，`IPC: not listening on 127.0.0.1:27654`。
- `client:run_command` 沙箱阻断 `nsh test` dev server（`Operation not permitted (os error 1)`），按规范新建独立 Paseo 会话 `V29-R241K NSH-10 Prebuilt CLI Verify`（终端 `nsh10-verify`）完成全部无沙箱验收命令。
- 预编译 CLI 来源核对：
  - `which -a nsh` → `/Users/glow/.local/bin/nsh`
  - `/Users/glow/.local/bin/nsh -> /Users/glow/.nsh/bin/nsh`（`89202144` bytes）
  - `/Users/glow/.nsh/bin/nsh --version` → `nsh 0.11.1 (9b9260c)`
  - `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh --version` → `nsh 0.11.1 (9b9260c)`

## 2. GPU Spike 依赖边界、纯 `core/*` 零污染与替代路径核查

- **`nsh/spikes/reader-gpu/nsh.json`**：无 `dependencies` 字段，已完全解除 `reader-gpu-spike-native`。
- **`nsh/spikes/reader-gpu/App.tsx`**：纯 TSX 占位页（仅引入 `nsh`、`nsh/base`、`nsh/desktop`），渲染 `Page {page()} / {pageCount} · {PLACEHOLDER_PAGES[page() - 1]}`，其中 `PLACEHOLDER_PAGES = ["pages/001.png (stub)", "pages/002.png (stub)"]`，无 `reader-gpu-spike-native` 或 `gpuView` 导入。
- **`nsh/spikes/reader-gpu/ext/reader-gpu-spike-native/`**：源码完整保留（`Cargo.toml`、`Cargo.lock`、`src/lib.rs`）。
  - **版本漂移提示**：`ext/reader-gpu-spike-native/Cargo.toml` 当前声明 `nsh-core = "0.12.0"`、`nsh-gpu = "0.12.0"`（与预编译 CLI `0.11.1 (9b9260c)` 存在次版本差异；后续若按需恢复 spike，需先对齐 CLI/crate 版本）。
- **纯 `core/*` 零污染审计**：
  - `rg -n "nsh-core|nsh-gpu|nsh_core|nsh_gpu|reader-gpu-spike|wgpu" /Users/glow/Base/Code/Freya/Venire/core/` → **`CORE_ZERO_POLLUTION`**（零命中，`exit 0`）。
- **工作台与替代路径（`venire-reader`）**：
  - `nsh/workbench/nsh.json` 依赖：`venire-reader`、`venire-ptilo-native`、`venire-wulfperl-native`、`venire-breeze-native`、`venire-skwir-native`、`venire-quill-native`、`venire-novel-nshm`、`venire-bubbles-nshm`、`venire-state-nshm`、`nsh-m3`（`github: H2Sxxa/nsh-m3`, `rev: main`）— **不含 `reader-gpu-spike-native`**。
  - `nsh/workbench/ext/`、`nsh/packages/`、`nsh/workbench/src/` 检索 `reader-gpu-spike|reader_gpu_spike` → **`CLEAN: zero spike refs in workbench/packages`**。
  - 正式替代实现位于 `nsh/workbench/ext/venire-reader/`（承载 `gpuView("venire-reader/viewport")`，见 `NSH-84`），依赖 `venire_state_core`、`rossi-reader-engine`、`wulfperl`、`nsh-core = "=0.12.0"`、`nsh-gpu = "=0.12.0"` — **不含 `reader-gpu-spike-native`**。

## 3. 代码闭环修复

- **`nsh/spikes/reader-gpu/App.test.tsx`**：
  - 修复过期断言：将原 `"Page 1 / 2 · 001.png"` / `"Page 2 / 2 · 002.png"` 对齐为解耦后的 `"Page 1 / 2 · pages/001.png (stub)"` / `"Page 2 / 2 · pages/002.png (stub)"`。
  - 增加解耦状态文本断言：`"TSX chrome · reader-gpu-spike-native temporarily detached"`。

## 4. 实测命令与退出码（Paseo 终端 `nsh10-verify`）

1. `cd /Users/glow/Base/Code/Freya/Venire/nsh/spikes/reader-gpu && CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh check --offline`
   - 退出码：`CHECK_RC=0`
   - 输出：`✓ No type errors in .`
2. `cd /Users/glow/Base/Code/Freya/Venire/nsh/spikes/reader-gpu && CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh build --offline`
   - 退出码：`BUILD_RC=0`
   - 输出：`✓ Built App.tsx into .nsh/out (3.5 KB js, 7.7 KB bytecode, 4ms)`（**未触发 `nshm` Rust 编译**）
3. `cd /Users/glow/Base/Code/Freya/Venire/nsh/spikes/reader-gpu && CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline App.test.tsx`
   - 退出码：`TEST_RC=0`
   - 输出：`✓ App.test.tsx › detached reader spike renders TSX placeholder and clamps page navigation (827ms)` / `✓ 1 test: 1 passed, 0 failed (855ms)`
4. `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --offline --lib --manifest-path /Users/glow/Base/Code/Freya/Venire/nsh/workbench/ext/venire-state-nshm/Cargo.toml facade_tests`
   - 退出码：`FACADE_RC=0`
   - 输出：`test facade_tests::system_material_facade_round_trip ... ok`、`test facade_tests::image_detail_facade_round_trip ... ok`（`2 passed; 0 failed; 0 ignored; 25 filtered out; finished in 0.01s`）
5. `rg -n "nsh-core|nsh-gpu|nsh_core|nsh_gpu|reader-gpu-spike|wgpu" /Users/glow/Base/Code/Freya/Venire/core/`
   - 退出码：`0`（`CORE_ZERO_POLLUTION`）

## 5. 截图与四联图说明

- **未产出四联图 / MAE / Match**：`nsh/spikes/reader-gpu` 为纯 Infra 占位页（解耦 `reader-gpu-spike-native` 后的双按钮 TSX stub），仓库内无对应 Flutter 基线截图。按铁律不伪造截图路径或 MAE/Match 数值；后续 Reader GPU 视口视觉验收归口 `NSH-84`（`venire-reader`）。

## 6. 变更与交接文件

- 修改：`nsh/spikes/reader-gpu/App.test.tsx`
- 修改：`backlog/tasks/nsh-10 - Infra-解除-reader-gpu-spike-native-依赖并用预编译-NSH-CLI-验收.md`
- 新增交接：`nsh/migration/handoffs/20270101-1515_infra-to-coordinator_v29-r241k-hel-feat-nsh10.md`
- 截图/四联图：无（纯 Infra 任务，无 Flutter 基线）

`[V29-R241K-HEL-FEAT-NSH10]`
