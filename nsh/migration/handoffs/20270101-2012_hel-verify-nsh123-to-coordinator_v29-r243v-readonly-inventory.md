# V29-R243V-HEL-VERIFY-NSH123 — NSH-123 只读静态盘点交接

- **Task Tag**: `[V29-R243V-HEL-VERIFY-NSH123]`
- **Backlog Card**: `NSH-123`（`backlog/tasks/nsh-123 - Skwir-标题栏双击只触发一次窗口动作.md`，`ordinal: 122000`，`status: In Progress`，`type: bug`，`dependencies: []`）
- **From**: `hel-verify-nsh123`
- **To**: `coordinator`
- **Date**: `2027-01-01`
- **Mode**: **纯只读静态盘点**（零源码修改、零共享热点文件改动、零 Cargo/nsh 构建、零截图采样）
- **Disk Check (`df -h /Users/glow`)**: `/System/Volumes/Data` `460Gi` / 已用 `427Gi` / 可用 `6.1Gi`（`99%`）
- **Status**: `READONLY_INVENTORY_COMPLETE_PENDING_VERIFY`（缺实机桌面验收与四联图，不得标为 `VERIFIED`）

---

## 1. 任务卡 AC 与 OpenSpec 对齐现状

| 依据 | 路径 | 当前状态 |
| --- | --- | --- |
| Backlog 任务卡 | `Venire/backlog/tasks/nsh-123 - Skwir-标题栏双击只触发一次窗口动作.md` | AC #1 `[x]`、AC #2 `[x]`、AC #3 `[ ]`（隔离 macOS 桌面实测） |
| Wulfperl OpenSpec 变更 | `Wulfperl/openspec/changes/fix-skwir-titlebar-double-click/{proposal.md,design.md,tasks.md,specs/skwir-titlebar/spec.md}` | `tasks.md` 1.1/1.2/2.1 `[x]`，2.2 `[ ]`；**尚未归档同步**到 `Wulfperl/openspec/specs/`（当前仅有 `.gitkeep` 与 `rust-core-distribution/`） |
| Flutter 原版基准 | `Venire/flutter/packages/venire_window_chrome/lib/src/venire_title_bar_drag_area.dart` | `_PassiveTitleBarTapRecognizer`：仅主键、`kDoubleTapTimeout=300ms`、`kDoubleTapSlop=18px`、队尾被动识别、双击后重置历史、`doubleTapEnabled=false` 禁用缩放 |
| 上轮交接 | `Venire/nsh/migration/handoffs/20270101-1352_hel-to-coordinator_v29-r240v-hel-feat-nsh123.md` | `PARTIAL_IMPLEMENTED_PENDING_UNSANDBOXED_VERIFICATION`；仅在 `nsh123_r240v/` 跑过 3 项契约单测，缺 Cargo 实跑与 GUI 截图 |

## 2. 跨仓现状逐项盘点（只读源码证据）

### 2.1 `Wulfperl/vendor/skwir`（`venire` 分支 HEAD `e1e3b5ea7`，**修复仍在工作区未提交**）

1. **`crates/ui/src/gpui_compat.rs`**：已移除恒为真的 `HitboxCompatExt::is_frontmost`（工作区 `rg` 检索 `is_frontmost` 为 0 命中）。
2. **`crates/ui/src/elements/window_drag.rs`**（L41–L125）：
   - `action()` 依据 `hovered && !claimed` 判定唯一动作：`click_count == 2 && zooms -> DoubleClick`、`click_count >= 2 -> KeepClick`、`Left -> Move`、`Right -> Menu`。
   - `area()` 用 `hitbox.is_hovered(window)` 与 `window.default_prevented() || window.captured_hitbox().is_some()` 去重；命中后调用 `window.prevent_default()` 并仅在 `Action::DoubleClick` 时 `cx.stop_propagation()`（`KeepClick` 保留冒泡供标签栏配对按下/释放）。
   - macOS 分支调用 `window.titlebar_double_click()`（尊重系统 `AppleActionOnDoubleClick`），非 macOS 调用 `window.zoom_window()`。
   - 含 4 项单测：`content_and_controls_do_not_move_or_zoom_the_window`、`only_the_first_hit_acts_on_each_double_click`、`the_tab_strip_keeps_its_double_click_over_the_title_row`、`only_the_second_left_press_requests_a_titlebar_action`。
3. **控件保护（`.block_mouse_except_scroll()` / `stop_propagation()`）**：
   - `crates/ui/src/tabs.rs::tab`（L826–L830）：`Drawn::TopRow` 时保护标签页不透传拖拽/双击，保留滚轮切标签。
   - `crates/ui/src/title_bar.rs::button_element`（L523）：标题栏按钮防透传。
   - `crates/ui/src/preview.rs::trail`（L9923）：`top_row` 下路径面包屑防透传。
   - `crates/ui/src/tags.rs::Shell::tag_act`（L744）：标签动作控件防透传。
   - `crates/ui/src/address.rs::pane_row`（L2783–L2784）：左右键 `stop_propagation()`，保护输入框及内边距。
