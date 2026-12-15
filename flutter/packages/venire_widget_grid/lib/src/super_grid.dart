import 'dart:async';
import 'dart:math' as math;

import 'package:flutter/gestures.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:venire_design_system/venire_design_system.dart';

import 'card_layout_scope.dart';
import 'card_resize_handle.dart';
import 'grid.dart';
import 'motion_grid.dart';

typedef CardResizeCallback = void Function(
  Key key,
  int widthSpan,
  int heightSpan,
);
typedef CardFreeResizeCallback = void Function(
  Key key,
  int widthSpan,
  int heightSpan,
  double heightDp,
);
typedef CardRemoveCallback = void Function(Key key);

typedef _CardDrag = ({Key cardKey, Object session});

/// 标题拖动排序、卡片内尺寸手柄与局部尺寸预览。
class SuperGrid extends StatefulWidget {
  const SuperGrid({
    super.key,
    required this.children,
    this.editing = false,
    this.crossAxisCount = 4,
    this.mainAxisSpacing = 8,
    this.crossAxisSpacing = 8,
    this.mainAxisExtent = 96,
    this.onChanged,
    this.onResizeCard,
    this.onResizeCardFree,
    this.onRemoveCard,
    this.canRemoveCard,
    this.minimumCardWidth,
    this.minimumCardHeight,
    this.maxHeightSpan,
    this.onToggleEditing,
    this.hiddenCards = const <HiddenCardEntry>[],
    this.onRestoreCard,
    this.isFillingRemainingHeight,
    this.onFillRemainingHeight,
  });

  final List<GridItem> children;
  final bool editing;
  final double mainAxisSpacing;
  final double crossAxisSpacing;
  final double mainAxisExtent;
  final int crossAxisCount;
  final ValueChanged<List<GridItem>>? onChanged;
  final CardResizeCallback? onResizeCard;
  final CardFreeResizeCallback? onResizeCardFree;
  final CardRemoveCallback? onRemoveCard;
  final bool Function(Key key)? canRemoveCard;
  final double Function(Key key)? minimumCardWidth;
  final double Function(Key key)? minimumCardHeight;
  final int Function(Key key)? maxHeightSpan;
  final VoidCallback? onToggleEditing;
  final List<HiddenCardEntry> hiddenCards;
  final ValueChanged<String>? onRestoreCard;
  final bool Function(Key key)? isFillingRemainingHeight;
  final ValueChanged<Key>? onFillRemainingHeight;

  @override
  State<SuperGrid> createState() => SuperGridState();
}

class SuperGridState extends State<SuperGrid> {
  List<GridItem> _items = [];
  final Map<Key, GlobalKey> _cardKeys = {};
  final GlobalKey _gridKey = GlobalKey();
  Object _editSession = Object();
  Key? _dragKey;
  Key? _hoverKey;
  Timer? _hoverTimer;
  Key? _resizeKey;
  Size? _resizeStart;
  Size? _previewSize;
  double _gridWidth = 0;
  double _resizeMaximumWidth = 0;
  Offset _resizeDelta = Offset.zero;

  List<GridItem> get items => List<GridItem>.unmodifiable(_items);

  @override
  void initState() {
    super.initState();
    _items = List.of(widget.children);
  }

  @override
  void didUpdateWidget(SuperGrid oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (!_sameKeys(oldWidget.children, widget.children)) {
      _items = List.of(widget.children);
    } else {
      final latest = {for (final item in widget.children) item.key: item};
      _items = [for (final item in _items) latest[item.key] ?? item];
    }
    final keys = {for (final item in _items) item.key};
    _cardKeys.removeWhere((key, _) => !keys.contains(key));
    if (oldWidget.editing && !widget.editing) {
      // Like CMP's edit interaction, the hover order is only a preview.
      // Finishing edit mode discards it without changing committed placements.
      _editSession = Object();
      if (_dragKey != null) _items = List.of(widget.children);
      _clearDrag();
    } else if (!keys.contains(_dragKey)) {
      _clearDrag();
    }
    if (!widget.editing || !keys.contains(_resizeKey)) _clearResize();
  }

  @override
  void dispose() {
    _hoverTimer?.cancel();
    super.dispose();
  }

