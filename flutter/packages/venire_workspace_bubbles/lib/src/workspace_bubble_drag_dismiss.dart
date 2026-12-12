import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:venire_design_system/venire_design_system.dart';

/// The edge from which a dragged workspace bubble is dismissed.
enum WorkspaceBubbleDismissDirection { left, right, up, down }

/// Adds direct drag-to-dismiss behavior to a workspace bubble.
///
/// The wrapper deliberately does not provide tap behavior. Callers keep their
/// existing tap surface inside [child], while this wrapper only competes for a
/// pan once the pointer starts moving. A feedback copy is rendered in the root
/// overlay so a bubble can be dragged outside a clipped sidebar, app bar, or
/// bottom dock.
class WorkspaceBubbleDragDismiss extends StatefulWidget {
  const WorkspaceBubbleDragDismiss({
    super.key,
    required this.child,
    required this.feedbackBuilder,
    required this.onDismiss,
    this.onDraggingChanged,
    this.direction = WorkspaceBubbleDismissDirection.left,
    this.threshold = 64,
    this.enabled = true,
  });

  final Widget child;
  final WidgetBuilder feedbackBuilder;
  final VoidCallback onDismiss;
  final ValueChanged<bool>? onDraggingChanged;
  final WorkspaceBubbleDismissDirection direction;
  final double threshold;
  final bool enabled;

  @override
  State<WorkspaceBubbleDragDismiss> createState() =>
      _WorkspaceBubbleDragDismissState();
}

