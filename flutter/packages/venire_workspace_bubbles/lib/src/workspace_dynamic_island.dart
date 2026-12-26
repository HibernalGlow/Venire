import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:venire_design_system/venire_design_system.dart';

import 'bubble_controller.dart';
import 'workspace_bubble_avatar.dart';
import 'workspace_bubble_context_menu.dart';

part 'workspace_island_segments.dart';

enum _IslandDragAxis { none, horizontal, vertical }

enum _IslandDragAction { none, collapse, close }

enum WorkspaceIslandPresentation { pill, full }

const double _kAxisLockThreshold = 8.0;
const double _kSwipeCycleThreshold = 28.0;
const double _kSwipeFlingVelocity = 300.0;
const double _kSwipeFlingMinDistance = 14.0;
const double _kVerticalArmThreshold = 36.0;
const double _kCollapseFlingVelocity = 360.0;
const double _kCollapseFlingMinDistance = 16.0;
const double _kCloseFlingVelocity = -380.0;
const double _kCloseFlingMinDistance = -14.0;
const double _kPullDownProgressSpan = 72.0;

/// 手机端悬浮窗顶部的「灵动岛」气泡条：
/// - 默认收起为 30dp 超椭圆胶囊（头像 + 标题 + 多气泡圆点/计数）；
/// - 单击原位展开全部气泡与去重后的 3 枚操作按钮（全屏 / 收起 / 关闭），点击外部收起；
/// - 双击切换全屏，左右滑跟手切换工作区，下拉收起回主界面，上推变红关闭当前工作区，长按打开菜单。
class WorkspaceDynamicIsland extends StatefulWidget {
  const WorkspaceDynamicIsland({
    super.key,
    required this.controller,
    this.presentation = WorkspaceIslandPresentation.pill,
    required this.onSelectWorkspace,
    required this.onExpandFullscreen,
    required this.onCollapseToFeed,
    this.onDismissWorkspace,
    this.onCloseActiveWorkspace,
    this.onPullDownProgress,
    this.imageBuilder,
  });

  final WorkspaceBubbleController controller;
  final WorkspaceIslandPresentation presentation;
  final ValueChanged<String> onSelectWorkspace;
  final VoidCallback onExpandFullscreen;
  final VoidCallback onCollapseToFeed;
  final ValueChanged<String>? onDismissWorkspace;
  final VoidCallback? onCloseActiveWorkspace;
  final ValueChanged<double>? onPullDownProgress;
  final BubbleAvatarImageBuilder? imageBuilder;

  @override
  State<WorkspaceDynamicIsland> createState() => _WorkspaceDynamicIslandState();
}

class _WorkspaceDynamicIslandState extends State<WorkspaceDynamicIsland> {
  bool _expanded = false;
  _IslandDragAxis _axis = _IslandDragAxis.none;
  double _dragX = 0;
  double _dragY = 0;
  bool _horizontalTriggered = false;
  bool _verticalArmed = false;
  _IslandDragAction _armedAction = _IslandDragAction.none;

  void _resetDrag() {
    if (_dragY > 0) {
      widget.onPullDownProgress?.call(0.0);
    }
    if (!mounted) return;
    setState(() {
      _axis = _IslandDragAxis.none;
      _dragX = 0;
      _dragY = 0;
      _horizontalTriggered = false;
      _verticalArmed = false;
      _armedAction = _IslandDragAction.none;
    });
  }

  bool get _showFullPanel =>
      _expanded || widget.presentation == WorkspaceIslandPresentation.full;

  void _handlePanStart(DragStartDetails details) {
    _axis = _IslandDragAxis.none;
    _dragX = 0;
    _dragY = 0;
    _horizontalTriggered = false;
    _verticalArmed = false;
    _armedAction = _IslandDragAction.none;
  }

