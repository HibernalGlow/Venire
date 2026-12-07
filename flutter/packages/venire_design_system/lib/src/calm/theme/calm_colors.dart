import 'package:flutter/material.dart';

import '../../venire_ui_strings.dart';
import 'calm_metrics.dart';

/// 活泼、轻盈、低攻击性的 6 套 Seed 主题色。
enum CalmSeed {
  sky(Color(0xFF2B8CEE)),
  mint(Color(0xFF18A883)),
  coral(Color(0xFFE86655)),
  tangerine(Color(0xFFE5811C)),
  iris(Color(0xFF675FEA)),
  sakura(Color(0xFFDC5788));

  const CalmSeed(this.swatch);

  final Color swatch;

  /// 本地化标签：公共包不内置中文，宿主通过 [VenireUiStringsScope] 注入。
  String label(VenireUiStrings s) => switch (this) {
    CalmSeed.sky => s.calmSeedSky,
    CalmSeed.mint => s.calmSeedMint,
    CalmSeed.coral => s.calmSeedCoral,
    CalmSeed.tangerine => s.calmSeedTangerine,
    CalmSeed.iris => s.calmSeedIris,
    CalmSeed.sakura => s.calmSeedSakura,
  };
}

/// 信息密度档位。
enum CalmDensity {
  compact,
  comfortable;

  /// 本地化标签：公共包不内置中文，宿主通过 [VenireUiStringsScope] 注入。
  String label(VenireUiStrings s) => switch (this) {
    CalmDensity.compact => s.calmDensityCompact,
    CalmDensity.comfortable => s.calmDensityComfortable,
  };
}

/// 语义与表面色令牌，挂在 ThemeData.extensions 中供全量基础组件直接读取。
@immutable
class CalmColors extends ThemeExtension<CalmColors> {
  const CalmColors({
    required this.bg,
    required this.surface,
    required this.surface2,
    required this.surfaceHover,
    required this.border,
    required this.borderStrong,
    required this.text,
    required this.text2,
    required this.text3,
    required this.accent,
    required this.accentFg,
    required this.accentSoft,
    required this.accentBorder,
    required this.success,
    required this.successSoft,
    required this.warning,
    required this.warningSoft,
    required this.danger,
    required this.dangerSoft,
    required this.shadowColor,
    required this.density,
    this.layoutModeOverride,
  });

  final Color bg;
  final Color surface;
  final Color surface2;
  final Color surfaceHover;
  final Color border;
  final Color borderStrong;
  final Color text;
  final Color text2;
  final Color text3;
  final Color accent;
  final Color accentFg;
  final Color accentSoft;
  final Color accentBorder;
  final Color success;
  final Color successSoft;
  final Color warning;
  final Color warningSoft;
  final Color danger;
  final Color dangerSoft;
  final Color shadowColor;
  final CalmDensity density;
  final CalmLayoutMode? layoutModeOverride;

  bool get isCompact => density == CalmDensity.compact;

  double get rowVPadding => isCompact ? 8 : 11;

  List<BoxShadow> get shadowSm => [
    BoxShadow(
      color: shadowColor.withValues(alpha: 0.045),
      blurRadius: 10,
      offset: const Offset(0, 2),
    ),
    BoxShadow(
      color: shadowColor.withValues(alpha: 0.03),
      blurRadius: 3,
      offset: const Offset(0, 1),
    ),
  ];

  List<BoxShadow> get shadowMd => [
    BoxShadow(
      color: shadowColor.withValues(alpha: 0.11),
      blurRadius: 28,
      offset: const Offset(0, 10),
    ),
    BoxShadow(
      color: shadowColor.withValues(alpha: 0.05),
      blurRadius: 8,
      offset: const Offset(0, 2),
    ),
  ];

