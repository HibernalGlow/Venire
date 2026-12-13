part of 'venire_dock_renderers.dart';

class _ExpressiveFloatingDock extends StatefulWidget {
  const _ExpressiveFloatingDock({
    required this.destinations,
    required this.selectedIndex,
    required this.onSelected,
    required this.labelMode,
    required this.reduceMotion,
    required this.useSpring,
    required this.reducedDuration,
    this.hub,
    this.hubAnchor = VenireDockAnchor.bottomCenter,
  });

  final List<VenireDockDestination> destinations;
  final int? selectedIndex;
  final ValueChanged<int> onSelected;
  final VenireDockLabelMode labelMode;
  final bool reduceMotion;
  final bool useSpring;
  final Duration reducedDuration;
  final Widget? hub;
  final VenireDockAnchor hubAnchor;

  @override
  State<_ExpressiveFloatingDock> createState() =>
      _ExpressiveFloatingDockState();
}

class _ExpressiveFloatingDockState extends State<_ExpressiveFloatingDock>
    with TickerProviderStateMixin {
  late final AnimationController _slideController = AnimationController(
    vsync: this,
    value: 1.0,
  );

  int? _fromIndex;
  int? _toIndex;

  // ── Drag-to-follow (M3 Expressive: critically damped, no overshoot) ──────
  late final AnimationController _posController = AnimationController.unbounded(
    vsync: this,
  );
  late final AnimationController _liftController = AnimationController(
    vsync: this,
    duration: const Duration(milliseconds: 160),
    reverseDuration: const Duration(milliseconds: 240),
  );
  final GlobalKey _hostKey = GlobalKey();
  bool _dragging = false;
  bool _settling = false;
  int? _settleTarget;
  int _hoverIndex = -1;

  _RenderExpressiveSlidingPill? get _host =>
      _hostKey.currentContext?.findRenderObject()
          as _RenderExpressiveSlidingPill?;

  int get _lastIndex => widget.destinations.length - 1;

  void _onDragStart(DragStartDetails details) {
    final host = _host;
    if (host == null || widget.destinations.isEmpty) return;
    _posController.stop();
    _posController.value = host.fractionForDx(details.localPosition.dx);
    _hoverIndex = _posController.value.round().clamp(0, _lastIndex);
    setState(() {
      _dragging = true;
      _settling = false;
    });
    if (!widget.reduceMotion) _liftController.forward();
    HapticFeedback.selectionClick();
  }

  void _onDragUpdate(DragUpdateDetails details) {
    final host = _host;
    if (host == null || !_dragging) return;
    final p = host.fractionForDx(details.localPosition.dx);
    _posController.value = p;
    final hover = p.round().clamp(0, _lastIndex);
    if (hover != _hoverIndex) {
      HapticFeedback.selectionClick();
      setState(() => _hoverIndex = hover);
    }
  }

  void _finishDrag(double velocityPx) {
    if (!_dragging) return;
    final slotWidth = _host?.averageSlotWidth ?? 64.0;
    final velocitySlots = velocityPx / slotWidth;
    final target = (_posController.value + velocitySlots * 0.08).round().clamp(
      0,
      _lastIndex,
    );
    _dragging = false;
    _settling = true;
    _settleTarget = target;
    _fromIndex = target;
    _toIndex = target;
    _slideController.value = 1.0;
    _liftController.reverse();
    if (widget.reduceMotion || !widget.useSpring) {
      _posController.value = target.toDouble();
      _settling = false;
    } else {
      _posController
          .animateWith(
            SpringSimulation(
              VenireMotion.defaultSpatial,
              _posController.value,
              target.toDouble(),
              velocitySlots,
              snapToEnd: true,
            ),
          )
          .whenComplete(() {
            if (!mounted || _dragging) return;
            setState(() => _settling = false);
          });
    }
    if (target != widget.selectedIndex) widget.onSelected(target);
    setState(() {});
  }

  @override
  void initState() {
    super.initState();
    _fromIndex = widget.selectedIndex;
    _toIndex = widget.selectedIndex;
  }

  @override
  void didUpdateWidget(covariant _ExpressiveFloatingDock oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (_dragging || (_settling && widget.selectedIndex == _settleTarget)) {
      _fromIndex = widget.selectedIndex;
      _toIndex = widget.selectedIndex;
      _slideController.value = 1.0;
      return;
    }
    if (_settling) {
      _posController.stop();
      _settling = false;
    }
    if (oldWidget.selectedIndex != widget.selectedIndex) {
      if (widget.reduceMotion) {
        _fromIndex = widget.selectedIndex;
        _toIndex = widget.selectedIndex;
        _slideController.value = 1.0;
      } else {
        _fromIndex = oldWidget.selectedIndex ?? widget.selectedIndex;
        _toIndex = widget.selectedIndex;
        if (widget.useSpring) {
          _slideController.animateWith(
            SpringSimulation(
              VenireMotion.defaultSpatial,
              0.0,
              1.0,
              0.0,
              snapToEnd: true,
            ),
          );
        } else {
          _slideController.animateTo(
            1.0,
            duration: widget.reducedDuration,
            curve: Curves.easeOutCubic,
          );
        }
      }
    } else if (widget.reduceMotion && _slideController.value != 1.0) {
      _fromIndex = widget.selectedIndex;
      _toIndex = widget.selectedIndex;
      _slideController.value = 1.0;
    }
  }

  @override
  void dispose() {
    _slideController.dispose();
    _posController.dispose();
    _liftController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;

    return SafeArea(
      top: false,
      minimum: const EdgeInsets.only(bottom: 10),
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 12),
        child: Center(
          heightFactor: 1,
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              RepaintBoundary(
                child: Material(
                  color: scheme.primaryContainer,
                  shadowColor: Colors.transparent,
                  elevation: 0,
                  shape: VenireShapes.pillShape,
                  child: Padding(
                    padding: const EdgeInsets.all(8),
                    child: RepaintBoundary(
                      child: GestureDetector(
                        behavior: HitTestBehavior.translucent,
                        dragStartBehavior: DragStartBehavior.down,
                        onHorizontalDragStart: _onDragStart,
                        onHorizontalDragUpdate: _onDragUpdate,
                        onHorizontalDragEnd: (d) =>
                            _finishDrag(d.velocity.pixelsPerSecond.dx),
                        onHorizontalDragCancel: () => _finishDrag(0),
                        child: _ExpressiveSlidingPillHost(
                          key: _hostKey,
                          fromIndex: _fromIndex,
                          toIndex: _toIndex,
                          animation: _slideController,
                          pillColor: scheme.primary,
                          tint: scheme.tertiaryContainer,
                          layers: [for (final item in widget.destinations) item.layers],
                          dragPosition: _posController,
                          dragActive: _dragging || _settling,
                          lift: _liftController,
                          child: Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              for (final (index, destination)
                                  in widget.destinations.indexed)
                                _ExpressiveDockItem(
                                  drag: _dragging || _settling
                                      ? (position: _posController, index: index)
                                      : null,
                                  destination: destination,
                                  selected: widget.selectedIndex == index,
                                  labelMode: widget.labelMode,
                                  reduceMotion: widget.reduceMotion,
                                  useSpring: widget.useSpring,
                                  reducedDuration: widget.reducedDuration,
                                  selectedColor: scheme.primary,
                                  onSelectedColor: scheme.onPrimary,
                                  unselectedColor: scheme.onPrimaryContainer,
                                  labelStyle: textTheme.labelLarge,
                                  onTap: () => widget.onSelected(index),
                                ),
                            ],
                          ),
                        ),
                      ),
                    ),
                  ),
                ),
              ),
              if (widget.hub != null &&
                  widget.hubAnchor == VenireDockAnchor.floatingBeside) ...[
                const SizedBox(width: 10),
                widget.hub!,
              ],
            ],
          ),
        ),
      ),
    );
  }
}

