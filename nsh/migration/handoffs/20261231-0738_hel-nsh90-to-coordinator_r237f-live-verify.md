# [V29-R237F-HEL-NSH-90] NSH-90 实测复核交接 — Zeron MCP 解阻剪贴板协议实测，保留 `neon-only` 边界

- **Task**: `NSH-90` (`ordinal: 90000`, `milestone: m-2`, `dependencies: []`, `labels: neon-only`)
- **Marker**: `[V29-R237F-HEL-NSH-90]`
- **Date**: 2026-12-31
- **Status**: `PARTIAL / BLOCKED` (**NOT `VERIFIED`**)
- **Unified Cargo Target**: `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`
- **Host / Runner**: `glow-air`（`custom_local_mcp__zeron:run_command` 在线；CLI `zeron status` 显示 `Engine: running (pid 695)` / `IPC: not listening on 127.0.0.1:27654`）

---

## 1. 本轮范围与边界合规

- 按任务卡 `neon-only` 约束与共享热点隔离规则，本轮 **未修改** `vendor/skwir/`、`embed/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts` 或 `nsh/migration/ledger/`。
- 核对确认 `nsh/workbench/nsh.json` 仍锁定 `nsh-m3: "0.3.3"` 与 `venire-skwir-native: { "path": "ext/venire-skwir-native" }`；`nsh/workbench/ext/venire-skwir-native/src/lib.rs` 仍仅通过 `#[native_components(macos)]` 注册 `dev.venire/skwir`，并在 `available()` 中校验 `component_registered()` 避免非 AppKit 宿主误 `dlopen`。
- **关键进展**：在 `R223` 中因沙箱阻塞 `pboard` Mach IPC 而失败的 **4 项真实 `NSPasteboard` 剪贴板文件协议单测**，本轮通过在线 `custom_local_mcp__zeron:run_command`（非沙箱 `glow-air`）**全部实测通过（5/5 PASS）**。

---

## 2. 本轮实测命令与结果

环境变量：`PATH="/opt/homebrew/opt/rustup/bin:/opt/homebrew/bin:/Users/glow/.cargo/bin:$PATH"`、`CARGO_HOME=/Users/glow/.cargo`、`RUSTUP_HOME=/Users/glow/.rustup`、`RUSTUP_TOOLCHAIN=stable`、`RUSTC_WRAPPER=""`、`CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`。

| 检查项 | 命令 | 退出码 | 结果 |
| --- | --- | --- | --- |
| `zeron status` | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 695)`, `IPC: not listening on 127.0.0.1:27654` |
| `nsh --version` | `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh --version` | `0` | `nsh 0.11.1 (9b9260c)` |
| **`skwir-platform` 剪贴板文件协议实测（含 4 项 `NSPasteboard` 真机 IPC 测试）** | `cargo test --manifest-path /Users/glow/Base/Code/Freya/Wulfperl/vendor/skwir/Cargo.toml -p skwir-platform clipboard_files -- --nocapture`（经 Zeron MCP `run_command`） | `0` | **PASS** — `5 passed; 0 failed`（`0.05s`）：`file_urls_keep_a_name_byte_for_byte`, `own_files_cache_tracks_change_count_and_cut_semantics`, `what_names_no_file_on_the_pasteboard_is_said_by_its_url`, `clipboard_files_come_back_as_they_were_put_there`, `finders_references_are_handed_as_they_are` |
| `nsh-platform-gpui` 编译检查 | `cargo check --manifest-path /Users/glow/Base/Code/Freya/Wulfperl/embed/Cargo.toml -p nsh-platform-gpui --no-default-features --features runtime-shaders,js` | `0` | **PASS**（`Finished dev profile in 1.35s`） |
| `skwir-core` 编译检查 | `cargo check --manifest-path /Users/glow/Base/Code/Freya/Wulfperl/vendor/skwir/Cargo.toml -p skwir-core` | `0` | **PASS**（`Finished dev profile in 0.88s`） |
| `cargo tree` 依赖净化审计 | `cargo tree` 分别检查 `nsh-platform-gpui`、`skwir-core`、`skwir-ui --no-default-features`、`skwir --no-default-features` | `0` | **PASS** — 全部仅解析 `gpui-fast 0.1.25` / `gpui-fast-platform 0.1.25` / `gpui-fast-macos 0.1.25` / `gpui-fast-apple 0.1.25` / `gpui-fast-macros 0.1.25` / `gpui-fast-scheduler 0.1.25`；`skwir-core` 零 GPUI；四者均 **0** 处 `skwir-plugin-models` / `wayland` / `x11` / `vulkan` |
| `venire-skwir-native` 单测 | `cargo test --manifest-path /Users/glow/Base/Code/Freya/Venire/nsh/workbench/ext/venire-skwir-native/Cargo.toml -- --nocapture` | `CLIENT_TIMEOUT` | 未完成（首次在统一 `nsh/workbench/target` 冷编译 `nsh-platform-macos` 超出 MCP 单次调用超时，非断言失败） |

> 注：`skwir-platform` 的 `what_names_no_file_on_the_pasteboard_is_said_by_its_url` 日志中出现一行系统信息 `sandbox_extension_consume failed: 1 (Operation not permitted)`，但 5 项测试全部通过（`exitCode: 0`）。

---

## 3. 仍待 `Neon` 收口的剩余阻塞（为何不得标为 `VERIFIED`）

1. **`skwir-ui --no-default-features` 245 处私有补丁 API 编译错误**（见 R223 交接 `20261231-r223_neon-nsh90-gpui-fast-migration.md` 与 `/tmp/nsh90_skwir_ui_check_after.log`）：需由 `Neon` 决策在 `skwir-ui` 编写薄兼容 shim 或维护 `gpui-fast 0.1.25` 补丁集（无障碍 `aria_*`/`Live` 32、RTL/Direction 30、圆角 `ContentMask` 21、`TextRun::position`/`InlineBox` 19、`optional_tooltip` 9 等），进而打通 `skwir-ui`、`skwir`、`skwir-macos-view` 与 `skwir-nsh-host`。
2. **`venire-skwir-native` 单测与 NSH 宿主截图回归**：需在 `nsh/workbench/target` 完成 `venire-skwir-native` 增量编译与单测，并在 `skwir-nsh-host` 编译通过后执行真实 macOS 宿主嵌入截图与四联图（`compare_parity.py`）回归（覆盖列表、图片、视频预览、组件内拖放、剪贴板文件协议复制/粘贴）。
3. **`xcrun metal` / `runtime-shaders`**：保持 `runtime-shaders` 开启，或在完整 Xcode 工具链环境下复测 shader 编译。
