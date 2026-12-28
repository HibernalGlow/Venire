---
id: NSH-11
title: '[Group B / Design System] 修复 VenireInteractiveSurface 双层边框叠画 Bug 并对齐热区/间距'
status: Done
assignee:
  - '@group-b'
created_date: '2026-12-27T14:06:00Z'
labels:
  - group-b
  - flutter-bug
  - parity
milestone: m-0
dependencies:
  - NSH-2
references:
  - flutter/packages/venire_design_system/lib/src/ui/venire_surface.dart
  - nsh/migration/handoffs/20261227-2152_group-b-to-coordinator_venire-surface-double-border-root-cause.md
priority: high
ordinal: 11000
workflow_history:
  - at: '2026-12-27T14:06:00Z'
    status: To Do
  - at: '2026-12-27T14:15:00Z'
    status: In Progress
  - at: '2026-12-27T14:52:00Z'
    status: Done
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
来源：handoff `20261227-2152_group-b-to-coordinator_venire-surface-double-border-root-cause.md`。

根因已定位：在 `flutter/packages/venire_design_system/lib/src/ui/venire_surface.dart`（`VenireInteractiveSurface.build`，第 196–216 行），同一份带 `side` 的 `RoundedSuperellipseBorder` 同时传给了 `AnimatedContainer(ShapeDecoration)` 与外层 `Material(shape: ...)`，导致 `alpha=0.35` 的边框被叠画两次，等效透明度变为 `0.5775`（Dark 实测 `rgb(154,157,160)`，NSH 单层 `0.35` 为 `rgb(107,110,114)`）。

同时一并核对 handoff 记录的 2 处源码小差异：
- `VenireBubbleInlineEntry.tsx` 关闭按钮热区 `48x48` vs Flutter `24x24`
- `VenireSidebarWorkspaceBubbles.tsx` 展开态标题底部间距 `pb-[7px]` vs Flutter `bottom: 6`

合入时保持 NSH 侧单层 `0.35` 边框，不要反向复制双层 Bug。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 将 `VenireInteractiveSurface` 内 `Material` 的 `shape` 改为不带 `side`，保留 `ShapeDecoration` 单层绘制（commit `de9ee5c9`）
- [x] #2 核对并对齐 `VenireBubbleInlineEntry` 关闭按钮热区与 `VenireSidebarWorkspaceBubbles` 标题底部间距
- [x] #3 重采 `sidebar_bubbles_real_{dark,light}.png`（`720×600` @ 2× Retina）并复核 4-Panel：双层边框色差完全归零（Dark 边框 `[107,110,114]` vs `[107,110,114]`，Light 边框 `[159,161,166]` vs `[159,161,166]`）；`isolated_dark` `94.45%` / `MAE=4.32`，`isolated_light` `95.55%` / `MAE=4.30`；实机左侧栏 `97.1%` / Floating Island `97.5%` / Sage Bottom `96.3%`
<!-- AC:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
- 已通过 Zeron MCP 宿主（`glow-air`）重跑：
  - `flutter test --update-goldens` 重采 `sidebar_bubbles_real_{dark,light}.png`：**`2/2 passed`（6.1s）**，临时测试脚本已删除
  - `BubblesShowcase.test.tsx`：**`1/1 passed`（2.9s）**
  - `BubblesRealParity.test.tsx`：**`1/1 passed`（989ms）**
- 4-Panel 对比图已刷新：`nsh/migration/screenshots/group_b_bubbles_real/compare/sidebar_bubbles_real_vs_isolated_{dark,light}.png`
- 单层边框 RGB 精确归零（0 差值）；`isolated_dark` 余下 `5.55%` 差异全部为 Skia vs CoreText `PingFang SC` 字形抗锯齿/基线微差与外框超椭圆圆角抗锯齿。
<!-- SECTION:FINAL_SUMMARY:END -->

## V28-CORE-NSH11-SURF-R19 复核与回归护栏（2026-12-28）