  bool _sameKeys(List<GridItem> a, List<GridItem> b) =>
      a.length == b.length &&
      Iterable<int>.generate(a.length).every((i) => a[i].key == b[i].key);

  void _clearDrag() {
    _hoverTimer?.cancel();
    _hoverKey = null;
    _dragKey = null;
  }

  void _clearResize() {
    _resizeKey = null;
    _resizeStart = null;
    _previewSize = null;
    _resizeDelta = Offset.zero;
  }

  bool _isCurrentDrag(_CardDrag drag) =>
      widget.editing && identical(drag.session, _editSession);

  void _scheduleHover(Key key) {
    if (_dragKey == null || _dragKey == key || _hoverKey == key) return;
    _hoverKey = key;
    _hoverTimer?.cancel();
    _hoverTimer = Timer(const Duration(milliseconds: 100), () {
      if (!mounted || _dragKey == null) return;
      final from = _items.indexWhere((item) => item.key == _dragKey);
      final to = _items.indexWhere((item) => item.key == key);
      if (from < 0 || to < 0) return;
      setState(() {
        final moved = _items.removeAt(from);
        _items.insert(to, moved);
      });
    });
  }

  void _finishDrag(_CardDrag drag) {
    if (!mounted || !_isCurrentDrag(drag) || _dragKey != drag.cardKey) return;
    if (!_sameKeys(_items, widget.children)) {
      widget.onChanged?.call(List.unmodifiable(_items));
    }
    if (mounted) setState(_clearDrag);
  }

  int _widthSpan(GridItem item) =>
      (item.logicalWidthSpan ?? item.crossAxisCellCount).clamp(
        1,
        widget.crossAxisCount,
      );

  int _columnsFor(int span, [Key? key]) {
    final clamped = span.clamp(1, widget.crossAxisCount);
    final minWidth = key == null
        ? 0.0
        : widget.minimumCardWidth?.call(key) ?? 0.0;
    if (minWidth <= 0 || _gridWidth <= 0) return clamped;
    final trackW =
        (_gridWidth + widget.crossAxisSpacing) / widget.crossAxisCount;
    if (trackW <= 0) return clamped;
    final minCols = ((minWidth + widget.crossAxisSpacing) / trackW).ceil();
    return math.max(clamped, minCols).clamp(1, widget.crossAxisCount);
  }

  double _widthForSpan(int span, [Key? key]) =>
      (_gridWidth + widget.crossAxisSpacing) *
          _columnsFor(span, key) /
          widget.crossAxisCount -
      widget.crossAxisSpacing;

  void _startResize(GridItem item) {
    if (!widget.editing) return;
    final render = _cardKeys[item.key]?.currentContext?.findRenderObject();
    if (render is! RenderBox || !render.hasSize) return;
    final grid = _gridKey.currentContext?.findRenderObject();
    if (grid is! RenderBox || !grid.hasSize) return;
    final origin = render.localToGlobal(Offset.zero, ancestor: grid);
    setState(() {
      // 右侧卡片只能拉到面板边缘，避免越过列边界时突然跳到下一行。
      _resizeMaximumWidth = math.max(render.size.width, _gridWidth - origin.dx);
      _resizeKey = item.key;
      _resizeStart = render.size;
      _previewSize = render.size;
      _resizeDelta = Offset.zero;
    });
  }

  void _updateResize(Offset delta) {
    final start = _resizeStart;
    if (_resizeKey == null || start == null) return;
    final minimumWidth = math.min(
      math.max(
        _widthForSpan(1, _resizeKey),
        widget.minimumCardWidth?.call(_resizeKey!) ?? 0,
      ),
      start.width,
    );
    final minimumHeight = math.min(
      widget.minimumCardHeight?.call(_resizeKey!) ?? 96.0,
      start.height,
    );
    final maxSpan = widget.maxHeightSpan?.call(_resizeKey!) ?? 6;
    final maxHeight = math.max(
      start.height,
      math.max(widget.mainAxisExtent * maxSpan, 640.0),
    );
    setState(() {
      _resizeDelta = delta;
      _previewSize = Size(
        (start.width + delta.dx).clamp(minimumWidth, _resizeMaximumWidth),
        (start.height + delta.dy).clamp(minimumHeight, maxHeight),
      );
    });
  }

