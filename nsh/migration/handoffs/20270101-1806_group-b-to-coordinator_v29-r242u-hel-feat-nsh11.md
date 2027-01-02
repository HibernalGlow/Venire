# Handoff: Group B → Coordinator (`[V29-R242U-HEL-FEAT-NSH11]` NSH-11 复核、四联对照与像素级边框审计)

- **Marker**: `[V29-R242U-HEL-FEAT-NSH11]`
- **Task**: `NSH-11` (`[Group B / Design System] 修复 VenireInteractiveSurface 双层边框叠画 Bug 并对齐热区/间距`)
- **From**: `group-b`
- **To**: `coordinator`
- **Date**: `2027-01-01T18:06:00-08:00`
- **Ordinal / Milestone / Dependencies**: `ordinal: 11000` / `milestone: m-0` / `dependencies: [NSH-2]`
- **Card Status**: `Done`（无源码回退；未修改 `flutter/`、`vendor/`、共享热点文件或既有交接文件）
- **Verification Status**: `PARTIAL_AUDIT_AND_4PANEL_CONFIRMED_SANDBOX_TEST_BLOCKED`（已完成源码核对、6 组 R242U 四联对照图重生成、逐像素边框 RGB 归零审计及人工视觉核验；受限于沙箱内 Zeron `ZERON_RUN_FILE` 缺失、Paseo `Operation not permitted` 及 `nsh-macos-host` XPC 服务隔离，本轮未能完成新鲜 headless `nsh test` 复跑，**不标为 `VERIFIED`**）

## 1. 磁盘与环境快照

- **磁盘余量**：`df -h /Users/glow` → `/dev/disk3s5` 容量 `460Gi`，已用 `427Gi`，可用 **`4.9Gi`（`99%`）**。按本轮约束未执行 Cargo/nsh 全量构建及大规模截图采样，仅做只读盘点、四联对照图生成与轻量校验。
- **Git 状态**：`git status --short -- flutter/packages/venire_design_system/lib/src/ui/venire_surface.dart nsh/packages/venire-ui/src/components/bubbles/ backlog/tasks/nsh-11*` → 干净无未提交改动。
- **关键提交**：
  - Flutter 设计系统：`2026-12-27 22:17:18 +0800 de9ee5c9`（`fix(design-system): 修复 VenireInteractiveSurface 双层边框叠画并对齐热区`）
  - NSH `bubbles/`：`2027-01-02 04:35:41 +0800 db80020d`（`feat(nsh-material): 完善系统材质与侧栏材质设置及拖拽交互测试`）

## 2. 源码逐项核对结论（无回退）

1. **Flutter 原版 `VenireInteractiveSurface`**（`flutter/packages/venire_design_system/lib/src/ui/venire_surface.dart:189-230`）：
   - 已拆分无 `side` 的 `clipShape`（仅传给 `Material.shape` 与 `InkWell.customBorder`）与含 `widget.side` 的 `shape`（仅传给 `AnimatedContainer(ShapeDecoration)`），双层叠画已根除。
   - 附带只读发现（供 Coordinator 另开任务评估，未修改 `flutter/`）：同文件上方 `VenireSurfaceCard`（约 L103–L134）仍将同一份带 `side` 的 `shape` 同时传给 `ShapeDecoration`、`InkWell.customBorder` 与 `Material.shape`。
2. **NSH 单层边框与热区/间距**（`nsh/packages/venire-ui/src/components/bubbles/`）：
   - `types.ts`：`VENIRE_SURFACE_SELECTED_BORDER_ALPHA = 0.35`，`resolveVenireInteractiveSurfaceState` 统一单层边框、`rest`/`hover`/`focus`/`press`/`disabled` 状态层、圆角形变及 `44px`/`24px` 热区下限。
   - `VenireBubbleInlineEntry.tsx`：已接入 `resolveVenireInteractiveSurfaceState`，单层 `borderWidth: 1` + `hexWithAlpha(s.primary, st.borderAlpha * t)`；关闭按钮热区 `w-[24px] h-[24px]`（对齐 Flutter `24×24`）；折叠态容器 `w-[44px] h-[44px]`。
   - `VenireSidebarWorkspaceBubbles.tsx`：展开态标题底部间距 `pb-[6px]`（对齐 Flutter `bottom: 6`）。
   - `VenireWorkspaceSwitcherPopover.tsx`：分组列表行已接入 `resolveVenireInteractiveSurfaceState`（L139、L348），保持单层边框绘制。

## 3. 命令执行与退出码

