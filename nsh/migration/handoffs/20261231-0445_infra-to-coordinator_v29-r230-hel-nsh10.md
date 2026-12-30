# V29-R230-HEL-NSH10 Handoff — NSH-10 Infra Dependency Audit & Prebuilt CLI Acceptance

- **Task**: `NSH-10` (`[V29-R230-HEL-NSH10]`)
- **Date**: `2026-12-31T04:45+09:00`
- **Status**: `In Progress`（**未标为 VERIFIED**：`nsh check/build` 离线通过且零 `nshm` 编译，但受限于当前宿主沙箱 IPC 与 Mach 服务拦截，`cargo check` 与 `nsh test --target macos --offline` 未能在真实无沙箱终端通过，且无真实截图证据）
- **Boundary**: 未修改 `vendor/`、未修改共享热点文件（`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`）、未覆盖其他交接文件、未重启应用或修改系统设置。

## 1. 任务卡与依赖树核查

- **任务卡**：`backlog/tasks/nsh-10 - Infra-解除-reader-gpu-spike-native-依赖并用预编译-NSH-CLI-验收.md`（AC #1、#2 已 `[x]`；AC #3 仍 `[ ]`）。
- **`nsh/spikes/reader-gpu/nsh.json`**：无 `dependencies` 字段，已解除 `reader-gpu-spike-native`。
- **`nsh/spikes/reader-gpu/App.tsx`**：纯 TSX 占位页（仅引入 `nsh`、`nsh/base`、`nsh/desktop`），渲染 `Page {page()} / {pageCount} · {PLACEHOLDER_PAGES[page() - 1]}`，其中 `PLACEHOLDER_PAGES = ["pages/001.png (stub)", "pages/002.png (stub)"]`。
- **`nsh/spikes/reader-gpu/ext/reader-gpu-spike-native/`**：源码完整保留（`Cargo.toml`、`Cargo.lock`、`src/`），未删除；其 `Cargo.toml` 声明 `nsh-core = "0.11.1"`、`nsh-gpu = "0.11.1"`、`wulfperl = { path = "../../../../../vendor/rossi/rust/wulfperl" }`。
- **`nsh/workbench/nsh.json`**：当前依赖 `venire-reader`、`venire-ptilo-native`、`venire-wulfperl-native`、`venire-breeze-native`、`venire-skwir-native`、`venire-quill-native`、`venire-novel-nshm`、`venire-state-nshm`、`nsh-m3: "0.3.3"` — **不含 `reader-gpu-spike-native`**。
- **`nsh/workbench/ext/venire-reader/Cargo.toml`**：依赖 `nsh-core = "=0.11.1"`、`nsh-gpu = "=0.11.1"`、`rossi-reader-engine`、`wulfperl`、`venire_state_core`、`venire-ptilo-native`、`venire-breeze-native` — **不含 `reader-gpu-spike-native`**。
- **残留引用扫描**（排除 `target/`、`node_modules/`、`.git/`、`.nsh/`）：`nsh/workbench/` 与 `nsh/packages/` 输出 `NO_REFS_IN_WORKBENCH_OR_PACKAGES`（`exit 0`）。仅 `nsh/spikes/reader-gpu/.nsh/rust-describe/` 下留有历史 describe 缓存文件，以及 `nsh/spikes/reader-gpu/ext/reader-gpu-spike-native/` 保留源码目录。

## 2. 发现的测试断言不一致

- `nsh/spikes/reader-gpu/App.test.tsx` 仍断言：
  - `expect(app.texts()).toContain("Page 1 / 2 · 001.png");`
  - `expect(app.texts()).toContain("Page 2 / 2 · 002.png");`
- 与解耦后的 `App.tsx` 输出（`Page 1 / 2 · pages/001.png (stub)` / `Page 2 / 2 · pages/002.png (stub)`）不一致。因本轮无法在无沙箱宿主通过 `nsh-macos-host` 验证运行结果，未盲改 `App.test.tsx`，留待宿主终端闭环 AC #3 时同步修正并实测。

