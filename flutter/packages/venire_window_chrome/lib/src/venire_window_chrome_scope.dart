import 'package:flutter/widgets.dart';

import 'venire_title_bar_style.dart';
import 'venire_window_chrome_metrics.dart';

/// 向下传递当前窗口外观档位与需要让出的顶部高度。
///
/// 外壳（侧栏、内容面板、自绘标题栏）读它来决定顶部留白，
/// 不需要各自去问平台或窗口 API。
class VenireWindowChromeScope extends InheritedWidget {
  const VenireWindowChromeScope({
    super.key,
    required this.style,
    required this.topInset,
    required this.trafficLightsArea,
    required super.child,
  });

  /// 当前标题栏档位。
  final VenireTitleBarStyle style;

  /// 内容顶部需要让出的高度（逻辑像素）。原生档为 0。
  final double topInset;

  /// 红绿灯占据的矩形；原生档为 [Size.zero]。
  final Size trafficLightsArea;

  /// 内容是否顶到了窗口最上方（内嵌档）。
  bool get contentUnderTitleBar => style.contentUnderTitleBar;

  /// 是否需要为红绿灯让出顶部高度。
  bool get needsTopInset => topInset > 0;

  static VenireWindowChromeScope? maybeOf(BuildContext context) =>
      context.dependOnInheritedWidgetOfExactType<VenireWindowChromeScope>();

  /// 取顶部安全高度；未包 scope 时回退到 0（原生标题栏行为）。
  static double topInsetOf(BuildContext context) =>
      maybeOf(context)?.topInset ?? 0;

  /// 取当前档位；未包 scope 时回退到原生标题栏。
  static VenireTitleBarStyle styleOf(BuildContext context) =>
      maybeOf(context)?.style ?? VenireTitleBarStyle.native;

  @override
  bool updateShouldNotify(VenireWindowChromeScope oldWidget) =>
      style != oldWidget.style ||
      topInset != oldWidget.topInset ||
      trafficLightsArea != oldWidget.trafficLightsArea;
}

/// 按当前平台与档位算出 scope 需要的几何。
VenireWindowChromeScope buildVenireWindowChromeScope({
  required VenireTitleBarStyle style,
  required TargetPlatform platform,
  required Widget child,
}) {
  final reserve = style.reservesTrafficLightInset;
  return VenireWindowChromeScope(
    style: style,
    topInset: VenireWindowChromeMetrics.topInsetFor(
      platform,
      reserveTrafficLights: reserve,
    ),
    trafficLightsArea: reserve
        ? VenireWindowChromeMetrics.trafficLightsArea
        : Size.zero,
    child: child,
  );
}