  void _handlePanUpdate(DragUpdateDetails details) {
    _dragX += details.delta.dx;
    _dragY += details.delta.dy;

    if (_axis == _IslandDragAxis.none) {
      final absX = _dragX.abs();
      final absY = _dragY.abs();
      if (absX < _kAxisLockThreshold && absY < _kAxisLockThreshold) return;
      _axis = absX >= absY
          ? _IslandDragAxis.horizontal
          : _IslandDragAxis.vertical;
    }

    if (_axis == _IslandDragAxis.horizontal) {
      if (!_horizontalTriggered && _dragX.abs() >= _kSwipeCycleThreshold) {
        _horizontalTriggered = true;
        HapticFeedback.selectionClick();
        widget.controller.swipeCycleWorkspace(_dragX < 0 ? 1 : -1);
      }
      setState(() {});
      return;
    }

    // 垂直手势：下拉收起 / 上推关闭（180° 反向隔离）
    final nextProgress = _dragY > 0
        ? (_dragY / _kPullDownProgressSpan).clamp(0.0, 1.0)
        : 0.0;
    widget.onPullDownProgress?.call(nextProgress);

    _IslandDragAction nextAction = _IslandDragAction.none;
    if (_dragY >= _kVerticalArmThreshold) {
      nextAction = _IslandDragAction.collapse;
    } else if (_dragY <= -_kVerticalArmThreshold &&
        widget.onCloseActiveWorkspace != null) {
      nextAction = _IslandDragAction.close;
    }

    final wasArmed = _verticalArmed;
    _verticalArmed = nextAction != _IslandDragAction.none;
    _armedAction = nextAction;
    if (_verticalArmed && !wasArmed) {
      if (nextAction == _IslandDragAction.close) {
        HapticFeedback.mediumImpact();
      } else {
        HapticFeedback.selectionClick();
      }
    }
    setState(() {});
  }

  void _handlePanEnd(DragEndDetails details) {
    final axis = _axis;
    final dx = _dragX;
    final dy = _dragY;
    final vx = details.velocity.pixelsPerSecond.dx;
    final vy = details.velocity.pixelsPerSecond.dy;
    final wasTriggered = _horizontalTriggered;
    final armedAction = _armedAction;

    _resetDrag();

    if (axis == _IslandDragAxis.horizontal) {
      if (!wasTriggered &&
          vx.abs() > _kSwipeFlingVelocity &&
          dx.abs() >= _kSwipeFlingMinDistance) {
        HapticFeedback.selectionClick();
        widget.controller.swipeCycleWorkspace(dx < 0 ? 1 : -1);
      }
      return;
    }

    if (axis == _IslandDragAxis.vertical) {
      if (armedAction == _IslandDragAction.close ||
          (widget.onCloseActiveWorkspace != null &&
              vy < _kCloseFlingVelocity &&
              dy <= _kCloseFlingMinDistance)) {
        HapticFeedback.mediumImpact();
        widget.onCloseActiveWorkspace?.call();
      } else if (armedAction == _IslandDragAction.collapse ||
          (vy > _kCollapseFlingVelocity && dy >= _kCollapseFlingMinDistance)) {
        HapticFeedback.lightImpact();
        widget.onCollapseToFeed();
      }
    }
  }

