import 'package:flutter/material.dart';
import 'package:venire_design_system/venire_design_system.dart';

/// Shared theme resolution for single-window and multi-window shells.
class VenireHostThemes {
  const VenireHostThemes._(this.light, this.dark);

  factory VenireHostThemes.resolve({
    required VenirePalettePreset preset,
    required VenireColorSchemes? systemColors,
    required Color? customSeedColor,
    required bool amoledBlack,
    String? themePackId,
  }) {
    ThemeData build(Brightness brightness, ColorScheme? systemScheme) =>
        VenireTheme.build(
          brightness: brightness,
          themePackId: themePackId,
          preset: preset,
          systemScheme: systemScheme,
          customSeedColor: customSeedColor,
          amoledBlack: amoledBlack,
        );
    return VenireHostThemes._(
      build(Brightness.light, systemColors?.light),
      build(Brightness.dark, systemColors?.dark),
    );
  }

  final ThemeData light;
  final ThemeData dark;

  VenireColorSchemes get colors =>
      VenireColorSchemes(light: light.colorScheme, dark: dark.colorScheme);
}
