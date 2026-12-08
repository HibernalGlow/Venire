import 'package:flutter/material.dart';

import 'expressive_motion.dart';
import 'expressive_shapes.dart';
import 'venire_theme.dart';

/// 挂载在 `ThemeData.extensions` 上的高级主题令牌，组件一律通过 `context.venireTokens` 读取，
/// 从而在不改业务 UI 代码的前提下支持整套风格主题切换。
@immutable
final class VenireDesignTokens extends ThemeExtension<VenireDesignTokens> {
  const VenireDesignTokens({
    required this.styleId,
    required this.islandRadius,
    required this.cardRadius,
    required this.stackCardRadius,
    required this.islandSurfaceAlpha,
    required this.defaultSpatial,
    required this.fastSpatial,
    required this.effectsDuration,
    required this.sidebarDuration,
    required this.enableHoverBounce,
  });

  final String styleId;
  final BorderRadius islandRadius;
  final BorderRadius cardRadius;
  final BorderRadius stackCardRadius;
  final double islandSurfaceAlpha;
  final SpringDescription defaultSpatial;
  final SpringDescription fastSpatial;
  final Duration effectsDuration;
  final Duration sidebarDuration;
  final bool enableHoverBounce;

  static const VenireDesignTokens expressive = VenireDesignTokens(
    styleId: 'material_3_expressive',
    islandRadius: VenireShapes.islandRadius,
    cardRadius: VenireShapes.cardRadius,
    stackCardRadius: VenireShapes.stackCardRadius,
    islandSurfaceAlpha: 0.92,
    defaultSpatial: VenireMotion.defaultSpatial,
    fastSpatial: VenireMotion.fastSpatial,
    effectsDuration: VenireMotion.defaultEffects,
    sidebarDuration: VenireMotion.sidebarTransition,
    enableHoverBounce: false,
  );

  static const VenireDesignTokens energy = VenireDesignTokens(
    styleId: 'venire_energy',
    islandRadius: VenireShapes.islandRadius,
    cardRadius: VenireShapes.cardRadius,
    stackCardRadius: VenireShapes.stackCardRadius,
    islandSurfaceAlpha: 0.96,
    defaultSpatial: VenireMotion.defaultSpatial,
    fastSpatial: VenireMotion.fastSpatial,
    effectsDuration: VenireMotion.defaultEffects,
    sidebarDuration: VenireMotion.sidebarTransition,
    enableHoverBounce: false,
  );

  @override
  VenireDesignTokens copyWith({
    String? styleId,
    BorderRadius? islandRadius,
    BorderRadius? cardRadius,
    BorderRadius? stackCardRadius,
    double? islandSurfaceAlpha,
    SpringDescription? defaultSpatial,
    SpringDescription? fastSpatial,
    Duration? effectsDuration,
    Duration? sidebarDuration,
    bool? enableHoverBounce,
  }) {
    return VenireDesignTokens(
      styleId: styleId ?? this.styleId,
      islandRadius: islandRadius ?? this.islandRadius,
      cardRadius: cardRadius ?? this.cardRadius,
      stackCardRadius: stackCardRadius ?? this.stackCardRadius,
      islandSurfaceAlpha: islandSurfaceAlpha ?? this.islandSurfaceAlpha,
      defaultSpatial: defaultSpatial ?? this.defaultSpatial,
      fastSpatial: fastSpatial ?? this.fastSpatial,
      effectsDuration: effectsDuration ?? this.effectsDuration,
      sidebarDuration: sidebarDuration ?? this.sidebarDuration,
      enableHoverBounce: enableHoverBounce ?? this.enableHoverBounce,
    );
  }

  @override
  VenireDesignTokens lerp(covariant VenireDesignTokens? other, double t) {
    if (other == null) return this;
    return VenireDesignTokens(
      styleId: t < 0.5 ? styleId : other.styleId,
      islandRadius:
          BorderRadius.lerp(islandRadius, other.islandRadius, t) ??
          islandRadius,
      cardRadius:
          BorderRadius.lerp(cardRadius, other.cardRadius, t) ?? cardRadius,
      stackCardRadius:
          BorderRadius.lerp(stackCardRadius, other.stackCardRadius, t) ??
          stackCardRadius,
      islandSurfaceAlpha:
          islandSurfaceAlpha +
          (other.islandSurfaceAlpha - islandSurfaceAlpha) * t,
      defaultSpatial: t < 0.5 ? defaultSpatial : other.defaultSpatial,
      fastSpatial: t < 0.5 ? fastSpatial : other.fastSpatial,
      effectsDuration: t < 0.5 ? effectsDuration : other.effectsDuration,
      sidebarDuration: t < 0.5 ? sidebarDuration : other.sidebarDuration,
      enableHoverBounce: t < 0.5 ? enableHoverBounce : other.enableHoverBounce,
    );
  }
}

/// 可插拔的高级主题包契约：每个风格主题（如 MD3E、极简高密度、墨水屏）实现此接口。
abstract interface class VenireThemePack {
  String get id;
  String get displayName;
  String get description;

  ThemeData buildTheme({
    required Brightness brightness,
    VenirePalettePreset preset = VenirePalettePreset.fuyunjian,
    Color? customSeedColor,
    bool amoledBlack = false,
    ColorScheme? systemScheme,
  });
}

/// 全局高级主题包注册表，默认内置 Material 3 Expressive 主题包。
final class VenireThemeRegistry {
  VenireThemeRegistry._();

  static final VenireThemeRegistry I = VenireThemeRegistry._();

  final Map<String, VenireThemePack> _packs = {
    ExpressiveThemePack.packId: const ExpressiveThemePack(),
    EnergyThemePack.packId: const EnergyThemePack(),
  };

  List<VenireThemePack> get packs => List.unmodifiable(_packs.values);

  void register(VenireThemePack pack) {
    _packs[pack.id] = pack;
  }

  VenireThemePack resolve(String? id) =>
      _packs[id] ?? const ExpressiveThemePack();
}

extension VenireThemeContextX on BuildContext {
  VenireDesignTokens get venireTokens =>
      Theme.of(this).extension<VenireDesignTokens>() ??
      VenireDesignTokens.expressive;
}