  void _openContextMenu(BuildContext context, Offset globalPosition) {
    final active = widget.controller.activeWorkspace;
    if (active == null) return;
    showWorkspaceBubbleContextMenu(
      context: context,
      globalPosition: globalPosition,
      controller: widget.controller,
      workspace: active,
      onSelectWorkspace: widget.onSelectWorkspace,
      onDismissWorkspace:
          widget.onDismissWorkspace ?? widget.controller.dismissWorkspace,
      axis: BubbleMenuAxis.horizontal,
    );
  }

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: widget.controller,
      builder: (context, _) {
        final items = widget.controller.workspaces;
        if (items.isEmpty) return const SizedBox.shrink();
        final active = widget.controller.activeWorkspace ?? items.first;

        return TapRegion(
          key: const ValueKey('workspace_floating_bubble_strip'),
          onTapOutside: (_) {
            if (_expanded) setState(() => _expanded = false);
          },
          child: AnimatedSize(
            duration: MediaQuery.disableAnimationsOf(context)
                ? Duration.zero
                : VenireMotion.sidebarTransition,
            curve: VenireMotion.fastSpatialCurve,
            alignment: Alignment.topCenter,
            child: AnimatedSwitcher(
              duration: MediaQuery.disableAnimationsOf(context)
                  ? Duration.zero
                  : VenireMotion.sidebarTransition,
              switchInCurve: VenireMotion.fastSpatialCurve,
              switchOutCurve: Curves.easeOutCubic,
              transitionBuilder: (child, animation) {
                final scale = Tween<double>(begin: 0.975, end: 1).animate(
                  CurvedAnimation(
                    parent: animation,
                    curve: VenireMotion.fastSpatialCurve,
                    reverseCurve: Curves.easeOutCubic,
                  ),
                );
                return FadeTransition(
                  opacity: animation,
                  child: ScaleTransition(
                    scale: scale,
                    alignment: Alignment.topCenter,
                    child: child,
                  ),
                );
              },
              child: _showFullPanel
                  ? _ExpandedIslandPanel(
                      key: const ValueKey('workspace_island_expanded'),
                      controller: widget.controller,
                      onSelectWorkspace: (id) {
                        setState(() => _expanded = false);
                        widget.onSelectWorkspace(id);
                      },
                      onToggleFullscreen: () {
                        setState(() => _expanded = false);
                        widget.onExpandFullscreen();
                      },
                      fullscreenIcon: AppGlyphs.openInFull,
                      fullscreenTooltip: '切换为独占全屏',
                      onCollapseToFeed: () {
                        setState(() => _expanded = false);
                        widget.onCollapseToFeed();
                      },
                      onDismissWorkspace: widget.onDismissWorkspace,
                      onCloseActiveWorkspace:
                          widget.onCloseActiveWorkspace == null
                          ? null
                          : () {
                              setState(() => _expanded = false);
                              widget.onCloseActiveWorkspace!();
                            },
                      imageBuilder: widget.imageBuilder,
                    )
                  : _buildCompactPill(context, items, active),
            ),
          ),
        );
      },
    );
  }

  Widget _buildCompactPill(
    BuildContext context,
    List<WorkspaceBubbleItem> items,
    WorkspaceBubbleItem active,
  ) {
    final visualDx = _axis == _IslandDragAxis.horizontal
        ? (_dragX * 0.42).clamp(-22.0, 22.0)
        : 0.0;
    final visualDy = _axis == _IslandDragAxis.vertical
        ? (_dragY * 0.28).clamp(-14.0, 14.0)
        : 0.0;

    return GestureDetector(
      behavior: HitTestBehavior.opaque,
      onTap: () {
        if (widget.presentation == WorkspaceIslandPresentation.pill) {
          setState(() => _expanded = true);
        }
      },
      onDoubleTap: () {
        HapticFeedback.lightImpact();
        widget.onExpandFullscreen();
      },
      onLongPressStart: (details) =>
          _openContextMenu(context, details.globalPosition),
      onPanStart: _handlePanStart,
      onPanUpdate: _handlePanUpdate,
      onPanEnd: _handlePanEnd,
      onPanCancel: _resetDrag,
      child: Transform.translate(
        offset: Offset(visualDx, visualDy),
        child: Padding(
          key: const ValueKey('workspace_island_compact'),
          padding: const EdgeInsets.symmetric(vertical: 3),
          child: _IslandStatusPill(
            workspace: active,
            workspaces: items,
            dragY: _axis == _IslandDragAxis.vertical ? _dragY : 0,
            armedAction: _armedAction,
            canClose: widget.onCloseActiveWorkspace != null,
            imageBuilder: widget.imageBuilder,
          ),
        ),
      ),
    );
  }
}

/// 全屏内容上方的分段把手。点其他段直接跳转，点当前段管理工作区。
class WorkspaceFullscreenIslandHandle extends StatefulWidget {
  const WorkspaceFullscreenIslandHandle({
    super.key,
    required this.controller,
    this.presentation = WorkspaceIslandPresentation.pill,
    required this.onExitFullscreen,
    required this.onCollapseToFeed,
    required this.onSelectWorkspace,
    this.onDismissWorkspace,
    this.onCloseActiveWorkspace,
    this.imageBuilder,
  });

  final WorkspaceBubbleController controller;
  final WorkspaceIslandPresentation presentation;
  final VoidCallback onExitFullscreen;
  final VoidCallback onCollapseToFeed;
  final ValueChanged<String> onSelectWorkspace;
  final ValueChanged<String>? onDismissWorkspace;
  final VoidCallback? onCloseActiveWorkspace;
  final BubbleAvatarImageBuilder? imageBuilder;

  @override
  State<WorkspaceFullscreenIslandHandle> createState() =>
      _WorkspaceFullscreenIslandHandleState();
}

