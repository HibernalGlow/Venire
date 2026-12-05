import 'package:flutter/material.dart';
import 'package:m3e_collection/m3e_collection.dart';

import 'expressive_shapes.dart';
import 'theme_pack.dart';

/// 可选的系统动态色和手动色板预设。
enum VenirePalettePreset {
  /// Ptilo 实机默认苔青绿（对齐 showcase-hero-zh.png）
  ptiloSage('苔青绿', Color(0xFF5D7A44)),

  /// 白面鸮「抚云间」云青灰蓝
  fuyunjian('抚云间', Color(0xFF4F6D7A)),

  /// Rossi 面具红
  rossiCrimson('面具红', Color(0xFFB3261E)),

  /// 翡翠青
  emeraldMist('翠雾', Color(0xFF2E6F5E)),

  /// 绯樱暖调
  sakuraClay('绯樱', Color(0xFF9C4146)),

  /// 深空靛蓝
  indigoNight('星靛', Color(0xFF3E5BA9)),

  /// 系统色不可用时使用苔青绿。
  system('跟随系统配色', Color(0xFF5D7A44));

  const VenirePalettePreset(this.label, this.seedColor);

  final String label;
  final Color seedColor;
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
  String get description => '表达力形状系统、动态色阶与轻快弹簧动效（默认高级主题）';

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
        shape: const RoundedRectangleBorder(
          borderRadius: VenireShapes.islandRadius,
        ),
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
