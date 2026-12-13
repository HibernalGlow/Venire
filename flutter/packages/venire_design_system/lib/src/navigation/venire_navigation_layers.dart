import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:material_3_expressive/material_3_expressive.dart';

import '../energy/venire_energy_theme.dart';
import '../energy/widgets/energy_decorators.dart';
import '../expressive_shapes.dart';
import '../motion/venire_motion_theme.dart';

part 'venire_navigation_highlight.dart';

/// Resolved once per destination. Neither ordering nor localization is a seed.
@immutable
final class VenireNavigationLayers {
  const VenireNavigationLayers(
    this.back,
    this.front, {
    this.overlap = false,
    this.randomOnSelect = false,
  });

  final M3EShapeKind back;
  final M3EShapeKind front;

  /// The second silhouette stays available when returning to double mode.
  /// Optional icon decoration has its own independent switch.
  final bool overlap;
  final bool randomOnSelect;

  VenireNavigationLayers copyWith({
    M3EShapeKind? back,
    M3EShapeKind? front,
    bool? overlap,
    bool? randomOnSelect,
  }) => VenireNavigationLayers(
    back ?? this.back,
    front ?? this.front,
    overlap: overlap ?? this.overlap,
    randomOnSelect: randomOnSelect ?? this.randomOnSelect,
  );

  VenireNavigationLayers shuffled(String id) {
    final seed = math.Random().nextInt(1 << 30);
    final pool = VenireExpressiveShapes.widgetContainerPool;
    final candidates = VenireExpressiveShapes.assignUniqueRandomTokens(
      [for (final kind in pool) kind.name],
      shuffleSeed: _stableSeed(id) + seed,
    ).values.map((token) => VenireExpressiveShapes.resolve(token)!);
    final next = candidates.firstWhere((kind) => kind != back);
    return copyWith(
      back: next,
      front: overlap
          ? candidates.firstWhere((kind) => kind != next && kind != front)
          : null,
    );
  }

  factory VenireNavigationLayers.forId(String id, {int seed = 0}) {
    final pair = VenireExpressiveShapes.assignUniqueRandomTokens(const [
      'back',
      'front',
    ], shuffleSeed: _stableSeed(id) + seed);
    return VenireNavigationLayers(
      VenireExpressiveShapes.resolve(pair['back'])!,
      VenireExpressiveShapes.resolve(pair['front'])!,
    );
  }

  static int _stableSeed(String id) => id.codeUnits.fold<int>(
    17,
    (hash, code) => (hash * 31 + code) & 0x7fffffff,
  );

  Map<String, Object> toJson() => {
    'back': back.name,
    'front': front.name,
    'overlap': overlap,
    'randomOnSelect': randomOnSelect,
  };

  static Map<String, VenireNavigationLayers> decode(Object? raw) {
    if (raw is! Map) return const {};
    final result = <String, VenireNavigationLayers>{};
    for (final entry in raw.entries) {
      final id = entry.key;
      final value = entry.value;
      if (id is! String || id.isEmpty || value is! Map) continue;
      M3EShapeKind? read(String layer) {
        final token = value[layer];
        return token is String
            ? VenireExpressiveShapes.resolve(token, seedKey: '$id/$layer')
            : null;
      }

      final back = read('back');
      final front = read('front');
      if (back != null && front != null) {
        result[id] = VenireNavigationLayers(
          back,
          front,
          overlap: value['overlap'] == true,
          randomOnSelect: value['randomOnSelect'] == true,
        );
      }
    }
    return result;
  }

  @override
  bool operator ==(Object other) =>
      other is VenireNavigationLayers &&
      back == other.back &&
      front == other.front &&
      overlap == other.overlap &&
      randomOnSelect == other.randomOnSelect;

  @override
  int get hashCode => Object.hash(back, front, overlap, randomOnSelect);
}

/// One draw per actual destination change. Keep the last draw for inactive
/// items so the outgoing pill and optional icons retain their silhouettes.
class VenireNavigationLayerBuilder extends StatefulWidget {
  const VenireNavigationLayerBuilder({
    super.key,
    required this.layers,
    required this.activeId,
    required this.builder,
    this.workspaceId,
  });
  final Map<String, VenireNavigationLayers> layers;
  final String activeId;
  final String? workspaceId;
  final Widget Function(BuildContext, Map<String, VenireNavigationLayers>)
  builder;