class _WorkspaceFullscreenIslandHandleState
    extends State<WorkspaceFullscreenIslandHandle> {
  bool _expanded = false;

  _IslandDragAxis _axis = _IslandDragAxis.none;
  double _dragX = 0;
  double _dragY = 0;
  bool _horizontalTriggered = false;
  bool _verticalArmed = false;
  _IslandDragAction _armedAction = _IslandDragAction.none;

  void _resetDrag() {
    if (!mounted) return;
    setState(() {
      _axis = _IslandDragAxis.none;
      _dragX = 0;
      _dragY = 0;
      _horizontalTriggered = false;
      _verticalArmed = false;
      _armedAction = _IslandDragAction.none;
    });
  }

  void _handlePanStart(DragStartDetails details) {
    _axis = _IslandDragAxis.none;
    _dragX = 0;
    _dragY = 0;
    _horizontalTriggered = false;
    _verticalArmed = false;
    _armedAction = _IslandDragAction.none;
  }

  void _handlePanUpdate(DragUpdateDetails details) {
    _dragX += details.delta.dx;
    _dragY += details.delta.dy;

    if (_axis == _IslandDragAxis.none) {
      final absX = _dragX.abs();
      final absY = _dragY.abs();
      if (absX < _kAxisLockThreshold && absY < _kAxisLockThreshold) return;
      _axis = absX >= absY
          ? _IslandDragAxis.horizontal
          : _IslandDragAxis.vertical;
    }

    if (_axis == _IslandDragAxis.horizontal) {
      if (!_horizontalTriggered && _dragX.abs() >= _kSwipeCycleThreshold) {
        _horizontalTriggered = true;
        HapticFeedback.selectionClick();
        widget.controller.swipeCycleWorkspace(_dragX < 0 ? 1 : -1);
      }
      return;
    }

    _IslandDragAction nextAction = _IslandDragAction.none;
    if (_dragY >= _kVerticalArmThreshold) {
      nextAction = _IslandDragAction.collapse;
    } else if (_dragY <= -_kVerticalArmThreshold &&
        widget.onCloseActiveWorkspace != null) {
      nextAction = _IslandDragAction.close;
    }

    final wasArmed = _verticalArmed;
    _verticalArmed = nextAction != _IslandDragAction.none;
    _armedAction = nextAction;
    if (_verticalArmed && !wasArmed) {
      if (nextAction == _IslandDragAction.close) {
        HapticFeedback.mediumImpact();
      } else {
        HapticFeedback.selectionClick();
      }
    }
    setState(() {});
  }

  void _handlePanEnd(DragEndDetails details) {
    final axis = _axis;
    final dx = _dragX;
    final dy = _dragY;
    final vx = details.velocity.pixelsPerSecond.dx;
    final vy = details.velocity.pixelsPerSecond.dy;
    final wasTriggered = _horizontalTriggered;
    final armedAction = _armedAction;

    _resetDrag();

    if (axis == _IslandDragAxis.horizontal) {
      if (!wasTriggered &&
          vx.abs() > _kSwipeFlingVelocity &&
          dx.abs() >= _kSwipeFlingMinDistance) {
        HapticFeedback.selectionClick();
        widget.controller.swipeCycleWorkspace(dx < 0 ? 1 : -1);
      }
      return;
    }

    if (axis == _IslandDragAxis.vertical) {
      if (armedAction == _IslandDragAction.close ||
          (widget.onCloseActiveWorkspace != null &&
              vy < _kCloseFlingVelocity &&
              dy <= _kCloseFlingMinDistance)) {
        HapticFeedback.mediumImpact();
        widget.onCloseActiveWorkspace?.call();
      } else if (armedAction == _IslandDragAction.collapse ||
          (vy > _kCollapseFlingVelocity && dy >= _kCollapseFlingMinDistance)) {
        HapticFeedback.lightImpact();
        widget.onCollapseToFeed();
      }
    }
  }

  void _openContextMenu(WorkspaceBubbleItem active, Offset globalPosition) {
    showWorkspaceBubbleContextMenu(
      context: context,
      globalPosition: globalPosition,
      controller: widget.controller,
      workspace: active,
      onSelectWorkspace: widget.onSelectWorkspace,
      onDismissWorkspace:
          widget.onDismissWorkspace ?? widget.controller.dismissWorkspace,
      axis: BubbleMenuAxis.horizontal,
    );
  }

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: widget.controller,
      builder: (context, _) {
        final items = widget.controller.workspaces;
        if (items.isEmpty) return const SizedBox.shrink();
        final active = widget.controller.activeWorkspace ?? items.first;
        final motion = VenireMotionScope.of(context);
        final showPanel =
            _expanded ||
            widget.presentation == WorkspaceIslandPresentation.full;
        return TapRegion(
          onTapOutside: (_) {
            if (_expanded) setState(() => _expanded = false);
          },
          child: AnimatedSwitcher(
            duration: motion.resolveDuration(VenireMotion.fastEffects),
            layoutBuilder: (current, previous) => Stack(
              alignment: Alignment.topCenter,
              children: [...previous, ?current],
            ),
            switchInCurve: Curves.easeOutCubic,
            switchOutCurve: Curves.easeOutCubic,
            child: showPanel
                ? Padding(
                    key: const ValueKey('workspace_fullscreen_island_expanded'),
                    padding: const EdgeInsets.only(top: 6, left: 12, right: 12),
                    child: _ExpandedIslandPanel(
                      controller: widget.controller,
                      onSelectWorkspace: (id) {
                        setState(() => _expanded = false);
                        widget.onSelectWorkspace(id);
                      },
                      onToggleFullscreen: () {
                        setState(() => _expanded = false);
                        widget.onExitFullscreen();
                      },
                      fullscreenIcon: AppGlyphs.close,
                      fullscreenIconOverride: Icons.close_fullscreen_rounded,
                      fullscreenTooltip: '退出全屏为悬浮窗',
                      onCollapseToFeed: () {
                        setState(() => _expanded = false);
                        widget.onCollapseToFeed();
                      },
                      onDismissWorkspace: widget.onDismissWorkspace,
                      onCloseActiveWorkspace:
                          widget.onCloseActiveWorkspace == null
                          ? null
                          : () {
                              setState(() => _expanded = false);
                              widget.onCloseActiveWorkspace!();
                            },
                      imageBuilder: widget.imageBuilder,
                    ),
                  )
                // Center the mark 6 dp below the safe edge. Let taps on the
                // toolbar below the handle reach the page, even with many tabs.
                : Transform.translate(
                    offset: const Offset(0, 6 - _segmentExtent / 2),
                    child: GestureDetector(
                      key: const ValueKey('workspace_fullscreen_island_handle'),
                      behavior: HitTestBehavior.opaque,
                      onPanStart: _handlePanStart,
                      onPanUpdate: _handlePanUpdate,
                      onPanEnd: _handlePanEnd,
                      onPanCancel: _resetDrag,
                      child: _WorkspaceIslandSegments(
                        items: items,
                        activeId: active.workspaceId,
                        onSelect: widget.onSelectWorkspace,
                        onManage: () => setState(() => _expanded = true),
                        onToggleWindow: widget.onExitFullscreen,
                        onMenu: _openContextMenu,
                        dragY: _axis == _IslandDragAxis.vertical ? _dragY : 0,
                        closing: _armedAction == _IslandDragAction.close,
                      ),
                    ),
                  ),
          ),
        );
      },
    );
  }
}