4. **`crates/ui/src/shell.rs::Shell::sync`（L6276–L6279）**：增加 `#[cfg(feature = "desktop-host")] if !self.embedded`，避免内嵌视图篡改宿主窗口装饰。
5. **`vendor/gpui-fast/macos/src/window.rs`**：
   - `move_traffic_light`（L774–L776）：限定 `self.transparent_titlebar` 才重定位红绿灯。
   - `request_decorations` / `window_decorations`（L2038–L2099）：同步 `transparent_titlebar` 与 `app_owns_titlebar_drag`，保护弹窗与内嵌窗口不被覆盖。
   - `titlebar_double_click`（L2867–L2871）：新增 `!this.app_owns_titlebar_drag` 守卫，原生标题栏下应用不重复触发缩放。
6. **工作区混杂风险**：`Wulfperl/vendor/skwir` 当前未提交 diff 除 NSH-123 外，还混有 `search-pool`、`address.rs`（`pool.toggle`、`sidebar_pin`/`preview_pin` 右键）、`l10n` 等无关功能改动，派发提交时须拆分或确认边界。

### 2.2 `Wulfperl/embed/vendor/nsh-platform-gpui`（内嵌 NSH 宿主层）

- **`src/chrome.rs`（L923, L1187–L1196）**：`drag_area` 中对 `MouseButton::Left if e.click_count >= 2` 调用 `title_double_click(window)`（**差异**：`>= 2` 会让第 3 次连击再次触发缩放/最小化，而 Skwir `window_drag.rs` 与 Flutter `_PassiveTitleBarTapRecognizer` 均为严格 `== 2` 且双击后重置）。
- **`src/events.rs`（L219–L223）**：`MouseDownEvent` 中 `if button == 0 && crate::input::window_drag(&s, x, y)` 直接调用 `window.start_window_move()` 且未排除 `e.click_count >= 2`、未 `stop_propagation()`；在 macOS 上 AppKit 拖拽可能吞掉第二次抬起或与 `chrome.rs::drag_area` 竞争。

### 2.3 `Venire` Rust Core / `nshm` / NSH TSX

| 层级 | 文件 | 现状 |
| --- | --- | --- |
| Rust Core (Crux) | `core/venire_state_core/src/domain/titlebar_gesture.rs` + `mod.rs:59` | 已下沉 `DOUBLE_TAP_TIMEOUT_MS=300.0`、`DOUBLE_TAP_SLOP_PX=18.0`、`Event`/`View`/`Revisioned` 状态机与 5 项单测 |
| `nshm` 桥接 | `nsh/workbench/ext/venire-state-nshm/src/titlebar_gesture.rs` + `src/lib.rs:23,131-141` | 已导出 `titlebar_gesture_create`、`titlebar_gesture_dispose`、`titlebar_gesture`（按窗口句柄隔离 `Runtime`，含 1 项单测） |
| NSH UI 组件 | `nsh/packages/venire-ui/src/components/chrome/venire_window_chrome_parity.tsx` | 已移除 TSX 本地 `lastTapMs` 计时器，新增 `TitlebarGestureBridge` / `dispatchTitlebarPress` 并经 `VenireWindowChromeScope` 透传 |
| 生产宿主接线 | `nsh/workbench/src/appShellChromeHost.tsx`（L159–L164） | **缺口**：渲染 `<VenireWindowChromeScope>` 时**未传入 `gestureBridge` / `gestureHandle`**；`VenireTitleBarDragArea` 在 `nsh/workbench/src`、`App.tsx` 与 `venire-ui/src` 中无生产调用方（仅 `VenireTrafficLightsSpacer` 内部与单测引用） |

## 3. 缺口与架构下沉边界清单

1. **P0（桌面宿主事件语义）— `nsh-platform-gpui` 双击与拖拽冲突**：
   - `chrome.rs:1193` 使用 `e.click_count >= 2` 需收敛为 `== 2`（三击不重复缩放），并核查 `events.rs:219` 在 `click_count >= 2` 时是否不应直接调用 `start_window_move()`。
   - **边界**：平台原生 `start_window_move()` / `titlebar_double_click()` 保留在 `nsh-platform-gpui`（macOS AppKit 宿主），去重与手势状态机归 `venire_state_core::domain::titlebar_gesture`。