  @override
  State<VenireNavigationLayerBuilder> createState() =>
      _NavigationLayerBuilderState();
}

class _NavigationLayerBuilderState extends State<VenireNavigationLayerBuilder> {
  final _draws = <String, VenireNavigationLayers>{};

  @override
  void initState() {
    super.initState();
    _draw();
  }

  void _draw() {
    final id = widget.activeId;
    final configured = widget.layers[id];
    if (configured == null || !configured.randomOnSelect) return;
    _draws[id] = (_draws[id] ?? configured).shuffled(id);
  }

  @override
  void didUpdateWidget(VenireNavigationLayerBuilder oldWidget) {
    super.didUpdateWidget(oldWidget);
    final changed = oldWidget.workspaceId != widget.workspaceId;
    if (changed) _draws.clear();
    _draws.removeWhere((id, _) => widget.layers[id] != oldWidget.layers[id]);
    if (changed || oldWidget.activeId != widget.activeId) _draw();
  }

  @override
  Widget build(BuildContext context) => widget.builder(
    context,
    _draws.isEmpty ? widget.layers : {...widget.layers, ..._draws},
  );
}

/// Shared by the navigation renderers and the shape picker. The parent still
/// owns hit testing, keyboard actions, labels and the indicator animation.
class VenireNavigationMark extends StatelessWidget {
  const VenireNavigationMark({
    super.key,
    required this.layers,
    required this.family,
    required this.selected,
    required this.iconBuilder,
    this.progress,
    this.reduceMotion = false,
    this.size = 24,
    this.onPill = false,
  });

  final VenireNavigationLayers layers;
  final VenireEnergyAccentFamily family;
  final bool selected;
  final Widget Function(double size, Color color) iconBuilder;
  final double? progress;
  final bool reduceMotion;
  final double size;
  final bool onPill;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final energy = theme.extension<VenireEnergyTheme>() != null;
    final motion = VenireMotionTheme.of(context);
    final reduced =
        reduceMotion || motion.effectiveSpatial(context) == Duration.zero;
    final colors = theme.colorScheme;
    final target = selected ? 1.0 : 0.0;
    Widget frame(double t) {
      final pulse = reduced || !motion.enableSpatial
          ? 0.0
          : math.sin(t * math.pi);
      final paint = _LayerPaint(
        layers: layers,
        family: family,
        colors: colors,
        energy: energy,
        onPill: onPill,
        selection: t,
        pulse: pulse,
      );
      return SizedBox.square(
        dimension: size,
        child: CustomPaint(
          painter: paint,
          child: Center(
            child: Transform.translate(
              offset: paint.frontOffset * size,
              child: iconBuilder(size * (0.68 + 0.035 * t), paint.ink),
            ),
          ),
        ),
      );
    }

    // Floating and docked items already animate their selection. A sidebar
    // has only the destination's bool and drives this same frame locally.
    if (progress != null || reduced) return frame(reduced ? target : progress!);
    return TweenAnimationBuilder<double>(
      tween: Tween(end: target),
      duration: motion.effectiveSpatial(context),
      curve: Curves.easeInOutCubic,
      builder: (_, t, _) => frame(t),
    );
  }
}

final class _LayerPaint extends CustomPainter {
  _LayerPaint({
    required this.layers,
    required this.family,
    required this.colors,
    required this.energy,
    required this.onPill,
    required this.selection,
    required this.pulse,
  });

  final VenireNavigationLayers layers;
  final VenireEnergyAccentFamily family;
  final ColorScheme colors;
  final bool energy;
  final bool onPill;
  final double selection;
  final double pulse;

  // Only 35 normalized outlines. No polygon construction or boolean path
  // operations on animation frames.
  static final _paths = <M3EShapeKind, Path>{};
  static Path _path(M3EShapeKind shape) => _paths.putIfAbsent(
    shape,
    () => M3EShapeClipper(shape).getClip(const Size.square(1)),
  );

  Offset get frontOffset {
    final distance = 0.135 + selection * 0.018 - pulse * 0.065;
    return Offset(distance, distance * 0.88);
  }

