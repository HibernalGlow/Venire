import 'dart:math' as math;
import 'dart:ui' show lerpDouble;

import 'package:flutter/material.dart';
import 'package:flutter/gestures.dart';
import 'package:flutter/physics.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter/services.dart';

import '../energy/venire_energy_theme.dart';
import '../energy/widgets/energy_decorators.dart';
import '../expressive_shapes.dart';
import 'venire_dock.dart';

/// EnergyUI 专属多色悬浮底栏：
/// - 4 官方主色（蓝/红/黄/绿）+ 2 谐和辅色（紫蓝/青蓝）按索引一一对应；
/// - 外胶囊为纯中性极简发丝框 + 轻微四色羽化底晕；
/// - 选中切换采用「连续滑动发光能量束」动效：单一全圆角胶囊（恒定 `height / 2`，
///   绝不退化为圆角矩形）沿目标方向弹性拉伸滑行，同步完成跨色族 Hue-Shifting 渐变
///   插值与中程生物光晕脉冲，抵达后平滑收敛。
class VenireEnergyFloatingDock extends StatefulWidget {
  const VenireEnergyFloatingDock({
    super.key,
    required this.destinations,
    required this.selectedIndex,
    required this.onSelected,
    required this.labelMode,
    required this.reduceMotion,
    this.hub,
    this.hubAnchor = VenireDockAnchor.bottomCenter,
  });

  final List<VenireDockDestination> destinations;
  final int? selectedIndex;
  final ValueChanged<int> onSelected;
  final VenireDockLabelMode labelMode;
  final bool reduceMotion;
  final Widget? hub;
  final VenireDockAnchor hubAnchor;

  @override
  State<VenireEnergyFloatingDock> createState() =>
      _VenireEnergyFloatingDockState();
}