class _ExpressiveSlidingPillHost extends SingleChildRenderObjectWidget {
  const _ExpressiveSlidingPillHost({
    super.key,
    required this.fromIndex,
    required this.toIndex,
    required this.animation,
    required this.pillColor,
    required this.tint,
    required this.layers,
    required this.dragPosition,
    required this.dragActive,
    required this.lift,
    required super.child,
  });

  final int? fromIndex;
  final int? toIndex;
  final Animation<double> animation;
  final Color pillColor;
  final Color tint;
  final List<VenireNavigationLayers?> layers;
  final Animation<double> dragPosition;
  final bool dragActive;
  final Animation<double> lift;

  @override
  _RenderExpressiveSlidingPill createRenderObject(BuildContext context) {
    return _RenderExpressiveSlidingPill(
      fromIndex: fromIndex,
      toIndex: toIndex,
      animation: animation,
      pillColor: pillColor,
      tint: tint,
      layers: layers,
      dragPosition: dragPosition,
      dragActive: dragActive,
      lift: lift,
    );
  }

  @override
  void updateRenderObject(
    BuildContext context,
    _RenderExpressiveSlidingPill renderObject,
  ) {
    renderObject
      ..fromIndex = fromIndex
      ..toIndex = toIndex
      ..animation = animation
      ..pillColor = pillColor
      ..tint = tint
      ..layers = layers
      ..dragPosition = dragPosition
      ..dragActive = dragActive
      ..lift = lift;
  }
}

