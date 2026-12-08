import 'package:flutter/material.dart';

import 'venire_energy_theme.dart';
import 'venire_energy_tokens.dart';

/// Original Venire EnergyUI Motion Choreography filling in interactive details
/// beyond Google's overview articles:
/// - Anticipation -> Ignition -> Immediate Recede triad
/// - Bioluminescent hover/press micro-ignition
/// - Directional one-shot light sweep (never infinite loops on completion).
abstract final class VenireEnergyMotion {
  static const Curve anticipationCurve = Curves.easeInQuad;
  static const Curve ignitionCurve = Cubic(0.34, 1.4, 0.64, 1.0);
  static const Curve recedeCurve = Cubic(0.05, 0.7, 0.1, 1.0);
  static const Curve biolumCurve = Cubic(0.2, 0.0, 0.0, 1.0);

  static const Duration microIgnition = Duration(milliseconds: 180);
  static const Duration haloBloom = Duration(milliseconds: 300);
  static const Duration directionalSweep = Duration(milliseconds: 680);
  static const Duration recedeSettle = VenireEnergyTokens.recedeSettle;
}

/// Energy-activated primary AI button featuring:
/// - Dynamic Hue-Shifted Energy fill (adapts to system/seed dynamic color)
/// - Expressive press corner-radius morphing (pill -> 14px squircle)
/// - One-shot directional sharp-leading-edge light sweep on hover/press.
class VenireEnergyButton extends StatefulWidget {
  const VenireEnergyButton({
    super.key,
    required this.onPressed,
    required this.label,
    this.icon,
    this.height = 40,
  });

  final VoidCallback? onPressed;
  final Widget label;
  final Widget? icon;
  final double height;

  @override
  State<VenireEnergyButton> createState() => _VenireEnergyButtonState();
}

class _VenireEnergyButtonState extends State<VenireEnergyButton>
    with SingleTickerProviderStateMixin {
  late final AnimationController _sweepCtrl;
  bool _hovered = false;
  bool _pressed = false;

  @override
  void initState() {
    super.initState();
    _sweepCtrl = AnimationController(
      vsync: this,
      duration: VenireEnergyMotion.directionalSweep,
    );
  }

  @override
  void dispose() {
    _sweepCtrl.dispose();
    super.dispose();
  }

  void _triggerOneShotSweep() {
    if (widget.onPressed == null) return;
    _sweepCtrl.forward(from: 0.0);
  }

  @override
  Widget build(BuildContext context) {
    final energy = context.venireEnergy;
    final enabled = widget.onPressed != null;
    final radius = _pressed ? 14.0 : 999.0;

    return MouseRegion(
      cursor: enabled ? SystemMouseCursors.click : SystemMouseCursors.basic,
      onEnter: (_) {
        setState(() => _hovered = true);
        _triggerOneShotSweep();
      },
      onExit: (_) => setState(() => _hovered = false),
      child: GestureDetector(
        onTapDown: enabled ? (_) => setState(() => _pressed = true) : null,
        onTapCancel: () => setState(() => _pressed = false),
        onTapUp: enabled
            ? (_) {
                setState(() => _pressed = false);
                _triggerOneShotSweep();
                widget.onPressed?.call();
              }
            : null,
        child: AnimatedScale(
          scale: _pressed ? 0.965 : (_hovered ? 1.015 : 1.0),
          duration: VenireEnergyMotion.microIgnition,
          curve: VenireEnergyMotion.ignitionCurve,
          child: AnimatedContainer(
            duration: VenireEnergyMotion.microIgnition,
            curve: VenireEnergyMotion.ignitionCurve,
            height: widget.height,
            clipBehavior: Clip.antiAlias,
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(radius),
              gradient: LinearGradient(
                begin: Alignment.centerLeft,
                end: Alignment.centerRight,
                colors: enabled
                    ? [energy.primaryAccent, energy.primaryHighlight]
                    : [
                        energy.surfaceContainerHigh,
                        energy.surfaceContainerHigh,
                      ],
              ),
              boxShadow: (_hovered && enabled)
                  ? [
                      BoxShadow(
                        color: energy.primaryAccent.withValues(alpha: 0.36),
                        blurRadius: 16,
                        offset: const Offset(0, 4),
                      ),
                    ]
                  : null,
            ),
            child: Stack(
              alignment: Alignment.center,
              children: [
                // One-shot directional sharp-leading-edge sweep (recedes to 0 at end)
                Positioned.fill(
                  child: AnimatedBuilder(
                    animation: _sweepCtrl,
                    builder: (context, _) {
                      final t = _sweepCtrl.value;
                      if (t <= 0.0 || t >= 1.0) return const SizedBox.shrink();
                      final pos = -0.4 + t * 1.8;
                      return DecoratedBox(
                        decoration: BoxDecoration(
                          gradient: LinearGradient(
                            begin: Alignment(pos - 0.55, 0),
                            end: Alignment(pos + 0.12, 0),
                            stops: const [0.0, 0.72, 0.94, 1.0],
                            colors: [
                              Colors.transparent,
                              Colors.white.withValues(alpha: 0.18),
                              Colors.white.withValues(alpha: 0.65),
                              Colors.transparent,
                            ],
                          ),
                        ),
                      );
                    },
                  ),
                ),
                Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 18),
                  child: DefaultTextStyle.merge(
                    style: const TextStyle(
                      color: Colors.white,
                      fontSize: 13.5,
                      fontWeight: FontWeight.w600,
                    ),
                    child: IconTheme(
                      data: const IconThemeData(color: Colors.white, size: 17),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          if (widget.icon != null) ...[
                            widget.icon!,
                            const SizedBox(width: 8),
                          ],
                          widget.label,
                        ],
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

/// Sharp-leading-edge progress bar that automatically recedes to calm rest at 1.0.
class VenireEnergyProgressBar extends StatelessWidget {
  const VenireEnergyProgressBar({
    super.key,
    required this.progress,
    this.height = 5.0,
  });

  /// Value in `0.0..1.0`. At `1.0`, the glowing leading edge recedes cleanly.
  final double progress;
  final double height;

  @override
  Widget build(BuildContext context) {
    final energy = context.venireEnergy;
    final clamped = progress.clamp(0.0, 1.0);
    final settled = clamped >= 0.995;

    return ClipRRect(
      borderRadius: BorderRadius.circular(999),
      child: Container(
        height: height,
        width: double.infinity,
        color: energy.surfaceContainerHigh,
        alignment: Alignment.centerLeft,
        child: LayoutBuilder(
          builder: (context, constraints) {
            return AnimatedContainer(
              duration: VenireEnergyMotion.haloBloom,
              curve: VenireEnergyMotion.recedeCurve,
              width: constraints.maxWidth * clamped,
              height: height,
              decoration: BoxDecoration(
                borderRadius: BorderRadius.circular(999),
                gradient: settled
                    ? null
                    : LinearGradient(
                        stops: const [0.0, 0.78, 0.96, 1.0],
                        colors: [
                          energy.primaryAccent,
                          energy.primaryHighlight,
                          Colors.white.withValues(alpha: 0.92),
                          Colors.white,
                        ],
                      ),
                color: settled ? VenireEnergyTokens.greenBase : null,
              ),
            );
          },
        ),
      ),
    );
  }
}