class _VenireEnergyFloatingDockState extends State<VenireEnergyFloatingDock>
    with TickerProviderStateMixin {
  static const Duration _slideDuration = Duration(milliseconds: 340);

  late final AnimationController _slideController = AnimationController(
    vsync: this,
    duration: _slideDuration,
    value: 1.0,
  );

  int? _fromIndex;
  int? _toIndex;

  // ── Liquid drag-to-follow state ──────────────────────────────────────────
  /// Fractional slot position of the capsule while dragging / settling.
  late final AnimationController _posController = AnimationController.unbounded(
    vsync: this,
  );

  /// 0 → resting, 1 → capsule "lifted" under the finger.
  late final AnimationController _liftController = AnimationController(
    vsync: this,
    duration: const Duration(milliseconds: 180),
    reverseDuration: const Duration(milliseconds: 260),
  );

  /// Looping phase (0→1) driving the flowing / breathing under-glow aura.
  late final AnimationController _glowController = AnimationController(
    vsync: this,
    duration: const Duration(seconds: 8),
  );
  final GlobalKey _hostKey = GlobalKey();
  bool _dragging = false;
  bool _settling = false;
  int? _settleTarget;
  int _hoverIndex = -1;

  static final SpringDescription _snapSpring = SpringDescription(
    mass: 1,
    stiffness: 420,
    damping: 30, // slightly under-damped → soft liquid overshoot
  );

  _RenderEnergySlidingIndicator? get _host =>
      _hostKey.currentContext?.findRenderObject()
          as _RenderEnergySlidingIndicator?;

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

  void _onDragEnd(DragEndDetails details) =>
      _finishDrag(details.velocity.pixelsPerSecond.dx);

  void _onDragCancel() => _finishDrag(0);

  void _finishDrag(double velocityPx) {
    if (!_dragging) return;
    final slotWidth = _host?.averageSlotWidth ?? 64.0;
    final velocitySlots = velocityPx / slotWidth;
    // Project the fling a little so a flick carries to the next slot.
    final projected = _posController.value + velocitySlots * 0.08;
    final target = projected.round().clamp(0, _lastIndex);

    _dragging = false;
    _settling = true;
    _settleTarget = target;
    _fromIndex = target;
    _toIndex = target;
    _slideController.value = 1.0;
    _liftController.reverse();

    if (widget.reduceMotion) {
      _posController.value = target.toDouble();
      _settling = false;
    } else {
      _posController
          .animateWith(
            SpringSimulation(
              _snapSpring,
              _posController.value,
              target.toDouble(),
              velocitySlots,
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
    if (!widget.reduceMotion) _glowController.repeat();
  }

  @override
  void didUpdateWidget(covariant VenireEnergyFloatingDock oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.reduceMotion != widget.reduceMotion) {
      if (widget.reduceMotion) {
        _glowController
          ..stop()
          ..value = 0.0;
      } else {
        _glowController.repeat();
      }
    }
    // The drag gesture owns the capsule while active / settling to its target.
    if (_dragging || (_settling && widget.selectedIndex == _settleTarget)) {
      _fromIndex = widget.selectedIndex;
      _toIndex = widget.selectedIndex;
      _slideController.value = 1.0;
      return;
    }
    if (_settling) {
      // A tap (or external change) interrupted the snap → hand back to slide.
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
        _slideController.forward(from: 0.0);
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
    _glowController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final textTheme = Theme.of(context).textTheme;
    final energy = context.venireEnergy;
    final isDark = energy.brightness == Brightness.dark;
    final dockBg = isDark ? energy.surfaceContainerHigh : Colors.white;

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
                child: Stack(
                  clipBehavior: Clip.none,
                  children: [
                    Positioned.fill(
                      child: IgnorePointer(
                        child: RepaintBoundary(
                          child: CustomPaint(
                            painter: _EnergyDockUnderGlowPainter(
                              isDark: isDark,
                              phase: _glowController,
                            ),
                          ),
                        ),
                      ),
                    ),
                    Material(
                      color: dockBg,
                      shadowColor: Colors.transparent,
                      elevation: 0,
                      shape: StadiumBorder(
                        side: BorderSide(color: energy.outlineVariant),
                      ),
                      child: Padding(
                        padding: const EdgeInsets.all(8),
                        child: _EnergyDockDragArea(
                          onStart: _onDragStart,
                          onUpdate: _onDragUpdate,
                          onEnd: _onDragEnd,
                          onCancel: _onDragCancel,
                          child: _EnergySlidingIndicatorHost(
                            key: _hostKey,
                            dragPosition: _posController,
                            dragActive: _dragging || _settling,
                            lift: _liftController,
                            fromIndex: _fromIndex,
                            toIndex: _toIndex,
                            animation: _slideController,
                            isDark: isDark,
                            child: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                for (final (index, destination)
                                    in widget.destinations.indexed)
                                  _EnergyDockItem(
                                    index: index,
                                    destination: destination,
                                    selected: widget.selectedIndex == index,
                                    labelMode: widget.labelMode,
                                    reduceMotion: widget.reduceMotion,
                                    brightness: energy.brightness,
                                    unselectedNeutral: energy.onSurfaceVariant,
                                    labelStyle: textTheme.labelLarge,
                                    onTap: () => widget.onSelected(index),
                                  ),
                              ],
                            ),
                          ),
                        ),
                      ),
                    ),
                  ],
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

class _EnergyDockItem extends StatefulWidget {
  const _EnergyDockItem({
    required this.index,
    required this.destination,
    required this.selected,
    required this.labelMode,
    required this.reduceMotion,
    required this.brightness,
    required this.unselectedNeutral,
    required this.labelStyle,
    required this.onTap,
  });

  final int index;
  final VenireDockDestination destination;
  final bool selected;
  final VenireDockLabelMode labelMode;
  final bool reduceMotion;
  final Brightness brightness;
  final Color unselectedNeutral;
  final TextStyle? labelStyle;
  final VoidCallback onTap;

  @override
  State<_EnergyDockItem> createState() => _EnergyDockItemState();
}

class _EnergyDockItemState extends State<_EnergyDockItem>
    with TickerProviderStateMixin {
  static const double _itemHeight = 48.0;
  static const Duration _morphDuration = Duration(milliseconds: 280);

  late final AnimationController _selectController;
  late final AnimationController _labelController;
  late final Listenable _itemAnimation;
  bool _pressed = false;

  bool get _showLabel => switch (widget.labelMode) {
    VenireDockLabelMode.iconOnly => false,
    VenireDockLabelMode.always => true,
    VenireDockLabelMode.selectedOnly => widget.selected,
  };

  @override
  void initState() {
    super.initState();
    _selectController = AnimationController(
      vsync: this,
      duration: _morphDuration,
      value: widget.selected ? 1.0 : 0.0,
    );
    _labelController = AnimationController(
      vsync: this,
      duration: _morphDuration,
      value: _showLabel ? 1.0 : 0.0,
    );
    _itemAnimation = Listenable.merge([_selectController, _labelController]);
  }

  @override
  void didUpdateWidget(covariant _EnergyDockItem oldWidget) {
    super.didUpdateWidget(oldWidget);
    final targetSelect = widget.selected ? 1.0 : 0.0;
    final targetLabel = _showLabel ? 1.0 : 0.0;

    if (widget.reduceMotion) {
      _selectController.value = targetSelect;
      _labelController.value = targetLabel;
      return;
    }
    if (oldWidget.selected != widget.selected) {
      _selectController.animateTo(targetSelect, curve: Curves.easeOutCubic);
    }
    final oldShowLabel = switch (oldWidget.labelMode) {
      VenireDockLabelMode.iconOnly => false,
      VenireDockLabelMode.always => true,
      VenireDockLabelMode.selectedOnly => oldWidget.selected,
    };
    if (oldShowLabel != _showLabel) {
      _labelController.animateTo(targetLabel, curve: Curves.easeOutCubic);
    }
  }

  @override
  void dispose() {
    _selectController.dispose();
    _labelController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final family = VenireEnergyAccentFamily.forIndex(widget.index);
    final restingColor = family.restingTint(
      widget.unselectedNeutral,
      widget.brightness,
    );
    final activeColor = family.onPillForeground;
    final badgeCount = widget.destination.badgeCount;
    final hasBadge = badgeCount != null && badgeCount > 0;

    return Tooltip(
      message: widget.destination.label,
      excludeFromSemantics: true,
      child: Semantics(
        button: true,
        selected: widget.selected,
        label: widget.destination.label,
        child: Material(
          type: MaterialType.transparency,
          shape: const StadiumBorder(),
          clipBehavior: Clip.antiAlias,
          child: InkWell(
            customBorder: const StadiumBorder(),
            splashFactory: NoSplash.splashFactory,
            highlightColor: family.topColor.withValues(alpha: 0.10),
            onTap: widget.onTap,
            onHighlightChanged: (v) {
              if (widget.reduceMotion || _pressed == v) return;
              setState(() => _pressed = v);
            },
            child: ExcludeSemantics(
              child: ConstrainedBox(
                constraints: const BoxConstraints(
                  minWidth: _itemHeight,
                  minHeight: _itemHeight,
                ),
                child: SizedBox(
                  height: _itemHeight,
                  child: AnimatedBuilder(
                    animation: _itemAnimation,
                    builder: (context, _) {
                      final selectT = _selectController.value.clamp(0.0, 1.0);
                      final labelT = _labelController.value.clamp(0.0, 1.0);
                      final fg = Color.lerp(
                        restingColor,
                        activeColor,
                        selectT,
                      )!;
                      final renderLabel = _showLabel || labelT > 0.005;
                      final horizontalPadding = lerpDouble(
                        12.0,
                        15.0,
                        renderLabel ? labelT : 0.0,
                      )!;
                      // Subtle arrival ignition pop on icon (never changes pill shape).
                      final iconScale = _pressed
                          ? 0.92
                          : 1.0 + math.sin(selectT * math.pi) * 0.08;

                      return Padding(
                        padding: EdgeInsets.symmetric(
                          horizontal: horizontalPadding,
                        ),
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Transform.scale(
                              scale: iconScale,
                              child: widget.destination.effectiveSelectedIcon
                                  .resolve(
                                    selected: widget.selected,
                                    size: 24,
                                    color: fg,
                                  ),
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
                                                fontWeight: FontWeight.w700,
                                                shadows: selectT > 0.05
                                                    ? [
                                                        Shadow(
                                                          color: family
                                                              .pillForegroundShadowColor
                                                              .withValues(
                                                                alpha:
                                                                    family
                                                                        .pillForegroundShadowColor
                                                                        .a *
                                                                    selectT,
                                                              ),
                                                          blurRadius: 3,
                                                          offset: const Offset(
                                                            0,
                                                            1,
                                                          ),
                                                        ),
                                                      ]
                                                    : null,
                                              ),
                                    ),
                                  ),
                                ),
                              ),
                            if (hasBadge) ...[
                              const SizedBox(width: 4),
                              Container(
                                constraints: const BoxConstraints(
                                  minWidth: 16,
                                  minHeight: 16,
                                ),
                                padding: const EdgeInsets.symmetric(
                                  horizontal: 4,
                                  vertical: 1,
                                ),
                                decoration: ShapeDecoration(
                                  color: Color.lerp(
                                    family.topColor,
                                    activeColor,
                                    selectT,
                                  )!,
                                  shape: VenireShapes.pillShape,
                                ),
                                alignment: Alignment.center,
                                child: Text(
                                  badgeCount > 99 ? '99+' : '$badgeCount',
                                  style: TextStyle(
                                    fontSize: 10,
                                    fontWeight: FontWeight.w700,
                                    color: Color.lerp(
                                      activeColor,
                                      family.topColor,
                                      selectT,
                                    )!,
                                    fontFeatures: const [
                                      FontFeature.tabularFigures(),
                                    ],
                                  ),
                                ),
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
    );
  }
}

/// Subtle 4-color feathered Gaussian under-glow aura behind the neutral outer
/// dock pill (grounded in `sheet_ai-era_03_Google_in_AI_Era_02`: continuous
/// atmospheric under-glow with zero stepped rings or hard borders, isolated in
/// its own [RepaintBoundary] so sliding indicator repaints never re-blur it).
class _EnergyDockUnderGlowPainter extends CustomPainter {
  _EnergyDockUnderGlowPainter({required this.isDark, required this.phase})
    : super(repaint: phase);

  final bool isDark;

  /// 0→1 looping phase; repaints this layer only (no widget rebuilds).
  final Animation<double> phase;

  @override
  void paint(Canvas canvas, Size size) {
    final rect = Rect.fromLTWH(
      10,
      4,
      math.max(0, size.width - 20),
      size.height,
    );
    final rrect = RRect.fromRectAndRadius(
      rect,
      Radius.circular(size.height / 2),
    );
    final t = phase.value;
    final breath = 0.5 + 0.5 * math.sin(t * 2 * math.pi * 2);
    final alpha = (isDark ? 0.22 : 0.16) * (0.8 + 0.35 * breath);
    final blur = (isDark ? 18.0 : 16.0) + 4.0 * breath;
    final paint = Paint()
      ..shader = LinearGradient(
        begin: Alignment.centerLeft,
        end: Alignment.centerRight,
        tileMode: TileMode.mirror,
        transform: _GlowFlowTransform(t),
        colors: [
          VenireEnergyAccentFamily.blue.ambientGlow.withValues(alpha: alpha),
          VenireEnergyAccentFamily.red.ambientGlow.withValues(alpha: alpha),
          VenireEnergyAccentFamily.yellow.ambientGlow.withValues(alpha: alpha),
          VenireEnergyAccentFamily.green.ambientGlow.withValues(alpha: alpha),
        ],
      ).createShader(rect)
      ..maskFilter = MaskFilter.blur(BlurStyle.normal, blur);
    canvas.drawRRect(rrect, paint);
  }

  @override
  bool shouldRepaint(covariant _EnergyDockUnderGlowPainter oldDelegate) =>
      oldDelegate.isDark != isDark || oldDelegate.phase != phase;
}

/// Slides the mirrored 4-color gradient horizontally by two widths per loop,
/// so the hue band flows seamlessly without a visible seam.
class _GlowFlowTransform extends GradientTransform {
  const _GlowFlowTransform(this.t);

  final double t;

  @override
  Matrix4? transform(Rect bounds, {TextDirection? textDirection}) =>
      Matrix4.translationValues(bounds.width * 2 * t, 0, 0);
}

/// Paints the continuous sliding luminous energy capsule directly behind the
/// [Row] children using their exact laid-out [RenderBox] rects (zero post-frame
/// lag, zero per-frame Widget rebuilds via direct [Animation] listener, and
/// always a pure full-radius stadium pill).
/// Horizontal drag surface for the liquid drag-to-follow capsule. Taps still
/// reach the item InkWells; the drag only wins once horizontal slop is passed.
class _EnergyDockDragArea extends StatelessWidget {
  const _EnergyDockDragArea({
    required this.onStart,
    required this.onUpdate,
    required this.onEnd,
    required this.onCancel,
    required this.child,
  });

  final GestureDragStartCallback onStart;
  final GestureDragUpdateCallback onUpdate;
  final GestureDragEndCallback onEnd;
  final VoidCallback onCancel;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    return RepaintBoundary(
      child: GestureDetector(
        behavior: HitTestBehavior.translucent,
        dragStartBehavior: DragStartBehavior.down,
        onHorizontalDragStart: onStart,
        onHorizontalDragUpdate: onUpdate,
        onHorizontalDragEnd: onEnd,
        onHorizontalDragCancel: onCancel,
        child: child,
      ),
    );
  }
}

class _EnergySlidingIndicatorHost extends SingleChildRenderObjectWidget {
  const _EnergySlidingIndicatorHost({
    super.key,
    required this.fromIndex,
    required this.toIndex,
    required this.animation,
    required this.isDark,
    required this.dragPosition,
    required this.dragActive,
    required this.lift,
    required super.child,
  });

  final int? fromIndex;
  final int? toIndex;
  final Animation<double> animation;
  final bool isDark;
  final Animation<double> dragPosition;
  final bool dragActive;
  final Animation<double> lift;

  @override
  _RenderEnergySlidingIndicator createRenderObject(BuildContext context) {
    return _RenderEnergySlidingIndicator(
      fromIndex: fromIndex,
      toIndex: toIndex,
      animation: animation,
      isDark: isDark,
      dragPosition: dragPosition,
      dragActive: dragActive,
      lift: lift,
    );
  }

  @override
  void updateRenderObject(
    BuildContext context,
    _RenderEnergySlidingIndicator renderObject,
  ) {
    renderObject
      ..fromIndex = fromIndex
      ..toIndex = toIndex
      ..animation = animation
      ..isDark = isDark
      ..dragPosition = dragPosition
      ..dragActive = dragActive
      ..lift = lift;
  }
}

class _RenderEnergySlidingIndicator extends RenderProxyBox {
  _RenderEnergySlidingIndicator({
    required int? fromIndex,
    required int? toIndex,
    required Animation<double> animation,
    required bool isDark,
    required Animation<double> dragPosition,
    required bool dragActive,
    required Animation<double> lift,
  }) : _fromIndex = fromIndex,
       _toIndex = toIndex,
       _animation = animation,
       _isDark = isDark,
       _dragPosition = dragPosition,
       _dragActive = dragActive,
       _lift = lift;

  int? _fromIndex;
  int? _toIndex;
  Animation<double> _animation;
  bool _isDark;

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

  set isDark(bool value) {
    if (_isDark == value) return;
    _isDark = value;
    markNeedsPaint();
  }

  Animation<double> _dragPosition;
  bool _dragActive;
  Animation<double> _lift;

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

  List<Rect> _slotRects() {
    final flex = child;
    if (flex is! RenderFlex) return const [];
    final rects = <Rect>[];
    var current = flex.firstChild;
    while (current != null) {
      final parentData = current.parentData! as FlexParentData;
      rects.add(parentData.offset & current.size);
      current = parentData.nextSibling;
    }
    return rects;
  }

  double get averageSlotWidth {
    final rects = _slotRects();
    if (rects.isEmpty) return 64.0;
    return rects.fold<double>(0, (s, r) => s + r.width) / rects.length;
  }

  /// Maps a local x into a fractional slot index (centre-to-centre), with a
  /// soft rubber-band of up to ±0.35 slot past either end.
  double fractionForDx(double dx) {
    final rects = _slotRects();
    if (rects.isEmpty) return 0;
    final first = rects.first.center.dx;
    final last = rects.last.center.dx;
    final lastIndex = rects.length - 1;
    if (dx <= first) {
      final over = (first - dx) / rects.first.width;
      return -0.35 * (1 - 1 / (1 + over * 1.6));
    }
    if (dx >= last) {
      final over = (dx - last) / rects.last.width;
      return lastIndex + 0.35 * (1 - 1 / (1 + over * 1.6));
    }
    for (var i = 0; i < lastIndex; i++) {
      final a = rects[i].center.dx;
      final b = rects[i + 1].center.dx;
      if (dx <= b) return i + (b == a ? 0 : (dx - a) / (b - a));
    }
    return lastIndex.toDouble();
  }

  void _paintCapsule(
    Canvas canvas,
    Rect pillRect,
    VenireEnergyAccentFamily fromFamily,
    VenireEnergyAccentFamily toFamily,
    double colorT,
    double pulse,
  ) {
    final pillRRect = RRect.fromRectAndRadius(
      pillRect,
      Radius.circular(pillRect.height / 2),
    );
    final startColor = Color.lerp(
      fromFamily.pillStartColor,
      toFamily.pillStartColor,
      colorT,
    )!;
    final endColor = Color.lerp(
      fromFamily.pillEndColor,
      toFamily.pillEndColor,
      colorT,
    )!;
    final glowColor = Color.lerp(
      fromFamily.ambientGlow,
      toFamily.ambientGlow,
      colorT,
    )!;

    // Single continuous feathered bioluminescent wake (constant blur sigma
    // avoids per-frame kernel churn while keeping zero concentric ripples).
    canvas.drawRRect(
      pillRRect.shift(const Offset(0, 2.5)),
      Paint()
        ..color = glowColor.withValues(
          alpha: ((_isDark ? 0.36 : 0.26) + pulse * 0.14).clamp(0.0, 1.0),
        )
        ..maskFilter = const MaskFilter.blur(BlurStyle.normal, 10.0),
    );

    canvas.drawRRect(
      pillRRect,
      Paint()
        ..shader = LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [startColor, endColor],
        ).createShader(pillRect),
    );

    // Liquid-glass specular: top sheen + rim, brighter while lifted.
    canvas.drawRRect(
      pillRRect.deflate(0.6),
      Paint()
        ..style = PaintingStyle.stroke
        ..strokeWidth = 1.0 + pulse * 0.6
        ..shader = LinearGradient(
          begin: Alignment.topCenter,
          end: Alignment.bottomCenter,
          colors: [
            Colors.white.withValues(alpha: 0.42 + pulse * 0.35),
            Colors.white.withValues(alpha: 0.06),
          ],
        ).createShader(pillRect),
    );
    if (pulse > 0.01) {
      final sheen = Rect.fromLTRB(
        pillRect.left + pillRect.height * 0.35,
        pillRect.top + 2,
        pillRect.right - pillRect.height * 0.35,
        pillRect.top + pillRect.height * 0.42,
      );
      if (sheen.width > 0) {
        canvas.drawRRect(
          RRect.fromRectAndRadius(sheen, Radius.circular(sheen.height / 2)),
          Paint()
            ..shader = LinearGradient(
              begin: Alignment.topCenter,
              end: Alignment.bottomCenter,
              colors: [
                Colors.white.withValues(alpha: 0.22 * pulse),
                Colors.white.withValues(alpha: 0.0),
              ],
            ).createShader(sheen),
        );
      }
    }
  }

  /// Returns true when the drag capsule was painted.
  bool _paintDragCapsule(Canvas canvas, Offset offset) {
    if (!_dragActive) return false;
    final rects = _slotRects();
    if (rects.isEmpty) return false;
    final lastIndex = rects.length - 1;
    final p = _dragPosition.value;
    int a;
    int b;
    double f;
    Rect base;
    if (p <= 0) {
      a = b = 0;
      f = 0;
      base = rects.first.shift(Offset(p * rects.first.width * 0.5, 0));
    } else if (p >= lastIndex) {
      a = b = lastIndex;
      f = 0;
      base = rects[lastIndex].shift(
        Offset((p - lastIndex) * rects[lastIndex].width * 0.5, 0),
      );
    } else {
      a = p.floor();
      b = a + 1;
      f = p - a;
      base = Rect.lerp(rects[a], rects[b], f)!;
    }
    final liftT = Curves.easeOutCubic.transform(_lift.value.clamp(0.0, 1.0));
    // Liquid stretch: capsule elongates between slots, swells when lifted.
    final between = math.sin(f * math.pi);
    final grow = liftT * 3.0;
    final stretch = between * 7.0;
    final rect = Rect.fromLTRB(
      offset.dx + base.left - grow - stretch,
      offset.dy + base.top - grow + between * 1.5,
      offset.dx + base.right + grow + stretch,
      offset.dy + base.bottom + grow - between * 1.5,
    );
    _paintCapsule(
      canvas,
      rect,
      VenireEnergyAccentFamily.forIndex(a),
      VenireEnergyAccentFamily.forIndex(b),
      Curves.easeInOutCubic.transform(f),
      math.max(liftT, between * 0.6),
    );
    return true;
  }

  (Rect? fromRect, Rect? toRect, int count) _resolveSlotRects(
    int? from,
    int to,
  ) {
    final flex = child;
    if (flex is! RenderFlex) return (null, null, 0);
    Rect? fromRect;
    Rect? toRect;
    var index = 0;
    var current = flex.firstChild;
    while (current != null) {
      final parentData = current.parentData! as FlexParentData;
      if (index == from) {
        fromRect = parentData.offset & current.size;
      }
      if (index == to) {
        toRect = parentData.offset & current.size;
      }
      current = parentData.nextSibling;
      index++;
    }
    return (fromRect, toRect, index);
  }

  @override
  void paint(PaintingContext context, Offset offset) {
    if (_paintDragCapsule(context.canvas, offset)) {
      super.paint(context, offset);
      return;
    }
    final to = _toIndex;
    if (to != null && to >= 0) {
      final (rawFromRect, toRect, count) = _resolveSlotRects(_fromIndex, to);
      if (toRect != null) {
        final from =
            (_fromIndex != null && _fromIndex! >= 0 && _fromIndex! < count)
            ? _fromIndex!
            : to;
        final fromRect = rawFromRect ?? toRect;
        final t = _animation.value.clamp(0.0, 1.0);

        // Elastic leading/trailing stretch: leading edge rushes ahead while
        // trailing edge glides smoothly — always staying a true full-radius
        // stadium pill (never a rounded rectangle!).
        final leadT = Curves.easeOutCubic.transform((t / 0.62).clamp(0.0, 1.0));
        final trailT = Curves.easeInOutCubic.transform(
          ((t - 0.18) / 0.82).clamp(0.0, 1.0),
        );
        final movingRight = toRect.left >= fromRect.left;
        final left = movingRight
            ? lerpDouble(fromRect.left, toRect.left, trailT)!
            : lerpDouble(fromRect.left, toRect.left, leadT)!;
        final right = movingRight
            ? lerpDouble(fromRect.right, toRect.right, leadT)!
            : lerpDouble(fromRect.right, toRect.right, trailT)!;
        final top = lerpDouble(fromRect.top, toRect.top, t)!;
        final height = lerpDouble(fromRect.height, toRect.height, t)!;

        final pillRect = Rect.fromLTRB(
          offset.dx + left,
          offset.dy + top,
          offset.dx + right,
          offset.dy + top + height,
        );
        final pillRadius = Radius.circular(height / 2);
        final pillRRect = RRect.fromRectAndRadius(pillRect, pillRadius);

        final fromFamily = VenireEnergyAccentFamily.forIndex(from);
        final toFamily = VenireEnergyAccentFamily.forIndex(to);
        final colorT = Curves.easeInOutCubic.transform(t);
        final startColor = Color.lerp(
          fromFamily.pillStartColor,
          toFamily.pillStartColor,
          colorT,
        )!;
        final endColor = Color.lerp(
          fromFamily.pillEndColor,
          toFamily.pillEndColor,
          colorT,
        )!;
        final glowColor = Color.lerp(
          fromFamily.ambientGlow,
          toFamily.ambientGlow,
          colorT,
        )!;

        // Bioluminescent bloom peaks subtly mid-flight and settles cleanly.
        final flightPulse = from == to ? 0.0 : math.sin(t * math.pi);
        final canvas = context.canvas;

        // 1. Single continuous feathered bioluminescent wake (constant blur
        // sigma avoids per-frame kernel churn while keeping zero ripples).
        canvas.drawRRect(
          pillRRect.shift(const Offset(0, 2.5)),
          Paint()
            ..color = glowColor.withValues(
              alpha: ((_isDark ? 0.36 : 0.26) + flightPulse * 0.12).clamp(
                0.0,
                1.0,
              ),
            )
            ..maskFilter = const MaskFilter.blur(BlurStyle.normal, 10.0),
        );

        // 2. Hue-Shifted luminous capsule body
        canvas.drawRRect(
          pillRRect,
          Paint()
            ..shader = LinearGradient(
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
              colors: [startColor, endColor],
            ).createShader(pillRect),
        );

        // 3. Crisp specular glass highlight rim (stronger on leading edge mid-flight)
        canvas.drawRRect(
          pillRRect.deflate(0.6),
          Paint()
            ..style = PaintingStyle.stroke
            ..strokeWidth = 1.0 + flightPulse * 0.5
            ..shader = LinearGradient(
              begin: movingRight ? Alignment.centerRight : Alignment.centerLeft,
              end: movingRight ? Alignment.centerLeft : Alignment.centerRight,
              colors: [
                Colors.white.withValues(alpha: 0.42 + flightPulse * 0.35),
                Colors.white.withValues(alpha: 0.06),
              ],
            ).createShader(pillRect),
        );
      }
    }

    super.paint(context, offset);
  }
}
