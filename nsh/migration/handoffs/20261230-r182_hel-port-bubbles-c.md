# V29-R182-HEL-PORT-BUBBLES-C 回执

已完成 `flutter/packages/venire_workspace_bubbles/lib/src/` 指定 7 个 Dart 文件的 NSH 1:1 同名复刻，统一从 `nsh/workbench/src/flutter_parity/venire_workspace_bubbles/bubble_widgets.tsx` 导出，并按职责拆分为无循环依赖的子文件（单文件均 <= 550 行）。

## 输出文件
- `nsh/workbench/src/flutter_parity/venire_workspace_bubbles/bubble_widgets.tsx`（统一导出 barrel）
- `nsh/workbench/src/flutter_parity/venire_workspace_bubbles/bubble_widgets_shared.tsx`（模型、控制器、摆位裁决与底栏规则）
- `nsh/workbench/src/flutter_parity/venire_workspace_bubbles/bubble_widgets_avatar.tsx`（头像、气泡瓦片与角标工具坞）
- `nsh/workbench/src/flutter_parity/venire_workspace_bubbles/bubble_widgets_bars.tsx`（底栏胶囊与侧栏气泡）
- `nsh/workbench/src/flutter_parity/venire_workspace_bubbles/bubble_widgets_context_bar.tsx`（上下文胶囊底栏）
- `nsh/workbench/src/flutter_parity/venire_workspace_bubbles/bubble_widgets_topbar.tsx`（顶栏原地展开与溢出卡片）
- `nsh/workbench/src/flutter_parity/venire_workspace_bubbles/bubble_widgets_overlay.tsx`（悬浮按钮与三态气泡浮层）

## 已复刻 Flutter 同名符号
- `workspace_bubble_avatar.dart`: `BubbleAvatarImageBuilder`, `WorkspaceBubbleTile`, `WorkspaceBubbleAvatar`
- `bottom_bar_workspace_chip.dart`: `BottomBarWorkspaceChip`
- `mobile_corner_tool_dock.dart`: `CollapsedTopBarToolItem`, `CollapsedTopBarToolsConfig`, `FloatingToolsBubble`, `FusedCornerCapsule`, `ExpandedTopBarToolsStrip`
- `sidebar_workspace_bubbles.dart`: `SidebarWorkspaceBubbles`
- `top_bar_workspace_bubble.dart`: `TopBarInPlaceWorkspaceBubble`
- `workspace_bubble_bar_overlay.dart`: `FloatingWorkspaceBubbleButton`, `WorkspaceBubbleBarOverlay`
- `workspace_context_bottom_bar.dart`: `WorkspaceContextBottomBar`
- 支撑依赖同名导出: `WorkspaceBubbleKind`, `BubbleBarVisualState`, `WorkspaceWindowMode`, `SpecialPanelKind`, `WorkspaceBubbleItem`, `workspaceInstanceOrdinal`, `MobileBubblePlacement`, `MobileBubblePlacementDecision`, `resolveMobileBubblePlacement`, `WorkspaceBubbleController`, `WorkspaceBottomBarPlacement`, `WorkspaceBottomBarAction`, `WorkspaceBottomBarRule`, `WorkspaceBottomBarConfig`, `WorkspaceBottomBarCustomizationController`

## 约束自检
- 仅使用 `view_file` / `write_to_file`，未调用禁用命令或修改共享热点文件（`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`done_queue.jsonl`）。
- 全部 `role="button"` 均附带中文 `accessibilityLabel`；未使用 `numberOfLines` / `accessibilityRole` / `errorContainer` / `outline` 及箭头函数 `style`/`accessibilityLabel`/`accessibilityState`。
