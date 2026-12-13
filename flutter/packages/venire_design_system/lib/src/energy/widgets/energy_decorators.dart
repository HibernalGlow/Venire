import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:venire_design_system/icons.dart';

import '../../motion/venire_motion_theme.dart';
import '../venire_energy_motion.dart';
import '../venire_energy_state.dart';
import '../venire_energy_theme.dart';

/// Single dominant hue families grounded 1:1 in Google AI Era 01_img_01,
/// 02_img_02 (5 iconic single-hue app icons), and 04_img_04, extended with
/// 2 harmonious auxiliary families (violet & cyan) for 6-slot multi-color
/// EnergyUI navigation chrome.
enum VenireEnergyAccentFamily {
  blue,
  red,
  yellow,
  green,
  violet,
  cyan;

  /// Deterministically maps any navigation/tab index to the 4 official Energy
  /// primaries (0=blue, 1=red, 2=yellow, 3=green) plus 2 harmonious auxiliaries
  /// (4=violet, 5=cyan).
  static VenireEnergyAccentFamily forIndex(int index) {
    final values = VenireEnergyAccentFamily.values;
    final i = index % values.length;
    return values[i < 0 ? i + values.length : i];
  }

  Color get basePlane => switch (this) {
    blue => const Color(0xFFB5DCFF),
    red => const Color(0xFFFFB8D8),
    yellow => const Color(0xFFFF9800),
    green => const Color(0xFF00D676),
    violet => const Color(0xFFC5CEFF),
    cyan => const Color(0xFFB3F4FF),
  };

  Color get topColor => switch (this) {
    blue => const Color(0xFF006AFF),
    red => const Color(0xFFFF1F3A),
    yellow => const Color(0xFFFFA800),
    green => const Color(0xFF00AD44),
    violet => const Color(0xFF5A5BFF),
    cyan => const Color(0xFF009CEB),
  };

  Color get midColor => switch (this) {
    blue => const Color(0xFF3396FF),
    red => const Color(0xFFFF3E6C),
    yellow => const Color(0xFFFFC926),
    green => const Color(0xFF00C968),
    violet => const Color(0xFF7B82FF),
    cyan => const Color(0xFF2CC8FF),
  };

  Color get highlightColor => switch (this) {
    blue => const Color(0xFF8EA8FF),
    red => const Color(0xFFFF68A8),
    yellow => const Color(0xFFFFB8E6),
    green => const Color(0xFF42E6D6),
    violet => const Color(0xFFAAB8FF),
    cyan => const Color(0xFF7AF2FF),
  };

  /// Two-stop Hue-Shifted pill gradient for active EnergyUI tabs/capsules.
  /// Deepens high-luminance yellow/cyan stops slightly so unified white
  /// foreground ink stays crisp across every family.
  Color get pillStartColor => switch (this) {
    yellow => const Color(0xFFF58A00),
    cyan => const Color(0xFF008AD8),
    _ => topColor,
  };

  Color get pillEndColor => switch (this) {
    yellow => const Color(0xFFFF6E9C),
    cyan => const Color(0xFF1EC8E8),
    _ => highlightColor,
  };

  List<Color> get pillGradient => [pillStartColor, pillEndColor];

  /// Unified white foreground ink on top of [pillGradient].
  Color get onPillForeground => Colors.white;

  /// Subtle contrast shadow for white text/glyphs on luminous pills.
  Color get pillForegroundShadowColor => switch (this) {
    yellow => const Color(0x4D8A3E00),
    _ => const Color(0x28000000),
  };

  /// Restrained resting-state hue hint for unselected icons (supports Google's
  /// single-hue functional scanning without competing with the active glow).
  Color restingTint(Color neutral, Brightness brightness) {
    final weight = brightness == Brightness.dark ? 0.54 : 0.48;
    final target = brightness == Brightness.dark ? midColor : topColor;
    return Color.lerp(neutral, target, weight) ?? target;
  }

  /// Radiant luminous "1 + 1 = 3" intersection core sampled from 02_img_02.jpg.
  Color get ignitionCore => switch (this) {
    blue => const Color(0xFFDCE2FF),
    red => const Color(0xFFFFB8E4),
    yellow => const Color(0xFFFFE8FA),
    green => const Color(0xFFB8FCFF),
    violet => const Color(0xFFE6EAFF),
    cyan => const Color(0xFFD8FBFF),
  };

  Color get ignitionEdge => switch (this) {
    blue => const Color(0xFF8F9CFF),
    red => const Color(0xFFFF59A6),
    yellow => const Color(0xFFFFA9E8),
    green => const Color(0xFF4BE4FF),
    violet => const Color(0xFF99A6FF),
    cyan => const Color(0xFF56E4FF),
  };

