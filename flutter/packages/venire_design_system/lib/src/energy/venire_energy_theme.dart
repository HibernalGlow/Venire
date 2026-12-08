import 'package:flutter/material.dart';

import 'venire_energy_theme_pack.dart';
import 'venire_energy_tokens.dart';

/// ThemeExtension carrying Venire Energy visual tokens without mutating M3E roles.
/// Supports both canonical Venire Energy Blue and dynamic color adaptation via [fromSeed].
@immutable
final class VenireEnergyTheme extends ThemeExtension<VenireEnergyTheme> {
  const VenireEnergyTheme({
    required this.brightness,
    required this.seedColor,
    required this.primaryAccent,
    required this.primaryHighlight,
    required this.intersectionCore,
    required this.surface,
    required this.surfaceLow,
    required this.surfaceContainer,
    required this.surfaceContainerHigh,
    required this.surfaceContainerHighest,
    required this.onSurface,
    required this.onSurfaceVariant,
    required this.outline,
    required this.outlineVariant,
    required this.haloColors,
    required this.spectrumColors,
    required this.blueGradient,
    required this.redGradient,
    required this.yellowGradient,
    required this.greenGradient,
  });

  final Brightness brightness;
  final Color seedColor;
  final Color primaryAccent;
  final Color primaryHighlight;
  final Color intersectionCore;
  final Color surface;
  final Color surfaceLow;
  final Color surfaceContainer;
  final Color surfaceContainerHigh;
  final Color surfaceContainerHighest;
  final Color onSurface;
  final Color onSurfaceVariant;
  final Color outline;
  final Color outlineVariant;
  final List<Color> haloColors;
  final List<Color> spectrumColors;
  final List<Color> blueGradient;
  final List<Color> redGradient;
  final List<Color> yellowGradient;
  final List<Color> greenGradient;

  static const List<Color> _canonicalSpectrum = [
    VenireEnergyTokens.blueBase,
    VenireEnergyTokens.blueHighlight,
    VenireEnergyTokens.redHighlight,
    VenireEnergyTokens.yellowBase,
    VenireEnergyTokens.greenBase,
    VenireEnergyTokens.greenHighlight,
  ];

  static const VenireEnergyTheme dark = VenireEnergyTheme(
    brightness: Brightness.dark,
    seedColor: VenireEnergyTokens.blueBase,
    primaryAccent: VenireEnergyTokens.blueBase,
    primaryHighlight: VenireEnergyTokens.blueHighlight,
    intersectionCore: VenireEnergyTokens.bluePairIgnitionCore,
    surface: VenireEnergyTokens.darkSurface,
    surfaceLow: VenireEnergyTokens.darkSurfaceLow,
    surfaceContainer: VenireEnergyTokens.darkSurfaceContainer,
    surfaceContainerHigh: VenireEnergyTokens.darkSurfaceContainerHigh,
    surfaceContainerHighest: VenireEnergyTokens.darkSurfaceContainerHighest,
    onSurface: VenireEnergyTokens.darkOnSurface,
    onSurfaceVariant: VenireEnergyTokens.darkOnSurfaceVariant,
    outline: VenireEnergyTokens.darkOutline,
    outlineVariant: VenireEnergyTokens.darkOutlineVariant,
    haloColors: [
      Color(0x663186FF),
      Color(0x52A6B2FF),
      Color(0x4DFF5E99),
    ],
    spectrumColors: _canonicalSpectrum,
    blueGradient: [VenireEnergyTokens.blueBase, VenireEnergyTokens.blueHighlight],
    redGradient: [VenireEnergyTokens.redBase, VenireEnergyTokens.redHighlight],
    yellowGradient: [VenireEnergyTokens.yellowBase, VenireEnergyTokens.yellowHighlight],
    greenGradient: [VenireEnergyTokens.greenBase, VenireEnergyTokens.greenHighlight],
  );

  static const VenireEnergyTheme light = VenireEnergyTheme(
    brightness: Brightness.light,
    seedColor: VenireEnergyTokens.blueBase,
    primaryAccent: VenireEnergyTokens.blueBase,
    primaryHighlight: VenireEnergyTokens.blueHighlight,
    intersectionCore: VenireEnergyTokens.bluePairIgnitionCore,
    surface: VenireEnergyTokens.lightSurface,
    surfaceLow: VenireEnergyTokens.lightSurfaceLow,
    surfaceContainer: VenireEnergyTokens.lightSurfaceContainer,
    surfaceContainerHigh: VenireEnergyTokens.lightSurfaceContainerHigh,
    surfaceContainerHighest: VenireEnergyTokens.lightSurfaceContainerHighest,
    onSurface: VenireEnergyTokens.lightOnSurface,
    onSurfaceVariant: VenireEnergyTokens.lightOnSurfaceVariant,
    outline: VenireEnergyTokens.lightOutline,
    outlineVariant: VenireEnergyTokens.lightOutlineVariant,
    haloColors: [
      Color(0xCC9CC4FF),
      Color(0xB8CBB6FF),
      Color(0xB3F7B8E4),
    ],
    spectrumColors: _canonicalSpectrum,
    blueGradient: [VenireEnergyTokens.blueBase, VenireEnergyTokens.blueHighlight],
    redGradient: [VenireEnergyTokens.redBase, VenireEnergyTokens.redHighlight],
    yellowGradient: [VenireEnergyTokens.yellowBase, VenireEnergyTokens.yellowHighlight],
    greenGradient: [VenireEnergyTokens.greenBase, VenireEnergyTokens.greenHighlight],
  );

