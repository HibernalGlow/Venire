import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:material_3_expressive/material_3_expressive.dart';

import '../energy/venire_energy_motion.dart';
import '../energy/venire_energy_theme.dart';
import '../energy/venire_energy_tokens.dart';
import '../expressive_shapes.dart';
import '../venire_motion_tier.dart';
import 'venire_refresh_style.dart';

/// Phase of a pull-to-refresh indicator, shared by the live `EasyRefresh`
/// header and settings preview widgets.
enum VenireRefreshVisualPhase { idle, dragging, armed, refreshing, completed }

/// Renders the visual indicator for any [VenireRefreshStyle] at a given
/// pull [progress] (`0.0` at rest, `1.0` at trigger threshold, `>1.0` overpull)
/// and [phase].
///
/// Designed to work identically inside `VenireTopEdgeRefresh` and inside live
/// preview cards in appearance settings.
class VenireRefreshIndicatorVisual extends StatefulWidget {
  const VenireRefreshIndicatorVisual({
    super.key,
    required this.style,
    required this.progress,
    required this.phase,
    this.size = 46,
  });

  /// Requested style; [VenireRefreshStyle.auto] is resolved via context theme.
  final VenireRefreshStyle style;

  /// Normalized pull progress (`0.0..1.5+`).
  final double progress;

  /// Current lifecycle phase.
  final VenireRefreshVisualPhase phase;

  /// Nominal indicator diameter/height in logical pixels.
  final double size;

  @override
  State<VenireRefreshIndicatorVisual> createState() =>
      _VenireRefreshIndicatorVisualState();
}

