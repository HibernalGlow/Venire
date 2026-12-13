part of 'venire_energy_dock.dart';

class _EnergySlidingIndicatorHost extends SingleChildRenderObjectWidget {
  const _EnergySlidingIndicatorHost({
    super.key,
    required this.families,
    required this.layers,
    required this.fromIndex,
    required this.toIndex,
    required this.animation,
    required this.isDark,
    required this.dockInset,
    required this.dockBg,
    required this.dockBorder,
    required this.dragPosition,
    required this.dragActive,
    required this.lift,
    required this.pillProgram,
    required this.auraProgram,
    required super.child,
  });

  final List<VenireEnergyAccentFamily> families;
  final List<VenireNavigationLayers?> layers;
  final int? fromIndex;
  final int? toIndex;
  final Animation<double> animation;
  final bool isDark;
  final double dockInset;
  final Color dockBg;
  final Color dockBorder;
  final Animation<double> dragPosition;
  final bool dragActive;
  final Animation<double> lift;
  final ui.FragmentProgram? pillProgram;
  final ui.FragmentProgram? auraProgram;

  @override
  _RenderEnergySlidingIndicator createRenderObject(BuildContext context) {
    return _RenderEnergySlidingIndicator(
      families: families,
      layers: layers,
      fromIndex: fromIndex,
      toIndex: toIndex,
      animation: animation,
      isDark: isDark,
      dockInset: dockInset,
      dockBg: dockBg,
      dockBorder: dockBorder,
      dragPosition: dragPosition,
      dragActive: dragActive,
      lift: lift,
      pillProgram: pillProgram,
      auraProgram: auraProgram,
    );
  }

  @override
  void updateRenderObject(
    BuildContext context,
    _RenderEnergySlidingIndicator renderObject,
  ) {
    renderObject
      ..families = families
      ..layers = layers
      ..fromIndex = fromIndex
      ..toIndex = toIndex
      ..animation = animation
      ..isDark = isDark
      ..dockInset = dockInset
      ..dockBg = dockBg
      ..dockBorder = dockBorder
      ..dragPosition = dragPosition
      ..dragActive = dragActive
      ..lift = lift
      ..pillProgram = pillProgram
      ..auraProgram = auraProgram;
  }
}

/// Resolved frame state for the active capsule, used to paint the outer aura
/// and inner optical pill atomically in one `paint()` pass with zero lag.
class _ResolvedPillFrame {
  const _ResolvedPillFrame({
    required this.localRect,
    required this.topColor,
    required this.midColor,
    required this.coreColor,
    required this.glowColor,
    required this.pulse,
    required this.dir,
  });

  final Rect localRect;
  final Color topColor;
  final Color midColor;
  final Color coreColor;
  final Color glowColor;
  final double pulse;
  final double dir;
}

class _RenderEnergySlidingIndicator extends RenderProxyBox {
  _RenderEnergySlidingIndicator({
    required List<VenireEnergyAccentFamily> families,
    required List<VenireNavigationLayers?> layers,
    required int? fromIndex,
    required int? toIndex,
    required Animation<double> animation,
    required bool isDark,
    required double dockInset,
    required Color dockBg,
    required Color dockBorder,
    required Animation<double> dragPosition,
    required bool dragActive,
    required Animation<double> lift,
    required ui.FragmentProgram? pillProgram,
    required ui.FragmentProgram? auraProgram,
  }) : _families = families,
       _layers = layers,
       _fromIndex = fromIndex,
       _toIndex = toIndex,
       _animation = animation,
       _isDark = isDark,
       _dockInset = dockInset,
       _dockBg = dockBg,
       _dockBorder = dockBorder,
       _dragPosition = dragPosition,
       _dragActive = dragActive,
       _lift = lift,
       _pillProgram = pillProgram,
       _auraProgram = auraProgram {
    _pillShader = pillProgram?.fragmentShader();
    _auraShader = auraProgram?.fragmentShader();
  }

  static const double _auraPadX = 24.0;
  static const double _auraPadY = 20.0;

  List<VenireEnergyAccentFamily> _families;
  List<VenireNavigationLayers?> _layers;
  set layers(List<VenireNavigationLayers?> value) {
    if (listEquals(value, _layers)) return;
    _layers = value;
    markNeedsPaint();
  }
  int? _fromIndex;
  int? _toIndex;
  Animation<double> _animation;
  bool _isDark;
  double _dockInset;
  Color _dockBg;
  Color _dockBorder;
  Animation<double> _dragPosition;
  bool _dragActive;
  Animation<double> _lift;
  ui.FragmentProgram? _pillProgram;
  ui.FragmentShader? _pillShader;
  ui.FragmentProgram? _auraProgram;
  ui.FragmentShader? _auraShader;
  double _lastDragPos = 0.0;

