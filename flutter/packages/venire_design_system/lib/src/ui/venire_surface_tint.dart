import 'dart:math' as math;

import 'package:flutter/material.dart';

/// 封面取色染色与暗色可读性护栏令牌（`tokens.surface_tint`）。
abstract final class VenireSurfaceTintTokens {
  /// 封面主色混合进卡片底板的默认比例（0.30）。
  static const double coverWashFraction = 0.30;

  /// 暗色模式下当 `tertiaryContainer` 亮度高于 T45 时的冷静容器目标亮度（T26）。
  static const double darkCalmContainerTriggerLightness = 0.45;
  static const double darkCalmContainerTargetLightness = 0.26;

  /// 色带标签与次级元数据的最低对比度护栏（3.0:1）。
  static const double bandLabelMinContrast = 3.0;

  /// 正文/标题的 WCAG AA 对比度护栏（4.5:1）。
  static const double textMinContrast = 4.5;

  /// 暗色模式搜索高亮器的目标亮度（T30）。
  static const double darkSearchHighlighterLightness = 0.30;
}

/// 由封面主色与当前 [ColorScheme] 派生出的安全 Bento 卡片染色色板。
@immutable
class VenireTintedSurfacePalette {
  const VenireTintedSurfacePalette({
    required this.surface,
    required this.onSurface,
    required this.onSurfaceVariant,
    required this.borderColor,
    required this.rankBadgeBackground,
    required this.rankBadgeForeground,
    required this.bandLabelColor,
  });

  final Color surface;
  final Color onSurface;
  final Color onSurfaceVariant;
  final Color borderColor;
  final Color rankBadgeBackground;
  final Color rankBadgeForeground;
  final Color bandLabelColor;
}

/// 封面取色染色与对比度护栏求解器（`tokens.surface_tint`）。
abstract final class VenireSurfaceTint {
  /// 计算两个颜色之间的 WCAG 2.1 相对亮度对比度（1.0 .. 21.0）。
  static double contrastRatio(Color a, Color b) {
    final l1 = a.computeLuminance();
    final l2 = b.computeLuminance();
    final lighter = math.max(l1, l2);
    final darker = math.min(l1, l2);
    return (lighter + 0.05) / (darker + 0.05);
  }

  /// 对暗色模式过亮容器执行冷静容器护栏：若亮度 > T45，压回 T26。
  static Color guardDarkCalmContainer(
    Color candidate, {
    required Brightness brightness,
  }) {
    if (brightness != Brightness.dark) return candidate;
    final hsl = HSLColor.fromColor(candidate);
    if (hsl.lightness <=
        VenireSurfaceTintTokens.darkCalmContainerTriggerLightness) {
      return candidate;
    }
    return hsl
        .withLightness(VenireSurfaceTintTokens.darkCalmContainerTargetLightness)
        .withSaturation((hsl.saturation * 0.72).clamp(0.0, 0.55))
        .toColor();
  }

  /// 暗色模式搜索关键词高亮色（T30 冷静高亮）。
  static Color darkSearchHighlighter(ColorScheme scheme) {
    final base = Color.lerp(scheme.surface, scheme.primary, 0.35)!;
    final hsl = HSLColor.fromColor(base);
    return hsl
        .withLightness(VenireSurfaceTintTokens.darkSearchHighlighterLightness)
        .toColor();
  }

  /// 确保前景 [foreground] 在 [background] 上至少满足 [minContrast]。
  static Color ensureMinContrast(
    Color foreground,
    Color background, {
    required double minContrast,
  }) {
    if (contrastRatio(foreground, background) >= minContrast) {
      return foreground;
    }
    final bgLum = background.computeLuminance();
    final target = bgLum > 0.45
        ? const Color(0xFF121417)
        : const Color(0xFFF6F8FA);
    for (var step = 1; step <= 12; step++) {
      final t = step / 12.0;
      final candidate = Color.lerp(foreground, target, t)!;
      if (contrastRatio(candidate, background) >= minContrast) {
        return candidate;
      }
    }
    return target;
  }

  /// 根据封面主色 [coverSeed] 派生符合 `tokens.surface_tint` 的 Bento 卡片色板。
  static VenireTintedSurfacePalette deriveCoverTintedSurface({
    required ColorScheme baseScheme,
    required Color coverSeed,
    double washFraction = VenireSurfaceTintTokens.coverWashFraction,
  }) {
    final brightness = baseScheme.brightness;
    final coverScheme = ColorScheme.fromSeed(
      seedColor: coverSeed,
      brightness: brightness,
    );

    final Color rawWashTarget = brightness == Brightness.dark
        ? guardDarkCalmContainer(
            coverScheme.primaryContainer,
            brightness: brightness,
          )
        : coverScheme.primaryContainer;

    final clampedFraction = washFraction.clamp(0.0, 1.0);
    Color surface = Color.lerp(
      baseScheme.surfaceContainerLow,
      rawWashTarget,
      clampedFraction,
    )!;

    // 暗色模式下再次校验冷静容器上限，防止封面高饱和底板刺眼。
    surface = guardDarkCalmContainer(surface, brightness: brightness);

    final onSurface = ensureMinContrast(
      coverScheme.onPrimaryContainer,
      surface,
      minContrast: VenireSurfaceTintTokens.textMinContrast,
    );

    final onSurfaceVariant = ensureMinContrast(
      Color.lerp(onSurface, surface, 0.25)!,
      surface,
      minContrast: VenireSurfaceTintTokens.bandLabelMinContrast,
    );

    final rankBadgeBg = brightness == Brightness.dark
        ? coverScheme.primary
        : coverScheme.primaryContainer;
    final rankBadgeFg = ensureMinContrast(
      brightness == Brightness.dark
          ? coverScheme.onPrimary
          : coverScheme.onPrimaryContainer,
      rankBadgeBg,
      minContrast: VenireSurfaceTintTokens.textMinContrast,
    );

    final bandLabelColor = ensureMinContrast(
      coverScheme.primary,
      surface,
      minContrast: VenireSurfaceTintTokens.bandLabelMinContrast,
    );

    final borderColor = coverScheme.outlineVariant.withValues(
      alpha: brightness == Brightness.dark ? 0.42 : 0.55,
    );

    return VenireTintedSurfacePalette(
      surface: surface,
      onSurface: onSurface,
      onSurfaceVariant: onSurfaceVariant,
      borderColor: borderColor,
      rankBadgeBackground: rankBadgeBg,
      rankBadgeForeground: rankBadgeFg,
      bandLabelColor: bandLabelColor,
    );
  }
}