  /// Returns the canonical hand-picked EnergyUI palette for [brightness].
  ///
  /// EnergyUI intentionally ignores dynamic / custom seed colors so its
  /// Radical Muted Grayscale chrome, neutral-ink resting controls, and
  /// hand-picked 4+2 Hue-Shifting optical accents always remain visually
  /// harmonious and consistent with the Energy design language.
  factory VenireEnergyTheme.fromSeed({
    required Brightness brightness,
    Color? seedColor,
  }) {
    return brightness == Brightness.dark ? dark : light;
  }

  /// Build a full-coverage EnergyUI M3E-compatible ThemeData carrying [VenireEnergyTheme].
  static ThemeData buildThemeData({
    required Brightness brightness,
    Color? seedColor,
    bool amoledBlack = false,
  }) {
    return const EnergyThemePack().buildTheme(
      brightness: brightness,
      amoledBlack: amoledBlack,
    );
  }

  @override
  VenireEnergyTheme copyWith({
    Brightness? brightness,
    Color? seedColor,
    Color? primaryAccent,
    Color? primaryHighlight,
    Color? intersectionCore,
    Color? surface,
    Color? surfaceLow,
    Color? surfaceContainer,
    Color? surfaceContainerHigh,
    Color? surfaceContainerHighest,
    Color? onSurface,
    Color? onSurfaceVariant,
    Color? outline,
    Color? outlineVariant,
    List<Color>? haloColors,
    List<Color>? spectrumColors,
    List<Color>? blueGradient,
    List<Color>? redGradient,
    List<Color>? yellowGradient,
    List<Color>? greenGradient,
  }) {
    return VenireEnergyTheme(
      brightness: brightness ?? this.brightness,
      seedColor: seedColor ?? this.seedColor,
      primaryAccent: primaryAccent ?? this.primaryAccent,
      primaryHighlight: primaryHighlight ?? this.primaryHighlight,
      intersectionCore: intersectionCore ?? this.intersectionCore,
      surface: surface ?? this.surface,
      surfaceLow: surfaceLow ?? this.surfaceLow,
      surfaceContainer: surfaceContainer ?? this.surfaceContainer,
      surfaceContainerHigh: surfaceContainerHigh ?? this.surfaceContainerHigh,
      surfaceContainerHighest:
          surfaceContainerHighest ?? this.surfaceContainerHighest,
      onSurface: onSurface ?? this.onSurface,
      onSurfaceVariant: onSurfaceVariant ?? this.onSurfaceVariant,
      outline: outline ?? this.outline,
      outlineVariant: outlineVariant ?? this.outlineVariant,
      haloColors: haloColors ?? this.haloColors,
      spectrumColors: spectrumColors ?? this.spectrumColors,
      blueGradient: blueGradient ?? this.blueGradient,
      redGradient: redGradient ?? this.redGradient,
      yellowGradient: yellowGradient ?? this.yellowGradient,
      greenGradient: greenGradient ?? this.greenGradient,
    );
  }

  @override
  VenireEnergyTheme lerp(covariant VenireEnergyTheme? other, double t) {
    if (other == null) return this;
    return VenireEnergyTheme(
      brightness: t < 0.5 ? brightness : other.brightness,
      seedColor: Color.lerp(seedColor, other.seedColor, t) ?? seedColor,
      primaryAccent:
          Color.lerp(primaryAccent, other.primaryAccent, t) ?? primaryAccent,
      primaryHighlight:
          Color.lerp(primaryHighlight, other.primaryHighlight, t) ??
          primaryHighlight,
      intersectionCore:
          Color.lerp(intersectionCore, other.intersectionCore, t) ??
          intersectionCore,
      surface: Color.lerp(surface, other.surface, t) ?? surface,
      surfaceLow: Color.lerp(surfaceLow, other.surfaceLow, t) ?? surfaceLow,
      surfaceContainer:
          Color.lerp(surfaceContainer, other.surfaceContainer, t) ??
          surfaceContainer,
      surfaceContainerHigh:
          Color.lerp(surfaceContainerHigh, other.surfaceContainerHigh, t) ??
          surfaceContainerHigh,
      surfaceContainerHighest:
          Color.lerp(
            surfaceContainerHighest,
            other.surfaceContainerHighest,
            t,
          ) ??
          surfaceContainerHighest,
      onSurface: Color.lerp(onSurface, other.onSurface, t) ?? onSurface,
      onSurfaceVariant:
          Color.lerp(onSurfaceVariant, other.onSurfaceVariant, t) ??
          onSurfaceVariant,
      outline: Color.lerp(outline, other.outline, t) ?? outline,
      outlineVariant:
          Color.lerp(outlineVariant, other.outlineVariant, t) ?? outlineVariant,
      haloColors: t < 0.5 ? haloColors : other.haloColors,
      spectrumColors: t < 0.5 ? spectrumColors : other.spectrumColors,
      blueGradient: t < 0.5 ? blueGradient : other.blueGradient,
      redGradient: t < 0.5 ? redGradient : other.redGradient,
      yellowGradient: t < 0.5 ? yellowGradient : other.yellowGradient,
      greenGradient: t < 0.5 ? greenGradient : other.greenGradient,
    );
  }
}

extension VenireEnergyContextX on BuildContext {
  VenireEnergyTheme get venireEnergy {
    final ext = Theme.of(this).extension<VenireEnergyTheme>();
    if (ext != null) return ext;
    return Theme.of(this).brightness == Brightness.dark
        ? VenireEnergyTheme.dark
        : VenireEnergyTheme.light;
  }

  /// True when the active theme is explicitly powered by [EnergyThemePack].
  bool get isVenireEnergyTheme =>
      Theme.of(this).extension<VenireEnergyTheme>() != null;
}