  set families(List<VenireEnergyAccentFamily> value) {
    if (listEquals(_families, value)) return;
    _families = value;
    markNeedsPaint();
  }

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
    if (attached) _animation.removeListener(markNeedsPaint);
    _animation = value;
    if (attached) _animation.addListener(markNeedsPaint);
    markNeedsPaint();
  }

  set isDark(bool value) {
    if (_isDark == value) return;
    _isDark = value;
    markNeedsPaint();
  }

  set dockInset(double value) {
    if (_dockInset == value) return;
    _dockInset = value;
    markNeedsPaint();
  }

  set dockBg(Color value) {
    if (_dockBg == value) return;
    _dockBg = value;
    markNeedsPaint();
  }

  set dockBorder(Color value) {
    if (_dockBorder == value) return;
    _dockBorder = value;
    markNeedsPaint();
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

  set pillProgram(ui.FragmentProgram? value) {
    if (identical(_pillProgram, value)) return;
    _pillShader?.dispose();
    _pillProgram = value;
    _pillShader = value?.fragmentShader();
    markNeedsPaint();
  }

  set auraProgram(ui.FragmentProgram? value) {
    if (identical(_auraProgram, value)) return;
    _auraShader?.dispose();
    _auraProgram = value;
    _auraShader = value?.fragmentShader();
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
  void dispose() {
    _pillShader?.dispose();
    _pillShader = null;
    _auraShader?.dispose();
    _auraShader = null;
    super.dispose();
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

  _ResolvedPillFrame? _resolveActivePillFrame() {
    if (_dragActive) {
      final rects = _slotRects();
      if (rects.isEmpty) return null;
      final lastIndex = rects.length - 1;
      final p = _dragPosition.value;
      final dir = (p - _lastDragPos).abs() > 0.001
          ? (p > _lastDragPos ? 1.0 : -1.0)
          : 0.0;
      _lastDragPos = p;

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
      final between = math.sin(f * math.pi);
      final grow = liftT * 2.5;
      final stretch = between * 6.5;
      final localRect = Rect.fromLTRB(
        base.left - grow - stretch,
        base.top - grow + between * 1.2,
        base.right + grow + stretch,
        base.bottom + grow - between * 1.2,
      );
      return _buildPillFrame(
        localRect: localRect,
        fromFamily: _families[a],
        toFamily: _families[b],
        colorT: Curves.easeInOutCubic.transform(f),
        pulse: math.max(liftT, between * 0.65),
        dir: dir,
      );
    }

    final to = _toIndex;
    if (to == null || to < 0) return null;
    final (rawFromRect, toRect, count) = _resolveSlotRects(_fromIndex, to);
    if (toRect == null) return null;
    final from = (_fromIndex != null && _fromIndex! >= 0 && _fromIndex! < count)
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

    return _buildPillFrame(
      localRect: Rect.fromLTRB(left, top, right, top + height),
      fromFamily: _families[from],
      toFamily: _families[to],
      colorT: Curves.easeInOutCubic.transform(t),
      pulse: from == to ? 0.0 : math.sin(t * math.pi),
      dir: from == to ? 0.0 : (movingRight ? 1.0 : -1.0),
    );
  }

  _ResolvedPillFrame _buildPillFrame({
    required Rect localRect,
    required VenireEnergyAccentFamily fromFamily,
    required VenireEnergyAccentFamily toFamily,
    required double colorT,
    required double pulse,
    required double dir,
  }) {
    // Both Dark and Light modes use bright, high-energy Hue-Shifting stops
    // (pillStartColor/midColor -> pillEndColor -> ignitionCore), keeping
    // white foreground glyphs crisp (especially on Yellow/Cyan).
    final topColor = Color.lerp(
      _isDark ? fromFamily.midColor : fromFamily.pillStartColor,
      _isDark ? toFamily.midColor : toFamily.pillStartColor,
      colorT,
    )!;
    final midColor = Color.lerp(
      fromFamily.pillEndColor,
      toFamily.pillEndColor,
      colorT,
    )!;
    final coreColor = Color.lerp(
      fromFamily.ignitionCore,
      toFamily.ignitionCore,
      colorT,
    )!;
    final glowColor = Color.lerp(
      fromFamily.ambientGlow,
      toFamily.ambientGlow,
      colorT,
    )!;
    return _ResolvedPillFrame(
      localRect: localRect,
      topColor: topColor,
      midColor: midColor,
      coreColor: coreColor,
      glowColor: glowColor,
      pulse: pulse.clamp(0.0, 1.0),
      dir: dir.clamp(-1.0, 1.0),
    );
  }

  void _paintOuterAura(
    Canvas canvas,
    Rect outerRect,
    _ResolvedPillFrame pill,
    Offset offset,
  ) {
    final auraRect = Rect.fromLTRB(
      outerRect.left - _auraPadX,
      outerRect.top - _auraPadY,
      outerRect.right + _auraPadX,
      outerRect.bottom + _auraPadY,
    );
    final pillCenterX = offset.dx + pill.localRect.center.dx;
    final focusX =
        ((pillCenterX - outerRect.left) / math.max(outerRect.width, 1.0)).clamp(
          0.0,
          1.0,
        );
    final focusW = (pill.localRect.width / math.max(outerRect.width, 1.0))
        .clamp(0.12, 0.85);

    final shader = _auraShader;
    if (shader != null) {
      shader
        ..setFloat(0, auraRect.width)
        ..setFloat(1, auraRect.height)
        ..setFloat(2, _auraPadX)
        ..setFloat(3, _auraPadY)
        ..setFloat(4, focusX)
        ..setFloat(5, focusW)
        ..setFloat(6, _isDark ? 1.0 : 0.0)
        ..setFloat(7, pill.pulse)
        ..setFloat(8, pill.glowColor.r)
        ..setFloat(9, pill.glowColor.g)
        ..setFloat(10, pill.glowColor.b)
        ..setFloat(11, pill.coreColor.r)
        ..setFloat(12, pill.coreColor.g)
        ..setFloat(13, pill.coreColor.b);

      canvas.save();
      canvas.translate(auraRect.left, auraRect.top);
      canvas.drawRect(Offset.zero & auraRect.size, Paint()..shader = shader);
      canvas.restore();
      return;
    }

    // Graceful Canvas 2D Fallback (localized feather beneath focusX).
    final cx = outerRect.left + outerRect.width * focusX;
    final cy = outerRect.top + outerRect.height * (_isDark ? 0.56 : 0.68);
    final glowW = math.max(
      outerRect.height * 1.4,
      outerRect.width * focusW * 1.5,
    );
    final glowRect = Rect.fromCenter(
      center: Offset(cx, cy),
      width: glowW,
      height: outerRect.height * 1.08,
    );
    final alpha = (_isDark ? 0.28 : 0.22) + pill.pulse * 0.12;
    canvas.drawRRect(
      RRect.fromRectAndRadius(glowRect, Radius.circular(glowRect.height / 2)),
      Paint()
        ..color = pill.glowColor.withValues(alpha: alpha.clamp(0.0, 1.0))
        ..maskFilter = MaskFilter.blur(BlurStyle.normal, _isDark ? 16.0 : 18.0),
    );
  }

  void _paintOuterDockChrome(Canvas canvas, Rect outerRect, RRect outerRRect) {
    // 1. Subtle neutral ambient elevation shadow
    canvas.drawRRect(
      outerRRect.shift(Offset(0, _isDark ? 6.0 : 4.0)),
      Paint()
        ..color = _isDark ? const Color(0x66000000) : const Color(0x140B1220)
        ..maskFilter = MaskFilter.blur(BlurStyle.normal, _isDark ? 12.0 : 10.0),
    );
    // 2. Pure neutral grayscale dock body
    canvas.drawRRect(outerRRect, Paint()..color = _dockBg);
    // 3. Crisp 1px neutral hairline border
    canvas.drawRRect(
      outerRRect.deflate(0.5),
      Paint()
        ..style = PaintingStyle.stroke
        ..strokeWidth = 1.0
        ..color = _dockBorder,
    );
  }

  void _paintActivePill(Canvas canvas, Rect pillRect, _ResolvedPillFrame pill) {
    if (pillRect.width <= 0 || pillRect.height <= 0) return;

    final pillRRect = RRect.fromRectAndRadius(
      pillRect,
      Radius.circular(pillRect.height / 2),
    );

    // 1. Subtle grounded wake right under the capsule inside the dock tray
    canvas.drawRRect(
      pillRRect.shift(const Offset(0, 1.5)),
      Paint()
        ..color = pill.glowColor.withValues(
          alpha: ((_isDark ? 0.26 : 0.20) + pill.pulse * 0.14).clamp(0.0, 1.0),
        )
        ..maskFilter = const MaskFilter.blur(BlurStyle.normal, 9.0),
    );

    // 2. GLSL `.frag` Optical Energy Capsule (Obsidian Borealis / Light Silk)
    final shader = _pillShader;
    final highlight = navigationDockHighlight(
      layers: _layers, from: _fromIndex, to: _toIndex,
      progress: Curves.easeInOutCubic.transform(_animation.value.clamp(0.0, 1.0)),
      dragPosition: _dragActive ? _dragPosition.value : null,
      tint: pill.coreColor, energy: true, pulse: pill.pulse,
    );
    if (shader != null) {
      shader
        ..setFloat(0, pillRect.width)
        ..setFloat(1, pillRect.height)
        ..setFloat(2, _isDark ? 1.0 : 0.0)
        ..setFloat(3, pill.pulse)
        ..setFloat(4, pill.dir)
        ..setFloat(5, pill.topColor.r)
        ..setFloat(6, pill.topColor.g)
        ..setFloat(7, pill.topColor.b)
        ..setFloat(8, pill.midColor.r)
        ..setFloat(9, pill.midColor.g)
        ..setFloat(10, pill.midColor.b)
        ..setFloat(11, pill.coreColor.r)
        ..setFloat(12, pill.coreColor.g)
        ..setFloat(13, pill.coreColor.b)
        // u_free_shape: 0 = shader stadium SDF owns the outline (no host clip path yet).
        ..setFloat(14, 0.0)
        ..setFloat(15, highlight == null ? 0 : 1);

      canvas.save();
      canvas.translate(pillRect.left, pillRect.top);
      canvas.drawRect(Offset.zero & pillRect.size, Paint()..shader = shader);
      canvas.restore();
    } else {
      _paintFallbackCapsule(canvas, pillRect, pillRRect, pill);
    }
    highlight?.paintIn(canvas, pillRect.deflate(0.5));
  }

  void _paintFallbackCapsule(
    Canvas canvas,
    Rect pillRect,
    RRect pillRRect,
    _ResolvedPillFrame pill,
  ) {
    canvas.drawRRect(
      pillRRect,
      Paint()
        ..shader = RadialGradient(
          center: const Alignment(0.18, 0.65),
          radius: 1.35,
          stops: const [0.0, 0.52, 1.0],
          colors: [
            Color.lerp(
              pill.midColor,
              pill.coreColor,
              0.48 + pill.pulse * 0.20,
            )!,
            pill.midColor,
            pill.topColor,
          ],
        ).createShader(pillRect),
    );
    canvas.drawRRect(
      pillRRect.deflate(0.6),
      Paint()
        ..style = PaintingStyle.stroke
        ..strokeWidth = 0.8
        ..shader = LinearGradient(
          begin: Alignment.topCenter,
          end: Alignment.bottomCenter,
          colors: [
            Colors.white.withValues(alpha: _isDark ? 0.24 : 0.34),
            pill.coreColor.withValues(alpha: 0.42),
          ],
        ).createShader(pillRect),
    );
  }

  @override
  void paint(PaintingContext context, Offset offset) {
    final canvas = context.canvas;
    final innerRect = offset & size;
    final outerRect = innerRect.inflate(_dockInset);
    final outerRRect = RRect.fromRectAndRadius(
      outerRect,
      Radius.circular(outerRect.height / 2),
    );
    final pill = _resolveActivePillFrame();

    // Layer 1: Localized GLSL outer contour & exponential under-glow aura.
    if (pill != null) {
      _paintOuterAura(canvas, outerRect, pill, offset);
    }

    // Layer 2: Neutral grayscale outer dock container.
    _paintOuterDockChrome(canvas, outerRect, outerRRect);

    // Layer 3: GLSL active optical capsule clipped cleanly to the dock tray.
    if (pill != null) {
      canvas.save();
      canvas.clipRRect(outerRRect);
      _paintActivePill(canvas, pill.localRect.shift(offset), pill);
      canvas.restore();
    }

    // Layer 4: Foreground icons, labels & badges.
    super.paint(context, offset);
  }
}
