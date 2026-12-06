import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:venire_design_system/venire_design_system.dart';

import 'bubble_controller.dart';
import 'workspace_bubble_avatar.dart';

/// 1:1 对齐 Ptilo `PtiloFloatingWorkspaceBubble.kt`：
/// 手机端浮在底栏右上方的工作区气泡按钮（56dp 圆形、40dp 头像、右上角总数角标、按压 0.92x 缩放）。
class FloatingWorkspaceBubbleButton extends StatefulWidget {
  const FloatingWorkspaceBubbleButton({
    super.key,
    required this.controller,
    this.imageBuilder,
  });

  final WorkspaceBubbleController controller;
  final BubbleAvatarImageBuilder? imageBuilder;

  @override
  State<FloatingWorkspaceBubbleButton> createState() =>
      _FloatingWorkspaceBubbleButtonState();
}

class _FloatingWorkspaceBubbleButtonState
    extends State<FloatingWorkspaceBubbleButton> {
  bool _pressed = false;

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: widget.controller,
      builder: (context, _) {
        final workspaces = widget.controller.workspaces;
        if (workspaces.isEmpty) return const SizedBox.shrink();
        final current = widget.controller.activeWorkspace ?? workspaces.first;
        final focused =
            widget.controller.isWorkspaceFocused &&
            current.workspaceId == widget.controller.selectedWorkspaceId;
        final scheme = Theme.of(context).colorScheme;
        final textTheme = Theme.of(context).textTheme;

        return Semantics(
          button: true,
          label: '画师工作区气泡，当前 ${workspaces.length} 个，点击展开',
          child: AnimatedScale(
            scale: _pressed ? 0.92 : 1.0,
            duration: VenireMotion.fastEffects,
            curve: Curves.easeOutCubic,
            child: GestureDetector(
              onTapDown: (_) => setState(() => _pressed = true),
              onTapCancel: () => setState(() => _pressed = false),
              onTapUp: (_) => setState(() => _pressed = false),
              onTap: () => widget.controller.setBarState(
                widget.controller.barState == BubbleBarVisualState.expanded
                    ? BubbleBarVisualState.collapsed
                    : BubbleBarVisualState.expanded,
              ),
              child: Material(
                color: focused
                    ? scheme.primaryContainer
                    : scheme.surfaceContainerHighest,
                elevation: 0,
                shadowColor: Colors.transparent,
                shape: CircleBorder(
                  side: BorderSide(
                    color: focused ? scheme.primary : scheme.outlineVariant,
                  ),
                ),
                clipBehavior: Clip.antiAlias,
                child: SizedBox(
                  width: 56,
                  height: 56,
                  child: Stack(
                    alignment: Alignment.center,
                    children: [
                      WorkspaceBubbleAvatar(
                        workspace: current,
                        selected: focused,
                        size: 40,
                        imageBuilder: widget.imageBuilder,
                      ),
                      if (workspaces.length > 1)
                        Positioned(
                          top: 3,
                          right: 3,
                          child: Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 5,
                              vertical: 1,
                            ),
                            decoration: BoxDecoration(
                              color: scheme.primary,
                              borderRadius: BorderRadius.circular(999),
                            ),
                            child: Text(
                              '${workspaces.length}',
                              style: textTheme.labelSmall?.copyWith(
                                color: scheme.onPrimary,
                                fontWeight: FontWeight.bold,
                              ),
                            ),
                          ),
                        ),
                    ],
                  ),
                ),
              ),
            ),
          ),
        );
      },
    );
  }
}

/// 1:1 对齐 Ptilo `PtiloWorkspaceBubbleBar.kt` 的 `PtiloWorkspaceBubbleBarOverlay`：
/// - 支持三态：`stashed`（26x4dp 小把手 + 计数）、`collapsed`（手机 56dp 独立球 / 桌面重叠 42dp 头像 + `+extra`）、
///   `expanded`（28dp 圆角横栏，最多 5 个可见气泡 + `+overflow` 溢出弹层 + 添加 + 收起）；
/// - 支持拖拽气泡向上关闭：顶部弹出 `"拖到此处关闭工作区"` / `"松手关闭该工作区"` 红色目标区 + 顶层拖拽幻影（scale 1.12 -> 0.90，alpha 0.96 -> 0.72）。
class WorkspaceBubbleBarOverlay extends StatefulWidget {
  const WorkspaceBubbleBarOverlay({
    super.key,
    required this.controller,
    required this.isPhone,
    this.hasSideRail = false,
    this.sideRailInset = 88.0,
    this.hideCollapsedPhoneBubble = false,
    required this.onSelectWorkspace,
    required this.onDismissWorkspace,
    required this.onOpenDiscoverFeed,
    this.imageBuilder,
  });