  Color get ambientGlow => switch (this) {
    blue => const Color(0xFF2D82FF),
    red => const Color(0xFFFF3868),
    yellow => const Color(0xFFFFB800),
    green => const Color(0xFF00C86B),
    violet => const Color(0xFF6E74FF),
    cyan => const Color(0xFF10B8FF),
  };
}

/// Scopes a contextual [VenireEnergyAccentFamily] for any functional zone,
/// tab, dialog, or card inside an app — allowing each app to use multiple
/// Energy families harmoniously across its own screens without locking an
/// entire project to a single hue.
class VenireEnergyScope extends InheritedWidget {
  const VenireEnergyScope({
    super.key,
    required this.family,
    required super.child,
  });

  final VenireEnergyAccentFamily family;

  static VenireEnergyAccentFamily? maybeOf(BuildContext context) {
    return context
        .dependOnInheritedWidgetOfExactType<VenireEnergyScope>()
        ?.family;
  }

  static VenireEnergyAccentFamily of(
    BuildContext context, {
    VenireEnergyAccentFamily fallback = VenireEnergyAccentFamily.blue,
  }) {
    return maybeOf(context) ?? fallback;
  }

  @override
  bool updateShouldNotify(VenireEnergyScope oldWidget) =>
      family != oldWidget.family;
}

/// True geometric "1 + 1 = 3" translucent overlapping icon badge modeled
/// directly after Google AI Era 02_img_02.jpg & 03_img_03.jpg:
/// - Per-family iconic layered silhouette (top cap, angled card, luminous bulb,
///   stacked emerald-cyan shell, fanned periwinkle deck)
/// - Rich 3-stop Hue-Shifted front gradient + crisp clipped 1+1=3 light wall
/// - Soft bioluminescent ambient glow + hover micro-ignition.
class VenireEnergyOverlapBadge extends StatefulWidget {
  const VenireEnergyOverlapBadge({
    super.key,
    required this.icon,
    required this.family,
    this.size = 34,
    this.foregroundColor = Colors.white,
  });

  final IconData icon;
  final VenireEnergyAccentFamily family;
  final double size;
  final Color foregroundColor;

  @override
  State<VenireEnergyOverlapBadge> createState() =>
      _VenireEnergyOverlapBadgeState();
}

class _VenireEnergyOverlapBadgeState extends State<VenireEnergyOverlapBadge> {
  bool _hovered = false;

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    return MouseRegion(
      onEnter: (_) => setState(() => _hovered = true),
      onExit: (_) => setState(() => _hovered = false),
      child: TweenAnimationBuilder<double>(
        tween: Tween(begin: 0.0, end: _hovered ? 1.0 : 0.0),
        duration: VenireMotionTheme.of(context).effectiveEffects(context) ==
                Duration.zero
            ? Duration.zero
            : VenireEnergyMotion.microIgnition,
        curve: VenireEnergyMotion.ignitionCurve,
        builder: (context, ignite, child) {
          return SizedBox.square(
            dimension: widget.size,
            child: CustomPaint(
              painter: _OverlapBadgePainter(
                family: widget.family,
                ignite: ignite,
                isDark: isDark,
              ),
              child: child,
            ),
          );
        },
        child: Align(
          alignment: switch (widget.family) {
            VenireEnergyAccentFamily.blue => const Alignment(0.0, 0.12),
            VenireEnergyAccentFamily.red => const Alignment(0.08, 0.02),
            VenireEnergyAccentFamily.yellow => const Alignment(0.0, -0.06),
            VenireEnergyAccentFamily.green => const Alignment(0.0, 0.08),
            VenireEnergyAccentFamily.violet => const Alignment(0.14, 0.0),
            VenireEnergyAccentFamily.cyan => const Alignment(-0.10, 0.02),
          },
          child: VenireAutoGlyphIcon.fromIconData(
            widget.icon,
            size: widget.size * 0.48,
            color: widget.foregroundColor,
          ),
        ),
      ),
    );
  }
}

class _OverlapBadgePainter extends CustomPainter {
  const _OverlapBadgePainter({
    required this.family,
    required this.ignite,
    required this.isDark,
  });

  final VenireEnergyAccentFamily family;
  final double ignite;
  final bool isDark;

