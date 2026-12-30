/**
 * 1:1 NSH parity barrel for `flutter/packages/venire_workspace_bubbles/lib/src/`:
 * - `bottom_bar_workspace_chip.dart` -> `BottomBarWorkspaceChip`
 * - `mobile_corner_tool_dock.dart` -> `CollapsedTopBarToolItem`, `CollapsedTopBarToolsConfig`,
 *   `FloatingToolsBubble`, `FusedCornerCapsule`, `ExpandedTopBarToolsStrip`
 * - `sidebar_workspace_bubbles.dart` -> `SidebarWorkspaceBubbles`
 * - `top_bar_workspace_bubble.dart` -> `TopBarInPlaceWorkspaceBubble`
 * - `workspace_bubble_avatar.dart` -> `BubbleAvatarImageBuilder`, `WorkspaceBubbleAvatar`,
 *   `WorkspaceBubbleTile`
 * - `workspace_bubble_bar_overlay.dart` -> `FloatingWorkspaceBubbleButton`,
 *   `WorkspaceBubbleBarOverlay`
 * - `workspace_context_bottom_bar.dart` -> `WorkspaceContextBottomBar`
 */

export * from "./bubble_widgets_shared";
export * from "./bubble_widgets_avatar";
export * from "./bubble_widgets_bars";
export * from "./bubble_widgets_context_bar";
export * from "./bubble_widgets_topbar";
export * from "./bubble_widgets_overlay";