  Color get _tone => switch (family) {
    VenireEnergyAccentFamily.blue ||
    VenireEnergyAccentFamily.cyan => colors.primary,
    VenireEnergyAccentFamily.red ||
    VenireEnergyAccentFamily.violet => colors.tertiary,
    _ => colors.secondary,
  };

  Color get _front {
    if (energy) {
      final rest = Color.lerp(
        colors.surfaceContainerHigh,
        family.midColor,
        0.36,
      )!;
      final active = onPill ? family.basePlane : family.topColor;
      return Color.lerp(rest, active, selection)!;
    }
    final rest = Color.lerp(colors.surfaceContainerHigh, _tone, 0.27)!;
    return Color.lerp(rest, onPill ? colors.surface : _tone, selection)!;
  }

  Color get ink =>
      _front.computeLuminance() > 0.24 ? const Color(0xff11131a) : Colors.white;

  @override
  void paint(Canvas canvas, Size size) {
    if (size.isEmpty) return;
    final t = selection;
    final back = energy
        ? Color.lerp(family.basePlane, family.midColor, onPill ? t * 0.45 : 0)!
        : Color.lerp(colors.primaryContainer, colors.tertiary, 0.55)!;
    final front = _front;
    final joint = energy
        ? family.highlightColor
        : Color.lerp(colors.secondaryContainer, colors.primary, 0.50)!;
    final center = size.center(Offset.zero);
    final extent = size.shortestSide;
    final offset = frontOffset;
    final rearSize = 0.91 + t * 0.08 + pulse * (energy ? 0.04 : 0.14);
    final faceSize = 1.0 + t * 0.045 + pulse * 0.055;
    final rear = _path(layers.back);
    final face = _path(layers.front);
    canvas.save();
    canvas.translate(center.dx, center.dy);
    canvas.scale(extent);
    void positionBack() {
      canvas.translate(-0.20 - pulse * 0.075, -0.18 + pulse * 0.08);
      canvas.rotate(-pulse * (energy ? 0.18 : 0.52) - (energy ? 0 : t * 0.15));
      canvas.scale(rearSize);
      canvas.translate(-0.5, -0.5);
    }

    void positionFront() {
      canvas.translate(offset.dx, offset.dy);
      canvas.rotate(pulse * (energy ? 0.10 : 0.32));
      canvas.scale(faceSize);
      canvas.translate(-0.5, -0.5);
    }

    canvas.save();
    positionBack();
    canvas.drawPath(
      rear,
      Paint()..color = back.withValues(alpha: 0.62 + t * 0.38),
    );
    canvas.restore();
    canvas.save();
    positionFront();
    canvas.drawPath(face, Paint()..color = front);
    canvas.restore();

    // Reuse the exact same two transforms, so the third color never escapes
    // the intersection, even for concave flowers or a rapidly reversing tap.
    canvas.save();
    positionBack();
    canvas.clipPath(rear);
    canvas.translate(0.5, 0.5);
    canvas.scale(1 / rearSize);
    canvas.rotate(pulse * (energy ? 0.18 : 0.52) + (energy ? 0 : t * 0.15));
    canvas.translate(0.20 + pulse * 0.075, 0.18 - pulse * 0.08);
    positionFront();
    final paint = Paint();
    if (energy) {
      paint.shader = RadialGradient(
        center: Alignment(-0.76 + pulse * 0.6, -0.67),
        radius: 0.84,
        colors: [
          Color.lerp(joint, Colors.white, 0.25 + pulse * 0.34)!,
          Color.lerp(joint, front, 0.60)!,
          front,
        ],
      ).createShader(const Rect.fromLTWH(0, 0, 1, 1));
    } else {
      paint.color = Color.lerp(joint, front, 0.42)!;
    }
    canvas.drawPath(face, paint);
    canvas.restore();
    canvas.restore();
  }

  @override
  bool shouldRepaint(_LayerPaint old) =>
      layers != old.layers ||
      family != old.family ||
      colors != old.colors ||
      energy != old.energy ||
      selection != old.selection ||
      pulse != old.pulse ||
      onPill != old.onPill;
}
