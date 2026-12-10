import 'package:flutter/material.dart';

import '../energy/venire_energy_theme.dart';
import '../energy/venire_energy_theme_pack.dart';
import '../theme_pack.dart';

/// Pull-to-refresh indicator visual styles shared across Venire and Ptilo.
///
/// Use [VenireRefreshStyle.auto] to automatically follow the active theme pack
/// ([VenireRefreshStyle.expressiveMorph] for Material 3 Expressive and
/// [VenireRefreshStyle.energyHalo] for Venire EnergyUI).
enum VenireRefreshStyle {
  /// Automatically selects [expressiveMorph] or [energyHalo] from the active
  /// theme pack.
  auto,

  /// Material 3 Expressive morphing polygon capsule + contained
  /// `M3ELoadingIndicator`.
  expressiveMorph,

  /// Venire EnergyUI pure neutral-grayscale capsule with feathered 4-color
  /// Hue-Shifting halo, sharp-leading-edge arc, and immediate 480ms recede.
  energyHalo,

  /// Expressive M3E polygon quartet (clover, gem, softBurst, cookie) orbiting
  /// elastically around a central core.
  polygonOrbit,

  /// Rhythmic wavy pulse ring with centered spring-morphing icon.
  wavyPulse,

  /// Lightweight superellipse status pill with a compact M3E indicator.
  minimalPill;

  /// Resolves [VenireRefreshStyle.auto] against the active [BuildContext] theme.
  VenireRefreshStyle resolve(BuildContext context) {
    if (this != VenireRefreshStyle.auto) return this;
    final isEnergy =
        context.isVenireEnergyTheme ||
        context.venireTokens.styleId == EnergyThemePack.packId;
    return isEnergy
        ? VenireRefreshStyle.energyHalo
        : VenireRefreshStyle.expressiveMorph;
  }

  /// Parses a persisted style token (case-insensitive, supports snake_case and
  /// camelCase) with a safe [fallback].
  static VenireRefreshStyle parse(
    String? raw, {
    VenireRefreshStyle fallback = VenireRefreshStyle.auto,
  }) {
    final normalized = raw?.trim().toLowerCase().replaceAll('-', '_') ?? '';
    if (normalized.isEmpty) return fallback;
    return switch (normalized) {
      'auto' || 'follow_theme' || 'theme' => VenireRefreshStyle.auto,
      'expressivemorph' ||
      'expressive_morph' ||
      'expressive' ||
      'morph' => VenireRefreshStyle.expressiveMorph,
      'energyhalo' ||
      'energy_halo' ||
      'energy' ||
      'energy_prism' ||
      'prism' => VenireRefreshStyle.energyHalo,
      'polygonorbit' ||
      'polygon_orbit' ||
      'orbit' => VenireRefreshStyle.polygonOrbit,
      'wavypulse' || 'wavy_pulse' || 'wavy' => VenireRefreshStyle.wavyPulse,
      'minimalpill' ||
      'minimal_pill' ||
      'minimal' ||
      'pill' => VenireRefreshStyle.minimalPill,
      _ => fallback,
    };
  }
}

/// Theme-level pull-to-refresh style extension attached to `ThemeData.extensions`.
@immutable
final class VenireRefreshTheme extends ThemeExtension<VenireRefreshTheme> {
  const VenireRefreshTheme({this.style = VenireRefreshStyle.auto});

  final VenireRefreshStyle style;

  /// Resolves the active [VenireRefreshTheme] from [VenireRefreshStyleScope]
  /// (taking precedence for instant runtime updates) and `Theme.of(context)`.
  static VenireRefreshTheme of(BuildContext context) {
    final fromTheme =
        Theme.of(context).extension<VenireRefreshTheme>() ??
        const VenireRefreshTheme();
    final scopeStyle = VenireRefreshStyleScope.maybeOf(context);
    if (scopeStyle != null && scopeStyle != fromTheme.style) {
      return fromTheme.copyWith(style: scopeStyle);
    }
    return fromTheme;
  }

  @override
  VenireRefreshTheme copyWith({VenireRefreshStyle? style}) {
    return VenireRefreshTheme(style: style ?? this.style);
  }

  @override
  VenireRefreshTheme lerp(ThemeExtension<VenireRefreshTheme>? other, double t) {
    if (other is! VenireRefreshTheme) return this;
    return t >= 0.5 ? other : this;
  }
}

/// Propagates the user-selected [VenireRefreshStyle] down the widget tree.
class VenireRefreshStyleScope extends InheritedWidget {
  const VenireRefreshStyleScope({
    super.key,
    required this.style,
    required super.child,
  });

  final VenireRefreshStyle style;

  static VenireRefreshStyle of(BuildContext context) =>
      maybeOf(context) ?? VenireRefreshStyle.auto;

  static VenireRefreshStyle? maybeOf(BuildContext context) => context
      .dependOnInheritedWidgetOfExactType<VenireRefreshStyleScope>()
      ?.style;

  @override
  bool updateShouldNotify(covariant VenireRefreshStyleScope oldWidget) =>
      oldWidget.style != style;
}

extension VenireRefreshStyleContextX on BuildContext {
  /// Configured refresh style (may be [VenireRefreshStyle.auto]).
  VenireRefreshStyle get venireRefreshStyle =>
      VenireRefreshTheme.of(this).style;

  /// Concrete refresh style after resolving [VenireRefreshStyle.auto].
  VenireRefreshStyle get resolvedVenireRefreshStyle =>
      venireRefreshStyle.resolve(this);
}
