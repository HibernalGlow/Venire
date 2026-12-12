import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:venire_design_system/venire_design_system.dart';

import 'bubble_controller.dart';
import 'workspace_bubble_avatar.dart';
import 'workspace_bubble_drag_dismiss.dart';

/// 1:1 对齐 Ptilo `PtiloTopBarWorkspaceBubble.kt` 与 `PtiloTopBarWorkspaceBubbleComponents.kt`（M3E 表现力升级版）：
/// - 收起态：采用超椭圆 tonal 胶囊容器承载最多 2 个叠放头像 + `+extra` 计数角标与展开指示，
///   高度与顶栏 `ConnectedButtonGroup` 对齐，支持按压圆角形变与左右滑动 >= 24dp 直接快切工作区；
/// - 原地展开：通过全屏透明 `OverlayEntry` 在顶栏气泡下方就地弹出 M3E 悬浮面板，
///   内部操作按钮使用 `ConnectedButtonGroup`（竖屏纵向连接、横屏横向连接）；
/// - 拖拽关闭：直接从面板拖出气泡，在外侧弹出红色超椭圆删除区（竖屏在左侧，横屏在下方），松手销毁。
class TopBarInPlaceWorkspaceBubble extends StatefulWidget {
  const TopBarInPlaceWorkspaceBubble({
    super.key,
    required this.controller,
    this.allowInPlaceExpand = true,
    this.onOpenDiscoverFeed,
    this.onSelectWorkspace,
    this.onDismissWorkspace,
    this.imageBuilder,
  });

  final WorkspaceBubbleController controller;
  final bool allowInPlaceExpand;
  final VoidCallback? onOpenDiscoverFeed;
  final ValueChanged<String>? onSelectWorkspace;
  final ValueChanged<String>? onDismissWorkspace;
  final BubbleAvatarImageBuilder? imageBuilder;

  @override
  State<TopBarInPlaceWorkspaceBubble> createState() =>
      _TopBarInPlaceWorkspaceBubbleState();
}