class _IslandStatusPill extends StatelessWidget {
  const _IslandStatusPill({
    required this.workspace,
    required this.workspaces,
    required this.dragY,
    required this.armedAction,
    required this.canClose,
    this.imageBuilder,
  });

  final WorkspaceBubbleItem workspace;
  final List<WorkspaceBubbleItem> workspaces;
  final double dragY;
  final _IslandDragAction armedAction;
  final bool canClose;
  final BubbleAvatarImageBuilder? imageBuilder;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;
    final approachingClose = canClose && dragY <= -_kAxisLockThreshold;
    final approachingCollapse = dragY >= _kAxisLockThreshold;
    final isCloseArmed = armedAction == _IslandDragAction.close;
    final isCollapseArmed = armedAction == _IslandDragAction.collapse;

    final Color bg;
    final Color fg;
    final double radius;
    final Color borderColor;
    if (isCloseArmed) {
      bg = scheme.error;
      fg = scheme.onError;
      radius = VenireShapes.large;
      borderColor = scheme.error;
    } else if (approachingClose) {
      bg = scheme.errorContainer;
      fg = scheme.onErrorContainer;
      radius = VenireShapes.large;
      borderColor = scheme.error.withValues(alpha: 0.45);
    } else if (approachingCollapse) {
      bg = scheme.secondaryContainer;
      fg = scheme.onSecondaryContainer;
      radius = VenireShapes.full;
      borderColor = scheme.secondary.withValues(alpha: 0.4);
    } else {
      bg = scheme.surfaceContainerHigh;
      fg = scheme.onSurface;
      radius = VenireShapes.full;
      borderColor = scheme.outlineVariant.withValues(alpha: 0.55);
    }

