import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:venire_design_system/venire_design_system.dart';

import 'bubble_controller.dart';
import 'workspace_bubble_avatar.dart';

/// 1:1 对齐 Ptilo `PtiloTopBarWorkspaceBubble.kt` 与 `PtiloTopBarWorkspaceBubbleComponents.kt`：
/// - 收起态：紧凑展示最多 2 个 34dp 叠放头像 + `+extra` 角标，左右滑动 >= 24dp 直接快切工作区；
/// - 原地展开：通过全屏透明 `OverlayEntry` 在顶栏气泡下方就地弹出工具条，不跳到底栏；
/// - 自适应方向：竖屏（`width < 600 && height > width`）纵向展开（Column），横屏/平板横向展开（Row）；
/// - 拖拽关闭：直接从工具条拖出气泡，在外侧弹出红色删除区（竖屏在左侧，横屏在下方），松手销毁。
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
    final overlay = Overlay.maybeOf(context, rootOverlay: true);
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

        final semanticLabel = ctrl.workspaces.length == 1
            ? (!ctrl.isWorkspaceFocused
                  ? '返回工作区：${ctrl.workspaces.first.displayTitle}'
                  : '工作区入口（点击原地展开工具条，滑动切换）：${ctrl.workspaces.first.displayTitle}')
            : '工作区入口（点击原地展开工具条，滑动切换），共 ${ctrl.workspaces.length} 个';

        return Semantics(
          button: true,
          label: semanticLabel,
          child: GestureDetector(
            key: _anchorKey,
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

class _TopBarInPlaceOverlayLayerState extends State<_TopBarInPlaceOverlayLayer> {
  final GlobalKey _overlayKey = GlobalKey();
  final GlobalKey _closeZoneKey = GlobalKey();

  WorkspaceBubbleItem? _draggingWorkspace;
  Offset _dragOriginInOverlay = Offset.zero;
  double _dragOffsetX = 0;
  double _dragOffsetY = 0;
  bool _dropHot = false;

  Rect _anchorRect(Size screenSize) {
    final box =
        widget.anchorKey.currentContext?.findRenderObject() as RenderBox?;
    if (box != null && box.hasSize && box.attached) {
      final topLeft = box.localToGlobal(Offset.zero);
      return topLeft & box.size;
    }
    return Rect.fromLTWH(screenSize.width - 72, 12, 64, 40);
  }

  bool _hitCloseZone(Offset globalPointer, bool isHorizontal) {
    final box =
        _closeZoneKey.currentContext?.findRenderObject() as RenderBox?;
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

        final size = MediaQuery.sizeOf(context);
        final isHorizontal = size.width >= 600 || size.width > size.height;
        final anchor = _anchorRect(size);
        final scheme = Theme.of(context).colorScheme;
        final textTheme = Theme.of(context).textTheme;
        final overflowItems = ctrl.overflowWorkspaces();
        final topY = (anchor.bottom + 6).clamp(8.0, size.height - 100.0);
        final rightInset = (size.width - anchor.right).clamp(8.0, size.width - 64.0);

        return Material(
          key: _overlayKey,
          type: MaterialType.transparency,
          child: Stack(
            children: [
              // 点击空白区域收起工具条
              Positioned.fill(
                child: GestureDetector(
                  behavior: HitTestBehavior.opaque,
                  onTap: widget.onCollapse,
                  child: const SizedBox.expand(),
                ),
              ),

              // 工具条主体（右缘紧贴顶栏气泡右缘，竖屏向下、横屏向左展开）
              Positioned(
                top: topY,
                right: rightInset,
                child: isHorizontal
                    ? Column(
                        mainAxisSize: MainAxisSize.min,
                        crossAxisAlignment: CrossAxisAlignment.end,
                        children: [
                          _buildToolbar(context, ctrl, isHorizontal: true),
                          if (ctrl.overflowOpen && overflowItems.isNotEmpty) ...[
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
                          if (ctrl.overflowOpen && overflowItems.isNotEmpty) ...[
                            _buildOverflowCard(context, overflowItems),
                            const SizedBox(width: 8),
                          ],
                          _buildToolbar(context, ctrl, isHorizontal: false),
                        ],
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
          ),
        );
      },
    );
  }

  Widget _buildDeleteZone(ColorScheme scheme, TextTheme textTheme) {
    return AnimatedScale(
      scale: _dropHot ? 1.06 : 1.0,
      duration: VenireMotion.fastEffects,
      child: Material(
        key: _closeZoneKey,
        color: _dropHot ? scheme.error : scheme.errorContainer,
        elevation: 6,
        shape: const StadiumBorder(),
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(
                Icons.close_rounded,
                size: 16,
                color: _dropHot ? scheme.onError : scheme.onErrorContainer,
              ),
              const SizedBox(width: 8),
              Text(
                _dropHot ? '松手关闭该工作区' : '拖到此处关闭工作区',
                style: textTheme.labelLarge?.copyWith(
                  fontWeight: FontWeight.bold,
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
      if (overflowCount > 0)
        IconButton.filledTonal(
          constraints: const BoxConstraints.tightFor(width: 38, height: 38),
          padding: EdgeInsets.zero,
          onPressed: ctrl.toggleOverflow,
          icon: Text(
            '+$overflowCount',
            style: textTheme.labelMedium?.copyWith(fontWeight: FontWeight.bold),
          ),
        ),
    ];

    final divider = isHorizontal
        ? Container(
            width: 1,
            height: 28,
            margin: const EdgeInsets.symmetric(horizontal: 2),
            color: scheme.outlineVariant.withValues(alpha: 0.45),
          )
        : Container(
            width: 32,
            height: 1,
            margin: const EdgeInsets.symmetric(vertical: 2),
            color: scheme.outlineVariant.withValues(alpha: 0.45),
          );

    final actionButtons = <Widget>[
      IconButton.filledTonal(
        tooltip: '返回主界面打开新工作区',
        constraints: const BoxConstraints.tightFor(width: 38, height: 38),
        padding: EdgeInsets.zero,
        iconSize: 18,
        onPressed: widget.onOpenDiscoverFeed,
        icon: const Icon(Icons.add_rounded),
      ),
      IconButton.filledTonal(
        tooltip: '收起工作区工具条',
        constraints: const BoxConstraints.tightFor(width: 38, height: 38),
        padding: EdgeInsets.zero,
        iconSize: 18,
        onPressed: widget.onCollapse,
        icon: Icon(
          isHorizontal
              ? Icons.keyboard_arrow_down_rounded
              : Icons.keyboard_arrow_up_rounded,
        ),
      ),
    ];

    return Material(
      key: const ValueKey('top_bar_inplace_workspace_toolbar'),
      color: scheme.surfaceContainerHigh,
      elevation: 8,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(26),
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
                children: _spaced([...tiles, divider, ...actionButtons], 8, true),
              )
            : Column(
                mainAxisSize: MainAxisSize.min,
                children: _spaced([...tiles, divider, ...actionButtons], 8, false),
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
    final sameArtistCount = ws.artistId.isEmpty
        ? 1
        : ctrl.workspaces.where((w) => w.artistId == ws.artistId).length;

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
            showInstanceBadge: sameArtistCount > 1,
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
        minWidth: 200,
        maxWidth: 260,
        maxHeight: 240,
      ),
      child: Material(
        color: scheme.surfaceContainer,
        elevation: 8,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(VenireShapes.large),
          side: BorderSide(color: scheme.outlineVariant),
        ),
        child: Padding(
          padding: const EdgeInsets.all(10),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 2),
                child: Text(
                  '更多后台工作区 (${overflowItems.length})',
                  style: textTheme.labelMedium?.copyWith(
                    fontWeight: FontWeight.bold,
                    color: scheme.primary,
                  ),
                ),
              ),
              const SizedBox(height: 6),
              Flexible(
                child: ListView.separated(
                  shrinkWrap: true,
                  itemCount: overflowItems.length,
                  separatorBuilder: (_, _) => const SizedBox(height: 4),
                  itemBuilder: (context, index) {
                    final ws = overflowItems[index];
                    return Material(
                      color: scheme.surfaceContainerHigh,
                      borderRadius: BorderRadius.circular(VenireShapes.medium),
                      clipBehavior: Clip.antiAlias,
                      child: InkWell(
                        onTap: () => widget.onSelectWorkspace(ws.workspaceId),
                        child: Padding(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 8,
                            vertical: 6,
                          ),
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
                                  style: textTheme.labelMedium,
                                ),
                              ),
                              TextButton(
                                onPressed: () =>
                                    widget.onDismissWorkspace(ws.workspaceId),
                                child: Text(
                                  '关闭',
                                  style: textTheme.labelSmall?.copyWith(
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
