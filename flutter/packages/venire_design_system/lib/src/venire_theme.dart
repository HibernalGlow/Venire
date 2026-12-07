import 'package:flutter/material.dart';
import 'package:m3e_collection/m3e_collection.dart';

import 'expressive_shapes.dart';
import 'navigation/venire_predictive_back.dart';
import 'theme_pack.dart';
import 'venire_ui_strings.dart';

/// 可选的系统动态色和手动色板预设。
enum VenirePalettePreset {
  /// Ptilo 实机默认苔青绿（对齐 showcase-hero-zh.png）
  ptiloSage(Color(0xFF5D7A44)),

  /// 白面鸮「抚云间」云青灰蓝
  fuyunjian(Color(0xFF4F6D7A)),

  /// Rossi 面具红
  rossiCrimson(Color(0xFFB3261E)),

  /// 翡翠青
  emeraldMist(Color(0xFF2E6F5E)),

  /// 绯樱暖调
  sakuraClay(Color(0xFF9C4146)),

  /// 深空靛蓝
  indigoNight(Color(0xFF3E5BA9)),

  /// 系统色不可用时使用苔青绿。
  system(Color(0xFF5D7A44));

  const VenirePalettePreset(this.seedColor);

  final Color seedColor;

  /// 本地化标签：公共包不内置中文，宿主通过 [VenireUiStringsScope] 注入。
  String label(VenireUiStrings s) => switch (this) {
    VenirePalettePreset.ptiloSage => s.palettePtiloSage,
    VenirePalettePreset.fuyunjian => s.paletteFuyunjian,
    VenirePalettePreset.rossiCrimson => s.paletteRossiCrimson,
    VenirePalettePreset.emeraldMist => s.paletteEmeraldMist,
    VenirePalettePreset.sakuraClay => s.paletteSakuraClay,
    VenirePalettePreset.indigoNight => s.paletteIndigoNight,
    VenirePalettePreset.system => s.paletteSystem,
  };
}

/// 默认内置的高级主题包：Material 3 Expressive（深入接管颜色、形状、分段圆角与弹簧动效）。
final class ExpressiveThemePack implements VenireThemePack {
  const ExpressiveThemePack();

  static const String packId = 'material_3_expressive';

  @override
  String get id => packId;

  @override
  String get displayName => 'Material 3 Expressive';

  @override
  String get description =>
      'Expressive shape system, dynamic color and spring motion';

  @override
  ThemeData buildTheme({
    required Brightness brightness,
    VenirePalettePreset preset = VenirePalettePreset.fuyunjian,
    Color? customSeedColor,
    bool amoledBlack = false,
    ColorScheme? systemScheme,
  }) {
    final seed = customSeedColor ?? preset.seedColor;
    var scheme =
        preset == VenirePalettePreset.system &&
            customSeedColor == null &&
            systemScheme?.brightness == brightness
        ? systemScheme!
        : ColorScheme.fromSeed(
            seedColor: seed,
            brightness: brightness,
            dynamicSchemeVariant: DynamicSchemeVariant.tonalSpot,
          );

    if (amoledBlack && brightness == Brightness.dark) {
      scheme = scheme.copyWith(
        surface: Colors.black,
        surfaceContainerLowest: Colors.black,
        surfaceContainerLow: const Color(0xFF0A0C0E),
      );
    }

    return ThemeData(
      useMaterial3: true,
      colorScheme: scheme,
      pageTransitionsTheme: const PageTransitionsTheme(
        builders: <TargetPlatform, PageTransitionsBuilder>{
          TargetPlatform.android: VenirePredictiveBackPageTransitionsBuilder(),
        },
      ),
      extensions: <ThemeExtension<dynamic>>[
        VenireDesignTokens.expressive,
        M3ETheme.defaults(scheme),
      ],
      cardTheme: CardThemeData(
        elevation: 0,
        shape: VenireShapes.singleListItemShape,
        color: scheme.surfaceContainerLow,
      ),
      navigationRailTheme: NavigationRailThemeData(
        backgroundColor: scheme.surfaceContainer,
        indicatorColor: scheme.secondaryContainer,
        indicatorShape: const StadiumBorder(),
      ),
      navigationBarTheme: NavigationBarThemeData(
        backgroundColor: scheme.surfaceContainerHigh,
        indicatorColor: scheme.secondaryContainer,
        indicatorShape: const StadiumBorder(),
      ),
      dialogTheme: DialogThemeData(
        shape: VenireShapes.islandShape,
        backgroundColor: scheme.surfaceContainerHigh,
      ),
    );
  }
}

/// 便捷入口：默认通过 `VenireThemeRegistry` 构建指定风格主题包（默认 MD3E）。
abstract final class VenireTheme {
  static ThemeData build({
    required Brightness brightness,
    String? themePackId,
    VenirePalettePreset preset = VenirePalettePreset.fuyunjian,
    Color? customSeedColor,
    bool amoledBlack = false,
    ColorScheme? systemScheme,
  }) {
    final pack = VenireThemeRegistry.I.resolve(themePackId);
    return pack.buildTheme(
      brightness: brightness,
      preset: preset,
      customSeedColor: customSeedColor,
      amoledBlack: amoledBlack,
      systemScheme: systemScheme,
    );
  }
}