class _RenderExpressiveSlidingPill extends RenderProxyBox {
  _RenderExpressiveSlidingPill({
    required int? fromIndex,
    required int? toIndex,
    required Animation<double> animation,
    required Color pillColor,
    required Color tint,
    required List<VenireNavigationLayers?> layers,
    required Animation<double> dragPosition,
    required bool dragActive,
    required Animation<double> lift,
  }) : _fromIndex = fromIndex,
       _toIndex = toIndex,
       _animation = animation,
       _pillColor = pillColor,
       _tint = tint,
       _layers = layers,
       _dragPosition = dragPosition,
       _dragActive = dragActive,
       _lift = lift;

  Animation<double> _dragPosition;
  bool _dragActive;
  Animation<double> _lift;
  Color _tint;
  List<VenireNavigationLayers?> _layers;

  set tint(Color value) {
    if (_tint == value) return;
    _tint = value;
    markNeedsPaint();
  }

  set layers(List<VenireNavigationLayers?> value) {
    if (listEquals(_layers, value)) return;
    _layers = value;
    markNeedsPaint();
  }

  void _paintSelection(Canvas canvas, RRect pill, double pulse) {
    canvas.drawRRect(pill, Paint()..color = _pillColor);
    navigationDockHighlight(
      layers: _layers,
      from: _fromIndex,
      to: _toIndex,
      progress: _animation.value.clamp(0.0, 1.0),
      dragPosition: _dragActive ? _dragPosition.value : null,
      tint: _tint,
      energy: false,
      pulse: pulse,
    )?.paintIn(canvas, pill.outerRect);
  }

  set dragPosition(Animation<double> value) {
    if (identical(_dragPosition, value)) return;
    if (attached) _dragPosition.removeListener(markNeedsPaint);
    _dragPosition = value;
    if (attached) _dragPosition.addListener(markNeedsPaint);
    markNeedsPaint();
  }

  set dragActive(bool value) {
    if (_dragActive == value) return;
    _dragActive = value;
    markNeedsPaint();
  }

  set lift(Animation<double> value) {
    if (identical(_lift, value)) return;
    if (attached) _lift.removeListener(markNeedsPaint);
    _lift = value;
    if (attached) _lift.addListener(markNeedsPaint);
    markNeedsPaint();
  }

  List<Rect> _slotRects() {
    final flex = child;
    if (flex is! RenderFlex) return const [];
    final rects = <Rect>[];
    var current = flex.firstChild;
    while (current != null) {
      final pd = current.parentData! as FlexParentData;
      rects.add(pd.offset & current.size);
      current = pd.nextSibling;
    }
    return rects;
  }

  double get averageSlotWidth {
    final rects = _slotRects();
    if (rects.isEmpty) return 64.0;
    return rects.fold<double>(0, (s, r) => s + r.width) / rects.length;
  }

  /// Local x → fractional slot index, rubber-banded ±0.3 slot past the ends.
  double fractionForDx(double dx) {
    final rects = _slotRects();
    if (rects.isEmpty) return 0;
    final lastIndex = rects.length - 1;
    final first = rects.first.center.dx;
    final last = rects.last.center.dx;
    if (dx <= first) {
      final over = (first - dx) / rects.first.width;
      return -0.3 * (1 - 1 / (1 + over * 1.6));
    }
    if (dx >= last) {
      final over = (dx - last) / rects.last.width;
      return lastIndex + 0.3 * (1 - 1 / (1 + over * 1.6));
    }
    for (var i = 0; i < lastIndex; i++) {
      final a = rects[i].center.dx;
      final b = rects[i + 1].center.dx;
      if (dx <= b) return i + (b == a ? 0 : (dx - a) / (b - a));
    }
    return lastIndex.toDouble();
  }

