import 'package:flutter/material.dart';
import 'package:venire_design_system/venire_design_system.dart';

import 'bubble_controller.dart';
import 'workspace_floating_stage.dart';

/// 1:1 对齐 Ptilo `PtiloWorkspaceContextBottomBar.kt`（M3E 表现力升级版）：
/// 跨上下文 MD3E 悬浮超椭圆胶囊底栏，供「快速回顾」「在线搜索」「本地热度榜」等工作区直接复用：
/// - 处于悬浮台（`WorkspaceWindowMode.floating` 且由 `WorkspaceFloatingStage` 托管窗口操作）时，
///   自动隐藏重复的收起/全屏/关闭按钮，仅保留上下文高频操作；
/// - 窗口级操作（收起、悬浮/全屏切换、关闭）通过 `ConnectedButtonGroup` 连续按钮组呈现，
///   自动获得内外圆角形变与弹簧按压反馈。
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
          elevation: 0,
          shadowColor: Colors.transparent,
          shape: RoundedSuperellipseBorder(
            borderRadius: BorderRadius.circular(VenireShapes.full),
            side: BorderSide(
              color: scheme.outlineVariant.withValues(alpha: 0.6),
            ),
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
    final isFloating = effectiveMode == WorkspaceWindowMode.floating;

    // 构建窗口控制连续按钮项
    final leadingWindowItems = <ConnectedButtonItem>[
      if (onMinimize != null)
        ConnectedButtonItem(
          key: ValueKey(minimizeTestTag),
          tooltip: '收起为气泡',
          selected: rhythmMode,
          icon: const Icon(Icons.keyboard_arrow_down_rounded),
          onPressed: onMinimize,
        )
      else if (onPopOutToBubble != null)
        ConnectedButtonItem(
          key: const ValueKey('special_panel_pop_out_bubble'),
          tooltip: '转为悬浮气泡',
          icon: const Icon(Icons.open_in_new_rounded),
          onPressed: onPopOutToBubble,
        ),
      if (inBubble && effectiveToggleFloating != null)
        ConnectedButtonItem(
          key: const ValueKey('workspace_toggle_floating_mode'),
          tooltip: isFloating ? '切换为独占全屏' : '切换为悬浮台',
          selected: isFloating,
          icon: Icon(
            isFloating
                ? Icons.open_in_full_rounded
                : Icons.picture_in_picture_alt_rounded,
          ),
          onPressed: effectiveToggleFloating,
        ),
    ];

    final closeItem = onClose != null
        ? ConnectedButtonItem(
            key: ValueKey(closeTestTag),
            tooltip: '关闭',
            icon: Icon(Icons.close_rounded, color: scheme.error),
            onPressed: onClose,
          )
        : null;

    final children = <Widget>[];
    if (contextActions.isEmpty) {
      final unified = <ConnectedButtonItem>[
        ...leadingWindowItems,
        if (closeItem != null) closeItem,
      ];
      if (unified.isNotEmpty) {
        children.add(
          ConnectedButtonGroup(
            size: ConnectedButtonSize.s,
            height: actionSize,
            style: ConnectedButtonStyle.tonal,
            spacing: 2.0,
            items: unified,
          ),
        );
      }
    } else {
      if (leadingWindowItems.isNotEmpty) {
        children.add(
          ConnectedButtonGroup(
            size: ConnectedButtonSize.s,
            height: actionSize,
            style: ConnectedButtonStyle.tonal,
            spacing: 2.0,
            items: leadingWindowItems,
          ),
        );
      }
      children.addAll(contextActions);
      if (closeItem != null) {
        children.add(
          ConnectedButtonGroup(
            size: ConnectedButtonSize.s,
            height: actionSize,
            style: ConnectedButtonStyle.tonal,
            items: [closeItem],
          ),
        );
      }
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
            ? scheme.surfaceContainerLow.withValues(alpha: 0.94)
            : scheme.surfaceContainerHigh,
        elevation: 0,
        shadowColor: Colors.transparent,
        shape: RoundedSuperellipseBorder(
          borderRadius: BorderRadius.circular(VenireShapes.full),
          side: BorderSide(
            color: rhythmMode
                ? scheme.outlineVariant.withValues(alpha: 0.55)
                : scheme.outlineVariant.withValues(alpha: 0.65),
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
            children: _withSpacing(children, rhythmMode ? 6 : 8),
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