  @override
  void paint(Canvas canvas, Size size) {
    final w = size.width;
    final h = size.height;
    final shift = ignite * (w * 0.055);

    // 0. Subtle bioluminescent ambient aura (stronger in dark mode like 02_img_02.jpg)
    final glowRect = Rect.fromLTWH(w * 0.08, h * 0.10, w * 0.84, h * 0.84);
    canvas.drawRRect(
      RRect.fromRectAndRadius(glowRect, Radius.circular(w * 0.30)),
      Paint()
        ..color = family.ambientGlow.withValues(
          alpha: (isDark ? 0.34 : 0.22) + ignite * 0.14,
        )
        ..maskFilter = MaskFilter.blur(BlurStyle.normal, w * 0.20),
    );

    // Build per-family iconic Back + Front geometry grounded in 02_img_02.jpg
    late final Path backPath;
    late final RRect frontRRect;
    late final Rect frontRect;
    late final Alignment igniteCenter;

    switch (family) {
      case VenireEnergyAccentFamily.blue:
        // Stacked top-cap card (Calendar 31 silhouette)
        final backRect = Rect.fromLTWH(
          w * 0.14,
          h * 0.03 - shift,
          w * 0.72,
          h * 0.56,
        );
        backPath = Path()
          ..addRRect(
            RRect.fromRectAndRadius(backRect, Radius.circular(w * 0.24)),
          );
        frontRect = Rect.fromLTWH(w * 0.08, h * 0.15, w * 0.84, h * 0.80);
        frontRRect = RRect.fromRectAndRadius(
          frontRect,
          Radius.circular(w * 0.26),
        );
        igniteCenter = const Alignment(0.15, -0.85);

      case VenireEnergyAccentFamily.red:
        // Angled blush-pink card peeking bottom-left (02_img_02.jpg 2nd icon)
        final backRect = Rect.fromLTWH(
          w * 0.05 - shift,
          h * 0.16 + shift * 0.5,
          w * 0.74,
          h * 0.74,
        );
        final rawBack = Path()
          ..addRRect(
            RRect.fromRectAndRadius(backRect, Radius.circular(w * 0.22)),
          );
        final m = Matrix4.identity()
          ..translateByDouble(w * 0.42, h * 0.54, 0, 1)
          ..rotateZ((-12 - ignite * 4) * math.pi / 180)
          ..translateByDouble(-w * 0.42, -h * 0.54, 0, 1);
        backPath = rawBack.transform(m.storage);
        frontRect = Rect.fromLTWH(w * 0.15, h * 0.08, w * 0.80, h * 0.80);
        frontRRect = RRect.fromRectAndRadius(
          frontRect,
          Radius.circular(w * 0.25),
        );
        igniteCenter = const Alignment(-0.75, 0.75);

      case VenireEnergyAccentFamily.yellow:
        // Warm amber base + luminous gold orb with bottom-center blush bloom (Keep bulb)
        final backRect = Rect.fromLTWH(
          w * 0.26,
          h * 0.58 + shift * 0.6,
          w * 0.48,
          h * 0.38,
        );
        backPath = Path()
          ..addRRect(
            RRect.fromRectAndRadius(backRect, Radius.circular(w * 0.22)),
          );
        frontRect = Rect.fromLTWH(w * 0.10, h * 0.05, w * 0.80, h * 0.78);
        frontRRect = RRect.fromRectAndRadius(
          frontRect,
          Radius.circular(w * 0.40),
        );
        igniteCenter = const Alignment(0.0, 0.85);

      case VenireEnergyAccentFamily.green:
        // Stacked emerald-cyan shell (Messages / Sheets silhouette)
        final backRect = Rect.fromLTWH(
          w * 0.10,
          h * 0.06 - shift,
          w * 0.80,
          h * 0.56,
        );
        backPath = Path()
          ..addRRect(
            RRect.fromRectAndRadius(backRect, Radius.circular(w * 0.26)),
          );
        frontRect = Rect.fromLTWH(w * 0.08, h * 0.18, w * 0.84, h * 0.74);
        frontRRect = RRect.fromRectAndRadius(
          frontRect,
          Radius.circular(w * 0.30),
        );
        igniteCenter = const Alignment(0.35, -0.75);

      case VenireEnergyAccentFamily.violet:
        // Fanned periwinkle deck peeking left (02_img_02.jpg 5th icon)
        final backRect = Rect.fromLTWH(
          w * 0.04 - shift,
          h * 0.16,
          w * 0.58,
          h * 0.68,
        );
        backPath = Path()
          ..addRRect(
            RRect.fromRectAndRadius(backRect, Radius.circular(w * 0.22)),
          );
        frontRect = Rect.fromLTWH(w * 0.20, h * 0.08, w * 0.74, h * 0.84);
        frontRRect = RRect.fromRectAndRadius(
          frontRect,
          Radius.circular(w * 0.26),
        );
        igniteCenter = const Alignment(-0.80, 0.0);

      case VenireEnergyAccentFamily.cyan:
        // Ice-cyan auxiliary deck peeking right
        final backRect = Rect.fromLTWH(
          w * 0.36 + shift,
          h * 0.14,
          w * 0.58,
          h * 0.70,
        );
        backPath = Path()
          ..addRRect(
            RRect.fromRectAndRadius(backRect, Radius.circular(w * 0.24)),
          );
        frontRect = Rect.fromLTWH(w * 0.06, h * 0.08, w * 0.74, h * 0.84);
        frontRRect = RRect.fromRectAndRadius(
          frontRect,
          Radius.circular(w * 0.26),
        );
        igniteCenter = const Alignment(0.80, 0.0);
    }

    // Layer 1: Back translucent plane
    canvas.drawPath(backPath, Paint()..color = family.basePlane);

    // Layer 2: Rich 3-stop Hue-Shifted front body
    final frontGrad = LinearGradient(
      begin: Alignment.topLeft,
      end: Alignment.bottomRight,
      stops: const [0.0, 0.58, 1.0],
      colors: [family.topColor, family.midColor, family.highlightColor],
    );
    canvas.drawRRect(
      frontRRect,
      Paint()..shader = frontGrad.createShader(frontRect),
    );

    // Layer 3: Exact clipped geometric intersection (Back ∩ Front) -> "1 + 1 = 3" ignition!
    canvas.save();
    canvas.clipPath(backPath);
    canvas.clipRRect(frontRRect);
    final igniteGrad = RadialGradient(
      center: igniteCenter,
      radius: 1.05 + ignite * 0.28,
      colors: [
        family.ignitionCore,
        family.ignitionEdge,
        family.midColor.withValues(alpha: 0.0),
      ],
      stops: [0.0, (0.58 + ignite * 0.12).clamp(0.0, 0.88), 1.0],
    );
    canvas.drawRect(
      frontRect.inflate(2),
      Paint()..shader = igniteGrad.createShader(frontRect),
    );
    canvas.restore();

    // Layer 4: Crisp top-left glass specular edge rim (gives optical depth vs flat M3E)
    canvas.drawRRect(
      frontRRect.deflate(0.5),
      Paint()
        ..style = PaintingStyle.stroke
        ..strokeWidth = 0.9
        ..shader = LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [
            Colors.white.withValues(alpha: 0.42),
            Colors.white.withValues(alpha: 0.04),
          ],
        ).createShader(frontRect),
    );
  }

  @override
  bool shouldRepaint(covariant _OverlapBadgePainter oldDelegate) =>
      oldDelegate.family != family ||
      oldDelegate.ignite != ignite ||
      oldDelegate.isDark != isDark;
}

