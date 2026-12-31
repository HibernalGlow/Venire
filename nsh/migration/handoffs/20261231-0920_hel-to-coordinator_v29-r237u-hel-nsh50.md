---
id: 20261231-0920_hel-to-coordinator_v29-r237u-hel-nsh50
from: hel-nsh50
to: coordinator
task: NSH-50
run_tag: V29-R237U-HEL-NSH-50
type: handoff
status: open
created: 2026-12-31 09:20 +09:00
---

## 摘要

已完成 `NSH-50`（手势识别与插件宿主边界整理：`ptilo-gesture` + `venire_plugin_host` 权限隔离）的本轮执行与实测核查。
- **已验证通过**：`vendor/ptilo/rust` 的 `ptilo-gesture` 纯 Rust 单元测试在统一构建目录 `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target` 下 **3/3 通过**（exit `0`）。
- **边界现状**：`nsh/packages/venire-ui/src/components/gesture/PtiloGestureCommandsAdapter.tsx` 已对齐 `gesture.*` 规范前缀，并收敛为 `useVenireExpressiveTheme()` + `VenireGlyph`，无平行识别算法；`nsh/workbench/Nsh50GestureContract.test.ts` 已就位。
- **阻塞与未标 `VERIFIED`**：因当前环境离线且本地 cargo 缓存缺少 `rutis = 0.25.2` 与 `async-trait v0.1.95`，`core/venire_plugin_host` 单测与 `nsh test --target macos --offline nsh/workbench/Nsh50GestureContract.test.ts` 均未能完成运行；无本轮 NSH 实机截图及 4-Panel Parity 四联图，故**不宣称 `VERIFIED`**。
- **新增风险发现（Rust-First 越界提示）**：`nsh/workbench/src/flutter_parity/venire_gesture_commands/models_and_store.ts`（R182 产物）包含平行 TypeScript 手势匹配算法（`matchGestureStroke`、`computeGestureDirectionChain`、`computeGestureCosineSimilarity`、`resampleGesturePoints`），违反 NSH-50 Rust-First 铁律；本次未擅自改动并行产物，提请 `coordinator` 审阅收口。

## 实测命令与退出码

- `/Users/glow/.local/zeron-cli/zeron status` → exit `0`
  - `Data dir: /Users/glow/.zeron`、`Edge: https://edge.zeron.sh`、`Mode: synced`、`Auth: signed in`、`Engine: running (pid 695)`、`IPC: not listening on 127.0.0.1:27654`。
- `wc -l nsh/workbench/App.tsx` → exit `0`：`555` 行（满足 `<= 600` 行约束）。
- `PATH="/Users/glow/.rustup/toolchains/stable-aarch64-apple-darwin/bin:/Users/glow/.cargo/bin:/opt/homebrew/bin:$PATH" CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path vendor/ptilo/rust/Cargo.toml -p ptilo-gesture` → exit `0`
  - `running 3 tests`：`rejects_open_half_arc_for_closed_circle ... ok`、`shared_parity_fixtures_match_kotlin_baseline ... ok`、`supports_custom_templates_scope_overrides_and_json_round_trip ... ok`。
  - `test result: ok. 3 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.00s`
- `PATH="/Users/glow/.rustup/toolchains/stable-aarch64-apple-darwin/bin:/Users/glow/.cargo/bin:/opt/homebrew/bin:$PATH" CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --offline --manifest-path core/venire_plugin_host/Cargo.toml` → exit `101`
  - 原因：`no matching package named rutis found`（本地 `/Users/glow/.cargo/registry/cache/*/*rutis*` 为空；联网运行亦报 `[6] Couldn't resolve host name (index.crates.io)`）。
- `PATH="/Users/glow/.rustup/toolchains/stable-aarch64-apple-darwin/bin:/Users/glow/.cargo/bin:/opt/homebrew/bin:$PATH" /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline nsh/workbench/Nsh50GestureContract.test.ts` → exit `1`
  - 原因：`error: failed to download async-trait v0.1.95 (attempting to make an HTTP request, but --offline was specified)`。
- `git status --short -- core/venire_plugin_host nsh/packages/venire-ui/src/components/gesture nsh/workbench/Nsh50GestureContract.test.ts nsh/workbench/App.tsx` → exit `0`（工作区干净）。

## 基线与四联图状态

- Flutter 现有基线截图已确认存在：
  - 桌面端：`nsh/migration/screenshots/flutter_latest/ptilo/desktop/settings-gestureCommands.png`（`303515` bytes，2026-12-27 17:36）
  - 移动端：`nsh/migration/screenshots/flutter_latest/ptilo/mobile/settings-gestureCommands.png`（`120603` bytes，2026-12-27 17:44）
- NSH 对比截图 / 四联图 / `MAE` / `Match(<=12px)`：`N/A`（受 `nsh test --offline` 缺少 `async-trait v0.1.95` 缓存阻塞，本轮未产出 NSH 截图与四联图，未标 `VERIFIED`）。

## 剩余缺口与待处理项

1. **P0（Rust-First 合规）**：请 `coordinator` 审阅 R182 产物 `nsh/workbench/src/flutter_parity/venire_gesture_commands/models_and_store.ts`，移除/停用 TSX/TS 侧平行手势匹配算法，统一经 Rust `ptilo-gesture` 调用。
2. **P0（权限隔离运行时拦截）**：`core/venire_plugin_host/src/contract.rs` 已定义 `PluginPermission::{Network, FilesystemRead, FilesystemWrite}`，但 `host.rs` / `driver.rs` 目前仅做 `manifest.capabilities` ACL 校验，尚未落实 `PluginPermission` 缺省拒绝的运行时强制拦截（需在具备 `rutis = 0.25.2` 缓存或联网的宿主环境修改并跑通 `cargo test`）。
3. **P1（启停状态机）**：`core/venire_plugin_host` 缺显式 `enable`/`disable`（目前仅 `register_plugin`/`unregister_plugin`）。
4. **待宿主补跑**（补齐离线 crates 缓存或在联网宿主执行）：
   - `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path core/venire_plugin_host/Cargo.toml`
   - `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline nsh/workbench/Nsh50GestureContract.test.ts`
   - 采集 NSH 桌面/移动端 `settings-gestureCommands` 截图并用 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py` 生成四联图与 `MAE`/`Match(<=12)`。

## 涉及改动文件

- 新增：`nsh/migration/handoffs/20261231-0920_hel-to-coordinator_v29-r237u-hel-nsh50.md`
- 未修改：`nsh/workbench/App.tsx`（555 行）、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、系统设置、`core/venire_plugin_host`、`nsh/workbench/src/flutter_parity/venire_gesture_commands/`。
