import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';

import '../../expressive_shapes.dart';
import 'calm_colors.dart';
import 'calm_metrics.dart';

/// CalmUI 主题入口（Venire 修改版）。
///
/// 相对 Rossi 原版新增：
/// - [radius] 形状令牌：原版零 radius 字段、组件内联 `BorderRadius.circular`（圆弧），
///   这里统一改为继承 [VenireShapes] 超椭圆令牌；
/// - 组件不再内联 `Duration` / `Curves.easeOutCubic`，一律读 `VenireMotion` 弹簧。
abstract final class CalmTheme {
  const CalmTheme._();

  static (String?, List<String>) _platformFontConfig() {
    switch (defaultTargetPlatform) {
      case TargetPlatform.windows:
        return (
          'Microsoft YaHei UI',
          const ['Microsoft YaHei', 'Segoe UI', 'Noto Sans CJK SC'],
        );
      case TargetPlatform.macOS:
      case TargetPlatform.iOS:
        return (
          'PingFang SC',
          const ['.SF Pro Text', 'Hiragino Sans GB', 'Noto Sans CJK SC'],
        );
      case TargetPlatform.linux:
        return (
          'Noto Sans CJK SC',
          const ['WenQuanYi Micro Hei', 'Droid Sans Fallback'],
        );
      // android / fuchsia，以及 OHOS Flutter 分支额外加入的 TargetPlatform.ohos。
      // 官方 SDK 的枚举里没有 ohos，不能写出具名 case，否则鸿蒙构建会因
      // “not exhaustively matched” 直接失败；这里用 default 兜底，保留 null
      // 让系统按平台默认字体渲染（鸿蒙即 HarmonyOS Sans）。
      default:
        return (
          null,
          const ['Noto Sans CJK SC', 'HarmonyOS Sans SC', 'MiSans'],
        );
    }
  }

  static ThemeData build({
    required Brightness brightness,
    CalmSeed seed = CalmSeed.sky,
    CalmDensity density = CalmDensity.compact,
    CalmLayoutMode? layoutMode,
    Color? seedColor,
    ColorScheme? colorScheme,
    CalmColors? colors,
    bool isAmoled = false,
    InteractiveInkFeatureFactory? splashFactory = NoSplash.splashFactory,
    TextTheme Function(TextTheme)? textThemeTransform,
  }) {
    final (fontFamily, fontFamilyFallback) = _platformFontConfig();
    final metrics = CalmMetrics.forMode(
      layoutMode ?? CalmMetrics.defaultLayoutMode(),
    );
    final calm =
        colors ??
        CalmColors.resolve(
          brightness: brightness,
          seed: seed,
          seedColor: seedColor,
          isAmoled: isAmoled,
          density: density,
          layoutModeOverride: layoutMode,
        );
    final baseScheme =
        colorScheme ??
        ColorScheme.fromSeed(
          seedColor: seedColor ?? seed.swatch,
          brightness: brightness,
        ).copyWith(
          primary: calm.accent,
          onPrimary: calm.accentFg,
          surface: calm.bg,
          onSurface: calm.text,
          onSurfaceVariant: calm.text2,
          outline: calm.borderStrong,
          outlineVariant: calm.border,
          error: calm.danger,
        );

    final textTheme = TextTheme(
      titleLarge: TextStyle(
        fontSize: metrics.titleLarge,
        fontWeight: FontWeight.w600,
        color: calm.text,
        letterSpacing: -0.2,
      ),
      titleMedium: TextStyle(
        fontSize: metrics.titleMedium,
        fontWeight: FontWeight.w600,
        color: calm.text,
      ),
      titleSmall: TextStyle(
        fontSize: metrics.titleSmall,
        fontWeight: FontWeight.w600,
        color: calm.text,
      ),
      bodyMedium: TextStyle(
        fontSize: metrics.body,
        color: calm.text,
        height: 1.45,
      ),
      bodySmall: TextStyle(
        fontSize: metrics.tooltip,
        color: calm.text2,
        height: 1.4,
      ),
      labelSmall: TextStyle(fontSize: metrics.badge, color: calm.text3),
    ).apply(fontFamily: fontFamily, fontFamilyFallback: fontFamilyFallback);

    final theme = ThemeData(
      useMaterial3: true,
      brightness: brightness,
      fontFamily: fontFamily,
      fontFamilyFallback: fontFamilyFallback,
      colorScheme: baseScheme,
      scaffoldBackgroundColor: calm.bg,
      cardColor: calm.surface,
      canvasColor: calm.surface,
      dividerColor: calm.border,
      dialogTheme: DialogThemeData(
        backgroundColor: calm.surface,
        shape: VenireShapes.islandShape,
      ),
      chipTheme: ChipThemeData(backgroundColor: calm.surface2),
      appBarTheme: AppBarTheme(
        backgroundColor: calm.bg,
        foregroundColor: calm.text,
        surfaceTintColor: Colors.transparent,
        elevation: 0,
        scrolledUnderElevation: 0,
      ),
      tabBarTheme: const TabBarThemeData(dividerColor: Colors.transparent),
      // 默认去掉水波纹：墨水屏不会糊残影，其他平台也更克制。
      splashFactory: splashFactory,
      highlightColor: Colors.transparent,
      tooltipTheme: TooltipThemeData(
        waitDuration: const Duration(milliseconds: 450),
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
        decoration: ShapeDecoration(
          color: calm.surface,
          shape: VenireShapes.allShape(VenireShapes.medium),
          shadows: calm.shadowMd,
        ),
        textStyle: TextStyle(
          fontSize: metrics.tooltip,
          color: calm.text,
          fontFamily: fontFamily,
          fontFamilyFallback: fontFamilyFallback,
        ),
      ),
      extensions: [calm],
      textTheme: textTheme,
    );

    if (textThemeTransform == null) return theme;
    // 挂载宿主应用的自定义字体（如 Breeze 的 FontProfileController）：
    // 必须对 ThemeData 合并后的字阶做变换，否则只会作用到预设的 6 个样式。
    return theme.copyWith(
      textTheme: textThemeTransform(theme.textTheme),
      primaryTextTheme: textThemeTransform(theme.primaryTextTheme),
    );
  }
}

extension CalmThemeContextX on BuildContext {
  CalmColors get calm =>
      Theme.of(this).extension<CalmColors>() ??
      CalmColors.resolve(brightness: Brightness.light, seed: CalmSeed.sky);

  CalmMetrics get calmMetrics => CalmMetrics.of(this);
}

/// 统一 CJK / 拉丁混排的居中行高配置，避免 Windows 微软雅黑在胶囊内偏下。
const TextHeightBehavior kCalmTextHeightBehavior = TextHeightBehavior(
  applyHeightToFirstAscent: false,
  applyHeightToLastDescent: false,
  leadingDistribution: TextLeadingDistribution.even,
);

StrutStyle calmStrut(double fontSize, {double height = 1.2}) {
  return StrutStyle(
    fontSize: fontSize,
    height: height,
    leadingDistribution: TextLeadingDistribution.even,
    forceStrutHeight: true,
  );
}
