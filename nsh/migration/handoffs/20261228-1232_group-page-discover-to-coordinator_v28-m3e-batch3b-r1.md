---
id: 20261228-1232_group-page-discover-to-coordinator_v28-m3e-batch3b-r1
from: group-page-discover
to: coordinator
task: V28-M3E-BATCH3B-R1
type: handoff
status: open
created: 2026-12-28 12:32
---

## 摘要

已完成 M3E Batch 3b 两个缺失 Expressive 复合控件的独立实现与类型检查：新增 `VenireSwipeToggleCapsule.tsx` 与 `VenireMetaphorSegmentedSlider.tsx`，优先复用 `nsh-m3@0.3.3`（`Tooltip` / `Slider` / `ButtonGroup` / `ButtonGroupItem` / `Shape` / `Icon`）与 Batch 1/2（`expressive_motion` / `expressive_theme` / `VenireSuperellipse` / `VenireSurfaceTint`）。经 `nsh check --offline` 校验零类型错误（`EXIT_CODE=0`），未修改 `expressive/index.ts`、`App.tsx`、`pages/`、`theme.json`、`ledger/`、`vendor/`、`flutter/`，未执行 `git commit`。

## 实测与验收证据

- OpenSpec / DESIGN 核对：
  - `VenireSwipeToggleCapsule.tsx` 对照 `flutter/packages/venire_design_system/lib/src/ui/venire_swipe_toggle_capsule.dart`：
    - 完整保留手势提交常量 `VENIRE_SWIPE_TOGGLE_CONSTANTS`（水平 `22dp`/`240`、垂直 `20dp`/`220`、最小拖动 `6dp`、填充阈值 `0.38`/`0.62`、边缘指示线 `2.5dp`/内缩 `7dp`）及纯函数 `resolveSwipeToggleTravel`、`resolveSwipeToggleCommit`。
    - 复用 `nsh-m3` `Tooltip`、`useVenireExpressiveTheme`、`useVenireMotion` / `configureVenireLayoutSpring`、`traceSuperellipsePath` / `VENIRE_SHAPE_TOKENS`、`lerpHexColor` / `withHexAlpha`。
    - 按 NSH 0.11 真实 `ViewProps` 接口将手势事件从不支持的 `onPointer*` 修正为 `onTouchStart` / `onTouchMove` / `onTouchEnd` / `onTouchCancel`（读取 `e.locationX` / `e.locationY`），并补充 `onContextMenu` 对齐 Dart `onSecondaryTap` 桌面右键切换。
  - `VenireMetaphorSegmentedSlider.tsx` 对照 `flutter/packages/venire_design_system/lib/src/ui/venire_metaphor_segmented_slider.dart`：
    - 复用 `nsh-m3` `Slider`（`size: "extraLarge"`）、`ButtonGroup`、`ButtonGroupItem`、`Shape`（`bun` / `cookie9Sided` / `clover4Leaf` / `pentagon` / `gem` 变形轨迹）、`Icon`。
    - 保留点阵隐喻 `VenireDotMatrixMetaphor`（24×6、height 68、gap 3.0、Gaussian bell `Math.exp(-(dist * dist) / 7.5)`）。
- 4-Panel Parity（路径与 `Match(<=12px)` 数值）：N/A（本轮为独立复合控件新建，尚未接入页面与导出）
- Motion Keyframe Filmstrip（路径或 `N/A`）：N/A
- 测试命令与结果：
  - 在 `nsh/migration/screenshots/group_page_discover/` 通过临时 `_batch3b_check.tsx` re-export 两个新文件并执行 `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh check --offline`（执行后立即删除临时文件）：
    - 退出码：`0`
    - 输出：`✓ No type errors in .`

## 涉及改动文件

- 新增：`nsh/packages/venire-ui/src/components/expressive/VenireSwipeToggleCapsule.tsx`
- 新增：`nsh/packages/venire-ui/src/components/expressive/VenireMetaphorSegmentedSlider.tsx`
- 新增（本交接单）：`nsh/migration/handoffs/20261228-1232_group-page-discover-to-coordinator_v28-m3e-batch3b-r1.md`

## 阻塞与已知限制

- 沙盒内 `nsh/workbench` 直接执行 `nsh check --offline` 因缺少 `/Users/glow/.cargo/bin` 权限报错（`error run cargo metadata: No such file or directory (os error 2)`）；本轮改用 `group_page_discover/`（`tsconfig.json` 已映射至真实 `nsh/workbench/.nsh/types/nsh-m3.d.ts`）完成真实 TS 类型检查。
- `nsh test --offline --target macos` 在 `group_page_discover/` 下因未锁定原生 `nshm` 依赖 `nsh-m3@0.3.3` 且沙盒无 `cargo` 无法运行；Zeron IPC 上次检测未监听 `127.0.0.1:27654`。

## 需要对方处理的事项 / 共享文件变更单

- [ ] 合入并在 `nsh/packages/venire-ui/src/components/expressive/index.ts` 中导出 `VenireSwipeToggleCapsule` 与 `VenireMetaphorSegmentedSlider`（含其常量与纯函数）。
- [ ] 在具备 `cargo` 的本机环境运行完整 `nsh test --offline --target macos` 及真实运行态截图/手势验证。