    Widget content;
    if (approachingClose) {
      content = Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          VenireAutoGlyphIcon.fromIconData(
            isCloseArmed ? Icons.delete_rounded : Icons.close_rounded,
            size: 14,
            color: fg,
          ),
          const SizedBox(width: 5),
          Text(
            isCloseArmed ? '松手关闭' : '上推关闭',
            style: textTheme.labelSmall?.copyWith(
              color: fg,
              fontWeight: FontWeight.w700,
            ),
          ),
        ],
      );
    } else if (approachingCollapse) {
      content = Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          GlyphIcon(AppGlyphs.chevronDown, size: 14, color: fg),
          const SizedBox(width: 4),
          Text(
            isCollapseArmed ? '松手收起' : '下拉收起',
            style: textTheme.labelSmall?.copyWith(
              color: fg,
              fontWeight: FontWeight.w700,
            ),
          ),
        ],
      );
    } else {
      final activeIdx = math.max(
        0,
        workspaces.indexWhere((w) => w.workspaceId == workspace.workspaceId),
      );
      content = Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          WorkspaceBubbleAvatar(
            workspace: workspace,
            selected: true,
            size: 20,
            imageBuilder: imageBuilder,
          ),
          const SizedBox(width: 6),
          Flexible(
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 100),
              child: Text(
                workspace.displayTitle,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: textTheme.labelSmall?.copyWith(
                  color: fg,
                  fontWeight: FontWeight.w600,
                ),
              ),
            ),
          ),
          if (workspaces.length > 1) ...[
            const SizedBox(width: 6),
            if (workspaces.length <= 6)
              Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  for (var i = 0; i < workspaces.length; i++) ...[
                    if (i > 0) const SizedBox(width: 3),
                    AnimatedContainer(
                      duration: VenireMotion.fastEffects,
                      curve: VenireMotion.fastSpatialCurve,
                      width: 4,
                      height: 4,
                      decoration: BoxDecoration(
                        color: i == activeIdx
                            ? scheme.primary
                            : scheme.onSurfaceVariant.withValues(alpha: 0.42),
                        borderRadius: BorderRadius.circular(999),
                      ),
                    ),
                  ],
                ],
              )
            else
              Text(
                '${activeIdx + 1}/${workspaces.length}',
                style: textTheme.labelSmall?.copyWith(
                  color: scheme.onSurfaceVariant,
                  fontWeight: FontWeight.w600,
                  fontSize: 10,
                ),
              ),
          ],
        ],
      );
    }

    return AnimatedContainer(
      duration: VenireMotion.fastEffects,
      curve: VenireMotion.fastSpatialCurve,
      height: 30,
      constraints: const BoxConstraints(minWidth: 96, maxWidth: 220),
      padding: const EdgeInsets.symmetric(horizontal: 8),
      decoration: ShapeDecoration(
        color: bg,
        shape: RoundedSuperellipseBorder(
          borderRadius: BorderRadius.circular(radius),
          side: BorderSide(color: borderColor),
        ),
      ),
      child: Center(widthFactor: 1.0, child: content),
    );
  }
}

class _ExpandedIslandPanel extends StatelessWidget {
  const _ExpandedIslandPanel({
    super.key,
    required this.controller,
    required this.onSelectWorkspace,
    required this.onToggleFullscreen,
    required this.fullscreenIcon,
    required this.fullscreenTooltip,
    required this.onCollapseToFeed,
    this.fullscreenIconOverride,
    this.onDismissWorkspace,
    this.onCloseActiveWorkspace,
    this.imageBuilder,
  });

  final WorkspaceBubbleController controller;
  final ValueChanged<String> onSelectWorkspace;
  final VoidCallback onToggleFullscreen;
  final Glyph fullscreenIcon;
  final IconData? fullscreenIconOverride;
  final String fullscreenTooltip;
  final VoidCallback onCollapseToFeed;
  final ValueChanged<String>? onDismissWorkspace;
  final VoidCallback? onCloseActiveWorkspace;
  final BubbleAvatarImageBuilder? imageBuilder;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final items = controller.workspaces;