class _VenireRefreshIndicatorVisualState
    extends State<VenireRefreshIndicatorVisual>
    with TickerProviderStateMixin {
  late final AnimationController _spinController;
  late final AnimationController _recedeController;

  @override
  void initState() {
    super.initState();
    _spinController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1400),
    );
    _recedeController = AnimationController(
      vsync: this,
      duration: VenireEnergyTokens.recedeSettle,
      value: widget.phase == VenireRefreshVisualPhase.completed ? 1.0 : 0.0,
    );
    _syncControllers(null);
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _syncControllers(null);
  }

  @override
  void didUpdateWidget(covariant VenireRefreshIndicatorVisual oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.phase != widget.phase || oldWidget.style != widget.style) {
      _syncControllers(oldWidget.phase);
    }
  }

  void _syncControllers(VenireRefreshVisualPhase? previousPhase) {
    final motionOff = VenireMotionScope.isOff(context);
    final active =
        widget.phase == VenireRefreshVisualPhase.refreshing && !motionOff;
    if (active) {
      if (!_spinController.isAnimating) {
        _spinController.repeat();
      }
    } else {
      if (_spinController.isAnimating) {
        _spinController.stop();
      }
    }

    if (widget.phase == VenireRefreshVisualPhase.completed) {
      if (motionOff) {
        _recedeController.value = 1.0;
      } else if (previousPhase != VenireRefreshVisualPhase.completed) {
        _recedeController.forward(from: 0.0);
      }
    } else {
      _recedeController.value = 0.0;
    }
  }

  @override
  void dispose() {
    _spinController.dispose();
    _recedeController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final resolved = widget.style.resolve(context);
    final clampedProgress = widget.progress.clamp(0.0, 1.45);
    final motionOff = VenireMotionScope.isOff(context);

    return KeyedSubtree(
      key: ValueKey('venire_refresh_visual_${resolved.name}'),
      child: switch (resolved) {
        VenireRefreshStyle.auto || VenireRefreshStyle.expressiveMorph =>
          _buildExpressiveMorph(context, clampedProgress, motionOff),
        VenireRefreshStyle.energyHalo => _buildEnergyHalo(
          context,
          clampedProgress,
          motionOff,
        ),
        VenireRefreshStyle.polygonOrbit => _buildPolygonOrbit(
          context,
          clampedProgress,
          motionOff,
        ),
        VenireRefreshStyle.wavyPulse => _buildWavyPulse(
          context,
          clampedProgress,
          motionOff,
        ),
        VenireRefreshStyle.minimalPill => _buildMinimalPill(
          context,
          clampedProgress,
          motionOff,
        ),
      },
    );
  }

  /// 1. Expressive Morph: M3E polygon morphing capsule + contained M3ELoadingIndicator.
  Widget _buildExpressiveMorph(
    BuildContext context,
    double progress,
    bool motionOff,
  ) {
    final scheme = Theme.of(context).colorScheme;
    final size = widget.size;
    final isRefreshing = widget.phase == VenireRefreshVisualPhase.refreshing;
    final isCompleted = widget.phase == VenireRefreshVisualPhase.completed;
    final isArmed = widget.phase == VenireRefreshVisualPhase.armed;

    if (isRefreshing) {
      return SizedBox(
        width: size,
        height: size,
        child: M3ELoadingIndicator(
          variant: M3ELoadingIndicatorVariant.contained,
          color: scheme.onPrimaryContainer,
          containerColor: scheme.primaryContainer,
          size: size,
        ),
      );
    }

    final shapeKind = isCompleted
        ? M3EShapeKind.softBurst
        : switch (progress) {
            < 0.35 => M3EShapeKind.circle,
            < 0.72 => M3EShapeKind.cookie9Sided,
            < 0.98 => M3EShapeKind.softBurst,
            _ => M3EShapeKind.flower,
          };

    final scale = isCompleted
        ? (motionOff ? 0.92 : 1.0 - 0.14 * _recedeController.value)
        : (0.72 + 0.28 * progress.clamp(0.0, 1.0) + (isArmed ? 0.06 : 0.0));
    final turns = motionOff ? 0.0 : -progress * 0.35;

    return AnimatedBuilder(
      animation: _recedeController,
      builder: (context, _) {
        final effectiveScale = isCompleted
            ? (1.0 - 0.18 * Curves.easeOut.transform(_recedeController.value))
            : scale;
        return Transform.scale(
          scale: effectiveScale,
          child: Transform.rotate(
            angle: turns * math.pi * 2,
            child: M3EShapeContainer(
              kind: shapeKind,
              width: size,
              height: size,
              color: isArmed || isCompleted
                  ? scheme.primaryContainer
                  : scheme.surfaceContainerHigh,
              child: Transform.rotate(
                angle: -turns * math.pi * 2,
                child: Icon(
                  isCompleted
                      ? Icons.check_rounded
                      : (isArmed
                            ? Icons.refresh_rounded
                            : Icons.arrow_downward_rounded),
                  size: size * 0.44,
                  color: isArmed || isCompleted
                      ? scheme.onPrimaryContainer
                      : scheme.primary,
                ),
              ),
            ),
          ),
        );
      },
    );
  }

  /// 2. EnergyUI Halo: Radical muted grayscale capsule + feathered 4-color
  /// Hue-Shifting halo + sharp-leading-edge arc + 1+1=3 core + 480ms recede.
  Widget _buildEnergyHalo(
    BuildContext context,
    double progress,
    bool motionOff,
  ) {
    final energy = context.venireEnergy;
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final size = widget.size;
    final isRefreshing = widget.phase == VenireRefreshVisualPhase.refreshing;
    final isCompleted = widget.phase == VenireRefreshVisualPhase.completed;
    final isArmed = widget.phase == VenireRefreshVisualPhase.armed;

    return AnimatedBuilder(
      animation: Listenable.merge([_spinController, _recedeController]),
      builder: (context, _) {
        // Immediate Recede rule: fade glow strictly to 0.0 within 480ms.
        final recedeT = isCompleted
            ? VenireEnergyMotion.recedeCurve.transform(_recedeController.value)
            : 0.0;
        final intensity = switch (widget.phase) {
          VenireRefreshVisualPhase.idle => 0.0,
          VenireRefreshVisualPhase.dragging =>
            VenireEnergyMotion.anticipationCurve.transform(
                  progress.clamp(0.0, 1.0),
                ) *
                0.78,
          VenireRefreshVisualPhase.armed => 0.96,
          VenireRefreshVisualPhase.refreshing => 1.0,
          VenireRefreshVisualPhase.completed => (1.0 - recedeT).clamp(0.0, 1.0),
        };
        final sweepAngle = isRefreshing
            ? _spinController.value * math.pi * 2
            : progress * math.pi * 1.65;

        return SizedBox(
          width: size + 28,
          height: size + 28,
          child: CustomPaint(
            painter: _EnergyHaloRefreshPainter(
              energy: energy,
              isDark: isDark,
              capsuleRadius: size * 0.5,
              intensity: intensity,
              progress: progress.clamp(0.0, 1.0),
              sweepAngle: motionOff ? 0.0 : sweepAngle,
              isRefreshing: isRefreshing,
              isArmed: isArmed,
              isCompleted: isCompleted,
            ),
            child: Center(
              child: isCompleted
                  ? Icon(
                      Icons.check_rounded,
                      size: size * 0.42,
                      color: energy.onSurface,
                    )
                  : isRefreshing
                  ? const SizedBox.shrink()
                  : Transform.rotate(
                      angle: isArmed
                          ? math.pi
                          : progress.clamp(0.0, 1.0) * math.pi,
                      child: Icon(
                        Icons.arrow_downward_rounded,
                        size: size * 0.38,
                        color: energy.onSurface,
                      ),
                    ),
            ),
          ),
        );
      },
    );
  }

  /// 3. Polygon Orbit: 4 M3E expressive shapes orbiting around a central core.
  Widget _buildPolygonOrbit(
    BuildContext context,
    double progress,
    bool motionOff,
  ) {
    final scheme = Theme.of(context).colorScheme;
    final size = widget.size;
    final isRefreshing = widget.phase == VenireRefreshVisualPhase.refreshing;
    final isCompleted = widget.phase == VenireRefreshVisualPhase.completed;
    final isArmed = widget.phase == VenireRefreshVisualPhase.armed;

    return AnimatedBuilder(
      animation: Listenable.merge([_spinController, _recedeController]),
      builder: (context, _) {
        final recede = isCompleted
            ? Curves.easeOut.transform(_recedeController.value)
            : 0.0;
        final orbitRadius = isCompleted
            ? (size * 0.42) * (1.0 - recede)
            : (size * 0.20) +
                  (size * 0.24) *
                      (isRefreshing ? 1.0 : progress.clamp(0.0, 1.0));
        final baseAngle = motionOff
            ? 0.0
            : (isRefreshing
                  ? _spinController.value * math.pi * 2
                  : progress * math.pi * 1.2);
        const orbitShapes = [
          M3EShapeKind.clover4Leaf,
          M3EShapeKind.gem,
          M3EShapeKind.softBurst,
          M3EShapeKind.cookie9Sided,
        ];
        final orbitColors = [
          scheme.primary,
          scheme.tertiary,
          scheme.secondary,
          scheme.primaryContainer,
        ];

        return SizedBox(
          width: size + 20,
          height: size + 20,
          child: Stack(
            alignment: Alignment.center,
            children: [
              if (!isCompleted || recede < 0.95)
                for (var i = 0; i < orbitShapes.length; i++)
                  Transform.translate(
                    offset: Offset(
                      math.cos(baseAngle + i * math.pi / 2) * orbitRadius,
                      math.sin(baseAngle + i * math.pi / 2) * orbitRadius,
                    ),
                    child: Opacity(
                      opacity:
                          (isCompleted
                                  ? (1.0 - recede)
                                  : progress.clamp(0.25, 1.0))
                              .clamp(0.0, 1.0),
                      child: M3EShapeContainer(
                        kind: orbitShapes[i],
                        width: isArmed || isRefreshing ? 13 : 11,
                        height: isArmed || isRefreshing ? 13 : 11,
                        color: orbitColors[i],
                        child: const SizedBox.shrink(),
                      ),
                    ),
                  ),
              Container(
                width: size * 0.62,
                height: size * 0.62,
                decoration: ShapeDecoration(
                  color: scheme.surfaceContainerHigh,
                  shape: VenireShapes.allShape(10),
                  shadows: [
                    BoxShadow(
                      color: scheme.shadow.withValues(alpha: 0.12),
                      blurRadius: 8,
                      offset: const Offset(0, 2),
                    ),
                  ],
                ),
                alignment: Alignment.center,
                child: Icon(
                  isCompleted
                      ? Icons.check_rounded
                      : (isRefreshing
                            ? Icons.auto_awesome_rounded
                            : Icons.refresh_rounded),
                  size: size * 0.34,
                  color: scheme.primary,
                ),
              ),
            ],
          ),
        );
      },
    );
  }

  /// 4. Wavy Pulse: M3E sinusoidal wavy ring + centered spring-morphing icon.
  Widget _buildWavyPulse(
    BuildContext context,
    double progress,
    bool motionOff,
  ) {
    final scheme = Theme.of(context).colorScheme;
    final size = widget.size;
    final isRefreshing = widget.phase == VenireRefreshVisualPhase.refreshing;
    final isCompleted = widget.phase == VenireRefreshVisualPhase.completed;
    final isArmed = widget.phase == VenireRefreshVisualPhase.armed;

    return AnimatedBuilder(
      animation: Listenable.merge([_spinController, _recedeController]),
      builder: (context, _) {
        final phaseRad = motionOff
            ? 0.0
            : (isRefreshing
                  ? _spinController.value * math.pi * 2
                  : progress * math.pi * 1.5);
        final waveAmp = isCompleted
            ? 0.0
            : (isRefreshing ? 2.4 : 2.2 * progress.clamp(0.0, 1.0));
        final sweepFraction = isCompleted || isRefreshing
            ? 1.0
            : progress.clamp(0.12, 1.0);

        return SizedBox(
          width: size + 10,
          height: size + 10,
          child: CustomPaint(
            painter: _WavyPulseRefreshPainter(
              trackColor: scheme.surfaceContainerHighest,
              waveColor: isArmed || isRefreshing || isCompleted
                  ? scheme.primary
                  : scheme.secondary,
              surfaceColor: scheme.surfaceContainerHigh,
              waveAmplitude: waveAmp,
              phaseRad: phaseRad,
              sweepFraction: sweepFraction,
            ),
            child: Center(
              child: Icon(
                isCompleted
                    ? Icons.check_rounded
                    : (isRefreshing
                          ? Icons.sync_rounded
                          : (isArmed
                                ? Icons.refresh_rounded
                                : Icons.arrow_downward_rounded)),
                size: size * 0.40,
                color: scheme.primary,
              ),
            ),
          ),
        );
      },
    );
  }

  /// 5. Minimal Pill: Lightweight superellipse status pill + compact M3E indicator.
  Widget _buildMinimalPill(
    BuildContext context,
    double progress,
    bool motionOff,
  ) {
    final scheme = Theme.of(context).colorScheme;
    final isRefreshing = widget.phase == VenireRefreshVisualPhase.refreshing;
    final isCompleted = widget.phase == VenireRefreshVisualPhase.completed;
    final isArmed = widget.phase == VenireRefreshVisualPhase.armed;

    return Container(
      height: 36,
      padding: const EdgeInsets.symmetric(horizontal: 14),
      decoration: ShapeDecoration(
        color: scheme.surfaceContainerHigh,
        shape: RoundedSuperellipseBorder(
          borderRadius: BorderRadius.circular(999),
          side: BorderSide(
            color: (isArmed || isRefreshing)
                ? scheme.primary.withValues(alpha: 0.42)
                : scheme.outlineVariant.withValues(alpha: 0.7),
            width: 1,
          ),
        ),
        shadows: [
          BoxShadow(
            color: scheme.shadow.withValues(alpha: 0.10),
            blurRadius: 10,
            offset: const Offset(0, 3),
          ),
        ],
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (isRefreshing && !motionOff)
            SizedBox(
              width: 18,
              height: 18,
              child: FittedBox(
                child: M3ELoadingIndicator(color: scheme.primary, size: 24),
              ),
            )
          else
            Transform.rotate(
              angle: isCompleted
                  ? 0
                  : (isArmed ? math.pi : progress.clamp(0.0, 1.0) * math.pi),
              child: Icon(
                isCompleted
                    ? Icons.check_rounded
                    : Icons.arrow_downward_rounded,
                size: 16,
                color: isCompleted || isArmed
                    ? scheme.primary
                    : scheme.onSurfaceVariant,
              ),
            ),
          const SizedBox(width: 8),
          Container(
            width: 28,
            height: 4,
            clipBehavior: Clip.antiAlias,
            decoration: BoxDecoration(
              color: scheme.surfaceContainerHighest,
              borderRadius: BorderRadius.circular(999),
            ),
            alignment: Alignment.centerLeft,
            child: FractionallySizedBox(
              widthFactor: isRefreshing || isCompleted
                  ? 1.0
                  : progress.clamp(0.08, 1.0),
              child: DecoratedBox(
                decoration: BoxDecoration(
                  color: isCompleted ? scheme.tertiary : scheme.primary,
                  borderRadius: BorderRadius.circular(999),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _EnergyHaloRefreshPainter extends CustomPainter {
  const _EnergyHaloRefreshPainter({
    required this.energy,
    required this.isDark,
    required this.capsuleRadius,
    required this.intensity,
    required this.progress,
    required this.sweepAngle,
    required this.isRefreshing,
    required this.isArmed,
    required this.isCompleted,
  });

  final VenireEnergyTheme energy;
  final bool isDark;
  final double capsuleRadius;
  final double intensity;
  final double progress;
  final double sweepAngle;
  final bool isRefreshing;
  final bool isArmed;
  final bool isCompleted;

  @override
  void paint(Canvas canvas, Size size) {
    final center = Offset(size.width / 2, size.height / 2);
    final r = capsuleRadius;

    // 1. Feathered under-glow halo (zero hard rings; fades to 0 on completion).
    if (intensity > 0.01) {
      final haloRect = Rect.fromCircle(center: center, radius: r + 5);
      final haloPaint = Paint()
        ..shader = SweepGradient(
          transform: GradientRotation(sweepAngle),
          colors: [
            VenireEnergyTokens.blueBase.withValues(
              alpha: (isDark ? 0.58 : 0.42) * intensity,
            ),
            VenireEnergyTokens.blueHighlight.withValues(
              alpha: (isDark ? 0.50 : 0.36) * intensity,
            ),
            VenireEnergyTokens.redHighlight.withValues(
              alpha: (isDark ? 0.48 : 0.34) * intensity,
            ),
            VenireEnergyTokens.yellowBase.withValues(
              alpha: (isDark ? 0.42 : 0.30) * intensity,
            ),
            VenireEnergyTokens.greenBase.withValues(
              alpha: (isDark ? 0.48 : 0.34) * intensity,
            ),
            VenireEnergyTokens.blueBase.withValues(
              alpha: (isDark ? 0.58 : 0.42) * intensity,
            ),
          ],
        ).createShader(haloRect)
        ..maskFilter = const MaskFilter.blur(BlurStyle.normal, 14);
      canvas.drawCircle(center, r + 3, haloPaint);
    }

    // 2. Pure muted grayscale capsule (no color cast in resting chrome).
    final capsuleFill = Paint()
      ..color = isDark
          ? VenireEnergyTokens.darkSurfaceContainerHigh
          : VenireEnergyTokens.lightSurface;
    canvas.drawCircle(center, r, capsuleFill);

    final hairline = Paint()
      ..color = energy.outlineVariant
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.0;
    canvas.drawCircle(center, r - 0.5, hairline);

    // 3. Sharp-leading-edge 4-color Hue-Shifting energy arc.
    if (intensity > 0.02) {
      final arcRect = Rect.fromCircle(center: center, radius: r - 2.2);
      final sweepLen = isRefreshing
          ? math.pi * 1.55
          : (math.pi * 1.85 * progress.clamp(0.12, 1.0));
      final startAngle = -math.pi / 2 + sweepAngle;
      final arcPaint = Paint()
        ..style = PaintingStyle.stroke
        ..strokeWidth = 2.6
        ..strokeCap = StrokeCap.round
        ..shader = SweepGradient(
          startAngle: 0,
          endAngle: math.pi * 2,
          transform: GradientRotation(startAngle),
          colors: [
            Colors.transparent,
            VenireEnergyTokens.greenBase.withValues(alpha: 0.72 * intensity),
            VenireEnergyTokens.yellowBase.withValues(alpha: 0.85 * intensity),
            VenireEnergyTokens.redHighlight.withValues(alpha: 0.92 * intensity),
            VenireEnergyTokens.blueBase.withValues(alpha: intensity),
            VenireEnergyTokens.blueHighlight.withValues(alpha: intensity),
          ],
          stops: const [0.0, 0.22, 0.46, 0.70, 0.90, 1.0],
        ).createShader(arcRect);
      canvas.drawArc(arcRect, startAngle, sweepLen, false, arcPaint);
    }

    // 4. Geometric 1+1=3 overlapping diamond starburst on ignition (refreshing).
    if (isRefreshing && intensity > 0.05) {
      _paintOnePlusOneEqualsThreeStar(canvas, center, r * 0.48, sweepAngle);
    }
  }

  void _paintOnePlusOneEqualsThreeStar(
    Canvas canvas,
    Offset center,
    double radius,
    double angle,
  ) {
    Path buildSparkle(Offset c, double s, double rot) {
      final path = Path();
      for (var i = 0; i < 8; i++) {
        final a = rot + i * math.pi / 4;
        final len = i.isEven ? s : s * 0.36;
        final pt = Offset(c.dx + math.cos(a) * len, c.dy + math.sin(a) * len);
        if (i == 0) {
          path.moveTo(pt.dx, pt.dy);
        } else {
          path.lineTo(pt.dx, pt.dy);
        }
      }
      return path..close();
    }

    final backCenter =
        center + Offset(math.cos(angle) * 2.5, math.sin(angle) * 2.5);
    final frontCenter =
        center - Offset(math.cos(angle) * 2.0, math.sin(angle) * 2.0);
    final backPath = buildSparkle(backCenter, radius, angle * 0.5);
    final frontPath = buildSparkle(
      frontCenter,
      radius * 0.92,
      -angle * 0.5 + math.pi / 4,
    );

    canvas.drawPath(
      backPath,
      Paint()..color = VenireEnergyTokens.bluePairBase.withValues(alpha: 0.92),
    );
    canvas.drawPath(
      frontPath,
      Paint()..color = VenireEnergyTokens.bluePairTop.withValues(alpha: 0.95),
    );

    // True geometric intersection clip igniting the 3rd luminous color.
    canvas.save();
    canvas.clipPath(backPath);
    canvas.clipPath(frontPath);
    final coreRect = Rect.fromCircle(center: center, radius: radius);
    canvas.drawRect(
      coreRect,
      Paint()
        ..shader = const RadialGradient(
          colors: [
            VenireEnergyTokens.bluePairIgnitionCore,
            VenireEnergyTokens.bluePairIgnitionEdge,
          ],
        ).createShader(coreRect),
    );
    canvas.restore();
  }

  @override
  bool shouldRepaint(covariant _EnergyHaloRefreshPainter old) =>
      old.intensity != intensity ||
      old.progress != progress ||
      old.sweepAngle != sweepAngle ||
      old.isRefreshing != isRefreshing ||
      old.isArmed != isArmed ||
      old.isCompleted != isCompleted ||
      old.isDark != isDark ||
      old.energy != energy;
}

class _WavyPulseRefreshPainter extends CustomPainter {
  const _WavyPulseRefreshPainter({
    required this.trackColor,
    required this.waveColor,
    required this.surfaceColor,
    required this.waveAmplitude,
    required this.phaseRad,
    required this.sweepFraction,
  });

  final Color trackColor;
  final Color waveColor;
  final Color surfaceColor;
  final double waveAmplitude;
  final double phaseRad;
  final double sweepFraction;

  @override
  void paint(Canvas canvas, Size size) {
    final center = Offset(size.width / 2, size.height / 2);
    final baseRadius = math.min(size.width, size.height) / 2 - 4;

    canvas.drawCircle(center, baseRadius - 2, Paint()..color = surfaceColor);
    canvas.drawCircle(
      center,
      baseRadius,
      Paint()
        ..color = trackColor
        ..style = PaintingStyle.stroke
        ..strokeWidth = 2.0,
    );

    const steps = 64;
    const waves = 8.0;
    final totalAngle = math.pi * 2 * sweepFraction.clamp(0.05, 1.0);
    final path = Path();
    for (var i = 0; i <= steps; i++) {
      final t = i / steps;
      final theta = -math.pi / 2 + t * totalAngle;
      final r = baseRadius + math.sin(theta * waves + phaseRad) * waveAmplitude;
      final pt = Offset(
        center.dx + math.cos(theta) * r,
        center.dy + math.sin(theta) * r,
      );
      if (i == 0) {
        path.moveTo(pt.dx, pt.dy);
      } else {
        path.lineTo(pt.dx, pt.dy);
      }
    }

    canvas.drawPath(
      path,
      Paint()
        ..color = waveColor
        ..style = PaintingStyle.stroke
        ..strokeWidth = 2.6
        ..strokeCap = StrokeCap.round,
    );
  }

  @override
  bool shouldRepaint(covariant _WavyPulseRefreshPainter old) =>
      old.waveAmplitude != waveAmplitude ||
      old.phaseRad != phaseRad ||
      old.sweepFraction != sweepFraction ||
      old.waveColor != waveColor ||
      old.trackColor != trackColor ||
      old.surfaceColor != surfaceColor;
}