| 命令 | 退出码 | 结果 / 阻塞明细 |
| :--- | :---: | :--- |
| `df -h /Users/glow` | `0` | `/dev/disk3s5` 可用 `4.9Gi`（`99%`） |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 69143)`，`IPC: listening on 127.0.0.1:27654` |
| `/Users/glow/.local/zeron-cli/zeron tool call run_command --stdin` | `1` | `Error: could not read ZERON_RUN_FILE (/var/folders/.../run): No such file or directory (os error 2)` |
| `/Users/glow/.local/paseo-cli/node_modules/.bin/paseo --host 127.0.0.1:6767 ...` | `126/0` | 工具沙箱内 `/bin/sh: .../paseo: Operation not permitted` |
| `build/nsh/nsh-latest/bin/nsh test --target macos --offline BubblesRealParity.test.tsx` | `1` | `open("./BubblesRealParity.tsx"): the host did not connect in 60 s`（`IORegisterForSystemPower failed`、`Connection Invalid error for service com.apple.hiservices-xpcservice.`） |
| `python3 nsh/migration/tools/compare_parity.py`（6 组场景） | `0` | 6/6 成功产出 `r242u_*_4panel.png` |

## 4. R242U 四联对照图与逐像素边框审计

| 场景 | 四联图路径 | MAE | Match(`<=12`) | 说明 |
| :--- | :--- | :---: | :---: | :--- |
| Bubbles Isolated Dark | `nsh/migration/screenshots/group_b_bubbles_real/compare/r242u_sidebar_bubbles_isolated_dark_4panel.png` | `4.32` | `94.5%` | 已视觉复核：选中卡片边框 0 差值，余差来自 Skia vs CoreText CJK 抗锯齿及外框超椭圆圆角 AA |
| Bubbles Isolated Light | `nsh/migration/screenshots/group_b_bubbles_real/compare/r242u_sidebar_bubbles_isolated_light_4panel.png` | `4.30` | `95.5%` | 已视觉复核：选中卡片边框 0 差值，余差同上 |
| Floating Island Rail Dark | `nsh/migration/screenshots/group_b_bubbles_real/compare/r242u_floating_island_rail_dark_4panel.png` | `1.12` | `97.5%` | 已达标 |
| Sidebar Bottom Sage Dark | `nsh/migration/screenshots/group_b_bubbles_real/compare/r242u_sidebar_bottom_sage_dark_4panel.png` | `2.54` | `96.3%` | 已达标 |
| Ptilo Left Rail（无框） | `nsh/migration/screenshots/group_b_bubbles_real/compare/r242u_ptilo_real_left_rail_4panel.png` | `2.25` | `95.6%` | 已达标 |
| Ptilo Left Rail（带框） | `nsh/migration/screenshots/group_b_bubbles_real/compare/r242u_ptilo_real_left_rail_framed_4panel.png` | `7.38` | `84.2%` | 带框 `80×614` NSH vs 无框 Flutter，差异主要来自外框偏移与底部圆角 |

**逐像素边框审计（`x=250, y=126..129`，原图尺寸均为 `600×720×3`）**：
- **Dark**：
  - `y=126`: Flutter `[107, 110, 114]` / NSH `[107, 110, 114]` / **`diff=[0, 0, 0]`**
  - `y=127`: Flutter `[107, 110, 114]` / NSH `[107, 110, 114]` / **`diff=[0, 0, 0]`**
  - `y=128..129`: Flutter `[35, 38, 44]` / NSH `[35, 38, 44]` / **`diff=[0, 0, 0]`**
- **Light**：
  - `y=126`: Flutter `[159, 161, 166]` / NSH `[159, 161, 166]` / **`diff=[0, 0, 0]`**
  - `y=127`: Flutter `[159, 161, 166]` / NSH `[159, 161, 166]` / **`diff=[0, 0, 0]`**
  - `y=128..129`: Flutter `[231, 233, 239]` / NSH `[231, 233, 239]` / **`diff=[0, 0, 0]`**

## 5. 具体阻塞路径与待处理项

1. **Zeron 临时 grant 文件缺失**：`zeron tool call run_command --stdin` 返回 `could not read ZERON_RUN_FILE ... No such file or directory (os error 2)`；需宿主机/Zeron engine 修复或重启后可恢复直接运行。
2. **Paseo CLI 沙箱拦截**：`/Users/glow/.local/paseo-cli/node_modules/.bin/paseo` 在当前 `client:run_command` 沙箱内返回 `Operation not permitted`。
3. **本机 `nsh-macos-host` XPC 隔离**：`build/nsh/nsh-latest/bin/nsh test --target macos --offline BubblesRealParity.test.tsx` 因 `com.apple.hiservices-xpcservice` 连接无效在 60s 超时退出（`NSH_RC=1`）。
4. **后续独立评估**：`flutter/packages/venire_design_system/lib/src/ui/venire_surface.dart` 中 `VenireSurfaceCard`（L103–L134）仍存在带 `side` 的 `shape` 三处复用，建议另开卡片评估是否拆分 `clipShape`。
