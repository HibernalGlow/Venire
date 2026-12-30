---
id: 20261231-0805_hel-to-coordinator_v29-r234-hel-nsh50
from: helium
to: coordinator
task: NSH-50
tag: V29-R234-HEL-NSH50
type: handoff
status: open
created: 2026-12-31 08:05
---

## 摘要

完成 `[V29-R234-HEL-NSH50]` **NSH-50 手势识别与插件宿主边界整理（`ptilo-gesture` + `venire_plugin_host`）** 的源码核对、P0/P2 边界收口修复与契约单测更新。**未修改 `vendor/`、未修改共享热点文件（`App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`）、未执行 `git commit`、未标注 `VERIFIED`**（因本机命令沙盒拦截 `~/.cargo/bin` 与 `~/.rustup/toolchains`，且 Zeron IPC 未监听 `127.0.0.1:27654`，导致 `cargo test` 与 `nsh test` 无法在本沙盒完成执行）。

## 实测与验收证据

- **任务卡核对**：`backlog/tasks/nsh-50 - 手势识别与插件宿主边界整理-ptilo-gesture-与-venire_plugin_host.md`（status: `To Do`，priority: `low`，dependencies: `[]`）。
- **Zeron CLI 状态**：
  - 命令：`/Users/glow/.local/zeron-cli/zeron status` → exit `0`
  - 输出：`Data dir: /Users/glow/.zeron`、`Edge: https://edge.zeron.sh`、`Mode: synced`、`Auth: signed in as 3090253564@qq.com`、`Engine: running (pid 695)`、`IPC: not listening on 127.0.0.1:27654`。
- **NSH 版本确认**：
  - 命令：`/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh --version` → exit `0`：`nsh 0.11.1 (9b9260c)`。
- **合规核查**：
  - `wc -l nsh/workbench/App.tsx` → `555` 行（符合 `<= 600` 行）。
  - `git status --short -- nsh/packages/venire-ui/src/components/gesture/PtiloGestureCommandsAdapter.tsx nsh/workbench/Nsh50GestureContract.test.ts vendor/ nsh/theme.json nsh/packages/venire-ui/src/index.ts` → exit `0`：仅 `M PtiloGestureCommandsAdapter.tsx` 与 `M Nsh50GestureContract.test.ts`（`vendor/ptilo`、`vendor/rossi` 为既有未跟踪/子模块状态，本轮未改动）。
- **阻塞与未跑项（诚实回报，未标 `VERIFIED`）**：
  - `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path core/venire_plugin_host/Cargo.toml` → exit `127`（`cargo: command not found`；沙盒内 `ls /Users/glow/.cargo/bin` 与 `/Users/glow/.rustup/toolchains` 返回 `Operation not permitted`）。
  - `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path vendor/ptilo/rust/Cargo.toml -p ptilo-gesture` → exit `127`（同上）。
  - `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh50GestureContract.test.ts` → exit `1`（`error run cargo metadata: No such file or directory (os error 2)`，依赖 `cargo`）。
  - 4-Panel Parity / MAE / `Match(<=12px)`：本轮未变更 UI 布局几何且未运行 NSH 截图 harness，未标记 `VERIFIED`。

## 一、本轮已完成代码与测试变更

1. **`nsh/packages/venire-ui/src/components/gesture/PtiloGestureCommandsAdapter.tsx`**
   - **P0 修复（对齐 Rust `ptilo-gesture` ID 前缀）**：将 `defaultPtiloGestureEngineConfig()` 全部 8 条默认绑定的 `gestureId` 补齐为权威 `"gesture."` 前缀（对照 `vendor/ptilo/rust/crates/ptilo-gesture/src/builtin.rs` lines 8–21）：
     - `gesture.circle_cw`、`gesture.chevron_right`、`gesture.v_down`、`gesture.swipe_left`、`gesture.circle_ccw`、`gesture.check`、`gesture.l_down_right`、`gesture.z_shape`。
   - **兼容归一化辅助函数**：新增导出 `normalizeCanonicalGestureId(id: string): string`，将旧版无前缀内置 ID 归一化为 `gesture.<id>`，同时原样保留 `gesture.*`、`custom.*` 与空串。
   - **P2 解耦 `downloads/` 跨模块依赖**：移除 `../downloads/DownloadGlyph` 与 `../downloads/ptilo_download_models` 引用，改为复用 `useVenireExpressiveTheme()`（`../expressive/expressive_theme`）与 `VenireGlyph name="gesture"`（`../icons/VenireGlyph`）。
2. **`nsh/workbench/Nsh50GestureContract.test.ts`**
   - 更新 `defaultPtiloGestureEngineConfig` 用例：断言全部 8 条默认 `gestureId` 均以 `"gesture."` 开头且 1:1 命中 `RUST_BUILTIN_GESTURE_IDS`（无前缀缺口列表断言为 `[]`）。
   - 新增单测：`NSH-50: normalizeCanonicalGestureId normalizes legacy IDs without mutating custom.*`，覆盖无前缀、含空格已前缀、`custom.*`、空白串 4 种边界。

## 二、边界审计新发现（供后续切片收口）

- **重复/平行算法定位**：`nsh/workbench/src/flutter_parity/venire_gesture_commands/models_and_store.ts` 内仍保留完整 TypeScript 平行识别算法（重采样 / 归一化 / 8 方向链 / Protractor 相似度匹配，`matchGestureStroke` L230）。经 `grep_search` 核查，**`nsh/packages/` 与 `nsh/workbench/src/` 中均无外部调用方**。建议后续在确认无外部 parity 依赖后移除该算法并转发至 `nshm` → `ptilo-gesture`。
- **`nshm` 暴露现状**：`nsh/workbench/ext/venire-ptilo-native/src/facades.rs` 目前仅在单测 `normalizes_live_bare_and_enveloped_dispatch_endpoints` 覆盖 `gesture.templates` 归一化，尚未暴露独立 `PtiloGestureFacade`；`nsh/workbench/ext/` 中目前无 `plugin_host` 引用。
- **`core/venire_plugin_host` 现状**：纯 Rust（`contract.rs`、`host.rs`、`driver.rs`、`ffi.rs`），无 Flutter/FRB 依赖。既有待补契约项维持不变：
  - **P0**：`PluginPermission`（`network` / `filesystem_read` / `filesystem_write`）运行时强制拦截；
  - **P1**：显式 `set_plugin_enabled(id, bool)` 启停状态契约（保留老版 Flutter `qjs_plugin_host.dart` 兼容）。

## 变更与交接文件

- 修改：`nsh/packages/venire-ui/src/components/gesture/PtiloGestureCommandsAdapter.tsx`
- 修改：`nsh/workbench/Nsh50GestureContract.test.ts`
- 新增：`nsh/migration/handoffs/20261231-0805_hel-to-coordinator_v29-r234-hel-nsh50.md`

## 待宿主环境复跑命令

```bash
CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path core/venire_plugin_host/Cargo.toml
CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path vendor/ptilo/rust/Cargo.toml -p ptilo-gesture
cd nsh/workbench && /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh50GestureContract.test.ts
```

（若需后续 UI 截图四联图验证，可在宿主机完成测试后按卡补充 `compare_parity.py` 产物并回填 MAE / Match。）