/// Official Google AI Mode Feathered Under-Glow Decorator for pill search bars.
/// Dynamically adapts its 3-stop atmospheric halo to [VenireEnergyTheme.haloColors].
class VenireEnergyHaloDecorator extends StatelessWidget {
  const VenireEnergyHaloDecorator({
    super.key,
    required this.child,
    this.active = true,
    this.isLoading = false,
    this.borderRadius = const BorderRadius.all(Radius.circular(999)),
  });

  final Widget child;
  final bool active;
  final bool isLoading;
  final BorderRadius borderRadius;

  @override
  Widget build(BuildContext context) {
    final energy = Theme.of(context).extension<VenireEnergyTheme>();
    if (energy == null) return child;

    return Stack(
      clipBehavior: Clip.none,
      children: [
        Positioned.fill(
          child: IgnorePointer(
            child: AnimatedOpacity(
              duration: VenireMotionTheme.of(context).effectiveEffects(context),
              curve: VenireEnergyMotion.recedeCurve,
              opacity: active || isLoading ? 1.0 : 0.0,
              child: RepaintBoundary(
                child: CustomPaint(
                  painter: _FeatheredUnderGlowPainter(
                    isDark: energy.brightness == Brightness.dark,
                    haloColors: energy.haloColors,
                    borderRadius: borderRadius,
                  ),
                ),
              ),
            ),
          ),
        ),
        child,
        if (isLoading)
          const Positioned(
            left: 24,
            right: 24,
            bottom: 0,
            child: IgnorePointer(child: VenireEnergyHeaderHorizon(height: 2.5)),
          ),
      ],
    );
  }
}

class _FeatheredUnderGlowPainter extends CustomPainter {
  const _FeatheredUnderGlowPainter({
    required this.isDark,
    required this.haloColors,
    required this.borderRadius,
  });