  final WorkspaceBubbleController controller;
  final bool isPhone;
  final bool hasSideRail;
  final double sideRailInset;
  final bool hideCollapsedPhoneBubble;
  final ValueChanged<String> onSelectWorkspace;
  final ValueChanged<String> onDismissWorkspace;
  final VoidCallback onOpenDiscoverFeed;
  final BubbleAvatarImageBuilder? imageBuilder;

  @override
  State<WorkspaceBubbleBarOverlay> createState() =>
      _WorkspaceBubbleBarOverlayState();
}

class _WorkspaceBubbleBarOverlayState extends State<WorkspaceBubbleBarOverlay> {
  final GlobalKey _overlayKey = GlobalKey();
  final GlobalKey _closeZoneKey = GlobalKey();

  WorkspaceBubbleItem? _draggingWorkspace;
  Offset _dragOriginInOverlay = Offset.zero;
  double _dragOffsetX = 0;
  double _dragOffsetY = 0;
  bool _dropHot = false;
  final double _barHeightDp = 58.0;

  bool _hitCloseZone(Offset globalPointer) {
    final box =
        _closeZoneKey.currentContext?.findRenderObject() as RenderBox?;
    if (box != null && box.hasSize) {
      final topLeft = box.localToGlobal(Offset.zero);
      final rect = Rect.fromLTWH(
        topLeft.dx - 16,
        topLeft.dy - 32,
        box.size.width + 32,
        box.size.height + 46,
      );
      if (rect.contains(globalPointer)) return true;
    }
    return _dragOffsetY <= -42 && _dragOffsetX.abs() <= 160;
  }

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: widget.controller,
      builder: (context, _) {
        final ctrl = widget.controller;
        final hasWorkspaces = ctrl.workspaces.isNotEmpty;
        if (!hasWorkspaces) return const SizedBox.shrink();

        final isBarExpanded = ctrl.barState == BubbleBarVisualState.expanded;
        final showCollapsedPhoneBubble =
            widget.isPhone && !widget.hideCollapsedPhoneBubble;
        final showHost =
            showCollapsedPhoneBubble || isBarExpanded || !widget.hasSideRail;
        if (!showHost) return const SizedBox.shrink();

        final scheme = Theme.of(context).colorScheme;
        final textTheme = Theme.of(context).textTheme;
        final isPhoneCollapsed = widget.isPhone && !isBarExpanded;
        final alignment = isPhoneCollapsed
            ? Alignment.bottomRight
            : widget.isPhone
                ? Alignment.bottomCenter
                : Alignment.bottomLeft;
        final barBottomPadding =
            isPhoneCollapsed ? 80.0 : (widget.isPhone ? 16.0 : 18.0);
        final startInset =
            widget.hasSideRail && !widget.isPhone ? widget.sideRailInset : 14.0;
        final overflowItems = ctrl.overflowWorkspaces();

        return Stack(
          key: _overlayKey,
          children: [
            if (isBarExpanded)
              Positioned.fill(
                child: GestureDetector(
                  behavior: HitTestBehavior.opaque,
                  onTap: () => ctrl.setBarState(BubbleBarVisualState.collapsed),
                  child: ColoredBox(
                    color: Colors.black.withValues(alpha: 0.16),
                  ),
                ),
              ),

            if (_draggingWorkspace != null)
              Align(
                alignment: alignment,
                child: SafeArea(
                  child: Padding(
                    padding: EdgeInsets.only(
                      left: startInset,
                      right: 14,
                      bottom: barBottomPadding + _barHeightDp + 14,
                    ),
                    child: AnimatedScale(
                      scale: _dropHot ? 1.06 : 1.0,
                      duration: VenireMotion.fastEffects,
                      child: Material(
                        key: _closeZoneKey,
                        color: _dropHot
                            ? scheme.error
                            : scheme.errorContainer,
                        elevation: 0,
                shadowColor: Colors.transparent,
                        shape: const StadiumBorder(),
                        child: Padding(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 20,
                            vertical: 12,
                          ),
                          child: Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Icon(
                                Icons.close_rounded,
                                size: 16,
                                color: _dropHot
                                    ? scheme.onError
                                    : scheme.onErrorContainer,
                              ),
                              const SizedBox(width: 8),
                              Text(
                                _dropHot ? '松手关闭该工作区' : '拖到此处关闭工作区',
                                style: textTheme.labelLarge?.copyWith(
                                  fontWeight: FontWeight.bold,
                                  color: _dropHot
                                      ? scheme.onError
                                      : scheme.onErrorContainer,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                    ),
                  ),
                ),
              ),

            if (isBarExpanded && ctrl.overflowOpen && overflowItems.isNotEmpty)
              Align(
                alignment: widget.isPhone
                    ? Alignment.bottomCenter
                    : Alignment.bottomLeft,
                child: SafeArea(
                  child: Padding(
                    padding: EdgeInsets.only(
                      left: widget.hasSideRail && !widget.isPhone
                          ? widget.sideRailInset
                          : 16,
                      right: 16,
                      bottom: 86,
                    ),
                    child: ConstrainedBox(
                      constraints: const BoxConstraints(
                        minWidth: 240,
                        maxWidth: 300,
                        maxHeight: 280,
                      ),
                      child: Material(
                        color: scheme.surfaceContainerLow,
                        elevation: 0,
                shadowColor: Colors.transparent,
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(
                            VenireShapes.extraLarge,
                          ),
                          side: BorderSide(color: scheme.outlineVariant),
                        ),
                        child: Padding(
                          padding: const EdgeInsets.all(12),
                          child: Column(
                            mainAxisSize: MainAxisSize.min,
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Padding(
                                padding: const EdgeInsets.symmetric(
                                  horizontal: 4,
                                ),
                                child: Text(
                                  '更多后台工作区 (${overflowItems.length})',
                                  style: textTheme.labelLarge?.copyWith(
                                    color: scheme.primary,
                                  ),
                                ),
                              ),
                              const SizedBox(height: 8),
                              Flexible(
                                child: ListView.separated(
                                  shrinkWrap: true,
                                  itemCount: overflowItems.length,
                                  separatorBuilder: (_, _) =>
                                      const SizedBox(height: 6),
                                  itemBuilder: (context, index) {
                                    final ws = overflowItems[index];
                                    return Material(
                                      color: scheme.surfaceContainer,
                                      borderRadius: BorderRadius.circular(
                                        VenireShapes.medium,
                                      ),
                                      clipBehavior: Clip.antiAlias,
                                      child: InkWell(
                                        onTap: () => widget.onSelectWorkspace(
                                          ws.workspaceId,
                                        ),
                                        child: Padding(
                                          padding: const EdgeInsets.symmetric(
                                            horizontal: 10,
                                            vertical: 8,
                                          ),
                                          child: Row(
                                            children: [
                                              WorkspaceBubbleAvatar(
                                                workspace: ws,
                                                selected: false,
                                                size: 32,
                                                imageBuilder:
                                                    widget.imageBuilder,
                                              ),
                                              const SizedBox(width: 10),
                                              Expanded(
                                                child: Column(
                                                  crossAxisAlignment:
                                                      CrossAxisAlignment.start,
                                                  mainAxisSize:
                                                      MainAxisSize.min,
                                                  children: [
                                                    Text(
                                                      ws.displayTitle,
                                                      maxLines: 1,
                                                      overflow:
                                                          TextOverflow.ellipsis,
                                                      style:
                                                          textTheme.labelLarge,
                                                    ),
                                                    Text(
                                                      ws.subtitle,
                                                      maxLines: 1,
                                                      overflow:
                                                          TextOverflow.ellipsis,
                                                      style: textTheme
                                                          .labelSmall
                                                          ?.copyWith(
                                                            color: scheme
                                                                .onSurfaceVariant,
                                                          ),
                                                    ),
                                                  ],
                                                ),
                                              ),
                                              TextButton(
                                                onPressed: () =>
                                                    widget.onDismissWorkspace(
                                                      ws.workspaceId,
                                                    ),
                                                child: Text(
                                                  '关闭',
                                                  style: TextStyle(
                                                    color: scheme.error,
                                                  ),
                                                ),
                                              ),
                                            ],
                                          ),
                                        ),
                                      ),
                                    );
                                  },
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                    ),
                  ),
                ),
              ),

            Align(
              alignment: alignment,
              child: SafeArea(
                child: Padding(
                  padding: EdgeInsets.only(
                    left: isPhoneCollapsed ? 16 : startInset,
                    right: isPhoneCollapsed ? 16 : 14,
                    bottom: barBottomPadding,
                  ),
                  child: AnimatedSwitcher(
                    duration: VenireMotion.fastEffects,
                    child: _buildBarForState(context, ctrl),
                  ),
                ),
              ),
            ),

            if (_draggingWorkspace != null)
              Positioned(
                left: _dragOriginInOverlay.dx + _dragOffsetX,
                top: _dragOriginInOverlay.dy + _dragOffsetY,
                child: IgnorePointer(
                  child: Transform.scale(
                    scale: _dropHot ? 0.90 : 1.12,
                    child: Opacity(
                      opacity: _dropHot ? 0.72 : 0.96,
                      child: WorkspaceBubbleTile(
                        workspace: _draggingWorkspace!,
                        selected:
                            ctrl.isWorkspaceFocused &&
                            _draggingWorkspace!.workspaceId ==
                                ctrl.selectedWorkspaceId,
                        showInstanceBadge:
                            ctrl.workspaces
                                .where(
                                  (w) =>
                                      w.artistId.isNotEmpty &&
                                      w.artistId ==
                                          _draggingWorkspace!.artistId,
                                )
                                .length >
                            1,
                        onTap: () {},
                        imageBuilder: widget.imageBuilder,
                      ),
                    ),
                  ),
                ),
              ),
          ],
        );
      },
    );
  }

  Widget _buildBarForState(
    BuildContext context,
    WorkspaceBubbleController ctrl,
  ) {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;

    switch (ctrl.barState) {
      case BubbleBarVisualState.stashed:
        final returnDirectly = ctrl.workspaces.length == 1;
        return Material(
          key: const ValueKey('bubble_bar_stashed'),
          color: scheme.inverseSurface.withValues(alpha: 0.9),
          elevation: 0, shadowColor: Colors.transparent,
          shape: const StadiumBorder(),
          clipBehavior: Clip.antiAlias,
          child: InkWell(
            onTap: () {
              if (returnDirectly) {
                widget.onSelectWorkspace(ctrl.workspaces.first.workspaceId);
              } else {
                ctrl.setBarState(BubbleBarVisualState.collapsed);
              }
            },
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Container(
                    width: 26,
                    height: 4,
                    decoration: BoxDecoration(
                      color: scheme.inverseSurface.withValues(alpha: 0.78),
                      borderRadius: BorderRadius.circular(999),
                    ),
                  ),
                  const SizedBox(width: 8),
                  Text(
                    '${ctrl.workspaces.length}',
                    style: textTheme.labelSmall?.copyWith(
                      fontWeight: FontWeight.bold,
                      color: scheme.inverseSurface,
                    ),
                  ),
                ],
              ),
            ),
          ),
        );

      case BubbleBarVisualState.collapsed:
        if (widget.isPhone) {
          return FloatingWorkspaceBubbleButton(
            key: const ValueKey('bubble_bar_phone_collapsed'),
            controller: ctrl,
            imageBuilder: widget.imageBuilder,
          );
        }
        final visible = ctrl.visibleCollapsedBubbles();
        final extra = math.max(0, ctrl.workspaces.length - visible.length);
        final returnDirectly = ctrl.workspaces.length == 1;
        return GestureDetector(
          key: const ValueKey('bubble_bar_desktop_collapsed'),
          onTap: () {
            if (returnDirectly) {
              widget.onSelectWorkspace(visible.first.workspaceId);
            } else {
              ctrl.setBarState(BubbleBarVisualState.expanded);
            }
          },
          child: Padding(
            padding: const EdgeInsets.all(2),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                SizedBox(
                  width: 42 + math.max(0, visible.length - 1) * 32.0,
                  height: 42,
                  child: Stack(
                    children: [
                      for (var i = 0; i < visible.length; i++)
                        Positioned(
                          left: i * 32.0,
                          child: WorkspaceBubbleAvatar(
                            workspace: visible[i],
                            selected:
                                ctrl.isWorkspaceFocused &&
                                visible[i].workspaceId ==
                                    ctrl.selectedWorkspaceId,
                            size: 42,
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
                      horizontal: 8,
                      vertical: 4,
                    ),
                    decoration: BoxDecoration(
                      color: scheme.primaryContainer,
                      borderRadius: BorderRadius.circular(999),
                    ),
                    child: Text(
                      '+$extra',
                      style: textTheme.labelSmall?.copyWith(
                        fontWeight: FontWeight.bold,
                        color: scheme.onPrimaryContainer,
                      ),
                    ),
                  ),
                ],
              ],
            ),
          ),
        );

      case BubbleBarVisualState.expanded:
        final visible = ctrl.visibleExpandedBubbles();
        final overflowCount = ctrl.overflowWorkspaces().length;
        return Material(
          key: const ValueKey('bubble_bar_expanded'),
          color: scheme.surfaceContainer,
          elevation: 0,
                shadowColor: Colors.transparent,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(28),
            side: BorderSide(color: scheme.outlineVariant),
          ),
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 7),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                for (final ws in visible) ...[
                  _buildDraggableTile(context, ctrl, ws),
                  const SizedBox(width: 8),
                ],
                if (overflowCount > 0) ...[
                  IconButton.filledTonal(
                    constraints: const BoxConstraints.tightFor(
                      width: 38,
                      height: 38,
                    ),
                    padding: EdgeInsets.zero,
                    onPressed: ctrl.toggleOverflow,
                    icon: Text(
                      '+$overflowCount',
                      style: textTheme.labelMedium?.copyWith(
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                  ),
                  const SizedBox(width: 8),
                ],
                IconButton.filledTonal(
                  tooltip: '返回发现流打开新画师',
                  constraints: const BoxConstraints.tightFor(
                    width: 38,
                    height: 38,
                  ),
                  padding: EdgeInsets.zero,
                  iconSize: 18,
                  onPressed: widget.onOpenDiscoverFeed,
                  icon: const Icon(Icons.add_rounded),
                ),
                const SizedBox(width: 8),
                IconButton.filledTonal(
                  tooltip: '收起气泡栏（不关闭工作区）',
                  constraints: const BoxConstraints.tightFor(
                    width: 38,
                    height: 38,
                  ),
                  padding: EdgeInsets.zero,
                  iconSize: 18,
                  onPressed: () => ctrl.setBarState(
                    widget.isPhone || widget.hasSideRail
                        ? BubbleBarVisualState.collapsed
                        : BubbleBarVisualState.stashed,
                  ),
                  icon: const Icon(Icons.keyboard_arrow_down_rounded),
                ),
              ],
            ),
          ),
        );
    }
  }

  Widget _buildDraggableTile(
    BuildContext context,
    WorkspaceBubbleController ctrl,
    WorkspaceBubbleItem ws,
  ) {
    final isSelected =
        ctrl.isWorkspaceFocused && ws.workspaceId == ctrl.selectedWorkspaceId;
    final isDragging = _draggingWorkspace?.workspaceId == ws.workspaceId;
    final sameArtistCount = ws.artistId.isEmpty
        ? 1
        : ctrl.workspaces.where((w) => w.artistId == ws.artistId).length;

    return Builder(
      builder: (tileContext) => GestureDetector(
        onPanStart: (details) {
          final tileBox = tileContext.findRenderObject() as RenderBox?;
          final overlayBox =
              _overlayKey.currentContext?.findRenderObject() as RenderBox?;
          var origin = Offset.zero;
          if (tileBox != null && overlayBox != null) {
            origin = overlayBox.globalToLocal(
              tileBox.localToGlobal(Offset.zero),
            );
          }
          setState(() {
            _draggingWorkspace = ws;
            _dragOriginInOverlay = origin;
            _dragOffsetX = 0;
            _dragOffsetY = 0;
            _dropHot = false;
          });
        },
        onPanUpdate: (details) {
          setState(() {
            _dragOffsetX += details.delta.dx;
            _dragOffsetY += details.delta.dy;
            _dropHot = _hitCloseZone(details.globalPosition);
          });
        },
        onPanEnd: (_) {
          final shouldDismiss = _dropHot;
          final targetId = ws.workspaceId;
          setState(() {
            _draggingWorkspace = null;
            _dragOffsetX = 0;
            _dragOffsetY = 0;
            _dropHot = false;
          });
          if (shouldDismiss) {
            widget.onDismissWorkspace(targetId);
          }
        },
        onPanCancel: () {
          setState(() {
            _draggingWorkspace = null;
            _dragOffsetX = 0;
            _dragOffsetY = 0;
            _dropHot = false;
          });
        },
        child: Opacity(
          opacity: isDragging ? 0.25 : 1.0,
          child: WorkspaceBubbleTile(
            workspace: ws,
            selected: isSelected,
            showInstanceBadge: sameArtistCount > 1,
            onTap: () => widget.onSelectWorkspace(ws.workspaceId),
            imageBuilder: widget.imageBuilder,
          ),
        ),
      ),
    );
  }
}
