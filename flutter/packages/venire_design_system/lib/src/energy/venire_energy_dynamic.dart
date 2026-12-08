import 'package:flutter/material.dart';

import 'venire_energy_tokens.dart';

/// Physically inspired Hue-Shifting & "1 + 1 = 3" color derivation for ANY
/// dynamic seed color (Android Dynamic Color, macOS accent, or custom seed).
/// Avoids chalky linear RGB tinting by rotating hue toward luminous neighbors.
abstract final class VenireEnergyColorMath {
  /// Rotate hue toward its physically luminous neighbor as luminance rises.
  static Color hueShiftedHighlight(Color base) {
    final hsl = HSLColor.fromColor(base);
    final h = hsl.hue;

    // Sector-aware shift matching Google AI Era 01_img_01.jpg:
    // Red (0..35, 330..360) -> Warm Pink (shift toward 338)
    // Yellow/Amber (35..75) -> Soft Blush Pink (shift across warm spectrum)
    // Green (75..165) -> Sky Cyan (+36..+44 deg)
    // Blue/Cyan (165..260) -> Periwinkle / Electric Cyan (+18..+26 deg)
    // Purple/Magenta (260..330) -> Periwinkle-Pink (-18 deg)
    double nextHue;
    double nextLight = (hsl.lightness + 0.24).clamp(0.68, 0.86);
    double nextSat = (hsl.saturation + 0.08).clamp(0.72, 1.0);

    if (h >= 35 && h < 75) {
      // Yellow/Gold -> Soft Blush Pink
      nextHue = 322.0;
      nextLight = 0.88;
      nextSat = 0.96;
    } else if (h >= 75 && h < 165) {
      // Green -> Sky Cyan
      nextHue = (h + 44.0) % 360.0;
      nextLight = 0.72;
    } else if (h >= 165 && h < 260) {
      // Blue -> Periwinkle
      nextHue = (h + 22.0) % 360.0;
      nextLight = 0.82;
    } else if (h >= 260 && h < 330) {
      // Violet -> Electric Periwinkle
      nextHue = (h - 24.0 + 360.0) % 360.0;
      nextLight = 0.80;
    } else {
      // Red -> Warm Pink
      nextHue = 338.0;
      nextLight = 0.68;
    }

    return HSLColor.fromAHSL(1.0, nextHue, nextSat, nextLight).toColor();
  }

  /// Derive the unexpected luminous 3rd color for "1 + 1 = 3" intersections.
  static ({Color basePlane, Color ignitionCore, Color ignitionEdge})
  deriveIntersectionTriad(Color seed) {
    final hsl = HSLColor.fromColor(seed);
    final basePlane = HSLColor.fromAHSL(
      1.0,
      (hsl.hue - 14.0 + 360.0) % 360.0,
      (hsl.saturation * 0.85).clamp(0.55, 0.92),
      0.86,
    ).toColor();

    final thirdHue = (hsl.hue + 44.0) % 360.0;
    final ignitionCore = HSLColor.fromAHSL(
      1.0,
      thirdHue,
      (hsl.saturation + 0.12).clamp(0.78, 1.0),
      0.86,
    ).toColor();
    final ignitionEdge = HSLColor.fromAHSL(
      1.0,
      thirdHue,
      (hsl.saturation + 0.10).clamp(0.76, 1.0),
      0.70,
    ).toColor();

    return (
      basePlane: basePlane,
      ignitionCore: ignitionCore,
      ignitionEdge: ignitionEdge,
    );
  }

  /// Generate a 3-stop feathered atmospheric under-glow halo harmonized with [seed].
  static List<Color> featheredHaloColors(Color seed, Brightness brightness) {
    if (seed.toARGB32() == VenireEnergyTokens.blueBase.toARGB32()) {
      return brightness == Brightness.dark
          ? const [Color(0x663186FF), Color(0x52A6B2FF), Color(0x4DFF5E99)]
          : const [Color(0xCC9CC4FF), Color(0xB8CBB6FF), Color(0xB3F7B8E4)];
    }

    final hsl = HSLColor.fromColor(seed);
    final c1 = HSLColor.fromAHSL(
      1.0,
      (hsl.hue - 24.0 + 360.0) % 360.0,
      (hsl.saturation + 0.10).clamp(0.65, 0.95),
      brightness == Brightness.dark ? 0.56 : 0.78,
    ).toColor();
    final c2 = hueShiftedHighlight(seed);
    final c3 = HSLColor.fromAHSL(
      1.0,
      (hsl.hue + 56.0) % 360.0,
      (hsl.saturation + 0.08).clamp(0.65, 0.95),
      brightness == Brightness.dark ? 0.60 : 0.84,
    ).toColor();

    if (brightness == Brightness.dark) {
      return [
        c1.withValues(alpha: 0.44),
        c2.withValues(alpha: 0.36),
        c3.withValues(alpha: 0.32),
      ];
    }
    return [
      c1.withValues(alpha: 0.80),
      c2.withValues(alpha: 0.72),
      c3.withValues(alpha: 0.70),
    ];
  }

  /// Generate a 6-stop Hue-Shifting spectrum anchored on [seed].
  static List<Color> dynamicSpectrum(Color seed) {
    if (seed.toARGB32() == VenireEnergyTokens.blueBase.toARGB32()) {
      return const [
        VenireEnergyTokens.blueBase,
        VenireEnergyTokens.blueHighlight,
        VenireEnergyTokens.redHighlight,
        VenireEnergyTokens.yellowBase,
        VenireEnergyTokens.greenBase,
        VenireEnergyTokens.greenHighlight,
      ];
    }
    final hsl = HSLColor.fromColor(seed);
    final sat = (hsl.saturation + 0.12).clamp(0.75, 0.98);
    return [
      HSLColor.fromAHSL(1.0, hsl.hue, sat, 0.54).toColor(),
      hueShiftedHighlight(seed),
      HSLColor.fromAHSL(1.0, (hsl.hue + 52.0) % 360.0, sat, 0.66).toColor(),
      HSLColor.fromAHSL(1.0, (hsl.hue + 112.0) % 360.0, sat, 0.58).toColor(),
      HSLColor.fromAHSL(1.0, (hsl.hue + 168.0) % 360.0, sat, 0.52).toColor(),
      HSLColor.fromAHSL(1.0, (hsl.hue + 206.0) % 360.0, sat, 0.68).toColor(),
    ];
  }
}
