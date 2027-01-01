# Handoff: Group B → Coordinator (`[V29-R241H-HEL-FEAT-NSH11]` NSH-11 复核与 Paseo 实采四联对照)

- **Marker**: `[V29-R241H-HEL-FEAT-NSH11]`
- **Task**: `NSH-11` (`[Group B / Design System] 修复 VenireInteractiveSurface 双层边框叠画 Bug 并对齐热区/间距`)
- **From**: `group-b`
- **To**: `coordinator`
- **Date**: `2027-01-01T14:50:00-08:00`
- **Ordinal / Milestone / Dependencies**: `ordinal: 11000` / `milestone: m-0` / `dependencies: [NSH-2]`
- **Card Status**: `Done`（无源码回退；未修改 `flutter/`、`vendor/`、共享热点文件或既有交接文件）
- **Verification Status**: `PARTIAL_FRESH_CAPTURE_AND_BORDER_ZERO_DIFF`（本轮通过独立 Paseo 会话成功实采 `BubblesRealParity.test.tsx` 新图并完成 6 组四联图与逐像素边框归零审计；`nsh/workbench` 单测因 `ort` / `_OrtGetApiBase` 链接缺失阻塞，见第 3 节）

## 1. 源码与状态核对（无回退）

- `git status --short`：`flutter/packages/venire_design_system/lib/src/ui/venire_surface.dart` 与 `nsh/packages/venire-ui/src/components/bubbles/` 均干净无未提交改动。
- Flutter 原版最新提交：`de9ee5c9`（`2026-12-27 22:17:18 +0800 fix(design-system): 修复 VenireInteractiveSurface 双层边框叠画并对齐热区`）。
  - `VenireInteractiveSurface.build` 已拆分无 `side` 的 `clipShape`（用于 `Material.shape` 与 `InkWell.customBorder`）与含 `widget.side` 的 `shape`（仅用于 `AnimatedContainer(ShapeDecoration)`），双层叠画已消除。
  - 附带只读观察（供 Coordinator 另开任务评估，未修改 `flutter/`）：同文件上方 `VenireSurfaceCard` 仍将同一份带 `side` 的 `shape` 同时传给 `ShapeDecoration`、`InkWell.customBorder` 与 `Material.shape`。
- NSH 设计系统组件（`nsh/packages/venire-ui/src/components/bubbles/`）：
  - `types.ts`：`VENIRE_SURFACE_SELECTED_BORDER_ALPHA = 0.35`，`resolveVenireInteractiveSurfaceState` 统一单层边框、`rest`/`hover`/`focus`/`press`/`disabled` 状态层、圆角形变及 `44px`/`24px` 热区下限。
  - `VenireBubbleInlineEntry.tsx`：接入 `resolveVenireInteractiveSurfaceState`，单层 `borderWidth: 1` + `hexWithAlpha(s.primary, st.borderAlpha * t)`；关闭按钮热区 `w-[24px] h-[24px]`（对齐 Flutter `24×24`）；折叠态 `w-[44px] h-[44px]`。
  - `VenireSidebarWorkspaceBubbles.tsx`：展开态标题底部间距保持 `pb-[6px]`（对齐 Flutter `bottom: 6`）。

## 2. 环境与验证命令实测结果

- 磁盘余量：`df -h / /Users/glow` → `/dev/disk3s5` 可用 **`11Gi`**（容量 `460Gi`，已用 `420Gi`，`98%`），未触发 `no space left on device`。
- Zeron 状态：`/Users/glow/.local/zeron-cli/zeron status` → `exit_code=0`，`Engine: running (pid 69143)`，但 **`IPC: not listening on 127.0.0.1:27654`**。
- 按验证铁律切至独立 Paseo 会话执行（项目 `Venire`，会话标题 `"V29-R241H NSH-11 Verify"`，终端 `nsh11-verify`）：