  bool _paintDragPill(Canvas canvas, Offset offset) {
    if (!_dragActive) return false;
    final rects = _slotRects();
    if (rects.isEmpty) return false;
    final lastIndex = rects.length - 1;
    final p = _dragPosition.value;
    Rect base;
    double f = 0;
    if (p <= 0) {
      base = rects.first.shift(Offset(p * rects.first.width * 0.5, 0));
    } else if (p >= lastIndex) {
      base = rects[lastIndex].shift(
        Offset((p - lastIndex) * rects[lastIndex].width * 0.5, 0),
      );
    } else {
      final a = p.floor();
      f = p - a;
      base = Rect.lerp(rects[a], rects[a + 1], f)!;
    }
    final liftT = Curves.easeOutCubic.transform(_lift.value.clamp(0.0, 1.0));
    final between = math.sin(f * math.pi);
    final grow = liftT * 2.0;
    final stretch = between * 5.0;
    final rect = Rect.fromLTRB(
      offset.dx + base.left - grow - stretch,
      offset.dy + base.top - grow + between * 1.0,
      offset.dx + base.right + grow + stretch,
      offset.dy + base.bottom + grow - between * 1.0,
    );
    final rrect = RRect.fromRectAndRadius(
      rect,
      Radius.circular(rect.height / 2),
    );
    if (liftT > 0.01) {
      canvas.drawRRect(
        rrect.shift(const Offset(0, 2)),
        Paint()
          ..color = _pillColor.withValues(alpha: 0.28 * liftT)
          ..maskFilter = const MaskFilter.blur(BlurStyle.normal, 8.0),
      );
    }
    _paintSelection(canvas, rrect, math.max(liftT, between));
    return true;
  }

  int? _fromIndex;
  int? _toIndex;
  Animation<double> _animation;
  Color _pillColor;

  set fromIndex(int? value) {
    if (_fromIndex == value) return;
    _fromIndex = value;
    markNeedsPaint();
  }

  set toIndex(int? value) {
    if (_toIndex == value) return;
    _toIndex = value;
    markNeedsPaint();
  }

  set animation(Animation<double> value) {
    if (identical(_animation, value)) return;
    if (attached) {
      _animation.removeListener(markNeedsPaint);
    }
    _animation = value;
    if (attached) {
      _animation.addListener(markNeedsPaint);
    }
    markNeedsPaint();
  }

  set pillColor(Color value) {
    if (_pillColor == value) return;
    _pillColor = value;
    markNeedsPaint();
  }

  @override
  void attach(PipelineOwner owner) {
    super.attach(owner);
    _animation.addListener(markNeedsPaint);
    _dragPosition.addListener(markNeedsPaint);
    _lift.addListener(markNeedsPaint);
  }

  @override
  void detach() {
    _animation.removeListener(markNeedsPaint);
    _dragPosition.removeListener(markNeedsPaint);
    _lift.removeListener(markNeedsPaint);
    super.detach();
  }

  @override
  void paint(PaintingContext context, Offset offset) {
    if (_paintDragPill(context.canvas, offset)) {
      super.paint(context, offset);
      return;
    }
    final to = _toIndex;
    final flex = child;
    if (to != null && to >= 0 && flex is RenderFlex) {
      Rect? fromRect;
      Rect? toRect;
      var index = 0;
      var current = flex.firstChild;
      while (current != null) {
        final pd = current.parentData! as FlexParentData;
        if (index == _fromIndex) {
          fromRect = pd.offset & current.size;
        }
        if (index == to) {
          toRect = pd.offset & current.size;
        }
        current = pd.nextSibling;
        index++;
      }
      if (toRect != null) {
        final resolvedFrom = fromRect ?? toRect;
        final t = _animation.value.clamp(0.0, 1.0);
        final rect = Rect.lerp(resolvedFrom, toRect, t)!.shift(offset);
        final rrect = RRect.fromRectAndRadius(
          rect,
          Radius.circular(rect.height / 2),
        );
        _paintSelection(context.canvas, rrect, math.sin(t * math.pi));
      }
    }
    super.paint(context, offset);
  }
}

