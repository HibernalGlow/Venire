# V29-R240V-HEL-FEAT-NSH123 — Skwir 标题栏双击去重下沉 Rust Core

- **Task Tag**: `[V29-R240V-HEL-FEAT-NSH123]`
- **Backlog Card**: `NSH-123` (`backlog/tasks/nsh-123 - Skwir-标题栏双击只触发一次窗口动作.md`, `ordinal: 122000`, status remains `In Progress`)
- **From**: `hel`
- **To**: `coordinator`
- **Date**: `2027-01-01`
- **Status**: `PARTIAL_IMPLEMENTED_PENDING_UNSANDBOXED_VERIFICATION` (严禁标为 `VERIFIED`：缺少 Cargo 单测实跑输出与 GUI 截图 / 四联对照图 MAE/Match)

## 1. 变更概要（架构下沉 Rust Core，NSH 仅绘制与转发）

对照 Flutter 原版 `flutter/packages/venire_window_chrome/lib/src/venire_title_bar_drag_area.dart`（`_PassiveTitleBarTapRecognizer`）与 Skwir ADR-138 `Wulfperl/vendor/skwir/crates/ui/src/elements/window_drag.rs` 规则，完成双击判定与去重状态机下沉：

1. **新增纯 Rust Crux 切片**：`core/venire_state_core/src/domain/titlebar_gesture.rs`
   - 常量严格对齐 Flutter：`DOUBLE_TAP_TIMEOUT_MS = 300.0`、`DOUBLE_TAP_SLOP_PX = 18.0`。
   - `Event`：`PointerDown` / `PointerUp` / `DirectPress` / `SecondaryClick` / `Cancel` / `Reset`。
   - 单一归属去重：同一 `press_id` 在嵌套/重叠热区中仅首个命中生效，后续热区返回 `None`；`TabStrip` / `Content` / `Control` 或 `double_tap_enabled = false` 返回 `Action::KeepClick` 并阻断父级标题栏触发缩放。
   - 双击触发后立即清空点击历史，第 3 次点击不会重复触发缩放；`Cancel` / `Reset` 清理挂起状态；`Revisioned<View>` 单调递增 `revision`。
   - 含 5 项单元测试：`titlebar_double_click_triggers_once_and_third_tap_resets`、`overlapping_titlebar_regions_deduplicate_same_press_id`、`tab_strip_and_content_and_controls_block_window_zoom`、`slop_timeout_cancel_and_non_primary_are_enforced`、`double_tap_disabled_keeps_click_and_monotonic_revision`。
2. **注册切片**：`core/venire_state_core/src/domain/mod.rs`（新增 `pub mod titlebar_gesture;`）。
3. **NSH Native Module 桥接**：
   - 新增 `nsh/workbench/ext/venire-state-nshm/src/titlebar_gesture.rs`（按窗口句柄隔离 `Runtime`，含 `titlebar_gesture_sessions_deduplicate_and_isolate_windows` 单测）。
   - 更新 `nsh/workbench/ext/venire-state-nshm/src/lib.rs`（暴露 `titlebar_gesture_create`、`titlebar_gesture_dispose`、`titlebar_gesture`）。
4. **NSH TSX 组件清理平行业务状态**：
   - 更新 `nsh/packages/venire-ui/src/components/chrome/venire_window_chrome_parity.tsx`：移除 TSX 本地 `DOUBLE_TAP_TIMEOUT_MS = 300` 与 `let lastTapMs = 0`，新增 `TitlebarGestureBridge` / `dispatchTitlebarPress` 并经 `VenireWindowChromeScope` 透传 `gestureBridge` / `gestureHandle`。
   - 保留所有原有导出与 props，未触碰共享热点文件（`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`）。
5. **隔离验证 Harness 与单测**：
   - `nsh/migration/screenshots/nsh123_r240v/nsh.json`
   - `nsh/migration/screenshots/nsh123_r240v/App.tsx`
   - `nsh/migration/screenshots/nsh123_r240v/Nsh123TitlebarGesture.test.tsx`
   - `nsh/workbench/Nsh123TitlebarGesture.test.tsx`
   - `nsh/packages/venire-ui/src/components/chrome/VenireTitleBarDragArea.test.tsx`
6. **既有 Skwir 修复**：未改动 `Wulfperl/vendor/skwir`（已有 ADR-138 修复与 28 项无界面测试记录于 `backlog/tasks/nsh-123` 和 `Wulfperl/openspec/changes/fix-skwir-titlebar-double-click/tasks.md`）。

## 2. 本轮实测结果与环境信息

- **磁盘空间 (`df -h`)**：`/` 与 `/System/Volumes/Data` 可用 `24Gi`（非 `<1Gi` 阻塞）。
- **Zeron 状态 (`/Users/glow/.local/zeron-cli/zeron status`)**：`Engine: running (pid 69143)`，`IPC: not listening on 127.0.0.1:27654`。
- **已通过命令**：
  - `cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/nsh123_r240v && /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh123TitlebarGesture.test.tsx`（仅含 3 项契约单测时）
  - 退出码：`0`
  - 结果：`3 passed, 0 failed (166ms)`（重叠 `press_id` 去重、第 3 次点击重置、`tab_strip`/`content`/`control`/`doubleTapEnabled=false` 阻断父级缩放、300 ms / 18 px 边界）。

## 3. 未验证项与确切阻塞原因

1. **Cargo 单测（Rust Core & nshm 桥接）**：
   - 阻塞：当前 macOS Seatbelt 沙箱对 `/Users/glow/.rustup`、`/Users/glow/.local/paseo-cli`、`/Users/glow/.nsh/bin` 返回 `Operation not permitted`，无法通过 `cargo` 或 Paseo 终端执行。
   - 待非沙箱环境补跑：
     ```bash
     CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
       cargo test --offline --manifest-path core/venire_state_core/Cargo.toml --lib domain::titlebar_gesture::tests
     CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
       cargo test --offline --manifest-path nsh/workbench/ext/venire-state-nshm/Cargo.toml --lib titlebar_gesture::
     ```
2. **NSH 0.12.0 workbench 测试**：
   - `build/nsh/nsh-latest/bin/nsh` 为 `0.11.1 (9b9260c)`，在 `nsh/workbench/` 下报 `nsh-core requires nsh 0.12.0`；`/Users/glow/.nsh/bin/nsh` 在沙箱内 `Operation not permitted`。
3. **GUI 截图采样与 `compare_parity.py` 四联图（MAE / Match(<=12)）**：
   - 加入 `open("./App.tsx")` 截图用例后，无网络模式报 `cannot start a dev server: Operation not permitted`；放开 loopback 后 `nsh-macos-host` 因沙箱 XPC 隔离超时 60s（`IORegisterForSystemPower failed` / `Connection Invalid error for service com.apple.hiservices-xpcservice`）。
   - 因此 **无实测 PNG 与 MAE/Match**，AC #3（隔离 macOS 桌面实测）保持未勾选。
