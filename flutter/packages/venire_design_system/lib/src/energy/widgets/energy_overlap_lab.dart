import 'package:flutter/material.dart';

import '../venire_energy_tokens.dart';

/// Interactive 4-pair "1 + 1 = 3" translucent geometry sandbox.
/// Grounded 1:1 in google-ai-era-visual-identity/assets/images/04_img_04.jpg.
class VenireEnergyOverlapLab extends StatefulWidget {
  const VenireEnergyOverlapLab({super.key, this.height = 230});

  final double height;

  @override
  State<VenireEnergyOverlapLab> createState() => _VenireEnergyOverlapLabState();
}

class _VenireEnergyOverlapLabState extends State<VenireEnergyOverlapLab> {
  final List<_OverlapPair> _pairs = [
    _OverlapPair(
      label: 'Red ∩ Pink',
      squareColor: VenireEnergyTokens.redPairBase,
      circleColor: VenireEnergyTokens.redPairTop,
      coreColor: VenireEnergyTokens.redPairIgnitionCore,
      edgeColor: VenireEnergyTokens.redPairIgnitionEdge,
      anchorX: 0.13,
      circleOffset: const Offset(0.17, 0.56),
    ),
    _OverlapPair(
      label: 'Blue ∩ Sky',
      squareColor: VenireEnergyTokens.bluePairBase,
      circleColor: VenireEnergyTokens.bluePairTop,
      coreColor: VenireEnergyTokens.bluePairIgnitionCore,
      edgeColor: VenireEnergyTokens.bluePairIgnitionEdge,
      anchorX: 0.37,
      circleOffset: const Offset(0.41, 0.56),
    ),
    _OverlapPair(
      label: 'Yellow ∩ Amber',
      squareColor: VenireEnergyTokens.yellowPairBase,
      circleColor: VenireEnergyTokens.yellowPairTop,
      coreColor: VenireEnergyTokens.yellowPairIgnitionCore,
      edgeColor: VenireEnergyTokens.yellowPairIgnitionEdge,
      anchorX: 0.61,
      circleOffset: const Offset(0.65, 0.56),
    ),
    _OverlapPair(
      label: 'Green ∩ Mint',
      squareColor: VenireEnergyTokens.greenPairBase,
      circleColor: VenireEnergyTokens.greenPairTop,
      coreColor: VenireEnergyTokens.greenPairIgnitionCore,
      edgeColor: VenireEnergyTokens.greenPairIgnitionEdge,
      anchorX: 0.85,
      circleOffset: const Offset(0.89, 0.56),
    ),
  ];

  int? _draggingIndex;

  @override
  Widget build(BuildContext context) {
    return RepaintBoundary(
      child: LayoutBuilder(
        builder: (context, constraints) {
          final size = Size(constraints.maxWidth, widget.height);
          return GestureDetector(
            onPanStart: (details) {
              final p = details.localPosition;
              for (var i = 0; i < _pairs.length; i++) {
                final c = Offset(
                  _pairs[i].circleOffset.dx * size.width,
                  _pairs[i].circleOffset.dy * size.height,
                );
                if ((p - c).distance < 56) {
                  _draggingIndex = i;
                  break;
                }
              }
            },
            onPanUpdate: (details) {
              final idx = _draggingIndex;
              if (idx == null) return;
              final nx = (details.localPosition.dx / size.width).clamp(0.06, 0.94);
              final ny = (details.localPosition.dy / size.height).clamp(0.18, 0.84);
              setState(() {
                _pairs[idx] = _pairs[idx].copyWith(circleOffset: Offset(nx, ny));
              });
            },
            onPanEnd: (_) => _draggingIndex = null,
            child: ClipRRect(
              borderRadius: BorderRadius.circular(24),
              child: Container(
                height: widget.height,
                width: double.infinity,
                color: Colors.white,
                child: CustomPaint(
                  painter: _OverlapPairsPainter(pairs: _pairs),
                ),
              ),
            ),
          );
        },
      ),
    );
  }
}

class _OverlapPair {
  const _OverlapPair({
    required this.label,
    required this.squareColor,
    required this.circleColor,
    required this.coreColor,
    required this.edgeColor,
    required this.anchorX,
    required this.circleOffset,
  });

  final String label;
  final Color squareColor;
  final Color circleColor;
  final Color coreColor;
  final Color edgeColor;
  final double anchorX;
  final Offset circleOffset;

  _OverlapPair copyWith({Offset? circleOffset}) => _OverlapPair(
    label: label,
    squareColor: squareColor,
    circleColor: circleColor,
    coreColor: coreColor,
    edgeColor: edgeColor,
    anchorX: anchorX,
    circleOffset: circleOffset ?? this.circleOffset,
  );
}

class _OverlapPairsPainter extends CustomPainter {
  const _OverlapPairsPainter({required this.pairs});

  final List<_OverlapPair> pairs;

  @override
  void paint(Canvas canvas, Size size) {
    final sqSize = (size.width * 0.115).clamp(44.0, size.height * 0.42);
    final radius = sqSize * 0.54;

    for (final p in pairs) {
      final sqRect = Rect.fromCenter(
        center: Offset(p.anchorX * size.width, size.height * 0.44),
        width: sqSize,
        height: sqSize,
      );
      final sqRRect = RRect.fromRectAndRadius(
        sqRect,
        Radius.circular(sqSize * 0.18),
      );
      final circleCenter = Offset(
        p.circleOffset.dx * size.width,
        p.circleOffset.dy * size.height,
      );

      // 1. Base rounded square
      canvas.drawRRect(sqRRect, Paint()..color = p.squareColor);
      // 2. Top circle
      canvas.drawCircle(circleCenter, radius, Paint()..color = p.circleColor);

      // 3. Intersection clip -> Designed 3rd Luminous Color ("1 + 1 = 3")
      canvas.save();
      canvas.clipRRect(sqRRect);
      final circleRect = Rect.fromCircle(center: circleCenter, radius: radius);
      final grad = RadialGradient(
        center: Alignment.topLeft,
        radius: 1.1,
        colors: [p.coreColor, p.edgeColor, p.circleColor],
        stops: const [0.0, 0.55, 1.0],
      );
      canvas.drawCircle(
        circleCenter,
        radius,
        Paint()..shader = grad.createShader(circleRect),
      );
      canvas.restore();
    }
  }

  @override
  bool shouldRepaint(covariant _OverlapPairsPainter oldDelegate) => true;
}
