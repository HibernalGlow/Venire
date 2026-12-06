import 'package:flutter/material.dart';
import 'package:venire_design_system/venire_design_system.dart';

import 'bubble_controller.dart';
import 'workspace_floating_stage.dart';

/// 1:1 对齐 Ptilo `PtiloWorkspaceContextBottomBar.kt`：
/// 跨上下文 MD3E 悬浮胶囊底栏，供「快速回顾」「在线搜索」「本地热度榜」等工作区直接复用：
/// - 处于悬浮台（`WorkspaceWindowMode.floating` 且由 `WorkspaceFloatingStage` 托管窗口操作）时，
///   自动隐藏重复的收起/全屏/关闭按钮，仅保留上下文高频操作；
/// - 处于全屏工作区且开启 Rhythm 联动底栏时，以低对比胶囊承载连接式分段按钮组。
class WorkspaceContextBottomBar extends StatelessWidget {
  const WorkspaceContextBottomBar({
    super.key,
    this.onMinimize,
    this.onPopOutToBubble,
    this.onClose,
    this.onToggleFloating,
    this.windowMode,
    this.trailingBubbleSlot,
    this.hasContextActions = false,
    this.actionSize = 38.0,
    this.useRhythmConnectedBar = true,
    this.barTestTag = 'workspace_context_bottom_bar',
    this.minimizeTestTag = 'workspace_bottom_minimize',
    this.closeTestTag = 'workspace_bottom_close',
    this.contextActions = const [],
  });

  final VoidCallback? onMinimize;
  final VoidCallback? onPopOutToBubble;
  final VoidCallback? onClose;
  final VoidCallback? onToggleFloating;
  final WorkspaceWindowMode? windowMode;
  final Widget? trailingBubbleSlot;
  final bool hasContextActions;
  final double actionSize;
  final bool useRhythmConnectedBar;
  final String barTestTag;
  final String minimizeTestTag;
  final String closeTestTag;
  final List<Widget> contextActions;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final stageScope = WorkspaceStageScope.maybeOf(context);
    final effectiveMode =
        windowMode ?? stageScope?.windowMode ?? WorkspaceWindowMode.fullscreen;
    final effectiveToggleFloating =
        onToggleFloating ?? stageScope?.onToggleFloating;

    final inBubble = onMinimize != null || onClose != null;
    final stageHostsWindowActions =
        inBubble &&
        effectiveMode == WorkspaceWindowMode.floating &&
        (stageScope?.hostsWindowActions ?? false);

    if (stageHostsWindowActions && !hasContextActions) {
      return const SizedBox.shrink();
    }

    if (stageHostsWindowActions) {
      return Padding(
        padding: const EdgeInsets.symmetric(horizontal: 12),
        child: Material(
          key: ValueKey(barTestTag),
          color: scheme.surfaceContainerHigh,
          elevation: 0, shadowColor: Colors.transparent,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(VenireShapes.full),
            side: BorderSide(color: scheme.outlineVariant),
          ),
          child: SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: _withSpacing(contextActions, 6),
            ),
          ),
        ),
      );
    }

    final rhythmMode =
        inBubble &&
        effectiveMode != WorkspaceWindowMode.floating &&
        useRhythmConnectedBar;

    final children = <Widget>[];
    if (onMinimize != null) {
      children.add(
        IconButton.filledTonal(
          key: ValueKey(minimizeTestTag),
          tooltip: '收起为气泡',
          constraints: BoxConstraints.tightFor(
            width: actionSize,
            height: actionSize,
          ),
          padding: EdgeInsets.zero,
          iconSize: 18,
          style: rhythmMode
              ? IconButton.styleFrom(
                  backgroundColor: scheme.secondaryContainer,
                  foregroundColor: scheme.onSecondaryContainer,
                )
              : null,
          onPressed: onMinimize,
          icon: const Icon(Icons.keyboard_arrow_down_rounded),
        ),
      );
    } else if (onPopOutToBubble != null) {
      children.add(
        IconButton.filledTonal(
          key: const ValueKey('special_panel_pop_out_bubble'),
          tooltip: '转为悬浮气泡',
          constraints: BoxConstraints.tightFor(
            width: actionSize,
            height: actionSize,
          ),
          padding: EdgeInsets.zero,
          iconSize: 18,
          onPressed: onPopOutToBubble,
          icon: const Icon(Icons.open_in_new_rounded),
        ),
      );
    }

    if (inBubble && effectiveToggleFloating != null) {
      final isFloating = effectiveMode == WorkspaceWindowMode.floating;
      children.add(
        IconButton.filledTonal(
          key: const ValueKey('workspace_toggle_floating_mode'),
          tooltip: isFloating ? '切换为独占全屏' : '切换为悬浮台',
          constraints: BoxConstraints.tightFor(
            width: actionSize,
            height: actionSize,
          ),
          padding: EdgeInsets.zero,
          iconSize: 18,
          style: isFloating
              ? IconButton.styleFrom(
                  backgroundColor: scheme.secondaryContainer,
                  foregroundColor: scheme.onSecondaryContainer,
                )
              : rhythmMode
                  ? IconButton.styleFrom(
                      backgroundColor: scheme.surfaceContainerHighest,
                      foregroundColor: scheme.onSurface,
                    )
                  : null,
          onPressed: effectiveToggleFloating,
          icon: Icon(
            isFloating
                ? Icons.open_in_full_rounded
                : Icons.picture_in_picture_alt_rounded,
          ),
        ),
      );
    }

    children.addAll(contextActions);

    if (onClose != null) {
      children.add(
        IconButton.filledTonal(
          key: ValueKey(closeTestTag),
          tooltip: '关闭',
          constraints: BoxConstraints.tightFor(
            width: actionSize,
            height: actionSize,
          ),
          padding: EdgeInsets.zero,
          iconSize: 18,
          style: IconButton.styleFrom(
            backgroundColor: scheme.errorContainer,
            foregroundColor: scheme.onErrorContainer,
          ),
          onPressed: onClose,
          icon: const Icon(Icons.close_rounded),
        ),
      );
    }

    if (effectiveMode != WorkspaceWindowMode.floating &&
        trailingBubbleSlot != null) {
      children.add(trailingBubbleSlot!);
    }

    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 12),
      child: Material(
        key: ValueKey(barTestTag),
        color: rhythmMode
            ? scheme.surfaceContainerLow.withValues(alpha: 0.92)
            : scheme.surfaceContainerHigh,
        elevation: 0, shadowColor: Colors.transparent,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(VenireShapes.full),
          side: BorderSide(
            color: rhythmMode
                ? scheme.outlineVariant.withValues(alpha: 0.55)
                : scheme.outlineVariant,
          ),
        ),
        child: SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          padding: EdgeInsets.symmetric(
            horizontal: rhythmMode ? 8 : 10,
            vertical: 6,
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: _withSpacing(children, rhythmMode ? 4 : 6),
          ),
        ),
      ),
    );
  }

  List<Widget> _withSpacing(List<Widget> items, double gap) {
    if (items.length <= 1) return items;
    final out = <Widget>[];
    for (var i = 0; i < items.length; i++) {
      if (i > 0) out.add(SizedBox(width: gap));
      out.add(items[i]);
    }
    return out;
  }
}