## 3. 命令、退出码与证据

1. **`/Users/glow/.local/zeron-cli/zeron status`** → **`exit 0`**
   - `Engine: running (pid 695)`
   - **`IPC: not listening on 127.0.0.1:27654`**
   - Zeron MCP（`whoami` / `list_devices`）因此返回 `401 Unauthorized` / IPC 不可达。
2. **`/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh --version`** → **`exit 0`**
   - `nsh 0.11.1 (9b9260c)`（`-rwxr-xr-x@ 87965952 Dec 26 15:42`）
3. **`grep -rn --exclude-dir=target --exclude-dir=node_modules --exclude-dir=.git --exclude-dir=.nsh 'reader-gpu-spike-native' nsh/workbench/ nsh/packages/`** → **`exit 0`**
   - `NO_REFS_IN_WORKBENCH_OR_PACKAGES`
4. **`cd nsh/spikes/reader-gpu && CARGO_TARGET_DIR=.../nsh/workbench/target .../build/nsh/nsh-latest/bin/nsh check --offline`** → **`exit 0`**
   - `✓ No type errors in .`
5. **`cd nsh/spikes/reader-gpu && CARGO_TARGET_DIR=.../nsh/workbench/target .../build/nsh/nsh-latest/bin/nsh build --offline`** → **`exit 0`**
   - `✓ Built App.tsx into .nsh/out (3.5 KB js, 7.7 KB bytecode, 51ms)`（零 `nshm` Rust 编译）
6. **`cd nsh/spikes/reader-gpu && .../build/nsh/nsh-latest/bin/nsh test --target macos --offline App.test.tsx`**
   - 默认无网络沙箱 → **`exit 1`**：`open("./App.tsx"): cannot start a dev server: Operation not permitted (os error 1)`
   - 放开本地回环网络后 → **`exit 1`**（60s 超时）：`open("./App.tsx"): the host did not connect in 60 s: IORegisterForSystemPower failed / Connection Invalid error for service com.apple.hiservices-xpcservice`（沙箱阻断 `nsh-macos-host` 所需 macOS Mach 服务）
7. **`CARGO_TARGET_DIR=.../nsh/workbench/target cargo check --offline --manifest-path .../nsh/workbench/ext/venire-reader/Cargo.toml`**（含显式 `PATH=/Users/glow/.cargo/bin:...`）→ **`exit 127`**
   - `/bin/sh: cargo: command not found`（当前 `client:run_command` 沙箱无法访问 `~/.cargo/bin/cargo`；同理 `ls /Users/glow/.local/bin/nsh /Users/glow/.nsh/bin/nsh` 均报 `Operation not permitted`）

## 4. 阻塞与剩余闭环步骤

1. **恢复 Zeron Engine IPC 或在无沙箱 `glow-air` 终端执行**：
   - `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo check --offline --manifest-path /Users/glow/Base/Code/Freya/Venire/nsh/workbench/ext/venire-reader/Cargo.toml`
2. **修正 `nsh/spikes/reader-gpu/App.test.tsx` 过期断言**（对齐 `pages/001.png (stub)` / `pages/002.png (stub)`），并在无沙箱宿主运行：
   - `cd /Users/glow/Base/Code/Freya/Venire/nsh/spikes/reader-gpu && /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline App.test.tsx`
3. 补齐真实测试通过输出（及如卡要求所需的截图/四联图 MAE、Match）后，再将 `NSH-10` 标记为 `VERIFIED`。
4. **未产出截图/四联图**：本轮 `nsh-macos-host` 被沙箱 Mach 服务阻塞，故无原图与四联图路径、无 MAE / Match(<=12) 数值，严禁宣称 `VERIFIED`。

`[V29-R230-HEL-NSH10]`
