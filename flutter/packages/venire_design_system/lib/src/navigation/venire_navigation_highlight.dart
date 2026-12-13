part of 'venire_navigation_layers.dart';

/// Two offset silhouettes, clipped inside the selection background. The dock
/// supplies its actual moving bounds so they never trail behind the pill.
class VenireNavigationHighlight extends CustomPainter {
  const VenireNavigationHighlight({
    required this.layers,
    required this.tint,
    required this.energy,
    this.previous,
    this.progress = 1,
    this.strength = 1,
    this.onSolid = false,
    this.pulse = 0,
    this.shape = const StadiumBorder(),
  });

  final VenireNavigationLayers layers;
  final VenireNavigationLayers? previous;
  final Color tint;
  final bool energy;
  final bool onSolid;
  final double progress;
  final double pulse;
  final double strength;
  final ShapeBorder shape;

  // Morph does the expensive feature matching once per pair. Limit the
  // working set when a user browses the complete shape catalog.
  static final _morphs = <(M3EShapeKind, M3EShapeKind), Morph>{};

  Path _outline(M3EShapeKind? from, M3EShapeKind to) {
    if (from == null || from == to || progress >= 1)
      return _LayerPaint._path(to);
    if (progress <= 0) return _LayerPaint._path(from);
    final morph = _morphs.putIfAbsent((
      from,
      to,
    ), () => Morph(from.polygon, to.polygon));
    if (_morphs.length > 48) _morphs.remove(_morphs.keys.first);
    final path = morph.toPath(progress: progress);
    final bounds = path.getBounds();
    if (bounds.isEmpty) return _LayerPaint._path(to);
    final fit = Matrix4.identity()
      ..scaleByDouble(1 / bounds.width, 1 / bounds.height, 1, 1)
      ..translateByDouble(-bounds.left, -bounds.top, 0, 1);
    return path.transform(fit.storage);
  }

  @override
  void paint(Canvas canvas, Size size) => paintIn(canvas, Offset.zero & size);

  void paintIn(Canvas canvas, Rect rect) {
    if (rect.isEmpty || strength <= 0) return;
    final h = rect.height;
    final span = math.min(rect.width, h * 2.1);
    final bend = energy ? 0.14 : 0.38;
    final back = _outline(previous?.back, layers.back);
    final start = (previous ?? layers).overlap ? 1.0 : 0.0;
    final overlap = start + ((layers.overlap ? 1.0 : 0.0) - start) * progress;
    final rearTint = onSolid ? tint : Color.lerp(tint, Colors.white, 0.26)!;
    final faceTint = onSolid ? (energy ? Colors.white : tint) : tint;
    final alpha = strength.clamp(0.0, 1.0);
    canvas.save();
    canvas.clipPath(shape.getOuterPath(rect));
    void draw(
      Path path,
      Color color,
      double opacity,
      double x,
      double y,
      double width,
      double height,
      double rotation,
    ) {
      canvas.save();
      canvas.translate(rect.right - span * x, rect.top + h * y);
      canvas.rotate(rotation);
      canvas.scale(width, height);
      canvas.translate(-0.5, -0.5);
      canvas.drawPath(
        path,
        Paint()..color = color.withValues(alpha: opacity * alpha),
      );
      canvas.restore();
    }

    draw(
      back,
      Color.lerp(faceTint, rearTint, overlap)!,
      (energy ? 0.25 : 0.21) - overlap * 0.09,
      0.24 + overlap * 0.14 + pulse * 0.08,
      0.73 - pulse * 0.12,
      span * 0.62,
      h * 1.06,
      -0.17 - pulse * bend,
    );
    if (overlap > 0) {
      final front = _outline(previous?.front, layers.front);
      draw(
        front,
        faceTint,
        (energy ? 0.21 : 0.18) * overlap,
        0.13 + pulse * 0.07,
        0.69 + pulse * 0.05,
        span * 0.54,
        h * 1.08,
        0.20 + pulse * bend,
      );
    }
    canvas.restore();
  }

  @override
  bool shouldRepaint(VenireNavigationHighlight old) =>
      layers != old.layers ||
      previous != old.previous ||
      tint != old.tint ||
      energy != old.energy ||
      onSolid != old.onSolid ||
      progress != old.progress ||
      pulse != old.pulse ||
      strength != old.strength ||
      shape != old.shape;
}

/// Shared paint adapter for both floating renderers, including drag and snap.
VenireNavigationHighlight? navigationDockHighlight({
  required List<VenireNavigationLayers?> layers,
  required int? from,
  required int? to,
  required double progress,
  required double? dragPosition,
  required Color tint,
  required bool energy,
  required double pulse,
}) {
  if (layers.isEmpty) return null;
  if (dragPosition != null) {
    final p = dragPosition.clamp(0.0, layers.length - 1.0);
    from = p.floor();
    to = p.ceil();
    progress = p - from;
  }
  if (to == null || to < 0 || to >= layers.length) return null;
  final target = layers[to];
  final source = from != null && from >= 0 && from < layers.length
      ? layers[from]
      : target;
  if (target == null && source == null) return null;
  return VenireNavigationHighlight(
    layers: target ?? source!,
    previous: source,
    tint: tint,
    energy: energy,
    onSolid: true,
    progress: progress,
    pulse: pulse,
    strength: target == null
        ? 1 - progress
        : source == null
        ? progress
        : 1,
  );
}

/// A stationary sidebar row or compact tile uses the same clipped highlight
/// as the dock. Only its inner graphics move, never the hit target.
class VenireNavigationSelection extends StatelessWidget {
  const VenireNavigationSelection({
    super.key,
    required this.layers,
    required this.selected,
    required this.reduceMotion,
    required this.tint,
    required this.shape,
    required this.child,
  });
  final VenireNavigationLayers layers;
  final bool selected;
  final bool reduceMotion;
  final Color tint;
  final ShapeBorder shape;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    final motion = VenireMotionTheme.of(context);
    final energy = Theme.of(context).extension<VenireEnergyTheme>() != null;
    return TweenAnimationBuilder<double>(
      tween: Tween(end: selected ? 1.0 : 0.0),
      duration: reduceMotion ? Duration.zero : motion.effectiveSpatial(context),
      curve: motion.effectiveSpatialCurve(context),
      child: child,
      builder: (_, t, child) => CustomPaint(
        painter: VenireNavigationHighlight(
          layers: layers,
          tint: tint,
          shape: shape,
          energy: energy,
          strength: t,
          pulse: motion.enableSpatial ? math.sin(t * math.pi) : 0,
        ),
        child: child,
      ),
    );
  }
}