| 命令 | 执行环境 | 退出码 | 结果 / 说明 |
| :--- | :--- | :---: | :--- |
| `.../build/nsh/nsh-latest/bin/nsh test --target macos --offline VenireBubbleInlineEntryMotion.test.tsx` | 本地工具（`nsh 0.11.1`） | `1` | `nsh-core requires nsh 0.12.0; this is nsh 0.11.1` |
| `/Users/glow/.nsh/bin/nsh test --target macos --offline VenireBubbleInlineEntryMotion.test.tsx`（`CARGO_TARGET_DIR=.../nsh/workbench/target`） | Paseo 终端（`nsh 0.12.0`） | `1` | 编译至链接阶段失败：`ld: symbol(s) not found for architecture arm64`（`_OrtGetApiBase` / 缺 `ORT_LIB_PATH`） |
| `.../build/nsh/nsh-latest/bin/nsh test --target macos --offline BubblesRealParity.test.tsx` | 本地沙箱 | `1` | `cannot start a dev server: Operation not permitted (os error 1)` |
| `.../build/nsh/nsh-latest/bin/nsh test --target macos --offline BubblesRealParity.test.tsx` | **Paseo 终端** | **`0`** | **`1/1 passed (1.3s)`**，成功实采刷新 `nsh/ptilo_real_left_rail_framed.png` |
| `.../build/nsh/nsh-latest/bin/nsh test --target macos --offline RealBubblesPopover.test.tsx` | Paseo 终端 | `1` | `2.7s`，交互 1/2 通过并产出 `nsh/real_bubbles_popover_dark.png`；第 34 行断言未匹配 `"当前空间：新建空间 1"` |

## 3. R241H 四联对照图与像素级边框审计（`python3 nsh/migration/tools/compare_parity.py`，均 `exit_code=0`）

| 场景 | 四联图路径 | MAE | Match(`<=12`) | 说明 |
| :--- | :--- | :---: | :---: | :--- |
| Ptilo Left Rail（本轮新采带框） | `nsh/migration/screenshots/group_b_bubbles_real/compare/r241h_ptilo_real_left_rail_framed_4panel.png` | `7.38` | `84.2%` | 新采 `80×614` 带框 NSH vs 无框 Flutter，差异主要来自外框 5px 偏移与底部圆角 |
| Ptilo Left Rail（基线无框） | `nsh/migration/screenshots/group_b_bubbles_real/compare/r241h_ptilo_real_left_rail_4panel.png` | `2.25` | `95.6%` | 已达标 |
| Bubbles Isolated Dark | `nsh/migration/screenshots/group_b_bubbles_real/compare/r241h_sidebar_bubbles_isolated_dark_4panel.png` | `4.32` | `94.5%` | 已人工复核四联图：选中卡片边框 0 差值，余差来自 Skia vs CoreText CJK 抗锯齿 |
| Bubbles Isolated Light | `nsh/migration/screenshots/group_b_bubbles_real/compare/r241h_sidebar_bubbles_isolated_light_4panel.png` | `4.30` | `95.5%` | 选中卡片边框 0 差值 |
| Floating Island Rail Dark | `nsh/migration/screenshots/group_b_bubbles_real/compare/r241h_floating_island_rail_dark_4panel.png` | `1.12` | `97.5%` | 已达标 |
| Sidebar Bottom Sage Dark | `nsh/migration/screenshots/group_b_bubbles_real/compare/r241h_sidebar_bottom_sage_dark_4panel.png` | `2.54` | `96.3%` | 已达标 |

**逐像素边框审计（`x=250, y=126..129`）**：
- **Dark**：`y=126..127` Flutter `[107, 110, 114]` vs NSH `[107, 110, 114]`（**`diff=[0, 0, 0]`**）；`y=128..129` 底色 `[35, 38, 44]`（**`diff=[0, 0, 0]`**）。
- **Light**：`y=126..127` Flutter `[159, 161, 166]` vs NSH `[159, 161, 166]`（**`diff=[0, 0, 0]`**）；`y=128..129` 底色 `[231, 233, 239]`（**`diff=[0, 0, 0]`**）。

## 4. 剩余阻塞与建议

1. `nsh/workbench` 单测（`VenireBubbleInlineEntryMotion.test.tsx`）在 `nsh 0.12.0` 下阻塞于 `ort` / `_OrtGetApiBase` 链接缺失，需配置 `ORT_LIB_PATH` 或开启 `download-binaries` / `alternative-backend`。
2. `RealBubblesPopover.test.tsx` 第 34 行断言未找到 `"当前空间：新建空间 1"`，可由负责 popover 交互的分组核对新建工作空间按钮文案/行为。
3. 另行评估 `flutter/packages/venire_design_system/lib/src/ui/venire_surface.dart` 中 `VenireSurfaceCard` 的 `shape` 三处复用。
