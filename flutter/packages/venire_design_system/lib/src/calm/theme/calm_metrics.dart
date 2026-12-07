import 'dart:ui' show FlutterView;

import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';

import 'calm_colors.dart';

/// 跨端排版与控件尺度档位。
///
/// 按**系统物理显示器逻辑尺寸**（`FlutterView.display.size / devicePixelRatio`）
/// 与平台判断，而不是当前应用窗口大小，因此桌面端任意拖拽缩放窗口都不会
/// 误跳成手机大字号，平板分屏/小窗也不会误切：
/// - [desktop]：桌面平台且所在显示器逻辑短边 `>= 600`；
/// - [tablet]：移动平台（Android / iOS / HarmonyOS）且显示器逻辑短边 `>= 600`；
/// - [phone]：显示器逻辑短边 `< 600`（如手机竖/横屏、折叠屏外屏、极小屏掌机）。
enum CalmLayoutMode { desktop, tablet, phone }

/// 响应式字阶与基础控件尺寸令牌。
///
/// 所有档位均为编译期常量单例，组件通过 `context.calmMetrics` 按需读取，
/// 按系统显示器尺寸解析，不随桌面窗口拉伸跳变。
@immutable
class CalmMetrics {
  const CalmMetrics({
    required this.mode,
    required this.titleLarge,
    required this.appBarTitle,
    required this.titleMedium,
    required this.sectionTitle,
    required this.titleSmall,
    required this.bodyLarge,
    required this.body,
    required this.bodyCompact,
    required this.label,
    required this.listSubtitle,
    required this.caption,
    required this.tooltip,
    required this.micro,
    required this.badge,
    required this.navLabel,
    required this.navBadge,
    required this.pinDigit,
    required this.buttonXsFont,
    required this.buttonXsHeight,
    required this.buttonXsHPad,
    required this.buttonXsIcon,
    required this.buttonSmHeight,
    required this.buttonSmHPad,
    required this.buttonSmIcon,
    required this.buttonMdFont,
    required this.buttonMdHeight,
    required this.buttonMdHPad,
    required this.buttonMdIcon,
    required this.iconButtonSize,
    required this.iconButtonIconSize,
    required this.badgeHeight,
    required this.chipHeight,
    required this.pillTabHeight,
    required this.inputHeight,
    required this.menuRowHeight,
    required this.appBarHeight,
    required this.compactRowVPadding,
    required this.comfortableRowVPadding,
    required this.controlTileVPadding,
    required this.switchWidth,
    required this.switchHeight,
    required this.switchThumbSize,
    required this.checkboxSize,
    required this.stepperHeight,
    required this.stepperBtnSize,
    required this.pinBoxWidth,
    required this.pinBoxHeight,
  });

  final CalmLayoutMode mode;

  // 字阶（桌面保持紧致，移动端直接对照 Material 3：22 / 20 / 16 / 14 / 12 / 11）
  final double titleLarge;
  final double appBarTitle;
  final double titleMedium;
  final double sectionTitle;
  final double titleSmall;
  final double bodyLarge;
  final double body;
  final double bodyCompact;
  final double label;
  final double listSubtitle;
  final double caption;
  final double tooltip;
  final double micro;
  final double badge;
  final double navLabel;
  final double navBadge;
  final double pinDigit;

  // 控件尺度
  final double buttonXsFont;
  final double buttonXsHeight;
  final double buttonXsHPad;
  final double buttonXsIcon;
  final double buttonSmHeight;
  final double buttonSmHPad;
  final double buttonSmIcon;
  final double buttonMdFont;
  final double buttonMdHeight;
  final double buttonMdHPad;
  final double buttonMdIcon;
  final double iconButtonSize;
  final double iconButtonIconSize;
  final double badgeHeight;
  final double chipHeight;
  final double pillTabHeight;
  final double inputHeight;
  final double menuRowHeight;
  final double appBarHeight;
  final double compactRowVPadding;
  final double comfortableRowVPadding;
  final double controlTileVPadding;
  final double switchWidth;
  final double switchHeight;
  final double switchThumbSize;
  final double checkboxSize;
  final double stepperHeight;
  final double stepperBtnSize;
  final double pinBoxWidth;
  final double pinBoxHeight;

  bool get isPhone => mode == CalmLayoutMode.phone;

  bool get isMobile => mode != CalmLayoutMode.desktop;

