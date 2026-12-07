import 'package:flutter/foundation.dart';

import 'bubble_controller.dart';
import 'rust_bubble_ffi.dart';

/// 1:1 对齐 Ptilo CMP `MobileBubblePlacement`（手机气泡摆位三选一）。
enum MobileBubblePlacement {
  inTopBar('IN_TOP_BAR'),
  inBottomDock('IN_BOTTOM_DOCK'),
  floatingAboveDock('FLOATING_ABOVE_DOCK');

  const MobileBubblePlacement(this.settingValue);

  final String settingValue;

  static MobileBubblePlacement fromSetting(String? raw) {
    final normalized = (raw ?? '').trim().toUpperCase();
    return switch (normalized) {
      'IN_TOP_BAR' || 'TOP_BAR' || 'TOPBAR' => MobileBubblePlacement.inTopBar,
      'IN_BOTTOM_DOCK' || 'BOTTOM_DOCK' || 'DOCK' =>
        MobileBubblePlacement.inBottomDock,
      'FLOATING_ABOVE_DOCK' || 'FLOATING' =>
        MobileBubblePlacement.floatingAboveDock,
      _ => MobileBubblePlacement.floatingAboveDock,
    };
  }
}

/// 1:1 对齐 CMP `PtiloWorkspacePlacement.kt` 的单一摆位裁决结果：
/// 手机端气泡只在一个宿主位置渲染（顶栏 / Dock / Dock 上方悬浮），绝不重复。
@immutable
final class MobileBubblePlacementDecision {
  const MobileBubblePlacementDecision({
    required this.showInTopBar,
    required this.showInBottomDock,
    required this.showFloatingCapsule,
    required this.hideBottomDock,
    required this.showQuickReviewBottomBarBubble,
    this.topBarHandlesExpandedBubble = false,
  });

  final bool showInTopBar;
  final bool showInBottomDock;
  final bool showFloatingCapsule;
  final bool hideBottomDock;
  final bool showQuickReviewBottomBarBubble;
  final bool topBarHandlesExpandedBubble;

  /// 手机端同一时刻最多只能在一个位置出现（去重不变量）。
  int get activeHostCount =>
      (showInTopBar ? 1 : 0) +
      (showInBottomDock ? 1 : 0) +
      (showFloatingCapsule ? 1 : 0);
}

/// 纯函数裁决手机/平板/桌面气泡摆位与 Dock 隐藏规则（优先委托 Rust 核心计算）。
MobileBubblePlacementDecision resolveMobileBubblePlacement({
  required bool isPhone,
  required bool hasWorkspaces,
  required MobileBubblePlacement placement,
  required BubbleBarVisualState barState,
  bool topBarCollapsed = false,
  bool workspaceBubblesInBottomDock = false,
  bool isWorkspaceFocused = false,
}) {
  final rustResult = RustBubbleEngineHandle.resolvePlacement({
    'isPhone': isPhone,
    'hasWorkspaces': hasWorkspaces,
    'placement': placement.name,
    'barState': barState.name,
    'topBarCollapsed': topBarCollapsed,
    'workspaceBubblesInBottomDock': workspaceBubblesInBottomDock,
    'isWorkspaceFocused': isWorkspaceFocused,
  });
  if (rustResult != null && rustResult.containsKey('showInTopBar')) {
    return MobileBubblePlacementDecision(
      showInTopBar: (rustResult['showInTopBar'] as bool?) ?? false,
      showInBottomDock: (rustResult['showInBottomDock'] as bool?) ?? false,
      showFloatingCapsule:
          (rustResult['showFloatingCapsule'] as bool?) ?? false,
      hideBottomDock: (rustResult['hideBottomDock'] as bool?) ?? false,
      showQuickReviewBottomBarBubble:
          (rustResult['showQuickReviewBottomBarBubble'] as bool?) ?? false,
      topBarHandlesExpandedBubble:
          (rustResult['topBarHandlesExpandedBubble'] as bool?) ?? false,
    );
  }

  if (!hasWorkspaces) {
    return const MobileBubblePlacementDecision(
      showInTopBar: false,
      showInBottomDock: false,
      showFloatingCapsule: false,
      hideBottomDock: false,
      showQuickReviewBottomBarBubble: false,
      topBarHandlesExpandedBubble: false,
    );
  }

  final hideBottomDock =
      barState == BubbleBarVisualState.expanded &&
      (!isPhone ||
          placement != MobileBubblePlacement.inTopBar ||
          topBarCollapsed);

  if (!isPhone) {
    return MobileBubblePlacementDecision(
      showInTopBar: false,
      showInBottomDock: workspaceBubblesInBottomDock,
      showFloatingCapsule: !workspaceBubblesInBottomDock,
      hideBottomDock: hideBottomDock,
      showQuickReviewBottomBarBubble: workspaceBubblesInBottomDock,
      topBarHandlesExpandedBubble: false,
    );
  }

  final effectiveInTopBar =
      placement == MobileBubblePlacement.inTopBar && !topBarCollapsed;
  final effectiveInBottomDock =
      placement == MobileBubblePlacement.inBottomDock;
  final effectiveFloating =
      placement == MobileBubblePlacement.floatingAboveDock ||
      (placement == MobileBubblePlacement.inTopBar && topBarCollapsed);
  final topBarHandles =
      effectiveInTopBar && !effectiveFloating && !isWorkspaceFocused;

  return MobileBubblePlacementDecision(
    showInTopBar: effectiveInTopBar,
    showInBottomDock: effectiveInBottomDock,
    showFloatingCapsule: effectiveFloating,
    hideBottomDock: hideBottomDock,
    showQuickReviewBottomBarBubble:
        placement != MobileBubblePlacement.inTopBar,
    topBarHandlesExpandedBubble: topBarHandles,
  );
}