  void _finishResize({bool cancelled = false}) {
    final key = _resizeKey;
    final preview = _previewSize;
    final item = _items.where((item) => item.key == key).firstOrNull;
    if (!cancelled &&
        key != null &&
        preview != null &&
        item != null &&
        _resizeDelta.distance > 1) {
      final originalLogicalSpan = item.logicalWidthSpan;
      var span = _widthSpan(item);
      if (_resizeDelta.dx.abs() > 1) {
        var distance = (preview.width - _widthForSpan(span, key)).abs();
        for (
          var candidate = 1;
          candidate <= widget.crossAxisCount;
          candidate++
        ) {
          final candidateWidth = _widthForSpan(candidate, key);
          final minimumWidth = math.min(
            widget.minimumCardWidth?.call(key) ?? 0,
            _gridWidth,
          );
          if (candidateWidth < minimumWidth) continue;
          final next = (preview.width - candidateWidth).abs();
          if (next < distance) {
            distance = next;
            span = candidate;
          }
        }
        if (originalLogicalSpan != null &&
            originalLogicalSpan > widget.crossAxisCount &&
            span == widget.crossAxisCount) {
          span = originalLogicalSpan;
        }
      } else if (originalLogicalSpan != null &&
          originalLogicalSpan > widget.crossAxisCount) {
        span = originalLogicalSpan;
      }
      final maxSpan = widget.maxHeightSpan?.call(key) ?? 6;
      final height = _resizeDelta.dy.abs() > 1
          ? ((preview.height + widget.mainAxisSpacing) /
                    (widget.mainAxisExtent + widget.mainAxisSpacing))
                .round()
                .clamp(1, maxSpan)
          : (item.mainAxisCellCount ?? 1).round().clamp(1, maxSpan);
      final snappedHeightDp = ((preview.height / 12.0).round() * 12.0).clamp(
        96.0,
        720.0,
      );
      if (widget.onResizeCardFree != null) {
        widget.onResizeCardFree!(key, span, height, snappedHeightDp);
      } else {
        widget.onResizeCard?.call(key, span, height);
      }
    }
    if (mounted) setState(_clearResize);
  }