class _WorkspaceBubbleDragDismissState
    extends State<WorkspaceBubbleDragDismiss> {
  OverlayEntry? _overlayEntry;
  Offset _origin = Offset.zero;
  Offset _offset = Offset.zero;
  Offset _lastPointer = Offset.zero;
  Size _childSize = Size.zero;
  bool _dragging = false;
  bool _dropHot = false;

  @override
  void dispose() {
    _removeOverlay();
    super.dispose();
  }

  void _startDrag(DragStartDetails details) {
    if (!widget.enabled || _dragging) return;
    final box = context.findRenderObject() as RenderBox?;
    if (box == null || !box.hasSize) return;

    _origin = box.localToGlobal(Offset.zero);
    _childSize = box.size;
    _offset = Offset.zero;
    _lastPointer = details.globalPosition;
    _dropHot = false;
    _dragging = true;
    setState(() {});

    widget.onDraggingChanged?.call(true);
  }

  void _updateDrag(DragUpdateDetails details) {
    if (!_dragging) return;
    _offset += details.delta;
    _lastPointer = details.globalPosition;
    final nextDropHot = _isDropHot(_lastPointer);
    if (mounted) {
      setState(() => _dropHot = nextDropHot);
    }
    if (_overlayEntry == null) {
      final overlay = Overlay.maybeOf(context, rootOverlay: true);
      if (overlay != null) {
        _overlayEntry = OverlayEntry(builder: _buildOverlay);
        overlay.insert(_overlayEntry!);
      }
    }
    _overlayEntry?.markNeedsBuild();
  }

  void _finishDrag() {
    if (!_dragging) return;
    final shouldDismiss = _dropHot;
    _removeOverlay();
    if (mounted) {
      setState(() {
        _dragging = false;
        _offset = Offset.zero;
        _dropHot = false;
      });
    }
    widget.onDraggingChanged?.call(false);
    if (shouldDismiss) {
      HapticFeedback.mediumImpact();
      widget.onDismiss();
    }
  }

  void _cancelDrag() {
    if (!_dragging) return;
    _removeOverlay();
    if (mounted) {
      setState(() {
        _dragging = false;
        _offset = Offset.zero;
        _dropHot = false;
      });
    }
    widget.onDraggingChanged?.call(false);
  }

  void _removeOverlay() {
    _overlayEntry?.remove();
    _overlayEntry = null;
  }

  Rect _dismissZoneRect(Size screenSize) {
    const edgeInset = 12.0;
    const zoneWidth = 156.0;
    const zoneHeight = 52.0;
    final centerY = (_origin.dy + _childSize.height / 2).clamp(
      edgeInset + zoneHeight / 2,
      screenSize.height - edgeInset - zoneHeight / 2,
    );
    final centerX = (_origin.dx + _childSize.width / 2).clamp(
      edgeInset + zoneWidth / 2,
      screenSize.width - edgeInset - zoneWidth / 2,
    );

    switch (widget.direction) {
      case WorkspaceBubbleDismissDirection.left:
        return Rect.fromLTWH(
          edgeInset,
          centerY - zoneHeight / 2,
          zoneWidth,
          zoneHeight,
        );
      case WorkspaceBubbleDismissDirection.right:
        return Rect.fromLTWH(
          screenSize.width - edgeInset - zoneWidth,
          centerY - zoneHeight / 2,
          zoneWidth,
          zoneHeight,
        );
      case WorkspaceBubbleDismissDirection.up:
        return Rect.fromLTWH(
          centerX - zoneWidth / 2,
          edgeInset,
          zoneWidth,
          zoneHeight,
        );
      case WorkspaceBubbleDismissDirection.down:
        final top = (_origin.dy + _childSize.height + 20).clamp(
          edgeInset,
          screenSize.height - edgeInset - zoneHeight,
        );
        return Rect.fromLTWH(
          centerX - zoneWidth / 2,
          top,
          zoneWidth,
          zoneHeight,
        );
    }
  }

  bool _isDropHot(Offset pointer) {
    final screenSize = MediaQuery.sizeOf(context);
    final zone = _dismissZoneRect(screenSize).inflate(24);
    if (zone.contains(pointer)) return true;

    final distance = switch (widget.direction) {
      WorkspaceBubbleDismissDirection.left => _origin.dx - pointer.dx,
      WorkspaceBubbleDismissDirection.right => pointer.dx - _origin.dx,
      WorkspaceBubbleDismissDirection.up => _origin.dy - pointer.dy,
      WorkspaceBubbleDismissDirection.down => pointer.dy - _origin.dy,
    };
    return distance >= widget.threshold;
  }

  Widget _buildOverlay(BuildContext overlayContext) {
    final screenSize = MediaQuery.sizeOf(overlayContext);
    final zone = _dismissZoneRect(screenSize);
    final feedbackLeft = _origin.dx + _offset.dx;
    final feedbackTop = _origin.dy + _offset.dy;
    final theme = Theme.of(overlayContext);
    final scheme = theme.colorScheme;
    final textTheme = theme.textTheme;

    return Positioned.fill(
      child: IgnorePointer(
        child: Stack(
          children: [
            Positioned(
              left: feedbackLeft,
              top: feedbackTop,
              child: Transform.scale(
                scale: _dropHot ? 0.9 : 1.08,
                child: Opacity(
                  opacity: _dropHot ? 0.72 : 0.96,
                  child: widget.feedbackBuilder(overlayContext),
                ),
              ),
            ),
            Positioned.fromRect(
              rect: zone,
              child: AnimatedScale(
                scale: _dropHot ? 1.06 : 1.0,
                duration: VenireMotion.fastEffects,
                curve: VenireMotion.fastSpatialCurve,
                child: Material(
                  color: _dropHot ? scheme.error : scheme.errorContainer,
                  elevation: _dropHot ? 8 : 4,
                  shadowColor: scheme.error.withValues(alpha: 0.28),
                  shape: RoundedSuperellipseBorder(
                    borderRadius: BorderRadius.circular(
                      _dropHot ? VenireShapes.large : VenireShapes.full,
                    ),
                  ),
                  child: Center(
                    child: Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 12),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          VenireAutoGlyphIcon.fromIconData(
                            _dropHot
                                ? Icons.delete_rounded
                                : Icons.close_rounded,
                            size: 16,
                            color: _dropHot
                                ? scheme.onError
                                : scheme.onErrorContainer,
                          ),
                          const SizedBox(width: 7),
                          Flexible(
                            child: Text(
                              _dropHot ? '松手关闭工作区' : '拖到此处关闭工作区',
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: textTheme.labelMedium?.copyWith(
                                fontWeight: FontWeight.w700,
                                color: _dropHot
                                    ? scheme.onError
                                    : scheme.onErrorContainer,
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final isVertical =
        widget.direction == WorkspaceBubbleDismissDirection.up ||
        widget.direction == WorkspaceBubbleDismissDirection.down;
    return GestureDetector(
      behavior: HitTestBehavior.opaque,
      onHorizontalDragStart: !widget.enabled || isVertical ? null : _startDrag,
      onHorizontalDragUpdate: !widget.enabled || isVertical
          ? null
          : _updateDrag,
      onHorizontalDragEnd: !widget.enabled || isVertical
          ? null
          : (_) => _finishDrag(),
      onHorizontalDragCancel: !widget.enabled || isVertical
          ? null
          : _cancelDrag,
      onVerticalDragStart: !widget.enabled || !isVertical ? null : _startDrag,
      onVerticalDragUpdate: !widget.enabled || !isVertical ? null : _updateDrag,
      onVerticalDragEnd: !widget.enabled || !isVertical
          ? null
          : (_) => _finishDrag(),
      onVerticalDragCancel: !widget.enabled || !isVertical ? null : _cancelDrag,
      child: Opacity(opacity: _dragging ? 0.24 : 1, child: widget.child),
    );
  }
}