    final actionItems = <ConnectedButtonItem>[
      ConnectedButtonItem(
        key: const ValueKey('floating_strip_fullscreen'),
        tooltip: fullscreenTooltip,
        selected: true,
        icon: fullscreenIconOverride != null
            ? VenireAutoGlyphIcon.fromIconData(fullscreenIconOverride!)
            : GlyphIcon(fullscreenIcon),
        onPressed: onToggleFullscreen,
      ),
      ConnectedButtonItem(
        key: const ValueKey('floating_strip_collapse'),
        tooltip: '收起回主界面',
        icon: const GlyphIcon(AppGlyphs.chevronDown),
        onPressed: onCollapseToFeed,
      ),
      if (onCloseActiveWorkspace != null)
        ConnectedButtonItem(
          key: const ValueKey('floating_strip_close'),
          tooltip: '关闭当前工作区',
          icon: GlyphIcon(AppGlyphs.close, color: scheme.error),
          onPressed: onCloseActiveWorkspace,
        ),
    ];

    return Material(
      color: scheme.surfaceContainerHigh,
      elevation: 0,
      shadowColor: Colors.transparent,
      shape: RoundedSuperellipseBorder(
        borderRadius: BorderRadius.circular(28),
        side: BorderSide(color: scheme.outlineVariant.withValues(alpha: 0.6)),
      ),
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Flexible(
              child: SingleChildScrollView(
                scrollDirection: Axis.horizontal,
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    for (final ws in items) ...[
                      _ExpandedBubbleChip(
                        workspace: ws,
                        selected:
                            controller.selectedWorkspaceId == ws.workspaceId,
                        onTap: () => onSelectWorkspace(ws.workspaceId),
                        onContextMenu: (pos) => showWorkspaceBubbleContextMenu(
                          context: context,
                          globalPosition: pos,
                          controller: controller,
                          workspace: ws,
                          onSelectWorkspace: onSelectWorkspace,
                          onDismissWorkspace:
                              onDismissWorkspace ?? controller.dismissWorkspace,
                          axis: BubbleMenuAxis.horizontal,
                        ),
                        imageBuilder: imageBuilder,
                      ),
                      const SizedBox(width: 8),
                    ],
                  ],
                ),
              ),
            ),
            Container(
              width: 1,
              height: 22,
              margin: const EdgeInsets.symmetric(horizontal: 8),
              color: scheme.outlineVariant.withValues(alpha: 0.65),
            ),
            ConnectedButtonGroup(
              direction: Axis.horizontal,
              size: ConnectedButtonSize.s,
              height: 36,
              style: ConnectedButtonStyle.tonal,
              spacing: 2.0,
              items: actionItems,
            ),
          ],
        ),
      ),
    );
  }
}

class _ExpandedBubbleChip extends StatelessWidget {
  const _ExpandedBubbleChip({
    required this.workspace,
    required this.selected,
    required this.onTap,
    required this.onContextMenu,
    this.imageBuilder,
  });

  final WorkspaceBubbleItem workspace;
  final bool selected;
  final VoidCallback onTap;
  final ValueChanged<Offset> onContextMenu;
  final BubbleAvatarImageBuilder? imageBuilder;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return GestureDetector(
      behavior: HitTestBehavior.translucent,
      onSecondaryTapUp: (details) => onContextMenu(details.globalPosition),
      onLongPressStart: (details) => onContextMenu(details.globalPosition),
      child: Semantics(
        label: '切换到 ${workspace.displayTitle}',
        button: true,
        child: VenireInteractiveSurface(
          radius: VenireShapes.medium,
          pressedRadius: VenireShapes.small,
          padding: const EdgeInsets.symmetric(horizontal: 2, vertical: 1),
          onTap: onTap,
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              WorkspaceBubbleAvatar(
                workspace: workspace,
                selected: selected,
                size: 34,
                imageBuilder: imageBuilder,
              ),
              const SizedBox(height: 3),
              AnimatedContainer(
                duration: VenireMotion.fastEffects,
                curve: VenireMotion.fastSpatialCurve,
                width: selected ? 16 : 4,
                height: 3,
                decoration: BoxDecoration(
                  color: selected ? scheme.primary : Colors.transparent,
                  borderRadius: BorderRadius.circular(999),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
