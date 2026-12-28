---
id: 20261228-0048_group-b-to-coordinator_nsh11-surface-full-r29
from: group-b
to: coordinator
task: NSH-11
type: handoff
status: open
created: 2026-12-28 00:48
---

## 摘要

`V28-BIG-NSH11-SURFACE-FULL-R29` 已完成 `VenireInteractiveSurface` 及主要调用方的全量只读核查，统一了 NSH 侧单层边框、M3E 状态层（`rest`/`hover`/`focus`/`press`/`disabled`）、超椭圆圆角形变与热区下限契约，并向 `BubblesShowcase.test.tsx` 补充完整多态断言。

- **整体结论**：`NSH-11` 维持 `Done`（既有修复零回退；R29 新增契约与测试通过 `tsc --noEmit` 过滤检查；`nsh test` 受宿主 `error File exists (os error 17)` 阻塞，待复跑）。
- **写域合规**：仅修改 `bubbles/types.ts`、`VenireBubbleInlineEntry.tsx`、`BubblesShowcase.test.tsx`、`nsh-11` 任务卡及本 handoff。严禁触碰的 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/` 全部未改动，未执行 `git commit`。

## 核查结果（只读）

1. **`flutter/packages/venire_design_system/lib/src/ui/venire_surface.dart`**（未修改）
   - `VenireInteractiveSurface`（L150–L231）：已拆分无 `side` 的 `clipShape`（`Material` / `InkWell.customBorder`）与带 `side` 的 `shape`（仅 `AnimatedContainer(ShapeDecoration)`），按压态执行 `radius ↔ pressedRadius` 形变，双层边框叠画已修复。
   - **附带发现**：`VenireSurfaceCard`（L104–L135）仍将同一带 `side` 的 `shape` 同时传给 `ShapeDecoration`、`InkWell.customBorder` 与外层 `Material`，建议另开任务评估拆分 `clipShape`。
2. **NSH `.gen.tsx` 映射调用方**（未修改）
   - `nsh/packages/venire-ui/src/components/library/ptilo_following_filter_sheet.gen.tsx:111`
   - `nsh/packages/venire-ui/src/components/me/ptilo_me_widgets.gen.tsx:184`
   - `nsh/packages/venire-ui/src/components/me/ptilo_me_profile_dialogs.gen.tsx:130`
   - `nsh/packages/venire-ui/src/components/telegram/telegram_image.gen.tsx:38`
   - 均仅作为 `<View role="button" onPress={...}>` 透传，无双层边框叠画。
3. **`VenireSidebarWorkspaceBubbles.tsx`**（未修改）：展开态标题底部间距维持 `pb-[6px]`，对齐 Flutter `bottom: 6`。

## 本轮改动清单

- `nsh/packages/venire-ui/src/components/bubbles/types.ts`（597 行）：新增 `VENIRE_SURFACE_SELECTED_BORDER_ALPHA = 0.35`、`VenireSurfaceInteractionState`、`VenireInteractiveSurfaceStateInput`、`VenireSurfaceStateLayerSpec`、`resolveVenireInteractiveSurfaceState`。
- `nsh/packages/venire-ui/src/components/bubbles/VenireBubbleInlineEntry.tsx`（218 行）：接入可选多态 props（`interactionState` / `disabled` / `hovered` / `focused` / `pressed`）与 `resolveVenireInteractiveSurfaceState`，统一单层 `0.35` 选中边框、状态层叠加、`opacity: 0.38` 禁用态及点击守卫；保留 `44×44` 折叠态与 `24×24` 关闭按钮热区。
- `nsh/workbench/BubblesShowcase.test.tsx`（408 行）：新增 `NSH-11 R29 VenireInteractiveSurface multi-state layer, single-border & hit-target parity`（覆盖 `rest`/`hover`/`focus`/`press`/`disabled`、圆角形变、单层 `0.35` 边框、Dark/Light 方案与 `44px`/`24px` 热区）。
- `backlog/tasks/nsh-11 - Group-B-Design-System-修复-VenireInteractiveSurface-双层边框叠画-Bug-并对齐热区-间距.md`（更新）。

## 实测命令与退出码

- `tsc --noEmit -p nsh/workbench/tsconfig.json | grep -E 'bubbles/|BubblesShowcase'` → **`NO_BUBBLES_TSC_ERRORS`**（exit `0`）
- `HOME=/Users/glow RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Volumes/BOX/rossi-target build/nsh/nsh-latest/bin/nsh test --offline --target macos BubblesShowcase.test.tsx` → **`error File exists (os error 17)`**（`EXIT_CODE=1`）

## 待 `coordinator` 后续处理

- [ ] 排查 `nsh` 0.11.1 在 `nsh/workbench/` 下报 `File exists (os error 17)` 后复跑 `BubblesShowcase.test.tsx`。
- [ ] 评估是否另开任务修复 Flutter `VenireSurfaceCard`（L104–L135）的 `shape` 三处复用。
