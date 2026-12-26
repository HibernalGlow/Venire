import 'package:flutter/widgets.dart';

import 'venire_ui_strings.dart';

/// Four-tier motion profile controlling animation richness and resource usage.
///
/// Lower tiers avoid mounting heavy controllers, tickers, offscreen snapshot
/// layers, and GPU fragment shaders rather than simply setting durations to
/// zero.
enum VenireMotionTier {
  /// Disables all motion controllers, tickers, snapshots, and GPU shaders and
  /// propagates `MediaQuery.disableAnimations = true` to descendants.
  off,

  /// Keeps only short clarity transitions; skips springs, draggable prism
  /// controls, elastic press, goo, shaders, list-diff tickers, and snapshots.
  reduced,

  /// Enables full [VenireMotion] critically-damped spatial springs, FlClash
  /// draggable controls, spring dialogs/sheets, and [KeyedAnimatedList] without
  /// heavy GPU/snapshot effects.
  standard,

  /// Full FlClash `prism_ui` experience: elastic press/hover, goo surfaces,
  /// sparkle fragment shader, 1-frame theme cross-fade, and animated glyphs.
  rich;

  bool get isOff => this == VenireMotionTier.off;

  bool get isReducedOrOff =>
      this == VenireMotionTier.off || this == VenireMotionTier.reduced;

  bool get enableTransitions => this != VenireMotionTier.off;

  bool get enableSpringPhysics =>
      this == VenireMotionTier.standard || this == VenireMotionTier.rich;

  bool get enableDraggableControls =>
      this == VenireMotionTier.standard || this == VenireMotionTier.rich;

  bool get enableListDiffMotion =>
      this == VenireMotionTier.standard || this == VenireMotionTier.rich;

  bool get enableElasticPress => this == VenireMotionTier.rich;

  bool get enableGooSurface => this == VenireMotionTier.rich;

  bool get enableSparkleShader => this == VenireMotionTier.rich;

  bool get enableThemeCrossFade => this == VenireMotionTier.rich;

  bool get enableAnimatedGlyphs => this == VenireMotionTier.rich;

  /// Soft reactive action lights (play/pause burst, action blooms, line glow).
  bool get enableActionGlow =>
      this == VenireMotionTier.standard || this == VenireMotionTier.rich;

  /// Halftone dot rings, hex-lattice tap dots, and dot rows on action lights.
  bool get enableActionGlowParticles => this == VenireMotionTier.rich;

  /// Ambient action lights (press gather, wait sweep, directional side/flow sweeps).
  bool get enableActionGlowAmbient => this == VenireMotionTier.rich;

  /// Resolves an animation duration for this tier.
  Duration resolveDuration(Duration full, {Duration? reduced}) {
    return switch (this) {
      VenireMotionTier.off => Duration.zero,
      VenireMotionTier.reduced =>
        reduced ??
            Duration(
              milliseconds: (full.inMilliseconds * 0.5).round().clamp(0, 150),
            ),
      VenireMotionTier.standard || VenireMotionTier.rich => full,
    };
  }

  String label(VenireUiStrings s) => switch (this) {
    VenireMotionTier.off => s.motionTierOff,
    VenireMotionTier.reduced => s.motionTierReduced,
    VenireMotionTier.standard => s.motionTierStandard,
    VenireMotionTier.rich => s.motionTierRich,
  };

  String description(VenireUiStrings s) => switch (this) {
    VenireMotionTier.off => s.motionTierOffDesc,
    VenireMotionTier.reduced => s.motionTierReducedDesc,
    VenireMotionTier.standard => s.motionTierStandardDesc,
    VenireMotionTier.rich => s.motionTierRichDesc,
  };

  /// Parses persisted or user-supplied motion tier strings.
  static VenireMotionTier parse(
    String? raw, {
    VenireMotionTier fallback = VenireMotionTier.rich,
  }) => _tryParse(raw) ?? fallback;

  static VenireMotionTier? _tryParse(String? raw) {
    final normalized = raw?.trim().toLowerCase() ?? '';
    if (normalized.isEmpty) {
      return null;
    }
    return switch (normalized) {
      'off' || 'none' || 'disabled' => VenireMotionTier.off,
      'reduced' || 'low' || 'minimal' => VenireMotionTier.reduced,
      'standard' || 'balanced' || 'medium' => VenireMotionTier.standard,
      'rich' || 'full' || 'high' => VenireMotionTier.rich,
      _ => null,
    };
  }

