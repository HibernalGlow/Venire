import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:venire_design_system/venire_design_system.dart';

import 'bubble_controller.dart';
import 'workspace_bubble_avatar.dart';
import 'workspace_bubble_drag_dismiss.dart';

/// 1:1 对齐 Ptilo `PtiloWorkspaceBubbleChip.kt` 的 `PtiloBottomBarWorkspaceChip`（M3E 表现力胶囊版）：
/// - 嵌入顶栏或底栏的紧凑工作区气泡入口，采用超椭圆 tonal 胶囊基座与按压圆角形变；
/// - 单个工作区展示 1 个 30dp 头像，多个工作区最多展示 2 个重叠堆叠头像 + `+extra` 计数角标；
/// - 点击：未聚焦时直接切回当前气泡；已聚焦且仅 1 个气泡时收起回主界面；多个气泡时展开/收起气泡栏；
/// - 左右滑动（>= 24dp）：直接在上/下一个工作区之间快切并触发触觉反馈。
class BottomBarWorkspaceChip extends StatefulWidget {
  const BottomBarWorkspaceChip({
    super.key,
    required this.controller,
    this.onSelectWorkspace,
    this.onCollapseToFeed,
    this.imageBuilder,
  });

  final WorkspaceBubbleController controller;
  final ValueChanged<String>? onSelectWorkspace;
  final VoidCallback? onCollapseToFeed;
  final BubbleAvatarImageBuilder? imageBuilder;

  @override
  State<BottomBarWorkspaceChip> createState() => _BottomBarWorkspaceChipState();
}

class _BottomBarWorkspaceChipState extends State<BottomBarWorkspaceChip> {
  double _dragAccumulatedX = 0;
  bool _swipeTriggered = false;
  bool _pressed = false;
  String? _draggingWorkspaceId;

  void _selectCollapsedWorkspace(String id) {
    final ctrl = widget.controller;
    if (ctrl.isWorkspaceFocused && ctrl.selectedWorkspaceId == id) return;
    if (widget.onSelectWorkspace != null) {
      widget.onSelectWorkspace!(id);
    } else {
      ctrl.selectWorkspace(id, collapseBar: true);
    }
  }

  void _dismissWorkspace(String id) {
    widget.controller.dismissWorkspace(id);
    if (widget.controller.workspaces.isEmpty) {
      widget.controller.setBarState(BubbleBarVisualState.collapsed);
    }
  }

