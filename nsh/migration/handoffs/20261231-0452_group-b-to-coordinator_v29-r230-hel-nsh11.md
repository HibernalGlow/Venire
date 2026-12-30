# Handoff: Group B → Coordinator (`[V29-R230-HEL-NSH11]` NSH-11 复核与四联对比)

- **Marker**: `[V29-R230-HEL-NSH11]`
- **Task**: `NSH-11` (`ordinal: 11000`, `milestone: m-0`, `dependencies: [NSH-2]`, `assignee: @group-b`, 原状态 `Done`)
- **From**: `group-b`
- **To**: `coordinator`
- **Date**: `2026-12-31 04:52 (+09:00)`
- **Status**: `PARTIAL`（源码修复与历史基线零回退；TS 零报错；5 组四联对比图已重生成；实时 `nsh test --target macos --offline` 受 Zeron IPC 401 / `os error 17` / macOS GUI XPC 沙盒限制阻塞，本轮不新标 `VERIFIED`）

## 1. 任务卡与源码核对结果

- **任务卡**：`backlog/tasks/nsh-11 - Group-B-Design-System-修复-VenireInteractiveSurface-双层边框叠画-Bug-并对齐热区-间距.md`（`status: Done`, `ordinal: 11000`, `dependencies: [NSH-2]`）。
- **Flutter 原版（只读核对，未修改 `flutter/`）**：
  - `flutter/packages/venire_design_system/lib/src/ui/venire_surface.dart`：
    - `VenireInteractiveSurface`（L191–L222）：**已修复**。已拆分无 `side` 的 `clipShape`（传给 `Material.shape` 与 `InkWell.customBorder`）与带 `widget.side` 的 `shape`（仅传给 `AnimatedContainer(ShapeDecoration)`），双层边框叠画已消除。
    - **附带只读发现**：同文件 `VenireSurfaceCard`（L102–L135）仍将同一带 `side` 的 `shape` 同时传给 `ShapeDecoration`、`InkWell.customBorder` 与 `Material.shape`，建议 Coordinator 另开任务评估拆分 `clipShape`。
- **NSH 设计系统组件（未修改共享热点 `nsh/theme.json`、`venire-ui/src/index.ts`、`App.tsx`）**：
  - `nsh/packages/venire-ui/src/components/bubbles/types.ts`：`VENIRE_SURFACE_SELECTED_BORDER_ALPHA = 0.35`，`resolveVenireInteractiveSurfaceState` 统一单层边框、`rest`/`hover`/`focus`/`press`/`disabled` 状态层、圆角形变及 `44px`/`24px` 热区下限。
  - `nsh/packages/venire-ui/src/components/bubbles/VenireBubbleInlineEntry.tsx`：已接入 `resolveVenireInteractiveSurfaceState`，单层 `borderWidth: 1`、`hexWithAlpha(s.primary, st.borderAlpha * t)`，关闭按钮热区 `w-[24px] h-[24px]`（对齐 Flutter `24×24`），折叠态 `w-[44px] h-[44px]`。
  - `nsh/packages/venire-ui/src/components/bubbles/VenireSidebarWorkspaceBubbles.tsx`：展开态标题底部间距 `pb-[6px]`（对齐 Flutter `bottom: 6`）。
  - `nsh/packages/venire-ui/src/components/bubbles/VenireWorkspaceSwitcherPopover.tsx`：已接入 `resolveVenireInteractiveSurfaceState`（L139、L348）。

## 2. 本轮实测命令与退出码

| 命令 | 目录 | 退出码 | 结果/错误 |
| :--- | :--- | :---: | :--- |
| `/Users/glow/.local/zeron-cli/zeron status` | `Venire/` | `0` | Engine running (`pid 695`), IPC `127.0.0.1:27654` listening |
| `custom_local_mcp__zeron:run_command` | `Venire/` | err | `ws://127.0.0.1:27654 rejected the IPC token (401 Unauthorized)` |
| `/Users/glow/.local/zeron-cli/zeron tool call run_command --stdin` | `nsh/workbench` | `1` | `neither ZERON_RUN_FILE nor ZERON_MCP_URL is set` |
| `./node_modules/.bin/tsc --noEmit -p tsconfig.json \| grep -E 'bubbles/\|BubblesShowcase\|VenireInteractiveSurface'` | `nsh/workbench` | `0` | `NO_BUBBLES_TSC_ERRORS` |
| `CARGO_TARGET_DIR=.../nsh/workbench/target .../nsh test --target macos --offline BubblesShowcase.test.tsx` | `nsh/workbench` | `1` | `error File exists (os error 17)` |
| `CARGO_TARGET_DIR=.../nsh/workbench/target .../nsh test --target macos --offline BubblesRealParity.test.tsx` | `nsh/migration/screenshots/group_b_bubbles_real` | `1` | `open("./BubblesRealParity.tsx"): the host did not connect in 60 s`（`com.apple.hiservices-xpcservice` Connection Invalid） |
| `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py ...` | `Venire/` | `127` | `/bin/sh: uv: command not found`（已改用本地托管 `python3` 执行） |

## 3. 本轮新产出四联对比图（`python3 nsh/migration/tools/compare_parity.py`，基于现有基线原图，均 `exit_code: 0`）

| 场景 | Flutter 原图 | NSH 原图 | 四联图路径 | MAE | Match(`<=12`) |
| :--- | :--- | :--- | :--- | :---: | :---: |
| Bubbles Isolated Dark | `flutter/sidebar_bubbles_real_dark.png` | `nsh/sidebar_bubbles_isolated_dark.png` | `compare/r230_sidebar_bubbles_isolated_dark_4panel.png` | `4.32` | `94.5%` |
| Bubbles Isolated Light | `flutter/sidebar_bubbles_real_light.png` | `nsh/sidebar_bubbles_isolated_light.png` | `compare/r230_sidebar_bubbles_isolated_light_4panel.png` | `4.30` | `95.5%` |
| Ptilo Left Rail | `flutter/ptilo_real_left_rail.png` | `nsh/ptilo_real_left_rail.png` | `compare/r230_ptilo_real_left_rail_4panel.png` | `2.25` | `95.6%` |
| Floating Island Rail Dark | `flutter/floating_island_rail_dark.png` | `nsh/floating_island_rail_dark.png` | `compare/r230_floating_island_rail_dark_4panel.png` | `1.12` | `97.5%` |
| Sidebar Bottom Sage Dark | `flutter/sidebar_bottom_sage_dark.png` | `nsh/sidebar_bottom_sage_dark.png` | `compare/r230_sidebar_bottom_sage_dark_4panel.png` | `2.54` | `96.3%` |

（以上路径均位于 `nsh/migration/screenshots/group_b_bubbles_real/` 下。）

## 4. 剩余步骤与建议

1. 在具备有效 Zeron IPC 令牌或非沙盒 macOS GUI 会话的终端中重跑：
   - `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline BubblesShowcase.test.tsx`（排查 `os error 17`）
   - `BubblesRealParity.test.tsx` 与 `RealBubblesPopover.test.tsx`（复采最新 NSH 原图并重跑 `compare_parity.py`）
2. 评估是否另开任务修复 `flutter/packages/venire_design_system/lib/src/ui/venire_surface.dart` 中 `VenireSurfaceCard`（L102–L135）的 `shape` 三处复用。
3. 未修改 `nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`App.tsx`、`flutter/`、`vendor/`，未执行 `git commit`。
