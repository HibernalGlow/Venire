import 'dart:ui' as ui;

import 'package:flutter/material.dart';

import 'venire_energy_shader_bridge.dart';
import 'venire_energy_theme.dart';
import 'venire_energy_tokens.dart';
import 'widgets/energy_decorators.dart';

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
/// - Contextual multi-stop Hue-Shifted fill via [family] or [VenireEnergyScope]
/// - Expressive press corner-radius morphing (pill -> 14px squircle)
/// - One-shot directional sharp-leading-edge sweep ignited with the family's
///   "1 + 1 = 3" third-color [VenireEnergyAccentFamily.ignitionCore].
class VenireEnergyButton extends StatefulWidget {
  const VenireEnergyButton({
    super.key,
    required this.onPressed,
    required this.label,
    this.icon,
    this.height = 40,
    this.family,
  });

  final VoidCallback? onPressed;
  final Widget label;
  final Widget? icon;
  final double height;
  final VenireEnergyAccentFamily? family;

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
    final activeFamily = widget.family ?? VenireEnergyScope.of(context);
    final enabled = widget.onPressed != null;
    final radius = _pressed ? 14.0 : 999.0;
    final fg = enabled
        ? activeFamily.onPillForeground
        : energy.onSurfaceVariant;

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
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
                stops: enabled ? const [0.0, 0.56, 1.0] : const [0.0, 1.0],
                colors: enabled
                    ? [
                        activeFamily.topColor,
                        activeFamily.midColor,
                        activeFamily.highlightColor,
                      ]
                    : [
                        energy.surfaceContainerHigh,
                        energy.surfaceContainerHigh,
                      ],
              ),
              boxShadow: (_hovered && enabled)
                  ? [
                      BoxShadow(
                        color: activeFamily.ambientGlow.withValues(alpha: 0.34),
                        blurRadius: 16,
                        offset: const Offset(0, 4),
                      ),
                    ]
                  : null,
            ),
            child: Stack(
              alignment: Alignment.center,
              children: [
                // One-shot directional sweep ignited by the family's 1+1=3 third color
                Positioned.fill(
                  child: AnimatedBuilder(
                    animation: _sweepCtrl,
                    builder: (context, _) {
                      final t = _sweepCtrl.value;
                      if (t <= 0.0 || t >= 1.0) return const SizedBox.shrink();
                      final program = VenireEnergyShaderBridge.I.sweepProgram;
                      if (program != null) {
                        return CustomPaint(
                          painter: VenireEnergySweepPainter(
                            program: program,
                            t: t,
                            mode: 0,
                            core: activeFamily.ignitionCore,
                            edge: activeFamily.ignitionEdge,
                          ),
                        );
                      }
                      final pos = -0.4 + t * 1.8;
                      return DecoratedBox(
                        decoration: BoxDecoration(
                          gradient: LinearGradient(
                            begin: Alignment(pos - 0.58, -0.2),
                            end: Alignment(pos + 0.14, 0.2),
                            stops: const [0.0, 0.64, 0.92, 1.0],
                            colors: [
                              Colors.transparent,
                              activeFamily.ignitionEdge.withValues(alpha: 0.38),
                              activeFamily.ignitionCore.withValues(alpha: 0.85),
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
                    style: TextStyle(
                      color: fg,
                      fontSize: 13.5,
                      fontWeight: FontWeight.w600,
                    ),
                    child: IconTheme(
                      data: IconThemeData(color: fg, size: 17),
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
    this.family,
  });

  /// Value in `0.0..1.0`. At `1.0`, the glowing leading edge recedes cleanly.
  final double progress;
  final double height;
  final VenireEnergyAccentFamily? family;

  @override
  Widget build(BuildContext context) {
    final energy = context.venireEnergy;
    final activeFamily = family ?? VenireEnergyScope.of(context);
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
                        stops: const [0.0, 0.58, 0.88, 1.0],
                        colors: [
                          activeFamily.topColor,
                          activeFamily.midColor,
                          activeFamily.highlightColor,
                          activeFamily.ignitionCore,
                        ],
                      ),
                color: settled ? VenireEnergyTokens.greenBase : null,
              ),
              child: (settled ||
                      VenireEnergyShaderBridge.I.sweepProgram == null)
                  ? null
                  : CustomPaint(
                      painter: VenireEnergySweepPainter(
                        program: VenireEnergyShaderBridge.I.sweepProgram!,
                        t: 1.0,
                        mode: 1,
                        core: activeFamily.ignitionCore,
                        edge: activeFamily.ignitionEdge,
                        alpha: 0.9,
                      ),
                    ),
            );
          },
        ),
      ),
    );
  }
}

/// Paints the one-shot `energy_sweep.frag` effect.
/// [mode] 0 = button sweep, 1 = progress-bar leading edge.
class VenireEnergySweepPainter extends CustomPainter {
  const VenireEnergySweepPainter({
    required this.program,
    required this.t,
    required this.mode,
    required this.core,
    required this.edge,
    this.alpha = 1.0,
  });

  final ui.FragmentProgram program;
  final double t;
  final double mode;
  final Color core;
  final Color edge;
  final double alpha;

  @override
  void paint(Canvas canvas, Size size) {
    if (size.isEmpty) return;
    final shader = program.fragmentShader()
      ..setFloat(0, size.width)
      ..setFloat(1, size.height)
      ..setFloat(2, t)
      ..setFloat(3, mode)
      ..setFloat(4, core.r)
      ..setFloat(5, core.g)
      ..setFloat(6, core.b)
      ..setFloat(7, edge.r)
      ..setFloat(8, edge.g)
      ..setFloat(9, edge.b)
      ..setFloat(10, alpha);
    canvas.drawRect(Offset.zero & size, Paint()..shader = shader);
  }

  @override
  bool shouldRepaint(covariant VenireEnergySweepPainter old) =>
      old.t != t ||
      old.mode != mode ||
      old.core != core ||
      old.edge != edge ||
      old.alpha != alpha ||
      !identical(old.program, program);
}