  double rowVPadding(CalmColors c) =>
      c.isCompact ? compactRowVPadding : comfortableRowVPadding;

  /// 桌面端紧致字阶（保持原有高信息密度观感）。
  static const CalmMetrics desktop = CalmMetrics(
    mode: CalmLayoutMode.desktop,
    titleLarge: 17,
    appBarTitle: 14.5,
    titleMedium: 14.5,
    sectionTitle: 13.5,
    titleSmall: 13,
    bodyLarge: 12.5,
    body: 12.5,
    bodyCompact: 12,
    label: 11.5,
    listSubtitle: 11,
    caption: 11,
    tooltip: 11.5,
    micro: 10.5,
    badge: 10.5,
    navLabel: 10,
    navBadge: 9,
    pinDigit: 16,
    buttonXsFont: 11,
    buttonXsHeight: 26,
    buttonXsHPad: 10,
    buttonXsIcon: 13,
    buttonSmHeight: 30,
    buttonSmHPad: 13,
    buttonSmIcon: 14.5,
    buttonMdFont: 12.5,
    buttonMdHeight: 35,
    buttonMdHPad: 16,
    buttonMdIcon: 15.5,
    iconButtonSize: 32,
    iconButtonIconSize: 16,
    badgeHeight: 20,
    chipHeight: 28,
    pillTabHeight: 30,
    inputHeight: 36,
    menuRowHeight: 34,
    appBarHeight: 52,
    compactRowVPadding: 8,
    comfortableRowVPadding: 11,
    controlTileVPadding: 7,
    switchWidth: 38,
    switchHeight: 22,
    switchThumbSize: 16,
    checkboxSize: 18,
    stepperHeight: 30,
    stepperBtnSize: 24,
    pinBoxWidth: 40,
    pinBoxHeight: 44,
  );

  /// 移动端平板：字阶直接对照 Material 3，控件高度略收紧以兼顾大屏信息密度。
  static const CalmMetrics tablet = CalmMetrics(
    mode: CalmLayoutMode.tablet,
    titleLarge: 22,
    appBarTitle: 20,
    titleMedium: 16,
    sectionTitle: 16,
    titleSmall: 14,
    bodyLarge: 16,
    body: 14,
    bodyCompact: 14,
    label: 14,
    listSubtitle: 14,
    caption: 12,
    tooltip: 12,
    micro: 12,
    badge: 11,
    navLabel: 12,
    navBadge: 11,
    pinDigit: 20,
    buttonXsFont: 13,
    buttonXsHeight: 32,
    buttonXsHPad: 12,
    buttonXsIcon: 16,
    buttonSmHeight: 38,
    buttonSmHPad: 16,
    buttonSmIcon: 18,
    buttonMdFont: 15,
    buttonMdHeight: 44,
    buttonMdHPad: 20,
    buttonMdIcon: 20,
    iconButtonSize: 38,
    iconButtonIconSize: 20,
    badgeHeight: 22,
    chipHeight: 34,
    pillTabHeight: 36,
    inputHeight: 44,
    menuRowHeight: 42,
    appBarHeight: 58,
    compactRowVPadding: 10,
    comfortableRowVPadding: 13,
    controlTileVPadding: 10,
    switchWidth: 44,
    switchHeight: 25,
    switchThumbSize: 19,
    checkboxSize: 19,
    stepperHeight: 36,
    stepperBtnSize: 28,
    pinBoxWidth: 46,
    pinBoxHeight: 50,
  );

  /// 手机端：字阶与触控高度直接对照 Material 3（列表/输入 16，正文/按钮/芯片/副标题 14，
  /// 导航/辅助说明 12，徽章 11，顶栏 20，按钮 40，输入框 48，图标按钮 40）。
  static const CalmMetrics phone = CalmMetrics(
    mode: CalmLayoutMode.phone,
    titleLarge: 22,
    appBarTitle: 20,
    titleMedium: 16,
    sectionTitle: 16,
    titleSmall: 14,
    bodyLarge: 16,
    body: 14,
    bodyCompact: 14,
    label: 14,
    listSubtitle: 14,
    caption: 12,
    tooltip: 12,
    micro: 12,
    badge: 11,
    navLabel: 12,
    navBadge: 11,
    pinDigit: 20,
    buttonXsFont: 13,
    buttonXsHeight: 34,
    buttonXsHPad: 12,
    buttonXsIcon: 16,
    buttonSmHeight: 40,
    buttonSmHPad: 16,
    buttonSmIcon: 18,
    buttonMdFont: 15,
    buttonMdHeight: 46,
    buttonMdHPad: 20,
    buttonMdIcon: 20,
    iconButtonSize: 40,
    iconButtonIconSize: 22,
    badgeHeight: 22,
    chipHeight: 36,
    pillTabHeight: 38,
    inputHeight: 48,
    menuRowHeight: 44,
    appBarHeight: 60,
    compactRowVPadding: 12,
    comfortableRowVPadding: 15,
    controlTileVPadding: 11,
    switchWidth: 46,
    switchHeight: 26,
    switchThumbSize: 20,
    checkboxSize: 20,
    stepperHeight: 38,
    stepperBtnSize: 30,
    pinBoxWidth: 48,
    pinBoxHeight: 52,
  );