  static CalmColors resolve({
    required Brightness brightness,
    CalmSeed seed = CalmSeed.sky,
    Color? seedColor,
    bool isAmoled = false,
    CalmDensity density = CalmDensity.compact,
    CalmLayoutMode? layoutModeOverride,
  }) {
    final isDark = brightness == Brightness.dark;
    final palette = _resolvePalette(
      seed: seed,
      seedColor: seedColor,
      isDark: isDark,
    );
    // AMOLED 纯黑仅在深色下生效：底色压到 #000，浮层仍保留一档极夜蓝灰，
    // 避免卡片与画布糊成一片。
    final amoled = isDark && isAmoled;
    final bg = amoled ? Colors.black : palette.bg;
    final surface = amoled
        ? const Color(0xFF10131A)
        : isDark
        ? const Color(0xFF1B202E)
        : Colors.white;
    final surface2 = amoled ? const Color(0xFF191E2A) : palette.surface2;

    if (isDark) {
      return CalmColors(
        bg: bg,
        surface: surface,
        surface2: surface2,
        surfaceHover: Color.alphaBlend(
          Colors.white.withValues(alpha: 0.06),
          surface2,
        ),
        border: Colors.white.withValues(alpha: 0.07),
        borderStrong: Colors.white.withValues(alpha: 0.14),
        text: const Color(0xFFF1F5F9),
        text2: const Color(0xFFA5B4CB),
        text3: const Color(0xFF6E7F99),
        accent: palette.accent,
        accentFg: palette.accentFg,
        accentSoft: palette.accent.withValues(alpha: 0.16),
        accentBorder: palette.accent.withValues(alpha: 0.30),
        success: const Color(0xFF4ADE80),
        successSoft: const Color(0xFF4ADE80).withValues(alpha: 0.15),
        warning: const Color(0xFFFBBF24),
        warningSoft: const Color(0xFFFBBF24).withValues(alpha: 0.16),
        danger: const Color(0xFFFB7185),
        dangerSoft: const Color(0xFFFB7185).withValues(alpha: 0.16),
        shadowColor: Colors.black,
        density: density,
        layoutModeOverride: layoutModeOverride,
      );
    }

    return CalmColors(
      bg: bg,
      surface: surface,
      surface2: surface2,
      surfaceHover: Color.alphaBlend(
        const Color(0xFF0F172A).withValues(alpha: 0.045),
        surface2,
      ),
      border: const Color(0xFF0F172A).withValues(alpha: 0.06),
      borderStrong: const Color(0xFF0F172A).withValues(alpha: 0.12),
      text: const Color(0xFF1E293B),
      text2: const Color(0xFF52627A),
      text3: const Color(0xFF8C9BB0),
      accent: palette.accent,
      accentFg: palette.accentFg,
      accentSoft: palette.accent.withValues(alpha: 0.11),
      accentBorder: palette.accent.withValues(alpha: 0.24),
      success: const Color(0xFF10B981),
      successSoft: const Color(0xFF10B981).withValues(alpha: 0.12),
      warning: const Color(0xFFD97706),
      warningSoft: const Color(0xFFF59E0B).withValues(alpha: 0.15),
      danger: const Color(0xFFE11D48),
      dangerSoft: const Color(0xFFF43F5E).withValues(alpha: 0.12),
      shadowColor: const Color(0xFF0F172A),
      density: density,
      layoutModeOverride: layoutModeOverride,
    );
  }

  /// 选择调色板：优先精调预设，其次按任意主色派生同一套通透视感。
  static _SeedToken _resolvePalette({
    required CalmSeed seed,
    required bool isDark,
    Color? seedColor,
  }) {
    if (seedColor == null) return _seedTokens(seed, isDark);
    // 动态取色常常正好落在某套内置 Seed 上，此时直接用人工调过的预设。
    for (final candidate in CalmSeed.values) {
      if (candidate.swatch.toARGB32() == seedColor.toARGB32()) {
        return _seedTokens(candidate, isDark);
      }
    }
    return _deriveTokens(seedColor, isDark);
  }

