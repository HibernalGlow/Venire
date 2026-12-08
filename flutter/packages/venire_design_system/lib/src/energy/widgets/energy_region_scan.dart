import 'package:flutter/material.dart';

import '../venire_energy_motion.dart';
import '../venire_energy_state.dart';
import '../venire_energy_theme.dart';
import '../venire_energy_tokens.dart';

/// Sharp-Leading-Edge Region / OCR Scanner Overlay grounded 1:1 in
/// `sheet_ai-era_03_Google_in_AI_Era_02.jpg` (bottom-right aurora scan reticle).
/// Wraps any manga page, illustration, or card; activates crisp glowing corner
/// brackets and a directional luminous scan blade during OCR/tag analysis, and
/// recedes cleanly to 0 glow upon [VenireEnergyState.completed].
class VenireEnergyRegionScan extends StatefulWidget {
  const VenireEnergyRegionScan({
    super.key,
    required this.child,
    this.state = VenireEnergyState.thinking,
    this.animate = true,
    this.progress,
    this.borderRadius = const BorderRadius.all(Radius.circular(20)),
  });

  final Widget child;
  final VenireEnergyState state;
  final bool animate;

  /// Optional deterministic scan blade position in `0.0..1.0`.
  final double? progress;
  final BorderRadius borderRadius;

  @override
  State<VenireEnergyRegionScan> createState() => _VenireEnergyRegionScanState();
}

class _VenireEnergyRegionScanState extends State<VenireEnergyRegionScan>
    with SingleTickerProviderStateMixin {
  AnimationController? _controller;

  bool get _isScanning =>
      widget.state == VenireEnergyState.listening ||
      widget.state == VenireEnergyState.thinking ||
      widget.state == VenireEnergyState.generating;

  @override
  void initState() {
    super.initState();
    _sync();
  }

  @override
  void didUpdateWidget(covariant VenireEnergyRegionScan oldWidget) {
    super.didUpdateWidget(oldWidget);
    _sync();
  }

  void _sync() {
    if (widget.animate && widget.progress == null && _isScanning) {
      _controller ??= AnimationController(
        vsync: this,
        duration: const Duration(milliseconds: 1900),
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
    final ctrl = _controller;

    Widget buildOverlay(double pos) {
      return IgnorePointer(
        child: AnimatedOpacity(
          duration: VenireEnergyMotion.recedeSettle,
          curve: VenireEnergyMotion.recedeCurve,
          opacity: _isScanning ? 1.0 : 0.0,
          child: CustomPaint(
            painter: _RegionScanPainter(
              progress: pos,
              primary: energy.primaryAccent,
              highlight: energy.primaryHighlight,
              cyan: VenireEnergyTokens.greenHighlight,
            ),
          ),
        ),
      );
    }

    return RepaintBoundary(
      child: ClipRRect(
        borderRadius: widget.borderRadius,
        child: Stack(
          fit: StackFit.passthrough,
          children: [
            widget.child,
            Positioned.fill(
              child: (widget.progress != null || ctrl == null)
                  ? buildOverlay(widget.progress ?? 0.42)
                  : AnimatedBuilder(
                      animation: ctrl,
                      builder: (context, _) => buildOverlay(ctrl.value),
                    ),
            ),
          ],
        ),
      ),
    );
  }
}

class _RegionScanPainter extends CustomPainter {
  const _RegionScanPainter({
    required this.progress,
    required this.primary,
    required this.highlight,
    required this.cyan,
  });

  final double progress;
  final Color primary;
  final Color highlight;
  final Color cyan;

  @override
  void paint(Canvas canvas, Size size) {
    final w = size.width;
    final h = size.height;
    final scanY = (h * (0.12 + progress.clamp(0.0, 1.0) * 0.76));

    // 1. Exponential diffused luminous tail behind the sharp scan blade
    final tailHeight = h * 0.28;
    final tailRect = Rect.fromLTWH(0, scanY - tailHeight, w, tailHeight);
    canvas.drawRect(
      tailRect,
      Paint()
        ..shader = LinearGradient(
          begin: Alignment.topCenter,
          end: Alignment.bottomCenter,
          colors: [
            Colors.transparent,
            primary.withValues(alpha: 0.14),
            cyan.withValues(alpha: 0.36),
          ],
          stops: const [0.0, 0.62, 1.0],
        ).createShader(tailRect),
    );

    // 2. Razor-sharp leading-edge scan blade
    final bladeRect = Rect.fromLTWH(0, scanY - 1.5, w, 3.0);
    canvas.drawRect(
      bladeRect,
      Paint()
        ..shader = LinearGradient(
          colors: [
            Colors.transparent,
            primary,
            Colors.white,
            cyan,
            Colors.transparent,
          ],
          stops: const [0.0, 0.20, 0.50, 0.80, 1.0],
        ).createShader(bladeRect)
        ..maskFilter = const MaskFilter.blur(BlurStyle.normal, 4.0),
    );
    canvas.drawLine(
      Offset(w * 0.06, scanY),
      Offset(w * 0.94, scanY),
      Paint()
        ..strokeWidth = 1.6
        ..shader = LinearGradient(
          colors: [
            Colors.transparent,
            highlight,
            Colors.white,
            cyan,
            Colors.transparent,
          ],
        ).createShader(bladeRect),
    );

    // 3. Four luminous corner reticle brackets (sheet_ai-era_03 bottom-right)
    final pad = 12.0;
    final arm = 18.0;
    final r = 10.0;
    final bracketPaint = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = 2.4
      ..strokeCap = StrokeCap.round
      ..shader = LinearGradient(
        begin: Alignment.topLeft,
        end: Alignment.bottomRight,
        colors: [primary, highlight, cyan],
      ).createShader(Offset.zero & size);

    final tl = Path()
      ..moveTo(pad, pad + arm)
      ..lineTo(pad, pad + r)
      ..quadraticBezierTo(pad, pad, pad + r, pad)
      ..lineTo(pad + arm, pad);
    final tr = Path()
      ..moveTo(w - pad - arm, pad)
      ..lineTo(w - pad - r, pad)
      ..quadraticBezierTo(w - pad, pad, w - pad, pad + r)
      ..lineTo(w - pad, pad + arm);
    final bl = Path()
      ..moveTo(pad, h - pad - arm)
      ..lineTo(pad, h - pad - r)
      ..quadraticBezierTo(pad, h - pad, pad + r, h - pad)
      ..lineTo(pad + arm, h - pad);
    final br = Path()
      ..moveTo(w - pad - arm, h - pad)
      ..lineTo(w - pad - r, h - pad)
      ..quadraticBezierTo(w - pad, h - pad, w - pad, h - pad - r)
      ..lineTo(w - pad, h - pad - arm);

    for (final p in [tl, tr, bl, br]) {
      canvas.drawPath(p, bracketPaint);
    }
  }

  @override
  bool shouldRepaint(covariant _RegionScanPainter oldDelegate) =>
      oldDelegate.progress != progress ||
      oldDelegate.primary != primary ||
      oldDelegate.highlight != highlight ||
      oldDelegate.cyan != cyan;
}
