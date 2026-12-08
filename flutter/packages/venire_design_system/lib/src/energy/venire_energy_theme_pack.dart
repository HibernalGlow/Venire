import 'package:flutter/material.dart';
import 'package:m3e_collection/m3e_collection.dart';

import '../expressive_motion.dart';
import '../expressive_shapes.dart';
import '../theme_pack.dart';
import '../venire_theme.dart';
import 'venire_energy_theme.dart';

/// Venire EnergyUI 主题包：保留完整 Material 3 Expressive 组件与动效骨架，
/// 严格执行 Google Energy 设计语言的「极简纯中性灰度基底 + 高对比墨色常规控件」，
/// **不再接受动态取色或自定义种子色**，确保视觉协调与设计语言高度一致。
///
/// - 常规设置项、开关、勾选、滑块、列表高亮、按钮与分组标题采用克制的纯中性墨色与灰阶层次；
/// - 官方手选四色（蓝/红/黄/绿）+ 2 辅色与 Hue-Shifting 能量光效仅用于 AI 触点、
///   1+1=3 交叠图标、多色导航与语义反馈，让光效真正如真实光线般自然浮现。
final class EnergyThemePack implements VenireThemePack {
  const EnergyThemePack();

  static const String packId = 'venire_energy';

  @override
  String get id => packId;

  @override
  String get displayName => 'Venire EnergyUI';

  @override
  String get description =>
      'Canonical muted grayscale M3E chrome with neutral-ink controls and Energy optics';