  static bool get isDesktopPlatform =>
      defaultTargetPlatform == TargetPlatform.windows ||
      defaultTargetPlatform == TargetPlatform.macOS ||
      defaultTargetPlatform == TargetPlatform.linux;

  static CalmMetrics forMode(CalmLayoutMode mode) => switch (mode) {
    CalmLayoutMode.desktop => desktop,
    CalmLayoutMode.tablet => tablet,
    CalmLayoutMode.phone => phone,
  };

  /// 读取视图所在系统显示器的逻辑尺寸（`display.size / display.devicePixelRatio`）。
  ///
  /// 仅当嵌入环境未提供 `display.size` 时才兜底使用视图物理尺寸，
  /// 确保桌面端任意缩放软件窗口、平板分屏/小窗时仍以真实屏幕尺寸为准。
  static Size? _logicalDisplaySize(FlutterView? view) {
    final targetView =
        view ??
        (PlatformDispatcher.instance.views.isNotEmpty
            ? PlatformDispatcher.instance.views.first
            : null);
    if (targetView == null) return null;
    final display = targetView.display;
    if (!display.size.isEmpty && display.devicePixelRatio > 0) {
      return display.size / display.devicePixelRatio;
    }
    if (!targetView.physicalSize.isEmpty && targetView.devicePixelRatio > 0) {
      return targetView.physicalSize / targetView.devicePixelRatio;
    }
    return null;
  }

  static CalmLayoutMode _modeFromDisplaySize(Size? displaySize) {
    if (displaySize == null) {
      return isDesktopPlatform ? CalmLayoutMode.desktop : CalmLayoutMode.phone;
    }
    if (displaySize.shortestSide < 600) {
      return CalmLayoutMode.phone;
    }
    return isDesktopPlatform ? CalmLayoutMode.desktop : CalmLayoutMode.tablet;
  }

  /// 无 BuildContext 时（如 `CalmTheme.build`）根据平台与系统主显示器逻辑尺寸推导档位。
  static CalmLayoutMode defaultLayoutMode() =>
      _modeFromDisplaySize(_logicalDisplaySize(null));

  /// 按当前窗口所在系统显示器尺寸解析档位（优先尊重 `CalmTheme.build` 显式传入的 `layoutMode`）：
  /// - 桌面平台：取 `View.maybeOf(context)?.display` 逻辑尺寸，任意拖窄/拉宽窗口都不会触发字号跳变；
  ///   仅订阅 `devicePixelRatio` 以便拖动到不同缩放比的外接显示器时自动刷新；
  /// - 移动平台：同样以 `display` 逻辑短边 `< 600` 区分手机与平板，兼顾手机横屏、平板分屏与折叠屏展开/折叠。
  static CalmLayoutMode resolveLayoutMode(BuildContext context) {
    final override = Theme.of(context)
        .extension<CalmColors>()
        ?.layoutModeOverride;
    if (override != null) return override;

    // 仅订阅 DPR（以及移动端折叠屏展开/收起时同步变化的 size）用于感知显示器切换，
    // 实际判定始终依据系统物理显示器 `view.display`，而非应用窗口大小。
    MediaQuery.maybeDevicePixelRatioOf(context);
    if (!isDesktopPlatform) {
      MediaQuery.maybeSizeOf(context);
    }
    final view = View.maybeOf(context);
    return _modeFromDisplaySize(_logicalDisplaySize(view));
  }

  static CalmMetrics of(BuildContext context) =>
      forMode(resolveLayoutMode(context));
}