2. **P1（NSH 生产接线缺口）— `appShellChromeHost.tsx` 未接入 `titlebar_gesture` 桥接**：
   - 需在宿主窗口挂载时创建 `titlebar_gesture_create()` 句柄、卸载时 `titlebar_gesture_dispose()`、标题栏样式切换（`native` ↔ `transparent`/`fused`）时派发 `{"op":"reset"}`，并通过 `VenireWindowChromeScope` 注入 `gestureBridge` / `gestureHandle`。
3. **P1（TSX 契约缺口）— `VenireTitleBarDragArea.handlePress` 无法传递真实坐标与共享 `press_id`**：
   - `venire_window_chrome_parity.tsx:746-757` 当前使用单阶段 `onPress`、硬编码 `x: 0, y: 0`（导致 Rust Core 的 `18px` slop 实际上恒通过）及组件内自增 `nextSyntheticPressId++`（多层嵌套拖窗区各自分配不同 ID，无法触发同 `press_id` 去重）。
   - **边界**：需由平台层/宿主透传真实指针 `(x, y, timeMs, pressId)`（优先 `PointerDown`/`PointerUp` 双阶段事件），TSX 禁止补回本地计时器或去重状态。
4. **P2（仓库治理与 OpenSpec 归档）**：
   - `Wulfperl/vendor/skwir` 中 NSH-123 的未提交改动与 `search-pool` / `address.rs` 等改动混杂，需独立拆分提交。
   - `Wulfperl/openspec/changes/fix-skwir-titlebar-double-click` 需在 AC #3 实测通过后归档至 `Wulfperl/openspec/specs/skwir-titlebar/spec.md`。
5. **P0（验证缺口，当前阻塞）**：
   - AC #3 隔离 macOS 桌面实测（两种标题栏切换、双击缩放与还原、系统偏好设为最小化时的行为、双击文件打开、地址栏/输入框双击选词、标签栏空白处双击新建标签）及 `compare_parity.py` 四联图（MAE/Match）尚未执行。
   - `core/venire_state_core`（`domain::titlebar_gesture::tests`）与 `venire-state-nshm`（`titlebar_gesture::`）Rust 单测仍待非沙箱环境补跑。

## 4. 可派发任务清单

1. **`NSH-123-A`（`nsh-platform-gpui` 宿主双击收敛）**：修改 `Wulfperl/embed/vendor/nsh-platform-gpui/src/chrome.rs:1193`（`>= 2` → `== 2`）与 `src/events.rs:219`（双击不触发 `start_window_move()`），补无界面单测验证三击与双击拖拽互斥。
2. **`NSH-123-B`（Venire `appShellChromeHost` 接线与 Reset）**：在 `Venire/nsh/workbench/src/appShellChromeHost.tsx` 绑定 `venire-state-nshm` 的 `titlebar_gesture_{create,dispose}` 与样式切换 `Reset`，并在 `venire_window_chrome_parity.tsx` 接入真实 `pressId` / `(x, y)`（若有平台事件能力）。
3. **`NSH-123-C`（`Wulfperl/vendor/skwir` 变更拆分与提交确认）**：按 `fix-skwir-titlebar-double-click/design.md` 边界拆分 NSH-123 相关 diff（`gpui_compat.rs`、`window_drag.rs`、`tabs.rs`、`title_bar.rs`、`preview.rs`、`tags.rs`、`address.rs` 拦截行、`shell.rs`、`vendor/gpui-fast/macos/src/window.rs`），与 `search-pool` 等无关改动解耦。
4. **`NSH-123-D`（非沙箱单测 + 隔离 macOS 桌面 AC #3 验收）**：待磁盘空间恢复（远离 `99%`）后补跑：
   - `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --offline --manifest-path core/venire_state_core/Cargo.toml --lib domain::titlebar_gesture::tests`
   - `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --offline --manifest-path nsh/workbench/ext/venire-state-nshm/Cargo.toml --lib titlebar_gesture::`
   - 隔离 macOS 桌面实测 AC #3 全部场景并留存截图与 `compare_parity.py` 四联图（MAE / Match(<=12)）。

## 5. 本轮未执行项与阻塞说明

- **严格遵守任务约束**：因本机磁盘仅剩 `6.1Gi`（`99%`）且本任务要求只读静态盘点，**未执行**任何 `cargo`/`nsh` 构建、测试或截图采样，未生成 PNG 与四联图，**未标记 `VERIFIED`**。
- **未触碰共享热点文件**：未修改 `nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`backlog/tasks/nsh-123*.md` 及任何业务源码。
- **未触碰受禁资源**：未访问任何原生 Telegram 对话或远程浏览器/Quill 会话。

---

- **Task Tag**: `[V29-R243V-HEL-VERIFY-NSH123]`
- **Handoff File**: `nsh/migration/handoffs/20270101-2012_hel-verify-nsh123-to-coordinator_v29-r243v-readonly-inventory.md`
- **Screenshots / Diff Sheets**: 无（本轮只读盘点且磁盘 `99%` 严禁采样）