class _TopBarInPlaceWorkspaceBubbleState
    extends State<TopBarInPlaceWorkspaceBubble> {
  final GlobalKey _anchorKey = GlobalKey();
  OverlayEntry? _overlayEntry;
  double _dragAccumulatedX = 0;
  bool _swipeTriggered = false;
  bool _pressed = false;
  String? _draggingCollapsedWorkspaceId;

  @override
  void initState() {
    super.initState();
    widget.controller.addListener(_syncOverlay);
  }

  @override
  void didUpdateWidget(covariant TopBarInPlaceWorkspaceBubble oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.controller != widget.controller) {
      oldWidget.controller.removeListener(_syncOverlay);
      widget.controller.addListener(_syncOverlay);
    }
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) _syncOverlay();
    });
  }

  @override
  void dispose() {
    widget.controller.removeListener(_syncOverlay);
    _removeOverlay();
    super.dispose();
  }

  bool get _shouldShowOverlay =>
      widget.allowInPlaceExpand &&
      widget.controller.workspaces.isNotEmpty &&
      widget.controller.barState == BubbleBarVisualState.expanded;

  void _syncOverlay() {
    if (!mounted) return;
    if (_shouldShowOverlay) {
      if (_overlayEntry == null) {
        _insertOverlay();
      } else {
        _overlayEntry!.markNeedsBuild();
      }
    } else {
      _removeOverlay();
    }
  }

  void _insertOverlay() {
    final overlay =
        Overlay.maybeOf(context) ?? Overlay.maybeOf(context, rootOverlay: true);
    if (overlay == null) return;
    _overlayEntry = OverlayEntry(
      builder: (overlayContext) => _TopBarInPlaceOverlayLayer(
        anchorKey: _anchorKey,
        controller: widget.controller,
        imageBuilder: widget.imageBuilder,
        onOpenDiscoverFeed: () {
          widget.controller.setBarState(BubbleBarVisualState.collapsed);
          if (widget.onOpenDiscoverFeed != null) {
            widget.onOpenDiscoverFeed!();
          } else {
            widget.controller.collapseToFeed();
          }
        },
        onSelectWorkspace: (id) {
          widget.controller.setBarState(BubbleBarVisualState.collapsed);
          if (widget.onSelectWorkspace != null) {
            widget.onSelectWorkspace!(id);
          } else {
            widget.controller.selectWorkspace(id, collapseBar: true);
          }
        },
        onDismissWorkspace: (id) {
          if (widget.onDismissWorkspace != null) {
            widget.onDismissWorkspace!(id);
          } else {
            widget.controller.dismissWorkspace(id);
          }
          if (widget.controller.workspaces.isEmpty) {
            widget.controller.setBarState(BubbleBarVisualState.collapsed);
          }
        },
        onCollapse: () =>
            widget.controller.setBarState(BubbleBarVisualState.collapsed),
      ),
    );
    overlay.insert(_overlayEntry!);
  }

  void _removeOverlay() {
    _overlayEntry?.remove();
    _overlayEntry = null;
  }

  void _dismissWorkspace(String id) {
    if (widget.onDismissWorkspace != null) {
      widget.onDismissWorkspace!(id);
    } else {
      widget.controller.dismissWorkspace(id);
    }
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
    } else if (widget.allowInPlaceExpand) {
      ctrl.toggleBarExpanded();
    } else if (ctrl.workspaces.length == 1) {
      if (widget.onOpenDiscoverFeed != null) {
        widget.onOpenDiscoverFeed!();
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
            ? (!isFocused
                  ? '返回工作区：${ctrl.workspaces.first.displayTitle}'
                  : '工作区入口（点击原地展开工具条，滑动切换）：${ctrl.workspaces.first.displayTitle}')
            : '工作区入口（点击原地展开工具条，滑动切换），共 ${ctrl.workspaces.length} 个';

        final bgColor = isExpanded
            ? scheme.primaryContainer
            : isFocused
            ? scheme.secondaryContainer
            : scheme.surfaceContainerHigh;
        final borderColor = isExpanded || isFocused
            ? scheme.primary.withValues(alpha: 0.35)
            : scheme.outlineVariant.withValues(alpha: 0.45);
        final fgColor = isExpanded
            ? scheme.onPrimaryContainer
            : isFocused
            ? scheme.onSecondaryContainer
            : scheme.onSurfaceVariant;

        return Semantics(
          button: true,
          label: semanticLabel,
          child: AnimatedScale(
            scale: _pressed ? 0.94 : 1.0,
            duration: VenireMotion.fastEffects,
            curve: VenireMotion.fastSpatialCurve,
            child: GestureDetector(
              key: _anchorKey,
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
                padding: const EdgeInsets.only(left: 5, right: 6),
                decoration: ShapeDecoration(
                  color: bgColor,
                  shape: RoundedSuperellipseBorder(
                    borderRadius: BorderRadius.circular(
                      _pressed ? 12.0 : (isExpanded ? 14.0 : VenireShapes.full),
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
                                'top_bar_workspace_bubble_${visible[i].workspaceId}',
                              ),
                              left: i * 20.0,
                              child: WorkspaceBubbleDragDismiss(
                                direction: WorkspaceBubbleDismissDirection.down,
                                onDraggingChanged: (dragging) {
                                  if (!mounted) return;
                                  setState(() {
                                    _draggingCollapsedWorkspaceId = dragging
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
                                          _draggingCollapsedWorkspaceId,
                                  instanceOrdinal: workspaceInstanceOrdinal(
                                    visible[i],
                                    ctrl.workspaces,
                                  ),
                                  onTap: () {},
                                  imageBuilder: widget.imageBuilder,
                                ),
                                child: WorkspaceBubbleAvatar(
                                  workspace: visible[i],
                                  selected:
                                      (isFocused &&
                                          visible[i].workspaceId ==
                                              ctrl.selectedWorkspaceId) ||
                                      visible[i].workspaceId ==
                                          _draggingCollapsedWorkspaceId,
                                  size: 30,
                                  instanceOrdinal: workspaceInstanceOrdinal(
                                    visible[i],
                                    ctrl.workspaces,
                                  ),
                                  imageBuilder: widget.imageBuilder,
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
                    ] else if (widget.allowInPlaceExpand && isFocused) ...[
                      const SizedBox(width: 2),
                      AnimatedRotation(
                        turns: isExpanded ? 0.5 : 0.0,
                        duration: VenireMotion.fastEffects,
                        curve: VenireMotion.fastSpatialCurve,
                        child: GlyphIcon(
                          AppGlyphs.chevronDown,
                          size: 16,
                          color: fgColor,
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

class _TopBarInPlaceOverlayLayer extends StatefulWidget {
  const _TopBarInPlaceOverlayLayer({
    required this.anchorKey,
    required this.controller,
    required this.onOpenDiscoverFeed,
    required this.onSelectWorkspace,
    required this.onDismissWorkspace,
    required this.onCollapse,
    this.imageBuilder,
  });

  final GlobalKey anchorKey;
  final WorkspaceBubbleController controller;
  final VoidCallback onOpenDiscoverFeed;
  final ValueChanged<String> onSelectWorkspace;
  final ValueChanged<String> onDismissWorkspace;
  final VoidCallback onCollapse;
  final BubbleAvatarImageBuilder? imageBuilder;

  @override
  State<_TopBarInPlaceOverlayLayer> createState() =>
      _TopBarInPlaceOverlayLayerState();
}

class _TopBarInPlaceOverlayLayerState
    extends State<_TopBarInPlaceOverlayLayer> {
  final GlobalKey _overlayKey = GlobalKey();
  final GlobalKey _closeZoneKey = GlobalKey();

  WorkspaceBubbleItem? _draggingWorkspace;
  Offset _dragOriginInOverlay = Offset.zero;
  double _dragOffsetX = 0;
  double _dragOffsetY = 0;
  bool _dropHot = false;

  Rect _anchorRect(Size overlaySize, RenderBox? overlayBox) {
    final box =
        widget.anchorKey.currentContext?.findRenderObject() as RenderBox?;
    if (box != null && box.hasSize && box.attached) {
      final topLeft = box.localToGlobal(Offset.zero, ancestor: overlayBox);
      return topLeft & box.size;
    }
    return Rect.fromLTWH(math.max(8.0, overlaySize.width - 72), 12, 64, 40);
  }

  bool _hitCloseZone(Offset globalPointer, bool isHorizontal) {
    final box = _closeZoneKey.currentContext?.findRenderObject() as RenderBox?;
    if (box != null && box.hasSize && box.attached) {
      final topLeft = box.localToGlobal(Offset.zero);
      final rect = Rect.fromLTWH(
        topLeft.dx - 20,
        topLeft.dy - 20,
        box.size.width + 40,
        box.size.height + 40,
      );
      if (rect.contains(globalPointer)) return true;
    }
    return isHorizontal ? _dragOffsetY >= 48 : _dragOffsetX <= -48;
  }

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: widget.controller,
      builder: (context, _) {
        final ctrl = widget.controller;
        if (ctrl.workspaces.isEmpty) return const SizedBox.shrink();

        final overlayBox =
            Overlay.maybeOf(context)?.context.findRenderObject() as RenderBox?;
        final size =
            overlayBox != null && overlayBox.attached && overlayBox.hasSize
            ? overlayBox.size
            : MediaQuery.sizeOf(context);
        final isHorizontal = size.width >= 600 || size.width > size.height;
        final anchor = _anchorRect(size, overlayBox);
        final scheme = Theme.of(context).colorScheme;
        final textTheme = Theme.of(context).textTheme;
        final overflowItems = ctrl.overflowWorkspaces();
        final maxTopY = math.max(8.0, size.height - 100.0);
        final topY = (anchor.bottom + 8).clamp(8.0, maxTopY);
        final maxRightInset = math.max(8.0, size.width - 64.0);
        final rightInset = (size.width - anchor.right).clamp(
          8.0,
          maxRightInset,
        );

        return Material(
          key: _overlayKey,
          type: MaterialType.transparency,
          child: Stack(
            children: [
              // 点击空白区域收起面板
              Positioned.fill(
                child: GestureDetector(
                  behavior: HitTestBehavior.opaque,
                  onTap: widget.onCollapse,
                  child: const SizedBox.expand(),
                ),
              ),

              // M3E 悬浮工作区面板（右缘紧贴顶栏气泡右缘，竖屏向下、横屏向左展开）
              Positioned(
                top: topY,
                right: rightInset,
                child: TweenAnimationBuilder<double>(
                  tween: Tween(begin: 0.92, end: 1.0),
                  duration: VenireMotion.fastEffects,
                  curve: VenireMotion.fastSpatialCurve,
                  builder: (context, scale, child) => Transform.scale(
                    scale: scale,
                    alignment: Alignment.topRight,
                    child: child,
                  ),
                  child: isHorizontal
                      ? Column(
                          mainAxisSize: MainAxisSize.min,
                          crossAxisAlignment: CrossAxisAlignment.end,
                          children: [
                            _buildToolbar(context, ctrl, isHorizontal: true),
                            if (ctrl.overflowOpen &&
                                overflowItems.isNotEmpty) ...[
                              const SizedBox(height: 8),
                              _buildOverflowCard(context, overflowItems),
                            ],
                            if (_draggingWorkspace != null) ...[
                              const SizedBox(height: 12),
                              _buildDeleteZone(scheme, textTheme),
                            ],
                          ],
                        )
                      : Row(
                          mainAxisSize: MainAxisSize.min,
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            if (_draggingWorkspace != null) ...[
                              Padding(
                                padding: const EdgeInsets.only(top: 12),
                                child: _buildDeleteZone(scheme, textTheme),
                              ),
                              const SizedBox(width: 12),
                            ],
                            if (ctrl.overflowOpen &&
                                overflowItems.isNotEmpty) ...[
                              _buildOverflowCard(context, overflowItems),
                              const SizedBox(width: 8),
                            ],
                            _buildToolbar(context, ctrl, isHorizontal: false),
                          ],
                        ),
                ),
              ),

              // 顶层拖拽幻影（无任何容器裁剪）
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
                          instanceOrdinal: workspaceInstanceOrdinal(
                            _draggingWorkspace!,
                            ctrl.workspaces,
                          ),
                          onTap: () {},
                          imageBuilder: widget.imageBuilder,
                        ),
                      ),
                    ),
                  ),
                ),
            ],
          ),
        );
      },
    );
  }

  Widget _buildDeleteZone(ColorScheme scheme, TextTheme textTheme) {
    return AnimatedScale(
      scale: _dropHot ? 1.06 : 1.0,
      duration: VenireMotion.fastEffects,
      curve: VenireMotion.fastSpatialCurve,
      child: Material(
        key: _closeZoneKey,
        color: _dropHot ? scheme.error : scheme.errorContainer,
        elevation: _dropHot ? 8 : 4,
        shadowColor: scheme.error.withValues(alpha: 0.28),
        shape: RoundedSuperellipseBorder(
          borderRadius: BorderRadius.circular(
            _dropHot ? VenireShapes.large : VenireShapes.full,
          ),
        ),
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              VenireAutoGlyphIcon.fromIconData(
                _dropHot ? Icons.delete_rounded : Icons.close_rounded,
                size: 16,
                color: _dropHot ? scheme.onError : scheme.onErrorContainer,
              ),
              const SizedBox(width: 8),
              Text(
                _dropHot ? '松手关闭该工作区' : '拖到此处关闭工作区',
                style: textTheme.labelLarge?.copyWith(
                  fontWeight: FontWeight.w700,
                  color: _dropHot ? scheme.onError : scheme.onErrorContainer,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildToolbar(
    BuildContext context,
    WorkspaceBubbleController ctrl, {
    required bool isHorizontal,
  }) {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;
    final visible = ctrl.visibleExpandedBubbles();
    final overflowCount = ctrl.overflowWorkspaces().length;

    final tiles = <Widget>[
      for (final ws in visible)
        _buildDraggableTile(context, ctrl, ws, isHorizontal: isHorizontal),
    ];

    final divider = isHorizontal
        ? Container(
            width: 1,
            height: 26,
            margin: const EdgeInsets.symmetric(horizontal: 2),
            color: scheme.outlineVariant.withValues(alpha: 0.45),
          )
        : Container(
            width: 28,
            height: 1,
            margin: const EdgeInsets.symmetric(vertical: 2),
            color: scheme.outlineVariant.withValues(alpha: 0.45),
          );

    // M3E 连续按钮组承载操作区（溢出展开 + 新建工作区 + 收起面板）
    final actionGroupItems = <ConnectedButtonItem>[
      if (overflowCount > 0)
        ConnectedButtonItem(
          tooltip: '展开更多工作区 (+$overflowCount)',
          selected: ctrl.overflowOpen,
          label: Text(
            '+$overflowCount',
            style: textTheme.labelMedium?.copyWith(fontWeight: FontWeight.w800),
          ),
          onPressed: ctrl.toggleOverflow,
        ),
      ConnectedButtonItem(
        tooltip: '返回主界面打开新工作区',
        icon: const GlyphIcon(AppGlyphs.add),
        onPressed: widget.onOpenDiscoverFeed,
      ),
      ConnectedButtonItem(
        tooltip: '收起工作区工具条',
        icon: VenireAutoGlyphIcon.fromIconData(
          isHorizontal
              ? Icons.keyboard_arrow_down_rounded
              : Icons.keyboard_arrow_up_rounded,
        ),
        onPressed: widget.onCollapse,
      ),
    ];

    Widget actionGroup = ConnectedButtonGroup(
      direction: isHorizontal ? Axis.horizontal : Axis.vertical,
      size: ConnectedButtonSize.s,
      height: 38,
      style: ConnectedButtonStyle.tonal,
      spacing: 2.0,
      items: actionGroupItems,
    );
    if (!isHorizontal) {
      actionGroup = SizedBox(width: 44, child: actionGroup);
    }

    return Material(
      key: const ValueKey('top_bar_inplace_workspace_toolbar'),
      color: scheme.surfaceContainerHigh,
      elevation: 6,
      shadowColor: scheme.shadow.withValues(alpha: 0.18),
      shape: RoundedSuperellipseBorder(
        borderRadius: BorderRadius.circular(28),
        side: BorderSide(color: scheme.outlineVariant.withValues(alpha: 0.5)),
      ),
      child: Padding(
        padding: EdgeInsets.symmetric(
          horizontal: isHorizontal ? 8 : 6,
          vertical: isHorizontal ? 6 : 8,
        ),
        child: isHorizontal
            ? Row(
                mainAxisSize: MainAxisSize.min,
                children: _spaced([...tiles, divider, actionGroup], 8, true),
              )
            : Column(
                mainAxisSize: MainAxisSize.min,
                children: _spaced([...tiles, divider, actionGroup], 8, false),
              ),
      ),
    );
  }

  Widget _buildDraggableTile(
    BuildContext context,
    WorkspaceBubbleController ctrl,
    WorkspaceBubbleItem ws, {
    required bool isHorizontal,
  }) {
    final isSelected =
        ctrl.isWorkspaceFocused && ws.workspaceId == ctrl.selectedWorkspaceId;
    final isDragging = _draggingWorkspace?.workspaceId == ws.workspaceId;
    final instanceOrdinal = workspaceInstanceOrdinal(ws, ctrl.workspaces);

    return Builder(
      builder: (tileContext) => GestureDetector(
        onPanStart: (_) {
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
            _dropHot = _hitCloseZone(details.globalPosition, isHorizontal);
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
          if (shouldDismiss) widget.onDismissWorkspace(targetId);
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
            instanceOrdinal: instanceOrdinal,
            onTap: () => widget.onSelectWorkspace(ws.workspaceId),
            imageBuilder: widget.imageBuilder,
          ),
        ),
      ),
    );
  }

  Widget _buildOverflowCard(
    BuildContext context,
    List<WorkspaceBubbleItem> overflowItems,
  ) {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;
    return ConstrainedBox(
      constraints: const BoxConstraints(
        minWidth: 220,
        maxWidth: 276,
        maxHeight: 260,
      ),
      child: VenireSurfaceCard(
        variant: VenireSurfaceVariant.elevated,
        borderRadius: BorderRadius.circular(VenireShapes.extraLarge),
        side: BorderSide(color: scheme.outlineVariant.withValues(alpha: 0.6)),
        padding: const EdgeInsets.all(12),
        pressFeedback: false,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                GlyphIcon(
                  AppGlyphs.apps,
                  fill: 1.0,
                  size: 15,
                  color: scheme.primary,
                ),
                const SizedBox(width: 6),
                Expanded(
                  child: Text(
                    '更多后台工作区',
                    style: textTheme.labelLarge?.copyWith(
                      fontWeight: FontWeight.w700,
                      color: scheme.onSurface,
                    ),
                  ),
                ),
                VenireBadge(label: '${overflowItems.length}', compact: true),
              ],
            ),
            const SizedBox(height: 8),
            Flexible(
              child: ListView.separated(
                shrinkWrap: true,
                itemCount: overflowItems.length,
                separatorBuilder: (_, _) => const SizedBox(height: 6),
                itemBuilder: (context, index) {
                  final ws = overflowItems[index];
                  return VenireInteractiveSurface(
                    radius: VenireShapes.medium,
                    pressedRadius: VenireShapes.small,
                    color: scheme.surfaceContainerLow,
                    padding: const EdgeInsets.symmetric(
                      horizontal: 8,
                      vertical: 6,
                    ),
                    onTap: () => widget.onSelectWorkspace(ws.workspaceId),
                    child: Row(
                      children: [
                        WorkspaceBubbleAvatar(
                          workspace: ws,
                          selected: false,
                          size: 28,
                          imageBuilder: widget.imageBuilder,
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: Text(
                            ws.displayTitle,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: textTheme.labelMedium?.copyWith(
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ),
                        const SizedBox(width: 4),
                        IconButton.filledTonal(
                          tooltip: '关闭 ${ws.displayTitle}',
                          constraints: const BoxConstraints.tightFor(
                            width: 28,
                            height: 28,
                          ),
                          padding: EdgeInsets.zero,
                          iconSize: 15,
                          style: IconButton.styleFrom(
                            backgroundColor: scheme.errorContainer.withValues(
                              alpha: 0.72,
                            ),
                            foregroundColor: scheme.onErrorContainer,
                          ),
                          onPressed: () =>
                              widget.onDismissWorkspace(ws.workspaceId),
                          icon: const GlyphIcon(AppGlyphs.close),
                        ),
                      ],
                    ),
                  );
                },
              ),
            ),
          ],
        ),
      ),
    );
  }

  List<Widget> _spaced(List<Widget> items, double gap, bool horizontal) {
    final out = <Widget>[];
    for (var i = 0; i < items.length; i++) {
      if (i > 0) {
        out.add(horizontal ? SizedBox(width: gap) : SizedBox(height: gap));
      }
      out.add(items[i]);
    }
    return out;
  }
}