  @override
  ThemeData buildTheme({
    required Brightness brightness,
    VenirePalettePreset preset = VenirePalettePreset.energy,
    Color? customSeedColor,
    bool amoledBlack = false,
    ColorScheme? systemScheme,
  }) {
    final isDark = brightness == Brightness.dark;
    // EnergyUI enforces its canonical hand-picked palette and intentionally
    // ignores dynamic/custom seed colors to preserve visual harmony.
    final energy = isDark ? VenireEnergyTheme.dark : VenireEnergyTheme.light;

    final base = const ExpressiveThemePack().buildTheme(
      brightness: brightness,
      preset: VenirePalettePreset.energy,
      amoledBlack: amoledBlack,
    );

    // Radical Muted Grayscale + High-Contrast Neutral Ink for resting chrome
    // (settings rows, switches, checkboxes, sliders, chips, section headers).
    final primaryInk = isDark
        ? const Color(0xFFF2F3F5)
        : const Color(0xFF181A1F);
    final onPrimaryInk = isDark
        ? const Color(0xFF0D0E10)
        : const Color(0xFFFFFFFF);
    final primaryContainer = isDark
        ? const Color(0xFF23262C)
        : const Color(0xFFE7E9EF);
    final onPrimaryContainer = isDark
        ? const Color(0xFFF5F6F8)
        : const Color(0xFF131518);

    final secondaryContainer = isDark
        ? const Color(0xFF1D1F24)
        : const Color(0xFFECEEF3);

    // Refined Hue-Shifted Periwinkle/Cobalt optical focus accent (never raw neon wash).
    final opticalFocusAccent = isDark
        ? const Color(0xFF8AAEFF)
        : const Color(0xFF2B6BE6);
    final tertiaryContainer = isDark
        ? const Color(0xFF202430)
        : const Color(0xFFEAEFF9);
    final onTertiaryContainer = isDark
        ? const Color(0xFFD7E2FF)
        : const Color(0xFF1D3566);

    final calibratedScheme = base.colorScheme.copyWith(
      primary: primaryInk,
      onPrimary: onPrimaryInk,
      primaryContainer: primaryContainer,
      onPrimaryContainer: onPrimaryContainer,
      secondary: isDark ? const Color(0xFFB5BAC4) : const Color(0xFF4D525D),
      onSecondary: isDark ? const Color(0xFF131518) : Colors.white,
      secondaryContainer: secondaryContainer,
      onSecondaryContainer: energy.onSurface,
      tertiary: opticalFocusAccent,
      onTertiary: isDark ? const Color(0xFF0E1526) : Colors.white,
      tertiaryContainer: tertiaryContainer,
      onTertiaryContainer: onTertiaryContainer,
      surface: amoledBlack && isDark ? Colors.black : energy.surface,
      surfaceDim: isDark ? const Color(0xFF000000) : const Color(0xFFE7E9EE),
      surfaceBright: isDark ? const Color(0xFF282B30) : const Color(0xFFFFFFFF),
      surfaceContainerLowest: energy.surface,
      surfaceContainerLow: energy.surfaceLow,
      surfaceContainer: energy.surfaceContainer,
      surfaceContainerHigh: energy.surfaceContainerHigh,
      surfaceContainerHighest: energy.surfaceContainerHighest,
      surfaceTint: Colors.transparent,
      onSurface: energy.onSurface,
      onSurfaceVariant: energy.onSurfaceVariant,
      outline: energy.outline,
      outlineVariant: energy.outlineVariant,
      inverseSurface: isDark
          ? const Color(0xFFF2F3F5)
          : const Color(0xFF151619),
      onInverseSurface: isDark
          ? const Color(0xFF131518)
          : const Color(0xFFF2F3F5),
    );

    final nextExtensions = Map<Object, ThemeExtension<dynamic>>.of(
      base.extensions,
    )
      ..[VenireEnergyTheme] = energy
      ..[VenireDesignTokens] = VenireDesignTokens.energy
      ..[M3ETheme] = M3ETheme.defaults(calibratedScheme);

    final hairlineBorder = BorderSide(color: calibratedScheme.outlineVariant);
    final activeNeutralBorder = BorderSide(
      color: isDark ? const Color(0xFF454954) : const Color(0xFFB8BECB),
    );
    final focusedBorder = BorderSide(color: opticalFocusAccent, width: 1.5);
    final pillFieldColor = isDark ? const Color(0xFF121419) : Colors.white;

    return base.copyWith(
      scaffoldBackgroundColor: calibratedScheme.surface,
      canvasColor: calibratedScheme.surface,
      colorScheme: calibratedScheme,
      dividerTheme: DividerThemeData(
        color: calibratedScheme.outlineVariant,
        thickness: 1,
        space: 1,
      ),
      appBarTheme: AppBarTheme(
        backgroundColor: calibratedScheme.surface,
        foregroundColor: calibratedScheme.onSurface,
        surfaceTintColor: Colors.transparent,
        elevation: 0,
        scrolledUnderElevation: 0,
        iconTheme: IconThemeData(color: calibratedScheme.onSurface),
        actionsIconTheme: IconThemeData(
          color: calibratedScheme.onSurfaceVariant,
        ),
      ),
      bottomAppBarTheme: BottomAppBarThemeData(
        color: calibratedScheme.surfaceContainerLow,
        surfaceTintColor: Colors.transparent,
        elevation: 0,
      ),
      cardTheme: base.cardTheme.copyWith(
        color: calibratedScheme.surfaceContainerLow,
        surfaceTintColor: Colors.transparent,
        elevation: 0,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(24),
          side: hairlineBorder,
        ),
      ),
      dialogTheme: base.dialogTheme.copyWith(
        backgroundColor: calibratedScheme.surfaceContainer,
        surfaceTintColor: Colors.transparent,
        elevation: 0,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(28),
          side: hairlineBorder,
        ),
      ),
      bottomSheetTheme: base.bottomSheetTheme.copyWith(
        backgroundColor: calibratedScheme.surfaceContainerLow,
        surfaceTintColor: Colors.transparent,
        elevation: 0,
        shape: RoundedRectangleBorder(
          borderRadius: const BorderRadius.vertical(
            top: Radius.circular(VenireShapes.extraLargeIncreased),
          ),
          side: hairlineBorder,
        ),
      ),
      drawerTheme: DrawerThemeData(
        backgroundColor: calibratedScheme.surfaceContainerLow,
        surfaceTintColor: Colors.transparent,
        elevation: 0,
      ),
      navigationDrawerTheme: NavigationDrawerThemeData(
        backgroundColor: calibratedScheme.surfaceContainerLow,
        surfaceTintColor: Colors.transparent,
        elevation: 0,
        indicatorColor: calibratedScheme.primaryContainer,
        indicatorShape: const StadiumBorder(),
      ),
      popupMenuTheme: base.popupMenuTheme.copyWith(
        color: calibratedScheme.surfaceContainer,
        surfaceTintColor: Colors.transparent,
        elevation: 2,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(18),
          side: hairlineBorder,
        ),
      ),
      menuTheme: MenuThemeData(
        style: MenuStyle(
          backgroundColor: WidgetStatePropertyAll(
            calibratedScheme.surfaceContainer,
          ),
          surfaceTintColor: const WidgetStatePropertyAll(Colors.transparent),
          elevation: const WidgetStatePropertyAll(2),
          shape: WidgetStatePropertyAll(
            RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(18),
              side: hairlineBorder,
            ),
          ),
        ),
      ),
      dropdownMenuTheme: DropdownMenuThemeData(
        inputDecorationTheme: InputDecorationTheme(
          filled: true,
          fillColor: pillFieldColor,
          border: OutlineInputBorder(
            borderRadius: BorderRadius.circular(16),
            borderSide: hairlineBorder,
          ),
          enabledBorder: OutlineInputBorder(
            borderRadius: BorderRadius.circular(16),
            borderSide: hairlineBorder,
          ),
          focusedBorder: OutlineInputBorder(
            borderRadius: BorderRadius.circular(16),
            borderSide: focusedBorder,
          ),
        ),
        menuStyle: MenuStyle(
          backgroundColor: WidgetStatePropertyAll(
            calibratedScheme.surfaceContainer,
          ),
          surfaceTintColor: const WidgetStatePropertyAll(Colors.transparent),
          shape: WidgetStatePropertyAll(
            RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(18),
              side: hairlineBorder,
            ),
          ),
        ),
      ),
      snackBarTheme: base.snackBarTheme.copyWith(
        backgroundColor: calibratedScheme.surfaceContainerHigh,
        contentTextStyle: TextStyle(color: calibratedScheme.onSurface),
        actionTextColor: primaryInk,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(16),
          side: hairlineBorder,
        ),
      ),
      tooltipTheme: TooltipThemeData(
        waitDuration: const Duration(milliseconds: 350),
        showDuration: const Duration(seconds: 2),
        decoration: BoxDecoration(
          color: calibratedScheme.surfaceContainerHighest,
          borderRadius: BorderRadius.circular(10),
          border: Border.all(color: calibratedScheme.outlineVariant),
        ),
        textStyle: TextStyle(
          color: calibratedScheme.onSurface,
          fontSize: 12,
          fontWeight: FontWeight.w500,
        ),
      ),
      badgeTheme: BadgeThemeData(
        backgroundColor: primaryInk,
        textColor: onPrimaryInk,
      ),
      navigationRailTheme: base.navigationRailTheme.copyWith(
        backgroundColor: calibratedScheme.surfaceContainerLow,
        indicatorColor: calibratedScheme.primaryContainer,
        selectedIconTheme: IconThemeData(
          color: calibratedScheme.onPrimaryContainer,
        ),
        unselectedIconTheme: IconThemeData(
          color: calibratedScheme.onSurfaceVariant,
        ),
      ),
      navigationBarTheme: base.navigationBarTheme.copyWith(
        backgroundColor: calibratedScheme.surfaceContainerLow,
        surfaceTintColor: Colors.transparent,
        elevation: 0,
        indicatorColor: calibratedScheme.primaryContainer,
      ),
      tabBarTheme: TabBarThemeData(
        dividerColor: calibratedScheme.outlineVariant,
        indicatorColor: primaryInk,
        labelColor: calibratedScheme.onSurface,
        unselectedLabelColor: calibratedScheme.onSurfaceVariant,
      ),
      filledButtonTheme: FilledButtonThemeData(
        style: ButtonStyle(
          animationDuration: VenireMotion.fastEffects,
          shape: WidgetStatePropertyAll(VenireShapes.pillShape),
          elevation: const WidgetStatePropertyAll(0),
        ),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: ButtonStyle(
          animationDuration: VenireMotion.fastEffects,
          shape: WidgetStatePropertyAll(VenireShapes.pillShape),
          foregroundColor: WidgetStatePropertyAll(calibratedScheme.onSurface),
          side: WidgetStateProperty.resolveWith((states) {
            if (states.contains(WidgetState.focused)) return focusedBorder;
            return hairlineBorder;
          }),
        ),
      ),
      textButtonTheme: TextButtonThemeData(
        style: ButtonStyle(
          animationDuration: VenireMotion.fastEffects,
          shape: WidgetStatePropertyAll(VenireShapes.pillShape),
          foregroundColor: WidgetStatePropertyAll(calibratedScheme.onSurface),
        ),
      ),
      elevatedButtonTheme: ElevatedButtonThemeData(
        style: ButtonStyle(
          animationDuration: VenireMotion.fastEffects,
          shape: WidgetStatePropertyAll(VenireShapes.pillShape),
          elevation: const WidgetStatePropertyAll(0),
          backgroundColor: WidgetStatePropertyAll(
            calibratedScheme.surfaceContainer,
          ),
          foregroundColor: WidgetStatePropertyAll(calibratedScheme.onSurface),
          side: WidgetStatePropertyAll(hairlineBorder),
        ),
      ),
      iconButtonTheme: IconButtonThemeData(
        style: ButtonStyle(
          animationDuration: VenireMotion.fastEffects,
          foregroundColor: WidgetStateProperty.resolveWith((states) {
            if (states.contains(WidgetState.selected)) {
              return calibratedScheme.onSurface;
            }
            return calibratedScheme.onSurfaceVariant;
          }),
        ),
      ),
      floatingActionButtonTheme: FloatingActionButtonThemeData(
        backgroundColor: primaryInk,
        foregroundColor: onPrimaryInk,
        elevation: 0,
        highlightElevation: 0,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18)),
      ),
      segmentedButtonTheme: SegmentedButtonThemeData(
        style: ButtonStyle(
          animationDuration: VenireMotion.fastEffects,
          backgroundColor: WidgetStateProperty.resolveWith((states) {
            if (states.contains(WidgetState.selected)) {
              return calibratedScheme.primaryContainer;
            }
            return calibratedScheme.surfaceContainer;
          }),
          foregroundColor: WidgetStateProperty.resolveWith((states) {
            if (states.contains(WidgetState.selected)) {
              return calibratedScheme.onPrimaryContainer;
            }
            return calibratedScheme.onSurfaceVariant;
          }),
          side: WidgetStatePropertyAll(hairlineBorder),
        ),
      ),
      chipTheme: base.chipTheme.copyWith(
        backgroundColor: calibratedScheme.surfaceContainer,
        selectedColor: calibratedScheme.primaryContainer,
        checkmarkColor: calibratedScheme.onPrimaryContainer,
        side: WidgetStateBorderSide.resolveWith((states) {
          if (states.contains(WidgetState.selected)) {
            return activeNeutralBorder;
          }
          return hairlineBorder;
        }),
        shape: const StadiumBorder(),
      ),
      searchBarTheme: SearchBarThemeData(
        backgroundColor: WidgetStatePropertyAll(pillFieldColor),
        surfaceTintColor: const WidgetStatePropertyAll(Colors.transparent),
        elevation: const WidgetStatePropertyAll(0),
        side: WidgetStatePropertyAll(hairlineBorder),
        shape: const WidgetStatePropertyAll(StadiumBorder()),
        hintStyle: WidgetStatePropertyAll(
          TextStyle(color: calibratedScheme.onSurfaceVariant),
        ),
        textStyle: WidgetStatePropertyAll(
          TextStyle(color: calibratedScheme.onSurface),
        ),
      ),
      searchViewTheme: SearchViewThemeData(
        backgroundColor: calibratedScheme.surfaceContainerLow,
        surfaceTintColor: Colors.transparent,
        elevation: 0,
        dividerColor: calibratedScheme.outlineVariant,
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: pillFieldColor,
        hintStyle: TextStyle(color: calibratedScheme.onSurfaceVariant),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(16),
          borderSide: hairlineBorder,
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(16),
          borderSide: hairlineBorder,
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(16),
          borderSide: focusedBorder,
        ),
      ),
      textSelectionTheme: TextSelectionThemeData(
        cursorColor: opticalFocusAccent,
        selectionColor: opticalFocusAccent.withValues(alpha: 0.22),
        selectionHandleColor: opticalFocusAccent,
      ),
      switchTheme: SwitchThemeData(
        thumbColor: WidgetStateProperty.resolveWith((states) {
          if (states.contains(WidgetState.selected)) return onPrimaryInk;
          return calibratedScheme.onSurfaceVariant;
        }),
        trackColor: WidgetStateProperty.resolveWith((states) {
          if (states.contains(WidgetState.selected)) return primaryInk;
          return calibratedScheme.surfaceContainerHigh;
        }),
        trackOutlineColor: WidgetStateProperty.resolveWith((states) {
          if (states.contains(WidgetState.selected)) return Colors.transparent;
          return calibratedScheme.outlineVariant;
        }),
      ),
      sliderTheme: SliderThemeData(
        activeTrackColor: primaryInk,
        inactiveTrackColor: calibratedScheme.surfaceContainerHigh,
        thumbColor: primaryInk,
        overlayColor: primaryInk.withValues(alpha: 0.12),
        valueIndicatorColor: calibratedScheme.surfaceContainerHighest,
        valueIndicatorTextStyle: TextStyle(color: calibratedScheme.onSurface),
      ),
      checkboxTheme: CheckboxThemeData(
        fillColor: WidgetStateProperty.resolveWith((states) {
          if (states.contains(WidgetState.selected)) return primaryInk;
          return Colors.transparent;
        }),
        checkColor: WidgetStatePropertyAll(onPrimaryInk),
        side: BorderSide(color: calibratedScheme.outline, width: 1.5),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(4)),
      ),
      radioTheme: RadioThemeData(
        fillColor: WidgetStateProperty.resolveWith((states) {
          if (states.contains(WidgetState.selected)) return primaryInk;
          return calibratedScheme.onSurfaceVariant;
        }),
      ),
      progressIndicatorTheme: ProgressIndicatorThemeData(
        color: primaryInk,
        linearTrackColor: calibratedScheme.surfaceContainerHigh,
        circularTrackColor: calibratedScheme.surfaceContainerHigh,
      ),
      listTileTheme: ListTileThemeData(
        iconColor: calibratedScheme.onSurfaceVariant,
        textColor: calibratedScheme.onSurface,
        selectedColor: calibratedScheme.onSurface,
        selectedTileColor: calibratedScheme.surfaceContainerHigh,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
      ),
      expansionTileTheme: ExpansionTileThemeData(
        iconColor: calibratedScheme.onSurfaceVariant,
        collapsedIconColor: calibratedScheme.onSurfaceVariant,
        textColor: calibratedScheme.onSurface,
        collapsedTextColor: calibratedScheme.onSurface,
        shape: const Border(),
        collapsedShape: const Border(),
      ),
      scrollbarTheme: ScrollbarThemeData(
        thumbColor: WidgetStateProperty.resolveWith((states) {
          if (states.contains(WidgetState.hovered) ||
              states.contains(WidgetState.dragged)) {
            return calibratedScheme.outline.withValues(alpha: 0.72);
          }
          return calibratedScheme.outlineVariant.withValues(alpha: 0.65);
        }),
        radius: const Radius.circular(999),
        thickness: const WidgetStatePropertyAll(6),
      ),
      datePickerTheme: DatePickerThemeData(
        backgroundColor: calibratedScheme.surfaceContainer,
        surfaceTintColor: Colors.transparent,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(28),
          side: hairlineBorder,
        ),
      ),
      timePickerTheme: TimePickerThemeData(
        backgroundColor: calibratedScheme.surfaceContainer,
        dialBackgroundColor: calibratedScheme.surfaceContainerHigh,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(28),
          side: hairlineBorder,
        ),
      ),
      extensions: nextExtensions.values,
    );
  }
}
