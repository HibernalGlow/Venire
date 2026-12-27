---
id: 20261227-2148_group-b-to-coordinator_bubbles-real-baseline-audit
from: group-b
to: coordinator
task: NSH-2
type: blocker
status: open
created: 2026-12-27 21:48
---

## 摘要

已完成 `NSH-2`（`SidebarWorkspaceBubbles`）的真实基线时间戳复核、逐像素误差归因与 2 处 NSH 1:1 Dart 源码对齐修复；定位到 Flutter `VenireInteractiveSurface` 双重绘制 `border` 的根因（解释了 Dark/Light 选中卡片边框色差）。因当前沙箱内 Zeron/Paseo 均报 `Operation not permitted`，`NSH-2` 暂保持 `In Progress`，等待非沙箱终端重跑 NSH 截图确认修复后 Dark `>=95%`。

## 实测与验收证据

- **Dart 源码时间戳**：`2026-12-26 13:16:34 +0800 52d3df98 feat(workspace_bubbles): 动态岛与工作区气泡交互`（`flutter/packages/venire_workspace_bubbles/lib/`）
- **4-Panel Parity 精确复算**（`nsh/migration/screenshots/group_b_bubbles_real/`）：
  - `floating_island_rail_dark` (`520×1440`): `MAE=1.12`, **`Match(<=12px)=97.53%`** (`<=24px: 98.98%`)
  - `sidebar_bottom_sage_dark` (`560×1440`): `MAE=2.54`, **`Match(<=12px)=96.32%`** (`<=24px: 97.69%`)
  - `ptilo_real_left_rail` (`140×1208`): `MAE=1.79`, **`Match(<=12px)=97.05%`** (`<=24px: 97.84%`)
  - `group_b_real_light_isolated` (`720×600`): `MAE=4.16`, **`Match(<=12px)=95.37%`** (`<=24px: 96.10%`)
  - `group_b_real_dark_isolated` (`720×600`): `MAE=4.04`, **`Match(<=12px)=94.32%`** (`<=24px: 96.14%`)
  - `group_b_real_dark_crop` (`720×600`): `MAE=8.79`, `Match(<=12px)=93.27%`
  - `group_b_real_light_crop` (`720×600`): `MAE=59.38`, `Match(<=12px)=1.21%`（背景/裁剪错配）
  - 旧版 `flutter_latest/venire_bubbles_energy_{dark,light}.png` (`720×1520`): Dark `94.45%` (`MAE=3.80`), Light `95.44%` (`MAE=3.55`)
- **根因定位（已实锤）**：
  1. `flutter/packages/venire_design_system/lib/src/ui/venire_surface.dart`（L195–L211）中 `VenireInteractiveSurface` 将含 `side`（`primary@0.35`）的 `RoundedSuperellipseBorder` 同时传入 `AnimatedContainer` 的 `ShapeDecoration` 和外层 `Material.shape`，造成双层 alpha 叠加（有效 alpha `1 - 0.65² = 0.5775`）。Dark 边框在 Flutter 为 `[154,157,160]` vs NSH `[107,110,114]`（仅此项占全图 `0.58%` / `2,525px`）；Light 在 Flutter 为 `[112,114,119]` vs NSH `[159,161,166]`。
  2. 几何高度、填充色完全 1:1：`runs=[(126,250,124),(262,382,120),(394,514,120)]`（`@2x` = `62/60/60dp`），填充 `[35,38,44]` (Dark) / `[231,233,239]` (Light)。
- **Motion Keyframe Filmstrip**：已有 `nsh/migration/screenshots/compare/venire_bubbles_motion_filmstrip.png`（`t=0,40,80,120,200,300ms`），本次未改动画曲线。
- **测试命令与结果**：当前沙箱内执行 `/Users/glow/.local/zeron-cli/zeron status` 与 Paseo CLI 均返回 `Operation not permitted`，无法在沙箱内执行 `nsh test` 重渲染截图。

## 涉及改动文件

- `nsh/packages/venire-ui/src/components/bubbles/VenireBubbleInlineEntry.tsx`（选中态标题字重 `font-semibold`/`font-medium` → `font-bold`/`font-semibold`；选中态标题颜色补齐 `onPrimaryContainer`）
- `nsh/packages/venire-ui/src/components/bubbles/VenireSidebarWorkspaceBubbles.tsx`（分组标题底部间距 `pb-[7px]` → `pb-[6px]`）
- `backlog/tasks/nsh-2 - Group-B-SidebarWorkspaceBubbles-真实基线复核与验收.md`（认领并更新为 `In Progress` + 实测数据）

## 需要对方处理的事项 / 共享文件变更单

- [ ] **Flutter 端决策**：`VenireInteractiveSurface` 双重描边（`ShapeDecoration` + `Material.shape`）属于真实渲染 Bug，建议在 `flutter/packages/venire_design_system/lib/src/ui/venire_surface.dart` 去掉外层 `Material.shape` 的 `side`（只用于 clip，不重复描边）并重采 `sidebar_bubbles_real_{dark,light}.png`；未擅自修改 `flutter/`，亦未让 NSH 迎合双描边 Bug。
- [ ] **非沙箱重跑验收**：在非沙箱终端通过 Zeron CLI 重跑 `BubblesShowcase.test.tsx` 与 `group_b_bubbles_real` 截图，复测修复后 Dark `Match(<=12px)`；达标后由 `coordinator` 更新 `ptilo_batch1_ledger.md` 并将 `NSH-2` 置为 `Done`。
- [ ] 核实并清理 `group_b_real_light_crop` 背景错配图（`1.21%`）。