  Widget _wrapCard(BuildContext context, GridItem item) {
    final key = item.key!;
    final scheme = Theme.of(context).colorScheme;
    final resizing = _resizeKey == key;
    final dragging = _dragKey == key;
    final preview = resizing ? _previewSize : null;
    final cardKey = _cardKeys.putIfAbsent(key, GlobalKey.new);
    final fillingRemaining =
        widget.isFillingRemainingHeight?.call(key) ?? false;
    final strings = VenireUiStringsScope.of(context);
    final trackW =
        (_gridWidth + widget.crossAxisSpacing) / widget.crossAxisCount;
    final snappedColSpan = preview == null || trackW <= 0
        ? _widthSpan(item)
        : ((preview.width + widget.crossAxisSpacing) / trackW).round().clamp(
            1,
            widget.crossAxisCount,
          );
    final maxRowSpan = widget.maxHeightSpan?.call(key) ?? 4;
    final snappedRowSpan = preview == null
        ? (item.mainAxisCellCount ?? 1).round().clamp(1, maxRowSpan)
        : ((preview.height + widget.mainAxisSpacing) /
                  (widget.mainAxisExtent + widget.mainAxisSpacing))
              .round()
              .clamp(1, maxRowSpan);
    final drag = (cardKey: key, session: _editSession);
    return DragTarget<_CardDrag>(
      onWillAcceptWithDetails: (details) {
        final source = details.data;
        if (!_isCurrentDrag(source) || source.cardKey == key) return false;
        _scheduleHover(key);
        return true;
      },
      onMove: (details) {
        if (_isCurrentDrag(details.data)) _scheduleHover(key);
      },
      onLeave: (source) {
        if (source != null && _isCurrentDrag(source) && _hoverKey == key) {
          _hoverTimer?.cancel();
          _hoverKey = null;
        }
      },
      builder: (context, candidates, rejected) => Stack(
        fit: StackFit.passthrough,
        children: [
          Opacity(
            opacity: dragging ? 0.28 : 1.0,
            child: SizedBox(
              key: cardKey,
              child: CardLayoutScope(
                editing: widget.editing,
                resizing: resizing,
                previewSize: preview,
                dragging: dragging,
                widthSpan: _widthSpan(item),
                heightSpan: (item.mainAxisCellCount ?? 1).round(),
                onHide:
                    widget.onRemoveCard == null ||
                        widget.canRemoveCard?.call(key) == false
                    ? null
                    : () => widget.onRemoveCard!(key),
                onResize: widget.onResizeCard == null
                    ? null
                    : (w, h) => widget.onResizeCard!(key, w, h),
                onToggleEditing: widget.onToggleEditing,
                hiddenCards: widget.hiddenCards,
                onRestoreCard: widget.onRestoreCard,
                fillRemainingHeight: fillingRemaining,
                onFillRemainingHeight: widget.onFillRemainingHeight == null
                    ? null
                    : () => widget.onFillRemainingHeight!(key),
                resizeHandle:
                    widget.editing &&
                        item.mainAxisCellCount != null &&
                        (widget.onResizeCard != null ||
                            widget.onResizeCardFree != null)
                    ? CardResizeHandle(
                        label: preview == null
                            ? strings.dragToResize
                            : '$snappedColSpan列 · ${preview.height.round()}dp',
                        onStart: () => _startResize(item),
                        onUpdate: _updateResize,
                        onEnd: () => _finishResize(),
                        onCancel: () => _finishResize(cancelled: true),
                      )
                    : null,
                wrapHeader: (header, {dragLabel}) => widget.editing
                    ? _CardHeaderDragHandle(
                        drag: drag,
                        dragLabel: dragLabel,
                        onStart: () {
                          if (_isCurrentDrag(drag)) {
                            setState(() => _dragKey = key);
                          }
                        },
                        onEnd: () => _finishDrag(drag),
                        child: header,
                      )
                    : header,
                child: item.child,
              ),
            ),
          ),
          // 实时移动落点预览槽位（Drag-Move Target Ghost Preview）
          if (dragging)
            Positioned.fill(
              child: IgnorePointer(
                child: DecoratedBox(
                  key: ValueKey('super_grid_drop_preview_${key.toString()}'),
                  decoration: ShapeDecoration(
                    color: scheme.primaryContainer.withValues(alpha: 0.26),
                    shape: RoundedSuperellipseBorder(
                      borderRadius: VenireShapes.islandRadius,
                      side: BorderSide(color: scheme.primary, width: 2.0),
                    ),
                  ),
                ),
              ),
            ),
          // 实时尺寸吸附角标预览（Resize Snap Preview Pill）
          if (resizing && preview != null)
            Positioned(
              left: 10,
              bottom: 10,
              child: IgnorePointer(
                child: Container(
                  key: ValueKey('super_grid_resize_badge_${key.toString()}'),
                  padding: const EdgeInsets.symmetric(
                    horizontal: 10,
                    vertical: 4,
                  ),
                  decoration: ShapeDecoration(
                    color: scheme.primary,
                    shape: VenireShapes.pillShape,
                  ),
                  child: Text(
                    widget.onResizeCardFree != null
                        ? '$snappedColSpan 列 · ${((preview.height / 12.0).round() * 12)} dp'
                        : '$snappedColSpan × $snappedRowSpan',
                    style: Theme.of(context).textTheme.labelSmall?.copyWith(
                      color: scheme.onPrimary,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final reduceMotion = MediaQuery.disableAnimationsOf(context);
    return LayoutBuilder(
      builder: (context, constraints) {
        _gridWidth = constraints.maxWidth;
        return MotionGrid(
          key: _gridKey,
          crossAxisCount: widget.crossAxisCount,
          crossAxisSpacing: widget.crossAxisSpacing,
          mainAxisSpacing: widget.mainAxisSpacing,
          mainAxisExtent: widget.mainAxisExtent + widget.mainAxisSpacing,
          duration: (_resizeKey != null || reduceMotion)
              ? Duration.zero
              : VenireMotion.navMorphTransition,
          curve: VenireMotion.standardSpatialCurve,
          children: [
            for (final item in _items)
              GridItem(
                key: item.key,
                crossAxisCellCount:
                    _resizeKey == item.key &&
                        _previewSize != null &&
                        (_gridWidth + widget.crossAxisSpacing) > 0
                    ? math.max(
                        item.crossAxisCellCount,
                        ((_previewSize!.width + widget.crossAxisSpacing) /
                                ((_gridWidth + widget.crossAxisSpacing) /
                                    widget.crossAxisCount))
                            .ceil()
                            .clamp(1, widget.crossAxisCount),
                      )
                    : item.crossAxisCellCount,
                crossAxisExtentOverride: _resizeKey == item.key
                    ? _previewSize?.width
                    : null,
                mainAxisCellCount:
                    _resizeKey == item.key && _previewSize != null
                    ? (_previewSize!.height + widget.mainAxisSpacing) /
                          (widget.mainAxisExtent + widget.mainAxisSpacing)
                    : item.mainAxisCellCount,
                logicalWidthSpan: item.logicalWidthSpan,
                child: _wrapCard(context, item),
              ),
          ],
        );
      },
    );
  }
}

class _CardHeaderDragHandle extends StatefulWidget {
  const _CardHeaderDragHandle({
    required this.drag,
    required this.dragLabel,
    required this.onStart,
    required this.onEnd,
    required this.child,
  });
  final _CardDrag drag;
  final String? dragLabel;
  final VoidCallback onStart;
  final VoidCallback onEnd;
  final Widget child;

  @override
  State<_CardHeaderDragHandle> createState() => _CardHeaderDragHandleState();
}

class _CardHeaderDragHandleState extends State<_CardHeaderDragHandle> {
  bool _pressed = false;

  void _setPressed(bool pressed) {
    // Pointer-up/cancel still follows the original hit test path after Done.
    if (mounted && _pressed != pressed) setState(() => _pressed = pressed);
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final strings = VenireUiStringsScope.of(context);
    final reduceMotion = MediaQuery.disableAnimationsOf(context);
    final child = AnimatedContainer(
      duration: reduceMotion ? Duration.zero : VenireMotion.fastEffects,
      curve: VenireMotion.fastSpatialCurve,
      decoration: ShapeDecoration(
        color: _pressed ? scheme.primaryContainer : Colors.transparent,
        shape: VenireShapes.allShape(10),
      ),
      child: widget.child,
    );
    return MouseRegion(
      cursor: _pressed ? SystemMouseCursors.grabbing : SystemMouseCursors.grab,
      child: Listener(
        onPointerDown: (_) => _setPressed(true),
        onPointerUp: (_) => _setPressed(false),
        onPointerCancel: (_) => _setPressed(false),
        child: Tooltip(
          message: strings.dragTitleToReorder,
          child: LongPressDraggable<_CardDrag>(
            data: widget.drag,
            delay: const Duration(milliseconds: 80),
            maxSimultaneousDrags: 1,
            allowedButtonsFilter: (buttons) => buttons == kPrimaryButton,
            dragAnchorStrategy: pointerDragAnchorStrategy,
            // Never mount the real header (which can carry controls, keys and
            // focus nodes) a second time in the overlay.
            feedback: Material(
              elevation: 8,
              color: scheme.primaryContainer,
              shape: VenireShapes.allShape(VenireShapes.medium),
              child: Padding(
                padding: const EdgeInsets.symmetric(
                  horizontal: 10,
                  vertical: 5,
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    GlyphIcon(
                      AppGlyphs.dragHandle,
                      size: 16,
                      color: scheme.onPrimaryContainer,
                    ),
                    if (widget.dragLabel case final label?) ...[
                      const SizedBox(width: 4),
                      ConstrainedBox(
                        constraints: const BoxConstraints(maxWidth: 160),
                        child: Text(
                          label,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                        ),
                      ),
                    ],
                  ],
                ),
              ),
            ),
            onDragStarted: () {
              HapticFeedback.selectionClick();
              widget.onStart();
            },
            onDragEnd: (_) => widget.onEnd(),
            child: child,
          ),
        ),
      ),
    );
  }
}
