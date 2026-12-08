import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../venire_energy_motion.dart';
import '../venire_energy_state.dart';
import '../venire_energy_theme.dart';
import '../venire_energy_tokens.dart';
import 'energy_decorators.dart';

/// Multi-phase Spectrum-Shifted Horizon & 3-Layer Radial Voice Beacon grounded
/// in `sheet_ai-era_02_Borealis_-_Overview_-_Energy.jpg` and
/// `sheet_gemini_03_PressHold_SideSwipe_Carousel_FadeOnOff_x2_v11.jpg`.
///
/// Features a subtle Blue -> Periwinkle -> Blush/Cyan spectrum shift along the
/// leading horizon ridge (or follows contextual [family] / [VenireEnergyScope])
/// and recedes to 0 glow upon [VenireEnergyState.completed].
class VenireEnergyVoiceBeacon extends StatefulWidget {
  const VenireEnergyVoiceBeacon({
    super.key,
    this.state = VenireEnergyState.listening,
    this.height = 96,
    this.animate = true,
    this.phase,
    this.label,
    this.family,
  });

  final VenireEnergyState state;
  final double height;
  final bool animate;
  final double? phase;
  final String? label;
  final VenireEnergyAccentFamily? family;

  @override
  State<VenireEnergyVoiceBeacon> createState() =>
      _VenireEnergyVoiceBeaconState();
}

class _VenireEnergyVoiceBeaconState extends State<VenireEnergyVoiceBeacon>
    with SingleTickerProviderStateMixin {
  AnimationController? _controller;

  bool get _isActive =>
      widget.state == VenireEnergyState.listening ||
      widget.state == VenireEnergyState.thinking ||
      widget.state == VenireEnergyState.generating;

  @override
  void initState() {
    super.initState();
    _sync();
  }

  @override
  void didUpdateWidget(covariant VenireEnergyVoiceBeacon oldWidget) {
    super.didUpdateWidget(oldWidget);
    _sync();
  }

  void _sync() {
    if (widget.animate && widget.phase == null && _isActive) {
      _controller ??= AnimationController(
        vsync: this,
        duration: VenireEnergyTokens.voiceRippleCycle,
      )..repeat();
    } else {
      _controller?.stop();
    }
  }

  @override
  void dispose() {
    _controller?.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final energy = context.venireEnergy;
    final activeFamily = widget.family ?? VenireEnergyScope.of(context);
    final isDark = energy.brightness == Brightness.dark;
    final ctrl = _controller;

    Widget buildStage(double t) {
      return RepaintBoundary(
        child: ClipRRect(
          borderRadius: BorderRadius.circular(24),
          child: AnimatedContainer(
            duration: VenireEnergyMotion.recedeSettle,
            curve: VenireEnergyMotion.recedeCurve,
            height: widget.height,
            width: double.infinity,
            decoration: BoxDecoration(
              color: isDark ? const Color(0xFF070910) : energy.surfaceLow,
              borderRadius: BorderRadius.circular(24),
              border: Border.all(color: energy.outlineVariant),
            ),
            child: Stack(
              fit: StackFit.expand,
              children: [
                AnimatedOpacity(
                  duration: VenireEnergyMotion.recedeSettle,
                  curve: VenireEnergyMotion.recedeCurve,
                  opacity: _isActive ? 1.0 : 0.0,
                  child: CustomPaint(
                    painter: _VoiceBeaconPainter(
                      phase: t,
                      family: activeFamily,
                      isDark: isDark,
                    ),
                  ),
                ),
                if (widget.label != null)
                  Positioned(
                    left: 18,
                    top: 14,
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Container(
                          width: 8,
                          height: 8,
                          decoration: BoxDecoration(
                            shape: BoxShape.circle,
                            color: _isActive
                                ? activeFamily.midColor
                                : energy.onSurfaceVariant,
                            boxShadow: _isActive
                                ? [
                                    BoxShadow(
                                      color: activeFamily.ambientGlow
                                          .withValues(alpha: 0.72),
                                      blurRadius: 8,
                                    ),
                                  ]
                                : null,
                          ),
                        ),
                        const SizedBox(width: 8),
                        Text(
                          widget.label!,
                          style: TextStyle(
                            color: energy.onSurface,
                            fontSize: 12.5,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                      ],
                    ),
                  ),
              ],
            ),
          ),
        ),
      );
    }

    if (widget.phase != null || ctrl == null) {
      return buildStage(widget.phase ?? 0.35);
    }
    return AnimatedBuilder(
      animation: ctrl,
      builder: (context, _) => buildStage(ctrl.value),
    );
  }
}