class _ExpressiveDockItem extends StatefulWidget {
  const _ExpressiveDockItem({
    required this.drag,
    required this.destination,
    required this.selected,
    required this.labelMode,
    required this.reduceMotion,
    required this.useSpring,
    required this.reducedDuration,
    required this.selectedColor,
    required this.onSelectedColor,
    required this.unselectedColor,
    required this.labelStyle,
    required this.onTap,
  });

  final VenireDockDestination destination;
  final ({Animation<double> position, int index})? drag;
  final bool selected;
  final VenireDockLabelMode labelMode;
  final bool reduceMotion;
  final bool useSpring;
  final Duration reducedDuration;
  final Color selectedColor;
  final Color onSelectedColor;
  final Color unselectedColor;
  final TextStyle? labelStyle;
  final VoidCallback onTap;

  @override
  State<_ExpressiveDockItem> createState() => _ExpressiveDockItemState();
}

class _ExpressiveDockItemState extends State<_ExpressiveDockItem>
    with TickerProviderStateMixin {
  late final AnimationController _selectionController;
  late final AnimationController _labelController;
  late final AnimationController _pressController;
  late final Listenable _contentAnimation;

  static const double _itemHeight = 48.0;
  static const double _selectedRadius = _itemHeight / 2;
  static const double _pressedScale = 0.96;

  bool get _showLabel => switch (widget.labelMode) {
    VenireDockLabelMode.iconOnly => false,
    VenireDockLabelMode.always => true,
    VenireDockLabelMode.selectedOnly => widget.selected,
  };

  @override
  void initState() {
    super.initState();
    _selectionController = AnimationController(
      vsync: this,
      value: widget.selected ? 1.0 : 0.0,
    );
    _labelController = AnimationController(
      vsync: this,
      value: _showLabel ? 1.0 : 0.0,
    );
    _pressController = AnimationController(vsync: this, value: 0.0);
    _contentAnimation = Listenable.merge([
      _selectionController,
      _labelController,
    ]);
  }

  @override
  void didUpdateWidget(covariant _ExpressiveDockItem oldWidget) {
    super.didUpdateWidget(oldWidget);
    final targetSelection = widget.selected ? 1.0 : 0.0;
    final targetLabel = _showLabel ? 1.0 : 0.0;

    if (oldWidget.selected != widget.selected) {
      _animateTo(
        _selectionController,
        targetSelection,
        spring: VenireMotion.defaultSpatial,
      );
    } else if (widget.reduceMotion &&
        _selectionController.value != targetSelection) {
      _selectionController.value = targetSelection;
    }

    final oldShowLabel = switch (oldWidget.labelMode) {
      VenireDockLabelMode.iconOnly => false,
      VenireDockLabelMode.always => true,
      VenireDockLabelMode.selectedOnly => oldWidget.selected,
    };
    if (oldShowLabel != _showLabel) {
      _animateTo(
        _labelController,
        targetLabel,
        spring: VenireMotion.defaultSpatial,
      );
    } else if (widget.reduceMotion && _labelController.value != targetLabel) {
      _labelController.value = targetLabel;
    }

    if (widget.reduceMotion && _pressController.value != 0.0) {
      _pressController.value = 0.0;
    }
  }

  void _animateTo(
    AnimationController controller,
    double target, {
    required SpringDescription spring,
  }) {
    if (widget.reduceMotion) {
      controller.value = target;
      return;
    }
    if (widget.useSpring) {
      controller.animateWith(
        SpringSimulation(
          spring,
          controller.value,
          target,
          controller.velocity,
          snapToEnd: true,
        ),
      );
    } else {
      controller.animateTo(
        target,
        duration: widget.reducedDuration,
        curve: Curves.easeOutCubic,
      );
    }
  }

  void _handleHighlightChanged(bool highlighted) {
    if (widget.reduceMotion || !widget.useSpring) {
      return;
    }
    _animateTo(
      _pressController,
      highlighted ? 1.0 : 0.0,
      spring: highlighted ? VenireMotion.snappyPress : VenireMotion.fastSpatial,
    );
  }

  @override
  void dispose() {
    _selectionController.dispose();
    _labelController.dispose();
    _pressController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final badgeCount = widget.destination.badgeCount;
    final hasBadge = badgeCount != null && badgeCount > 0;
    final shape = VenireShapes.allShape(_selectedRadius);

    return Tooltip(
      message: widget.destination.label,
      excludeFromSemantics: true,
      child: Semantics(
        button: true,
        selected: widget.selected,
        label: widget.destination.label,
        child: AnimatedBuilder(
          animation: _pressController,
          builder: (context, child) {
            final pressT = _pressController.value.clamp(0.0, 1.0);
            if (pressT <= 0.001) return child!;
            return Transform.scale(
              scale: lerpDouble(1.0, _pressedScale, pressT)!,
              child: child,
            );
          },
          child: Material(
            type: MaterialType.transparency,
            shape: shape,
            clipBehavior: Clip.antiAlias,
            child: InkWell(
              customBorder: shape,
              onTap: widget.onTap,
              onHighlightChanged: _handleHighlightChanged,
              child: ExcludeSemantics(
                child: ConstrainedBox(
                  constraints: const BoxConstraints(
                    minWidth: _itemHeight,
                    minHeight: _itemHeight,
                  ),
                  child: SizedBox(
                    height: _itemHeight,
                    child: AnimatedBuilder(
                      animation: _contentAnimation,
                      builder: (context, _) {
                        final selectionT = _selectionController.value.clamp(
                          0.0,
                          1.0,
                        );
                        final labelT = _labelController.value.clamp(0.0, 1.0);
                        final fg = Color.lerp(
                          widget.unselectedColor,
                          widget.onSelectedColor,
                          selectionT,
                        )!;
                        final renderLabel = _showLabel || labelT > 0.005;
                        final horizontalPadding = lerpDouble(
                          12.0,
                          14.0,
                          renderLabel ? labelT : 0.0,
                        )!;

                        return Padding(
                          padding: EdgeInsets.symmetric(
                            horizontal: horizontalPadding,
                          ),
                          child: Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              widget.destination.buildNavigationIcon(
                                drag: widget.drag,
                                reduceMotion: widget.reduceMotion,
                                progress: selectionT,
                                selected: widget.selected,
                                size: 24,
                                color: fg,
                              ),
                              if (renderLabel)
                                ClipRect(
                                  child: Align(
                                    alignment: AlignmentDirectional.centerStart,
                                    widthFactor: labelT,
                                    child: Padding(
                                      padding: const EdgeInsetsDirectional.only(
                                        start: 6,
                                      ),
                                      child: Text(
                                        widget.destination.label,
                                        maxLines: 1,
                                        softWrap: false,
                                        overflow: TextOverflow.clip,
                                        style:
                                            (widget.labelStyle ??
                                                    const TextStyle())
                                                .copyWith(
                                                  color: fg,
                                                  fontSize: 13,
                                                ),
                                      ),
                                    ),
                                  ),
                                ),
                              if (hasBadge) ...[
                                const SizedBox(width: 4),
                                _DockBadge(
                                  count: badgeCount,
                                  color: Color.lerp(
                                    widget.selectedColor,
                                    widget.onSelectedColor,
                                    selectionT,
                                  )!,
                                  textColor: Color.lerp(
                                    widget.onSelectedColor,
                                    widget.selectedColor,
                                    selectionT,
                                  )!,
                                ),
                              ],
                            ],
                          ),
                        );
                      },
                    ),
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _DockBadge extends StatelessWidget {
  const _DockBadge({
    required this.count,
    required this.color,
    required this.textColor,
  });

  final int count;
  final Color color;
  final Color textColor;

  @override
  Widget build(BuildContext context) {
    return Container(
      constraints: const BoxConstraints(minWidth: 16, minHeight: 16),
      padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 1),
      decoration: ShapeDecoration(color: color, shape: VenireShapes.pillShape),
      alignment: Alignment.center,
      child: Text(
        count > 99 ? '99+' : '$count',
        style: TextStyle(
          fontSize: 10,
          fontWeight: FontWeight.w700,
          color: textColor,
          fontFeatures: const [FontFeature.tabularFigures()],
        ),
      ),
    );
  }
}