  /// 任意主色派生：保留色相，只钳制饱和度与亮度，保证轻盈通透且不刺眼。
  ///
  /// 只做「上限压制」而不拉高饱和度：用户选的低饱和/近灰色主色不会被
  /// 凭空造出鲜艳色相（灰主色保持中性），高饱和主色则收敛到柔和一档。
  static _SeedToken _deriveTokens(Color seedColor, bool isDark) {
    final hsl = HSLColor.fromColor(seedColor);
    if (isDark) {
      final accent = hsl
          .withSaturation(hsl.saturation.clamp(0.0, 0.62).toDouble())
          .withLightness(hsl.lightness.clamp(0.66, 0.74).toDouble())
          .toColor();
      final accentFg = HSLColor.fromColor(accent)
          .withSaturation((hsl.saturation * 0.7).clamp(0.0, 0.55).toDouble())
          .withLightness(0.12)
          .toColor();
      return _SeedToken(
        bg: Color.alphaBlend(
          accent.withValues(alpha: 0.06),
          const Color(0xFF131720),
        ),
        surface2: Color.alphaBlend(
          accent.withValues(alpha: 0.09),
          const Color(0xFF212736),
        ),
        accent: accent,
        accentFg: accentFg,
      );
    }

    final accent = hsl
        .withSaturation(hsl.saturation.clamp(0.0, 0.72).toDouble())
        .withLightness(hsl.lightness.clamp(0.42, 0.50).toDouble())
        .toColor();
    // 浅色主按钮默认配纯白字（与 6 套精调 CalmSeed 预设保持一致，避免蓝/绿/橙色
    // 因纯数学对比度偏向深墨字而显得发暗发脏）；仅极亮黄/浅柠等高亮度色才切深墨字。
    final useDarkFg = accent.computeLuminance() >= 0.52;
    return _SeedToken(
      bg: Color.alphaBlend(accent.withValues(alpha: 0.04), Colors.white),
      surface2: Color.alphaBlend(accent.withValues(alpha: 0.09), Colors.white),
      accent: accent,
      accentFg: useDarkFg ? const Color(0xFF0B1929) : Colors.white,
    );
  }

  static _SeedToken _seedTokens(CalmSeed seed, bool isDark) {
    switch (seed) {
      case CalmSeed.sky:
        return isDark
            ? const _SeedToken(
                bg: Color(0xFF131823),
                surface2: Color(0xFF232B3E),
                accent: Color(0xFF68B5FF),
                accentFg: Color(0xFF0B1929),
              )
            : const _SeedToken(
                bg: Color(0xFFF6F9FD),
                surface2: Color(0xFFEDF3FA),
                accent: Color(0xFF2B8CEE),
                accentFg: Colors.white,
              );
      case CalmSeed.mint:
        return isDark
            ? const _SeedToken(
                bg: Color(0xFF121B1A),
                surface2: Color(0xFF20302E),
                accent: Color(0xFF4FD8B2),
                accentFg: Color(0xFF0A1F19),
              )
            : const _SeedToken(
                bg: Color(0xFFF5FBF9),
                surface2: Color(0xFFEAF5F1),
                accent: Color(0xFF18A883),
                accentFg: Colors.white,
              );
      case CalmSeed.coral:
        return isDark
            ? const _SeedToken(
                bg: Color(0xFF1D1517),
                surface2: Color(0xFF312327),
                accent: Color(0xFFFF9688),
                accentFg: Color(0xFF29100D),
              )
            : const _SeedToken(
                bg: Color(0xFFFDF8F7),
                surface2: Color(0xFFF9EFEA),
                accent: Color(0xFFE86655),
                accentFg: Colors.white,
              );
      case CalmSeed.tangerine:
        return isDark
            ? const _SeedToken(
                bg: Color(0xFF1C1712),
                surface2: Color(0xFF30271E),
                accent: Color(0xFFFFB562),
                accentFg: Color(0xFF261706),
              )
            : const _SeedToken(
                bg: Color(0xFFFDF9F4),
                surface2: Color(0xFFF8F1E7),
                accent: Color(0xFFE5811C),
                accentFg: Colors.white,
              );
      case CalmSeed.iris:
        return isDark
            ? const _SeedToken(
                bg: Color(0xFF151624),
                surface2: Color(0xFF25273D),
                accent: Color(0xFFA19BFF),
                accentFg: Color(0xFF13112B),
              )
            : const _SeedToken(
                bg: Color(0xFFF7F7FE),
                surface2: Color(0xFFEFEFFA),
                accent: Color(0xFF675FEA),
                accentFg: Colors.white,
              );
      case CalmSeed.sakura:
        return isDark
            ? const _SeedToken(
                bg: Color(0xFF1D141A),
                surface2: Color(0xFF31212B),
                accent: Color(0xFFFF92B9),
                accentFg: Color(0xFF290D18),
              )
            : const _SeedToken(
                bg: Color(0xFFFDF7FA),
                surface2: Color(0xFFF9EEF3),
                accent: Color(0xFFDC5788),
                accentFg: Colors.white,
              );
    }
  }