  void _handleTap() {
    final ctrl = widget.controller;
    if (!ctrl.isWorkspaceFocused) {
      final targetId =
          ctrl.selectedWorkspaceId ??
          (ctrl.workspaces.isNotEmpty
              ? ctrl.workspaces.first.workspaceId
              : null);
      if (targetId != null) {
        if (widget.onSelectWorkspace != null) {
          widget.onSelectWorkspace!(targetId);
        } else {
          ctrl.selectWorkspace(targetId, collapseBar: true);
        }
      }
    } else if (ctrl.workspaces.length == 1) {
      if (widget.onCollapseToFeed != null) {
        widget.onCollapseToFeed!();
      } else {
        ctrl.collapseToFeed();
      }
    } else {
      ctrl.toggleBarExpanded();
    }
  }

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: widget.controller,
      builder: (context, _) {
        final ctrl = widget.controller;
        if (ctrl.workspaces.isEmpty) return const SizedBox.shrink();

        final scheme = Theme.of(context).colorScheme;
        final textTheme = Theme.of(context).textTheme;
        final visible = ctrl.visibleCollapsedBubbles();
        final extra = math.max(0, ctrl.workspaces.length - visible.length);
        final isFocused = ctrl.isWorkspaceFocused;
        final isExpanded = ctrl.barState == BubbleBarVisualState.expanded;

        final semanticLabel = ctrl.workspaces.length == 1
            ? (isFocused
                  ? '返回发现流（当前：${ctrl.workspaces.first.displayTitle}）'
                  : '返回 ${ctrl.workspaces.first.displayTitle}')
            : '工作区气泡入口（点击展开，左右滑动切换），当前共 ${ctrl.workspaces.length} 个';

        final bgColor = isFocused || isExpanded
            ? scheme.secondaryContainer
            : scheme.surfaceContainerHigh;
        final borderColor = isFocused || isExpanded
            ? scheme.primary.withValues(alpha: 0.35)
            : scheme.outlineVariant.withValues(alpha: 0.45);

        return Semantics(
          button: true,
          label: semanticLabel,
          child: AnimatedScale(
            scale: _pressed ? 0.94 : 1.0,
            duration: VenireMotion.fastEffects,
            curve: VenireMotion.fastSpatialCurve,
            child: GestureDetector(
              behavior: HitTestBehavior.opaque,
              onTapDown: (_) => setState(() => _pressed = true),
              onTapUp: (_) => setState(() => _pressed = false),
              onTapCancel: () => setState(() => _pressed = false),
              onTap: _handleTap,
              onHorizontalDragStart: (_) {
                _dragAccumulatedX = 0;
                _swipeTriggered = false;
              },
              onHorizontalDragUpdate: (details) {
                _dragAccumulatedX += details.delta.dx;
                if (!_swipeTriggered && _dragAccumulatedX.abs() >= 24.0) {
                  _swipeTriggered = true;
                  HapticFeedback.mediumImpact();
                  final step = _dragAccumulatedX < 0 ? 1 : -1;
                  ctrl.swipeCycleWorkspace(step);
                }
              },
              onHorizontalDragEnd: (_) {
                _dragAccumulatedX = 0;
                _swipeTriggered = false;
              },
              onHorizontalDragCancel: () {
                _dragAccumulatedX = 0;
                _swipeTriggered = false;
              },
              child: AnimatedContainer(
                duration: VenireMotion.fastEffects,
                curve: VenireMotion.fastSpatialCurve,
                height: 38,
                padding: const EdgeInsets.symmetric(horizontal: 5),
                decoration: ShapeDecoration(
                  color: bgColor,
                  shape: RoundedSuperellipseBorder(
                    borderRadius: BorderRadius.circular(
                      _pressed ? 12.0 : VenireShapes.full,
                    ),
                    side: BorderSide(color: borderColor),
                  ),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    SizedBox(
                      width: 30.0 + math.max(0, visible.length - 1) * 20.0,
                      height: 30.0,
                      child: Stack(
                        children: [
                          for (var i = 0; i < visible.length; i++)
                            Positioned(
                              key: ValueKey(
                                'bottom_bar_workspace_bubble_${visible[i].workspaceId}',
                              ),
                              left: i * 20.0,
                              child: WorkspaceBubbleDragDismiss(
                                direction: WorkspaceBubbleDismissDirection.up,
                                onDraggingChanged: (dragging) {
                                  if (!mounted) return;
                                  setState(() {
                                    _draggingWorkspaceId = dragging
                                        ? visible[i].workspaceId
                                        : null;
                                  });
                                },
                                onDismiss: () =>
                                    _dismissWorkspace(visible[i].workspaceId),
                                feedbackBuilder: (_) => WorkspaceBubbleTile(
                                  workspace: visible[i],
                                  selected:
                                      (isFocused &&
                                          visible[i].workspaceId ==
                                              ctrl.selectedWorkspaceId) ||
                                      visible[i].workspaceId ==
                                          _draggingWorkspaceId,
                                  instanceOrdinal: workspaceInstanceOrdinal(
                                    visible[i],
                                    ctrl.workspaces,
                                  ),
                                  onTap: () {},
                                  imageBuilder: widget.imageBuilder,
                                ),
                                child: GestureDetector(
                                  onTap: () => _selectCollapsedWorkspace(
                                    visible[i].workspaceId,
                                  ),
                                  child: WorkspaceBubbleAvatar(
                                    workspace: visible[i],
                                    selected:
                                        (isFocused &&
                                            visible[i].workspaceId ==
                                                ctrl.selectedWorkspaceId) ||
                                        visible[i].workspaceId ==
                                            _draggingWorkspaceId,
                                    size: 30,
                                    instanceOrdinal: workspaceInstanceOrdinal(
                                      visible[i],
                                      ctrl.workspaces,
                                    ),
                                    imageBuilder: widget.imageBuilder,
                                  ),
                                ),
                              ),
                            ),
                        ],
                      ),
                    ),
                    if (extra > 0) ...[
                      const SizedBox(width: 4),
                      Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 6,
                          vertical: 2,
                        ),
                        decoration: BoxDecoration(
                          color: scheme.primary,
                          borderRadius: BorderRadius.circular(999),
                        ),
                        child: Text(
                          '+$extra',
                          style: textTheme.labelSmall?.copyWith(
                            color: scheme.onPrimary,
                            fontWeight: FontWeight.w800,
                            fontSize: 10.5,
                          ),
                        ),
                      ),
                    ],
                  ],
                ),
              ),
            ),
          ),
        );
      },
    );
  }
}