class _VoiceBeaconPainter extends CustomPainter {
  const _VoiceBeaconPainter({
    required this.phase,
    required this.family,
    required this.isDark,
  });

  final double phase;
  final VenireEnergyAccentFamily family;
  final bool isDark;

  @override
  void paint(Canvas canvas, Size size) {
    final w = size.width;
    final h = size.height;
    final pulse = 0.5 + 0.5 * math.sin(phase * math.pi * 2.0);
    final cx = w * 0.5;
    final cy = h * 1.18;

    // Multi-phase spectrum shift stops:
    // Default Blue shifts Blue -> Periwinkle -> Soft Blush Pink -> Electric Cyan
    // (avoiding flat monochrome blue), while other families shift through their
    // own Hue-Shifted mid/highlight + 1+1=3 third-color ignition core.
    final isCanonicalBlue = family == VenireEnergyAccentFamily.blue;
    final leadLeft = family.topColor;
    final leadCenter = isCanonicalBlue
        ? VenireEnergyTokens.blueHighlight
        : family.highlightColor;
    final prismShift = isCanonicalBlue
        ? const Color(0xFFFFB8E4)
        : family.ignitionCore;
    final tailRight = isCanonicalBlue
        ? VenireEnergyTokens.blueCyanShift
        : family.midColor;

    // 1. Wide Borealis atmospheric tail dome with subtle spectrum bloom
    final domeRect = Rect.fromCenter(
      center: Offset(cx, h * 0.96),
      width: w * (0.94 + pulse * 0.08),
      height: h * (1.35 + pulse * 0.16),
    );
    canvas.drawOval(
      domeRect,
      Paint()
        ..shader = RadialGradient(
          center: const Alignment(0, 0.55),
          radius: 0.95,
          colors: [
            prismShift.withValues(alpha: isDark ? 0.42 : 0.36),
            leadCenter.withValues(alpha: isDark ? 0.34 : 0.28),
            leadLeft.withValues(alpha: isDark ? 0.22 : 0.16),
            Colors.transparent,
          ],
          stops: const [0.0, 0.34, 0.64, 1.0],
        ).createShader(domeRect)
        ..maskFilter = const MaskFilter.blur(BlurStyle.normal, 18),
    );

    // 2. Three concentric radial voice arcs with spectrum-shifted crests
    for (var i = 0; i < 3; i++) {
      final r = h * (0.64 + i * 0.22 + pulse * 0.06);
      final arcRect = Rect.fromCircle(center: Offset(cx, cy), radius: r);
      final alpha = (0.86 - i * 0.24).clamp(0.18, 0.95);
      canvas.drawArc(
        arcRect,
        math.pi * 1.14,
        math.pi * 0.72,
        false,
        Paint()
          ..style = PaintingStyle.stroke
          ..strokeWidth = i == 0 ? 3.0 : (2.1 - i * 0.4)
          ..shader = LinearGradient(
            colors: [
              Colors.transparent,
              leadLeft.withValues(alpha: alpha),
              leadCenter.withValues(alpha: alpha),
              (isDark ? Colors.white : prismShift).withValues(alpha: alpha),
              tailRight.withValues(alpha: alpha),
              Colors.transparent,
            ],
            stops: const [0.0, 0.18, 0.38, 0.54, 0.78, 1.0],
          ).createShader(Rect.fromLTWH(0, 0, w, h))
          ..maskFilter = i == 0
              ? null
              : const MaskFilter.blur(BlurStyle.normal, 2.5),
      );
    }

    // 3. Sharp leading-edge multi-phase spectrum horizon crest at bottom
    final crestPath = Path()
      ..moveTo(w * 0.08, h - 2)
      ..quadraticBezierTo(cx, h * (0.58 - pulse * 0.06), w * 0.92, h - 2);
    canvas.drawPath(
      crestPath,
      Paint()
        ..style = PaintingStyle.stroke
        ..strokeWidth = 2.1
        ..shader = LinearGradient(
          stops: const [0.0, 0.20, 0.42, 0.56, 0.78, 1.0],
          colors: [
            Colors.transparent,
            leadLeft,
            leadCenter,
            isDark ? Colors.white : prismShift,
            tailRight,
            Colors.transparent,
          ],
        ).createShader(Rect.fromLTWH(0, 0, w, h)),
    );
  }

  @override
  bool shouldRepaint(covariant _VoiceBeaconPainter oldDelegate) =>
      oldDelegate.phase != phase ||
      oldDelegate.family != family ||
      oldDelegate.isDark != isDark;
}
