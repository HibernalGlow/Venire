import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../venire_energy_state.dart';
import '../venire_energy_tokens.dart';

/// M3E Organic Polygon Thinking Morph grounded 1:1 in
/// `sheet_gemini_05_6c_GPIThinking_C2.jpg`:
/// crisp, zero-blur organic silhouettes (soft oval, rounded pentagon,
/// 4-point concave sparkle, 8-lobe scalloped clover, tilted pill, rounded
/// triangle) morphing smoothly with rich 2-stop Hue-Shifted gradients.
class VenireEnergyThinkingMorph extends StatefulWidget {
  const VenireEnergyThinkingMorph({
    super.key,
    this.size = 56,
    this.state = VenireEnergyState.thinking,
    this.animate = true,
    this.phase,
  });

  final double size;
  final VenireEnergyState state;
  final bool animate;

  /// Optional deterministic morph phase in `0.0..6.0` (each integer is one
  /// canonical shape from `sheet_gemini_05_6c_GPIThinking_C2.jpg`).
  final double? phase;

  @override
  State<VenireEnergyThinkingMorph> createState() =>
      _VenireEnergyThinkingMorphState();
}

class _VenireEnergyThinkingMorphState extends State<VenireEnergyThinkingMorph>
    with SingleTickerProviderStateMixin {
  AnimationController? _controller;

  bool get _shouldAnimate =>
      widget.animate &&
      widget.phase == null &&
      widget.state != VenireEnergyState.idle &&
      widget.state != VenireEnergyState.completed;

  @override
  void initState() {
    super.initState();
    _syncController();
  }

  @override
  void didUpdateWidget(covariant VenireEnergyThinkingMorph oldWidget) {
    super.didUpdateWidget(oldWidget);
    _syncController();
  }

  void _syncController() {
    if (_shouldAnimate) {
      _controller ??= AnimationController(
        vsync: this,
        duration: VenireEnergyTokens.thinkingShapeStep * 6,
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
    final receded =
        widget.state == VenireEnergyState.idle ||
        widget.state == VenireEnergyState.completed;
    final ctrl = _controller;

    Widget buildPaint(double phase) {
      return RepaintBoundary(
        child: AnimatedOpacity(
          duration: VenireEnergyTokens.recedeSettle,
          opacity: receded ? 0.0 : 1.0,
          child: SizedBox.square(
            dimension: widget.size,
            child: CustomPaint(painter: _ThinkingMorphPainter(phase: phase)),
          ),
        ),
      );
    }

    if (widget.phase != null || ctrl == null) {
      return buildPaint(widget.phase ?? 2.0);
    }
    return AnimatedBuilder(
      animation: ctrl,
      builder: (context, _) => buildPaint(ctrl.value * 6.0),
    );
  }
}

class _ThinkingMorphPainter extends CustomPainter {
  const _ThinkingMorphPainter({required this.phase});

  final double phase;

  static const _palettes = [
    (Color(0xFFFF6D42), Color(0xFFFFA582)), // 0: Soft Coral Oval
    (Color(0xFF7BE84B), Color(0xFFC5F45E)), // 1: Lime Pentagon
    (Color(0xFF8C7DFF), Color(0xFFFF7A42)), // 2: Violet-Orange 4-pt Sparkle
    (Color(0xFF22D48A), Color(0xFF54EEAE)), // 3: Mint 8-Lobe Clover
    (Color(0xFF9C7EFF), Color(0xFFFF884A)), // 4: Periwinkle-Coral Pill
    (Color(0xFF2BE082), Color(0xFF56A4FF)), // 5: Mint-Blue Triangle
  ];

  static double _radiusForShape(int idx, double theta) {
    return switch (idx % 6) {
      // 0: Soft vertical oval
      0 => 0.84 + 0.16 * math.cos(2 * (theta - math.pi / 2)),
      // 1: Rounded pentagon
      1 => 0.88 + 0.09 * math.cos(5 * (theta + math.pi / 10)),
      // 2: 4-point concave Gemini sparkle star
      2 => 0.64 + 0.36 * math.pow(math.cos(2 * theta).abs(), 1.6),
      // 3: 8-lobe scalloped clover flower
      3 => 0.80 + 0.19 * math.cos(8 * theta),
      // 4: Tilted soft pill
      4 => 0.78 + 0.22 * math.cos(2 * (theta - math.pi / 3)),
      // 5: Soft rounded triangle
      _ => 0.82 + 0.17 * math.cos(3 * (theta - math.pi / 6)),
    };
  }

  @override
  void paint(Canvas canvas, Size size) {
    final normalized = phase % 6.0;
    final i0 = normalized.floor() % 6;
    final i1 = (i0 + 1) % 6;
    final t = Curves.easeInOutCubic.transform(normalized - normalized.floor());

    final center = Offset(size.width * 0.5, size.height * 0.5);
    final maxR = math.min(size.width, size.height) * 0.46;
    const steps = 96;

    final path = Path();
    for (var s = 0; s <= steps; s++) {
      final theta = (s / steps) * math.pi * 2.0;
      final r0 = _radiusForShape(i0, theta);
      final r1 = _radiusForShape(i1, theta);
      final r = (r0 + (r1 - r0) * t) * maxR;
      final pt = Offset(
        center.dx + math.cos(theta) * r,
        center.dy + math.sin(theta) * r,
      );
      if (s == 0) {
        path.moveTo(pt.dx, pt.dy);
      } else {
        path.lineTo(pt.dx, pt.dy);
      }
    }
    path.close();

    final c0 = Color.lerp(_palettes[i0].$1, _palettes[i1].$1, t)!;
    final c1 = Color.lerp(_palettes[i0].$2, _palettes[i1].$2, t)!;
    final rect = Offset.zero & size;

    canvas.drawPath(
      path,
      Paint()
        ..shader = LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [c0, c1],
        ).createShader(rect)
        ..isAntiAlias = true,
    );
  }

  @override
  bool shouldRepaint(covariant _ThinkingMorphPainter oldDelegate) =>
      oldDelegate.phase != phase;
}