- **复核结论**：`NSH-11` 已处于 `Done` 状态，全部核心修复已落地：
  - `flutter/packages/venire_design_system/lib/src/ui/venire_surface.dart`（只读核对）：`VenireInteractiveSurface` 已拆分 `clipShape`（无 `side`，传给 `Material` 与 `InkWell.customBorder`）与 `shape`（带 `widget.side`，仅传给 `AnimatedContainer(ShapeDecoration)`），双层边框已消除。
  - `nsh/packages/venire-ui/src/components/bubbles/VenireBubbleInlineEntry.tsx`：关闭按钮热区已为 `w-[24px] h-[24px]`（对齐 Flutter），单层 `borderWidth: 1`、`hexWithAlpha(s.primary, 0.35 * t)`，已接入 `useVenireExpressiveTheme()`。
  - `nsh/packages/venire-ui/src/components/bubbles/VenireSidebarWorkspaceBubbles.tsx`：展开态标题底部间距已为 `pb-[6px]`（对齐 Flutter `bottom: 6`），已接入 `useVenireExpressiveTheme()`。
- **本轮加固**：在 `nsh/workbench/BubblesShowcase.test.tsx` 补充单层 `0.35` 边框透明度回归断言 `expect(hexWithAlpha(semantic.primary, 0.35)).toBe("rgba(49, 134, 255, 0.3500)")`。
- **附带只读发现（供 Coordinator 另开任务评估，未改 `flutter/`）**：同文件上方的 `VenireSurfaceCard`（约 L104-L135）仍将同一带 `side` 的 `shape` 同时传给 `ShapeDecoration`、`InkWell.customBorder` 与外层 `Material`，建议另行评估是否拆分为 `clipShape`。
- **校验**：`nsh/workbench` 下 `nsh check --offline` 过滤 `bubbles/|BubblesShowcase|BubblesRealParity` 为 **零 TS 错误**（raw exit `1` 来自沙盒屏蔽 `nsh-m3/icons/rounded`）。
- **详单**：`nsh/migration/handoffs/20261228-2352_group-b-to-coordinator_v28-core-nsh11-surf-r19.md`。

## V28-BIG-NSH11-SURFACE-FULL-R29 状态层与热区统一（2026-12-28）

- **全量只读核查**：
  - `flutter/packages/venire_design_system/lib/src/ui/venire_surface.dart`：`VenireInteractiveSurface` 已拆分 `clipShape`（无 `side`）；上方 `VenireSurfaceCard`（约 L104–L135）仍存在带 `side` 的 `shape` 三处复用，已记录供另开任务评估（**未修改 `flutter/`**）。
  - NSH 侧 4 处 `.gen.tsx` 映射（`ptilo_following_filter_sheet.gen.tsx:111`、`ptilo_me_widgets.gen.tsx:184`、`ptilo_me_profile_dialogs.gen.tsx:130`、`telegram_image.gen.tsx:38`）均仅作 `View role="button"` 透传，无双层边框风险。
- **契约与组件升级**：
  - `nsh/packages/venire-ui/src/components/bubbles/types.ts`（597 行）：新增 `VENIRE_SURFACE_SELECTED_BORDER_ALPHA = 0.35`、`VenireSurfaceInteractionState` 与 `resolveVenireInteractiveSurfaceState(...)`，统一单层 `0.35` 选中边框、`rest(0)`/`hover(0.08)`/`focus(0.12, outline 0.55)`/`press(0.12, pressedRadius=12)`/`disabled(opacity 0.38, interactive=false)` 以及 `44px`/`24px` 热区下限。
  - `nsh/packages/venire-ui/src/components/bubbles/VenireBubbleInlineEntry.tsx`（218 行）：接入 `interactionState` / `disabled` / `hovered` / `focused` / `pressed` 可选 props 与 `resolveVenireInteractiveSurfaceState`，守卫 `onSelect`/`onDismiss` 禁用态点击。
- **测试扩充**：`nsh/workbench/BubblesShowcase.test.tsx`（408 行）新增 `NSH-11 R29 VenireInteractiveSurface multi-state layer, single-border & hit-target parity`。
- **校验**：`tsc --noEmit -p nsh/workbench/tsconfig.json` 过滤 `bubbles/|BubblesShowcase` → **`NO_BUBBLES_TSC_ERRORS`**（exit `0`）；`nsh test --offline --target macos BubblesShowcase.test.tsx` 受宿主环境 `error File exists (os error 17)` 阻塞（`EXIT_CODE=1`）。
- **详单**：[`20261228-0048_group-b-to-coordinator_nsh11-surface-full-r29.md`](../../nsh/migration/handoffs/20261228-0048_group-b-to-coordinator_nsh11-surface-full-r29.md)。
