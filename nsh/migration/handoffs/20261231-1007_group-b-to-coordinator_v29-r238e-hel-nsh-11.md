# Handoff: Group B → Coordinator (V29-R238E-HEL-NSH-11 复核)

- **Task**: `NSH-11` (`[Group B / Design System] 修复 VenireInteractiveSurface 双层边框叠画 Bug 并对齐热区/间距`)
- **Tag**: `V29-R238E-HEL-NSH-11`
- **From**: `group-b`
- **To**: `coordinator`
- **Date**: `2026-12-31T10:07:00+09:00`
- **Ordinal / Milestone / Dependencies**: `ordinal: 11000` / `milestone: m-0` / `dependencies: [NSH-2]`
- **Card Status**: `Done`（无源码回退，未修改源码与共享热点文件）
- **Verification Verdict**: `CODE_AND_EXISTING_BASELINE_PARITY_VERIFIED`（**未标记本轮新采 `REAL_UI_VERIFIED`**：本轮实时 `nsh test` 与截图采集受沙箱与 Zeron IPC 阻塞，见第 3 节）

## 1. 源码与现网实现核对（无回退）

1. **`flutter/packages/venire_design_system/lib/src/ui/venire_surface.dart`**（最新提交 `de9ee5c9`，`git status` 干净）
   - `VenireInteractiveSurface.build` 已拆分 `clipShape`（无 `side`，传给 `Material.shape` 与 `InkWell.customBorder`）与 `shape`（含 `widget.side`，仅传给 `AnimatedContainer` 的 `ShapeDecoration`）。
   - 只读附带观察：同文件上方 `VenireSurfaceCard` 仍将同一份带 `side` 的 `shape` 复用在 `ShapeDecoration`、`InkWell.customBorder` 与 `Material` 上，未修改 `flutter/`，维持供 Coordinator 另行评估。
2. **`nsh/packages/venire-ui/src/components/bubbles/`**（`git status` 干净）
   - `VenireBubbleInlineEntry.tsx`：关闭按钮热区保持 `w-[24px] h-[24px]`（对齐 Flutter `24x24`）；外层单层 `borderWidth: 1`；通过 `resolveVenireInteractiveSurfaceState` 使用单层 `0.35` 边框透明度；`grep w-[48px] h-[48px]` 为 0 命中。
   - `VenireSidebarWorkspaceBubbles.tsx`：展开态标题底部间距保持 `pb-[6px]`（对齐 Flutter `bottom: 6`）；`grep pb-[7px]` 为 0 命中。
   - `types.ts`：`VENIRE_SURFACE_SELECTED_BORDER_ALPHA = 0.35`；`grep 0.5775` 仅命中第 544 行注释（无叠画逻辑）。

## 2. 像素级边框审计与 R238E 四联图证据

基于现有 Flutter 基线与 NSH 原图执行逐像素扫描（`x=250, y=120..130`）：

- **Dark**（`720×600`）：
  - `y=126..127` 边框：Flutter `[107, 110, 114]` vs NSH `[107, 110, 114]`（**0 差值**；双层叠画值 `[154, 157, 160]` 已消除）
  - `y=128..129` 底色：Flutter `[35, 38, 44]` vs NSH `[35, 38, 44]`
- **Light**（`720×600`）：
  - `y=126..127` 边框：Flutter `[159, 161, 166]` vs NSH `[159, 161, 166]`（**0 差值**；双层叠画值 `[112, 114, 119]` 已消除）
  - `y=128..129` 底色：Flutter `[231, 233, 239]` vs NSH `[231, 233, 239]`

使用 `nsh/migration/tools/compare_parity.py`（沙箱 `PATH` 无 `uv`，改用本地托管 `python3` 执行，exit `0`）生成本轮独立四联图：

| 四联图路径 | MAE | Match(<=12) | 备注 |
| :--- | :--- | :--- | :--- |
| `nsh/migration/screenshots/group_b_bubbles_real/compare/r238e_sidebar_bubbles_isolated_dark_4panel.png` | `4.32` | `94.5%` | 边框 0 差值 |
| `nsh/migration/screenshots/group_b_bubbles_real/compare/r238e_sidebar_bubbles_isolated_light_4panel.png` | `4.30` | `95.5%` | 边框 0 差值 |
| `nsh/migration/screenshots/group_b_bubbles_real/compare/r238e_floating_island_rail_dark_4panel.png` | `1.12` | `97.5%` | — |
| `nsh/migration/screenshots/group_b_bubbles_real/compare/r238e_sidebar_bottom_sage_dark_4panel.png` | `2.54` | `96.3%` | — |
| `nsh/migration/screenshots/group_b_bubbles_real/compare/r238e_ptilo_real_left_rail_4panel.png` | `7.08` | `84.1%` | `flutter/ptilo_real_left_rail.png`（无框）vs `nsh/ptilo_real_left_rail_framed.png`（80×614 带框） |

## 3. 实时测试命令、退出码与阻塞说明

- `/Users/glow/.local/zeron-cli/zeron status` → exit `0`：`Engine: running (pid 695)`，但 **`IPC: not listening on 127.0.0.1:27654`**，无法通过 Zeron MCP 转发非沙箱命令。
- `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target` + `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline`:
  - `BubblesShowcase.test.tsx`（`nsh/workbench`）→ exit `1`：`error run cargo metadata: No such file or directory (os error 2)`
  - `BubblesFacadeContract.test.ts`（`nsh/workbench`）→ exit `1`：`error run cargo metadata: No such file or directory (os error 2)`
  - `VenireBubbleInlineEntryMotion.test.tsx`（`nsh/workbench`）→ exit `1`：`error run cargo metadata: No such file or directory (os error 2)`
  - `VenireSidebarWorkspaceBubbles.test.tsx`（`nsh/packages/venire-ui/...`）→ exit `1`：`no app around it (an App.tsx or nsh.json)`
  - `BubblesRealParity.test.tsx`（`nsh/migration/screenshots/group_b_bubbles_real`）：首次无网络 exit `1`（`cannot start a dev server: Operation not permitted`）；开启回环后 exit `1`（`IORegisterForSystemPower failed` / `Connection Invalid error for service com.apple.hiservices-xpcservice`，沙箱阻塞 macOS GUI 窗口服务连接）。

## 4. 剩余步骤

- 待宿主环境恢复 Zeron IPC（`127.0.0.1:27654`）或在非沙箱 macOS 会话下重跑 `BubblesShowcase.test.tsx`、`BubblesFacadeContract.test.ts`、`VenireBubbleInlineEntryMotion.test.tsx` 与 `BubblesRealParity.test.tsx`，即可补齐本轮新采实时证据并正式闭环 `REAL_UI_VERIFIED`。
- 本轮未修改 `flutter/`、`vendor/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/` 或任何既有 handoff。