  /// Resolves tier from `appearance.motionTier` with backward-compatible
  /// fallback to legacy `appearance.reducedMotion`.
  static VenireMotionTier resolveFromSettings({
    String? rawTier,
    bool? legacyReducedMotion,
    VenireMotionTier fallback = VenireMotionTier.rich,
  }) {
    final parsed = _tryParse(rawTier);
    if (parsed != null) {
      return parsed;
    }
    if (legacyReducedMotion == true) {
      return VenireMotionTier.reduced;
    }
    return fallback;
  }
}

/// Propagates the active [VenireMotionTier] down the widget tree.
class VenireMotionScope extends StatelessWidget {
  const VenireMotionScope({
    super.key,
    required this.tier,
    this.respectSystemDisableAnimations = true,
    required this.child,
  });

  final VenireMotionTier tier;
  final bool respectSystemDisableAnimations;
  final Widget child;

  /// Resolves the effective [VenireMotionTier] at [context].
  static VenireMotionTier of(BuildContext context) {
    final inherited = context
        .dependOnInheritedWidgetOfExactType<_VenireMotionInherited>();
    final localDisable = MediaQuery.maybeDisableAnimationsOf(context) ?? false;
    if (inherited == null) {
      return localDisable ? VenireMotionTier.off : VenireMotionTier.rich;
    }
    if (inherited.respectSystemDisableAnimations &&
        !inherited.effectiveTier.isOff &&
        localDisable) {
      return VenireMotionTier.off;
    }
    return inherited.effectiveTier;
  }

  /// Returns the explicit [VenireMotionTier] from the nearest ancestor
  /// [VenireMotionScope], or `null` if none is mounted.
  static VenireMotionTier? maybeOf(BuildContext context) =>
      context.dependOnInheritedWidgetOfExactType<_VenireMotionInherited>() ==
          null
      ? null
      : of(context);

  static bool isOff(BuildContext context) => of(context).isOff;

  static bool isReduced(BuildContext context) => of(context).isReducedOrOff;

  @override
  Widget build(BuildContext context) {
    final ancestor = context
        .dependOnInheritedWidgetOfExactType<_VenireMotionInherited>();
    final disableAnimations = MediaQuery.maybeDisableAnimationsOf(context);
    final platformDisable =
        ancestor?.platformDisableAnimations ?? disableAnimations ?? false;
    final effectiveTier = (respectSystemDisableAnimations && platformDisable)
        ? VenireMotionTier.off
        : tier;

    final content = _VenireMotionInherited(
      effectiveTier: effectiveTier,
      platformDisableAnimations: platformDisable,
      respectSystemDisableAnimations: respectSystemDisableAnimations,
      child: child,
    );

    if (disableAnimations == null || disableAnimations == effectiveTier.isOff) {
      return content;
    }
    // Only the override needs to forward every frame of the keyboard insets.
    return Builder(
      builder: (context) => MediaQuery(
        data: MediaQuery.of(context)
            .copyWith(disableAnimations: effectiveTier.isOff),
        child: content,
      ),
    );
  }
}

class _VenireMotionInherited extends InheritedWidget {
  const _VenireMotionInherited({
    required this.effectiveTier,
    required this.platformDisableAnimations,
    required this.respectSystemDisableAnimations,
    required super.child,
  });

  final VenireMotionTier effectiveTier;
  final bool platformDisableAnimations;
  final bool respectSystemDisableAnimations;

  @override
  bool updateShouldNotify(covariant _VenireMotionInherited oldWidget) =>
      effectiveTier != oldWidget.effectiveTier ||
      platformDisableAnimations != oldWidget.platformDisableAnimations ||
      respectSystemDisableAnimations !=
          oldWidget.respectSystemDisableAnimations;
}

extension VenireMotionContextX on BuildContext {
  VenireMotionTier get venireMotionTier => VenireMotionScope.of(this);

  Duration venireMotionDuration(Duration full, {Duration? reduced}) =>
      venireMotionTier.resolveDuration(full, reduced: reduced);
}
