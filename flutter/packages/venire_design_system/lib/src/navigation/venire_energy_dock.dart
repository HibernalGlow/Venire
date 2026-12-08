import 'dart:math' as math;
import 'dart:ui' show lerpDouble;

import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';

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
    with SingleTickerProviderStateMixin {
  static const Duration _slideDuration = Duration(milliseconds: 340);

  late final AnimationController _slideController = AnimationController(
    vsync: this,
    duration: _slideDuration,
    value: 1.0,
  );

  int? _fromIndex;
  int? _toIndex;

  @override
  void initState() {
    super.initState();
    _fromIndex = widget.selectedIndex;
    _toIndex = widget.selectedIndex;
  }

  @override
  void didUpdateWidget(covariant VenireEnergyFloatingDock oldWidget) {
    super.didUpdateWidget(oldWidget);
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
                child: CustomPaint(
                  painter: _EnergyDockUnderGlowPainter(isDark: isDark),
                  child: Material(
                    color: dockBg,
                    shadowColor: Colors.transparent,
                    elevation: 0,
                    shape: StadiumBorder(
                      side: BorderSide(color: energy.outlineVariant),
                    ),
                    child: Padding(
                      padding: const EdgeInsets.all(8),
                      child: RepaintBoundary(
                        child: _EnergySlidingIndicatorHost(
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
                      final fg = Color.lerp(restingColor, activeColor, selectT)!;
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

/// Subtle 4-color feathered under-glow aura behind the neutral outer dock pill.
/// Uses layered translucent RRect bands instead of `MaskFilter.blur` to avoid
/// GPU offscreen Gaussian blur passes whenever dock width morphs.
class _EnergyDockUnderGlowPainter extends CustomPainter {
  const _EnergyDockUnderGlowPainter({required this.isDark});

  final bool isDark;

  static const _bands = <(double inflate, double dy, double factor)>[
    (11.0, 8.0, 0.14),
    (7.0, 6.0, 0.24),
    (3.5, 4.5, 0.38),
    (0.5, 3.0, 0.56),
  ];

  @override
  void paint(Canvas canvas, Size size) {
    final baseRect = Rect.fromLTWH(
      8,
      2,
      math.max(0, size.width - 16),
      size.height,
    );
    final baseAlpha = isDark ? 0.24 : 0.20;
    final paint = Paint();
    for (final (inflate, dy, factor) in _bands) {
      final bandRect = baseRect.inflate(inflate).shift(Offset(0, dy));
      final alpha = (baseAlpha * factor).clamp(0.0, 1.0);
      paint.shader = LinearGradient(
        begin: Alignment.centerLeft,
        end: Alignment.centerRight,
        colors: [
          VenireEnergyAccentFamily.blue.ambientGlow.withValues(alpha: alpha),
          VenireEnergyAccentFamily.red.ambientGlow.withValues(alpha: alpha),
          VenireEnergyAccentFamily.yellow.ambientGlow.withValues(alpha: alpha),
          VenireEnergyAccentFamily.green.ambientGlow.withValues(alpha: alpha),
        ],
      ).createShader(bandRect);
      canvas.drawRRect(
        RRect.fromRectAndRadius(bandRect, Radius.circular(bandRect.height / 2)),
        paint,
      );
    }
  }

  @override
  bool shouldRepaint(covariant _EnergyDockUnderGlowPainter oldDelegate) =>
      oldDelegate.isDark != isDark;
}

/// Paints the continuous sliding luminous energy capsule directly behind the
/// [Row] children using their exact laid-out [RenderBox] rects (zero post-frame
/// lag, zero per-frame Widget rebuilds via direct [Animation] listener, and
/// always a pure full-radius stadium pill).
class _EnergySlidingIndicatorHost extends SingleChildRenderObjectWidget {
  const _EnergySlidingIndicatorHost({
    required this.fromIndex,
    required this.toIndex,
    required this.animation,
    required this.isDark,
    required super.child,
  });

  final int? fromIndex;
  final int? toIndex;
  final Animation<double> animation;
  final bool isDark;

  @override
  _RenderEnergySlidingIndicator createRenderObject(BuildContext context) {
    return _RenderEnergySlidingIndicator(
      fromIndex: fromIndex,
      toIndex: toIndex,
      animation: animation,
      isDark: isDark,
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
      ..isDark = isDark;
  }
}

class _RenderEnergySlidingIndicator extends RenderProxyBox {
  _RenderEnergySlidingIndicator({
    required int? fromIndex,
    required int? toIndex,
    required Animation<double> animation,
    required bool isDark,
  }) : _fromIndex = fromIndex,
       _toIndex = toIndex,
       _animation = animation,
       _isDark = isDark;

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

  @override
  void attach(PipelineOwner owner) {
    super.attach(owner);
    _animation.addListener(markNeedsPaint);
  }

  @override
  void detach() {
    _animation.removeListener(markNeedsPaint);
    super.detach();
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
    final to = _toIndex;
    if (to != null && to >= 0) {
      final (rawFromRect, toRect, count) = _resolveSlotRects(_fromIndex, to);
      if (toRect != null) {
        final from = (_fromIndex != null &&
                _fromIndex! >= 0 &&
                _fromIndex! < count)
            ? _fromIndex!
            : to;
        final fromRect = rawFromRect ?? toRect;
        final t = _animation.value.clamp(0.0, 1.0);

        // Elastic leading/trailing stretch: leading edge rushes ahead while
        // trailing edge glides smoothly — always staying a true full-radius
        // stadium pill (never a rounded rectangle!).
        final leadT = Curves.easeOutCubic.transform(
          (t / 0.62).clamp(0.0, 1.0),
        );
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
          fromFamily.topColor,
          toFamily.topColor,
          colorT,
        )!;
        final endColor = Color.lerp(
          fromFamily.highlightColor,
          toFamily.highlightColor,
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

        // 1. Soft bioluminescent shadow / wake (3-layer feathered halo, zero
        // per-frame MaskFilter.blur offscreen GPU pass).
        final wakeBaseAlpha = (_isDark ? 0.44 : 0.34) + flightPulse * 0.14;
        final wakeSpread = 1.0 + flightPulse * 0.35;
        final wakePaint = Paint();
        for (final (inflate, dy, factor) in const [
          (7.5, 4.0, 0.16),
          (4.2, 3.0, 0.30),
          (1.6, 2.0, 0.48),
        ]) {
          final wakeRect = pillRect
              .inflate(inflate * wakeSpread)
              .shift(Offset(0, dy));
          wakePaint.color = glowColor.withValues(
            alpha: (wakeBaseAlpha * factor).clamp(0.0, 1.0),
          );
          canvas.drawRRect(
            RRect.fromRectAndRadius(
              wakeRect,
              Radius.circular(wakeRect.height / 2),
            ),
            wakePaint,
          );
        }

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
