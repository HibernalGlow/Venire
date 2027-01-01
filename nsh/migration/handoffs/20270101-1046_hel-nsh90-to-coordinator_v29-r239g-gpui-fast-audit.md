# [V29-R239G-HEL-NSH-90] NSH-90 复核交接 — `gpui-fast 0.1.25` 宿主构建核验与沙箱限制记录

- **Task**: `NSH-90` (`ordinal: 90000`, `milestone: m-2`, `dependencies: []`, `labels: neon-only`)
- **Marker**: `[V29-R239G-HEL-NSH-90]`
- **Date**: 2027-01-01
- **Status**: `PARTIAL / BLOCKED` (**NOT `VERIFIED`**)
- **Unified Cargo Target**: `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`
- **Host / Runner**: `glow-air`（`client:run_command`；`/Users/glow/.local/zeron-cli/zeron status` 返回 `Engine: running (pid 69143)` / `IPC: not listening on 127.0.0.1:27654`）

---

## 1. 任务边界与配置核对

- **未改动任何源码/热点文件**：严格遵守 `neon-only` 派发约束，未触碰 `vendor/`、`embed/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/` 及用户原生 Telegram / 远程浏览器 / Quill 会话。
- **子模块提交状态**：`vendor/skwir` HEAD 为 `e1e3b5ea7`，历史已包含 `173e2e7ed feat(skwir): migrate to gpui-fast and reduce search memory`。当前工作区存在其他并行未授权改动（`AGENTS.md`、`Cargo.lock`、`crates/core/src/{app,settings}.rs`、`crates/plugins/search-pool/*`、`crates/skwir/src/catalogs.rs`、`crates/ui/*`、`crates/venire-view/src/freya_config.rs`），本轮原样保留未动。
- **宿主构建配置核实**：
  - `Wulfperl/embed/skwir-nsh-host/Cargo.toml` 与 `Wulfperl/embed/skwir-macos-view/Cargo.toml` 均已显式锁定：
    - `gpui = { package = "gpui-fast", version = "0.1.25", default-features = false, features = ["font-kit"] }`
    - `gpui_platform = { package = "gpui-fast-platform", version = "0.1.25", default-features = false, features = ["font-kit", "runtime_shaders"] }`
    - `skwir` / `skwir-ui` 均设置 `default-features = false`（关闭 `models-3d`、隔离 `desktop-host`）。
  - `Venire/nsh/workbench/nsh.json` 保持 `nsh-m3` (`H2Sxxa/nsh-m3`, `rev: main`) 与 `venire-skwir-native` (`path: ext/venire-skwir-native`)。
  - `Venire/nsh/workbench/ext/venire-skwir-native/Cargo.toml` 保持 `nsh-core = "0.12.0"` 与 macOS `nsh-platform-macos = "0.12.0"`。

---

## 2. 本轮实测命令与退出码

环境变量：`PATH="/opt/homebrew/opt/rustup/bin:/opt/homebrew/bin:/Users/glow/.cargo/bin:$PATH"`、`CARGO_HOME=/Users/glow/.cargo`、`RUSTUP_HOME=/Users/glow/.rustup`、`RUSTUP_TOOLCHAIN=stable`、`RUSTC_WRAPPER=""`、`CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`。

| 检查项 | 命令 | 退出码 | 结果 |
| --- | --- | --- | --- |
| `zeron status` | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 69143)`, `IPC: not listening on 127.0.0.1:27654` |
| `nsh --version` | `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh --version` | `0` | `nsh 0.11.1 (9b9260c)` |
| `nsh-platform-gpui` 编译检查 | `cargo check --manifest-path /Users/glow/Base/Code/Freya/Wulfperl/embed/Cargo.toml -p nsh-platform-gpui --no-default-features --features runtime-shaders,js` | `0` | **PASS**（`Finished dev profile [unoptimized] target(s) in 4m 38s`，解析 `gpui-fast 0.1.25` 系列 crate） |
| `skwir-core` 编译检查 | `cargo check --manifest-path /Users/glow/Base/Code/Freya/Wulfperl/vendor/skwir/Cargo.toml -p skwir-core` | `0` | **PASS**（`Finished dev profile [unoptimized] target(s) in 3m 19s`，零 GPUI 依赖，2 条 `dead_code` warning） |
| `skwir-platform` 剪贴板文件协议单测（沙箱内） | `cargo test --manifest-path /Users/glow/Base/Code/Freya/Wulfperl/vendor/skwir/Cargo.toml -p skwir-platform clipboard_files -- --nocapture` | `101` | `1 passed; 4 failed`（`0.07s`）：`file_urls_keep_a_name_byte_for_byte` **ok**；其余 4 项 `NSPasteboard::pasteboardWithName:` 因沙箱阻塞 `pboard` Mach IPC 返回 `NULL` panic（非逻辑回归；`R237F` 在非沙箱 Zeron MCP 中已记录 `5/5 PASS`） |
| `skwir-ui --no-default-features` 编译检查 | `cargo check --manifest-path /Users/glow/Base/Code/Freya/Wulfperl/vendor/skwir/Cargo.toml -p skwir-ui --no-default-features` | 未完结（已终止） | 阻塞在 `Blocking waiting for file lock on build directory`（日志：`/tmp/nsh90_r239g_skwir_ui.log`） |
| 热点文件与子模块边界检查 | `git -C Venire status --short nsh/theme.json nsh/packages/venire-ui/src/index.ts nsh/migration/ledger/` | `0` | **PASS**（无改动） |

---

## 3. 剩余阻塞与后续步骤（为何不得标为 `VERIFIED`）

1. **`skwir-ui --no-default-features` 需在无构建目录锁冲突下完成复核**：本轮因并行构建持有 `/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target` 文件锁导致 `skwir-ui` 检查挂起并主动终止；此前 `R223` 记录的 245 处 Zed GPUI 私有补丁 API 报错仍需由 `Neon` 决策 shim / 补丁移植方案并打通 `skwir-ui`、`skwir`、`skwir-macos-view` 与 `skwir-nsh-host`。
2. **真实 `NSPasteboard` 剪贴板单测与 NSH 宿主截图回归**：当前 `zeron status` 显示 `IPC: not listening on 127.0.0.1:27654`，需在非沙箱 Zeron MCP 在线后复跑 `skwir-platform clipboard_files` 与 `venire-skwir-native` 单测；并在 `skwir-nsh-host` 编译通过后补充真实 Flutter vs NSH 四联图（`compare_parity.py`）与交互回归证据（列表、图片、视频预览、组件内拖放、剪贴板文件协议复制/粘贴）。
