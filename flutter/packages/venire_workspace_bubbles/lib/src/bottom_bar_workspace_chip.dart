import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import 'bubble_controller.dart';
import 'workspace_bubble_avatar.dart';

/// 1:1 对齐 Ptilo `PtiloWorkspaceBubbleChip.kt` 的 `PtiloBottomBarWorkspaceChip`：
/// - 嵌入顶栏或底栏的紧凑工作区气泡入口；
/// - 单个工作区展示 1 个 34dp 头像，多个工作区最多展示 2 个重叠堆叠头像 + `+extra` 计数角标；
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

  void _handleTap() {
    final ctrl = widget.controller;
    if (!ctrl.isWorkspaceFocused) {
      final targetId =
          ctrl.selectedWorkspaceId ??
          (ctrl.workspaces.isNotEmpty ? ctrl.workspaces.first.workspaceId : null);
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

        final semanticLabel = ctrl.workspaces.length == 1
            ? (ctrl.isWorkspaceFocused
                  ? '返回发现流（当前：${ctrl.workspaces.first.displayTitle}）'
                  : '返回 ${ctrl.workspaces.first.displayTitle}')
            : '工作区气泡入口（点击展开，左右滑动切换），当前共 ${ctrl.workspaces.length} 个';

        return Semantics(
          button: true,
          label: semanticLabel,
          child: GestureDetector(
            behavior: HitTestBehavior.opaque,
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
            child: SizedBox(
              height: 40,
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 2),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    SizedBox(
                      width: 34.0 + math.max(0, visible.length - 1) * 24.0,
                      height: 34.0,
                      child: Stack(
                        children: [
                          for (var i = 0; i < visible.length; i++)
                            Positioned(
                              left: i * 24.0,
                              child: WorkspaceBubbleAvatar(
                                workspace: visible[i],
                                selected:
                                    ctrl.isWorkspaceFocused &&
                                    visible[i].workspaceId ==
                                        ctrl.selectedWorkspaceId,
                                size: 34,
                                imageBuilder: widget.imageBuilder,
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
                            fontWeight: FontWeight.bold,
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
