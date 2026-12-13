import 'package:flutter/material.dart';
import 'package:venire_design_system/venire_design_system.dart';

import 'bubble_controller.dart';

/// 气泡列表排布方向，用于决定右键菜单中方向性关闭项的文案与图标。
enum BubbleMenuAxis {
  /// 竖排列表（侧栏气泡列表、桌面悬浮窗竖排气泡条）：显示「关闭上方 / 关闭下方」。
  vertical,

  /// 横排列表（顶栏/移动端横排气泡条）：显示「关闭左侧 / 关闭右侧」。
  horizontal,
}

/// 使用 Venire 统一的锚定式弹簧弹出菜单（[showVenireAnchoredMenu] / Prism 同心超椭圆卡片）
/// 展示工作区气泡右键菜单，支持常见标签页管理操作：
/// - 切换到此气泡、切换悬浮窗/全屏
/// - 关闭、关闭其他、关闭上方/下方（或左侧/右侧）、关闭休眠气泡、关闭全部
Future<void> showWorkspaceBubbleContextMenu({
  required BuildContext context,
  required Offset globalPosition,
  required WorkspaceBubbleController controller,
  required WorkspaceBubbleItem workspace,
  required ValueChanged<String> onSelectWorkspace,
  required ValueChanged<String> onDismissWorkspace,
  BubbleMenuAxis axis = BubbleMenuAxis.vertical,
}) async {
  final items = controller.workspaces;
  final idx = items.indexWhere((w) => w.workspaceId == workspace.workspaceId);
  if (idx < 0) return;

  final beforeIds = [for (var i = 0; i < idx; i++) items[i].workspaceId];
  final afterIds = [
    for (var i = idx + 1; i < items.length; i++) items[i].workspaceId,
  ];
  final otherIds = [
    for (final w in items)
      if (w.workspaceId != workspace.workspaceId) w.workspaceId,
  ];
  final dormantIds = [
    for (final w in items)
      if (w.dormant) w.workspaceId,
  ];

  final isActive =
      controller.isWorkspaceFocused &&
      controller.selectedWorkspaceId == workspace.workspaceId;
  final isFloating = controller.windowMode == WorkspaceWindowMode.floating;
  final isEn = Localizations.maybeLocaleOf(context)?.languageCode == 'en';

  final beforeLabel = axis == BubbleMenuAxis.vertical
      ? (isEn ? 'Close Above' : '关闭上方')
      : (isEn ? 'Close to the Left' : '关闭左侧');
  final afterLabel = axis == BubbleMenuAxis.vertical
      ? (isEn ? 'Close Below' : '关闭下方')
      : (isEn ? 'Close to the Right' : '关闭右侧');
  final beforeIcon = axis == BubbleMenuAxis.vertical
      ? Icons.vertical_align_top_rounded
      : Icons.west_rounded;
  final afterIcon = axis == BubbleMenuAxis.vertical
      ? Icons.vertical_align_bottom_rounded
      : Icons.east_rounded;

  final navBox = Navigator.of(context).context.findRenderObject() as RenderBox?;
  final anchorRect = navBox == null
      ? (globalPosition & const Size(1, 1))
      : Rect.fromPoints(
          navBox.globalToLocal(globalPosition),
          navBox.globalToLocal(globalPosition + const Offset(1, 1)),
        );

  final menuItems = <VenireMoreMenuItem>[
    if (!isActive)
      VenireMoreMenuItem(
        key: const ValueKey('bubble_ctx_focus'),
        label: isEn ? 'Open Workspace' : '切换到此气泡',
        icon: Icons.open_in_new_rounded,
        onPressed: () => onSelectWorkspace(workspace.workspaceId),
      ),
    VenireMoreMenuItem(
      key: const ValueKey('bubble_ctx_toggle_floating'),
      label: isActive
          ? (isFloating
                ? (isEn ? 'Switch to Fullscreen' : '切换全屏')
                : (isEn ? 'Switch to Floating' : '切换悬浮窗'))
          : (isEn ? 'Open in Floating Window' : '以悬浮窗打开'),
      icon: isActive && isFloating
          ? Icons.open_in_full_rounded
          : Icons.picture_in_picture_alt_rounded,
      onPressed: () {
        if (isActive) {
          controller.toggleFloatingMode();
        } else {
          onSelectWorkspace(workspace.workspaceId);
          controller.setWindowMode(WorkspaceWindowMode.floating);
        }
      },
    ),
    VenireMoreMenuItem(
      key: const ValueKey('bubble_ctx_close'),
      label: isEn ? 'Close' : '关闭',
      icon: Icons.close_rounded,
      dividerBefore: true,
      onPressed: () => onDismissWorkspace(workspace.workspaceId),
    ),
    VenireMoreMenuItem(
      key: const ValueKey('bubble_ctx_close_others'),
      label: isEn ? 'Close Others' : '关闭其他',
      icon: Icons.tab_unselected_rounded,
      detail: otherIds.isNotEmpty ? '${otherIds.length}' : null,
      onPressed: otherIds.isEmpty
          ? null
          : () {
              for (final id in otherIds) {
                onDismissWorkspace(id);
              }
            },
    ),
    VenireMoreMenuItem(
      key: const ValueKey('bubble_ctx_close_before'),
      label: beforeLabel,
      icon: beforeIcon,
      detail: beforeIds.isNotEmpty ? '${beforeIds.length}' : null,
      onPressed: beforeIds.isEmpty
          ? null
          : () {
              for (final id in beforeIds) {
                onDismissWorkspace(id);
              }
            },
    ),
    VenireMoreMenuItem(
      key: const ValueKey('bubble_ctx_close_after'),
      label: afterLabel,
      icon: afterIcon,
      detail: afterIds.isNotEmpty ? '${afterIds.length}' : null,
      onPressed: afterIds.isEmpty
          ? null
          : () {
              for (final id in afterIds) {
                onDismissWorkspace(id);
              }
            },
    ),
    if (dormantIds.isNotEmpty)
      VenireMoreMenuItem(
        key: const ValueKey('bubble_ctx_close_dormant'),
        label: isEn ? 'Close Sleeping' : '关闭休眠气泡',
        icon: Icons.bedtime_off_rounded,
        detail: '${dormantIds.length}',
        onPressed: () {
          for (final id in dormantIds) {
            onDismissWorkspace(id);
          }
        },
      ),
    VenireMoreMenuItem(
      key: const ValueKey('bubble_ctx_close_all'),
      label: isEn ? 'Close All' : '关闭全部',
      icon: Icons.clear_all_rounded,
      detail: '${items.length}',
      dividerBefore: true,
      danger: true,
      onPressed: () {
        final allIds = [for (final w in controller.workspaces) w.workspaceId];
        for (final id in allIds) {
          onDismissWorkspace(id);
        }
      },
    ),
  ];

  await showVenireAnchoredMenu(
    context: context,
    anchorOf: () => anchorRect,
    placement: PopupPlacement.overAnchorEnd,
    minWidth: 196,
    maxWidth: 268,
    items: menuItems,
  );
}