  @override
  CalmColors copyWith({
    Color? bg,
    Color? surface,
    Color? surface2,
    Color? surfaceHover,
    Color? border,
    Color? borderStrong,
    Color? text,
    Color? text2,
    Color? text3,
    Color? accent,
    Color? accentFg,
    Color? accentSoft,
    Color? accentBorder,
    Color? success,
    Color? successSoft,
    Color? warning,
    Color? warningSoft,
    Color? danger,
    Color? dangerSoft,
    Color? shadowColor,
    CalmDensity? density,
    CalmLayoutMode? layoutModeOverride,
  }) {
    return CalmColors(
      bg: bg ?? this.bg,
      surface: surface ?? this.surface,
      surface2: surface2 ?? this.surface2,
      surfaceHover: surfaceHover ?? this.surfaceHover,
      border: border ?? this.border,
      borderStrong: borderStrong ?? this.borderStrong,
      text: text ?? this.text,
      text2: text2 ?? this.text2,
      text3: text3 ?? this.text3,
      accent: accent ?? this.accent,
      accentFg: accentFg ?? this.accentFg,
      accentSoft: accentSoft ?? this.accentSoft,
      accentBorder: accentBorder ?? this.accentBorder,
      success: success ?? this.success,
      successSoft: successSoft ?? this.successSoft,
      warning: warning ?? this.warning,
      warningSoft: warningSoft ?? this.warningSoft,
      danger: danger ?? this.danger,
      dangerSoft: dangerSoft ?? this.dangerSoft,
      shadowColor: shadowColor ?? this.shadowColor,
      density: density ?? this.density,
      layoutModeOverride: layoutModeOverride ?? this.layoutModeOverride,
    );
  }

  @override
  CalmColors lerp(ThemeExtension<CalmColors>? other, double t) {
    if (other is! CalmColors) return this;
    return CalmColors(
      bg: Color.lerp(bg, other.bg, t)!,
      surface: Color.lerp(surface, other.surface, t)!,
      surface2: Color.lerp(surface2, other.surface2, t)!,
      surfaceHover: Color.lerp(surfaceHover, other.surfaceHover, t)!,
      border: Color.lerp(border, other.border, t)!,
      borderStrong: Color.lerp(borderStrong, other.borderStrong, t)!,
      text: Color.lerp(text, other.text, t)!,
      text2: Color.lerp(text2, other.text2, t)!,
      text3: Color.lerp(text3, other.text3, t)!,
      accent: Color.lerp(accent, other.accent, t)!,
      accentFg: Color.lerp(accentFg, other.accentFg, t)!,
      accentSoft: Color.lerp(accentSoft, other.accentSoft, t)!,
      accentBorder: Color.lerp(accentBorder, other.accentBorder, t)!,
      success: Color.lerp(success, other.success, t)!,
      successSoft: Color.lerp(successSoft, other.successSoft, t)!,
      warning: Color.lerp(warning, other.warning, t)!,
      warningSoft: Color.lerp(warningSoft, other.warningSoft, t)!,
      danger: Color.lerp(danger, other.danger, t)!,
      dangerSoft: Color.lerp(dangerSoft, other.dangerSoft, t)!,
      shadowColor: Color.lerp(shadowColor, other.shadowColor, t)!,
      density: t < 0.5 ? density : other.density,
      layoutModeOverride: t < 0.5
          ? layoutModeOverride
          : other.layoutModeOverride,
    );
  }
}

class _SeedToken {
  const _SeedToken({
    required this.bg,
    required this.surface2,
    required this.accent,
    required this.accentFg,
  });

  final Color bg;
  final Color surface2;
  final Color accent;
  final Color accentFg;
}