  final bool isDark;
  final List<Color> haloColors;
  final BorderRadius borderRadius;

  @override
  void paint(Canvas canvas, Size size) {
    if (size.isEmpty) return;
    // Keep the light below the input. A full-height blur bleeds into the
    // toolbar above and the filter chips immediately below compact fields.
    final bounds = Offset.zero & size;
    final depth = math.min(12.0, size.height * 0.25);
    final shape = borderRadius.toRRect(bounds).scaleRadii();
    final base = Rect.fromLTRB(
      shape.left + shape.blRadiusX * 0.55,
      shape.bottom - depth,
      shape.right - shape.brRadiusX * 0.55,
      shape.bottom + depth * 0.24,
    );
    final ribbon = RRect.fromRectAndRadius(base, Radius.circular(depth));
    final shader = LinearGradient(
      colors: [
        haloColors.first.withValues(alpha: 0),
        ...haloColors,
        haloColors.last.withValues(alpha: 0),
      ],
    ).createShader(base);
    canvas.drawRRect(
      ribbon,
      Paint()
        ..shader = shader
        ..maskFilter = MaskFilter.blur(BlurStyle.normal, depth * 0.75),
    );
    if (isDark) {
      canvas.drawRRect(
        ribbon,
        Paint()
          ..shader = shader
          ..maskFilter = MaskFilter.blur(BlurStyle.normal, depth * 0.28),
      );
    }
  }

  @override
  bool shouldRepaint(covariant _FeatheredUnderGlowPainter oldDelegate) =>
      oldDelegate.isDark != isDark ||
      oldDelegate.borderRadius != borderRadius ||
      oldDelegate.haloColors != haloColors;
}

/// Transparent-edge luminous sharp-leading-edge horizon strip.
/// Automatically adapts its spectrum to [VenireEnergyTheme.spectrumColors].
class VenireEnergyHeaderHorizon extends StatelessWidget {
  const VenireEnergyHeaderHorizon({
    super.key,
    this.scene = VenireEnergyScene.spectrumShiftRibbon,
    this.height = 3.0,
    this.active = true,
  });

  final VenireEnergyScene scene;
  final double height;
  final bool active;

  @override
  Widget build(BuildContext context) {
    final energy = Theme.of(context).extension<VenireEnergyTheme>();
    if (energy == null) return const SizedBox.shrink();
    return SizedBox(
      height: height + 6,
      width: double.infinity,
      child: AnimatedOpacity(
        opacity: active ? 1 : 0,
        duration: VenireMotionTheme.of(context).effectiveEffects(context),
        curve: VenireEnergyMotion.recedeCurve,
        child: CustomPaint(
          painter: _LuminousHorizonPainter(
            isDark: energy.brightness == Brightness.dark,
            spectrumColors: energy.spectrumColors,
            thickness: height,
          ),
        ),
      ),
    );
  }
}

class _LuminousHorizonPainter extends CustomPainter {
  const _LuminousHorizonPainter({
    required this.isDark,
    required this.spectrumColors,
    required this.thickness,
  });

  final bool isDark;
  final List<Color> spectrumColors;
  final double thickness;

  @override
  void paint(Canvas canvas, Size size) {
    final rect = Rect.fromLTWH(
      0,
      (size.height - thickness) * 0.5,
      size.width,
      thickness,
    );
    final rrect = RRect.fromRectAndRadius(rect, Radius.circular(thickness));
    final alpha = isDark ? 0.92 : 0.72;
    final colors = <Color>[
      spectrumColors.first.withValues(alpha: 0),
      for (final c in spectrumColors) c.withValues(alpha: alpha),
      spectrumColors.last.withValues(alpha: 0),
    ];
    final spectrum = LinearGradient(colors: colors);

    canvas.drawRRect(
      rrect,
      Paint()
        ..shader = spectrum.createShader(rect)
        ..maskFilter = MaskFilter.blur(BlurStyle.normal, isDark ? 5.0 : 4.0),
    );
    final coreRect = Rect.fromLTWH(
      0,
      (size.height - thickness * 0.55) * 0.5,
      size.width,
      thickness * 0.55,
    );
    canvas.drawRRect(
      RRect.fromRectAndRadius(coreRect, Radius.circular(thickness)),
      Paint()..shader = spectrum.createShader(coreRect),
    );
  }

  @override
  bool shouldRepaint(covariant _LuminousHorizonPainter oldDelegate) =>
      oldDelegate.isDark != isDark ||
      oldDelegate.thickness != thickness ||
      oldDelegate.spectrumColors != spectrumColors;
}
