import 'package:flutter/widgets.dart';
import 'package:window_manager/window_manager.dart' as wm;

import 'venire_title_bar_style.dart';
import 'venire_window_chrome.dart';
import 'venire_window_chrome_metrics.dart';

/// 向下传递当前窗口外观档位、需要让出的顶部高度以及实时切换回调。
///
/// 外壳（侧栏、内容面板、移动端顶栏、自绘标题栏）读它来决定顶部留白与拖拽区，
/// 设置页通过 [setStyleOf] 实时切换档位，不需要各自去问平台或窗口 API。
class VenireWindowChromeScope extends InheritedWidget {
  const VenireWindowChromeScope({
    super.key,
    required this.style,
    required this.topInset,
    required this.trafficLightsArea,
    this.sidebarMaterialEnabled = false,
    this.onStyleChanged,
    this.resolveWindow,
    required super.child,
  });

  /// 当前标题栏档位。
  final VenireTitleBarStyle style;
  final wm.Window? Function()? resolveWindow;

  /// 内容顶部需要让出的高度（逻辑像素）。原生档为 0。
  final double topInset;

  /// 红绿灯占据的矩形；原生档或非 macOS 平台为 [Size.zero]。
  final Size trafficLightsArea;

  /// 当前窗口是否启用了原生侧栏材质（开启时宿主根 Scaffold 需保持透明以透出系统材质）。
  final bool sidebarMaterialEnabled;

  /// 由 [VenireWindowChromeHost] 注入的实时切换回调。
  final Future<void> Function(VenireTitleBarStyle style)? onStyleChanged;

  /// 内容是否顶到了窗口最上方（内嵌档）。
  bool get contentUnderTitleBar => style.contentUnderTitleBar;

  /// 是否需要为红绿灯让出顶部高度。
  bool get needsTopInset => topInset > 0;

  static VenireWindowChromeScope? maybeOf(BuildContext context) =>
      context.dependOnInheritedWidgetOfExactType<VenireWindowChromeScope>();

  /// 当前窗口是否启用了原生侧栏材质；未包 scope 时回退到 false。
  static bool sidebarMaterialEnabledOf(BuildContext context) =>
      maybeOf(context)?.sidebarMaterialEnabled ?? false;

  /// 取顶部安全高度；未包 scope 时回退到 0（原生标题栏行为）。
  static double topInsetOf(BuildContext context) =>
      maybeOf(context)?.topInset ?? 0;

  /// 取红绿灯安全区尺寸；未包 scope 或原生档时回退到 [Size.zero]。
  static Size trafficLightsAreaOf(BuildContext context) =>
      maybeOf(context)?.trafficLightsArea ?? Size.zero;

  /// 当前窗口是否将红绿灯融合进左侧边栏顶部（内嵌标题栏 + 非零顶部安全区）。
  static bool fusesIntoSidebarOf(BuildContext context) {
    final scope = maybeOf(context);
    return (scope?.topInset ?? 0) > 0 && (scope?.contentUnderTitleBar ?? false);
  }

  /// 供 `VenireSidebar.windowControls` 使用的红绿灯占位尺寸；未融合进侧边栏时为 [Size.zero]。
  static Size sidebarTrafficLightsAreaOf(BuildContext context) =>
      fusesIntoSidebarOf(context)
      ? (maybeOf(context)?.trafficLightsArea ?? Size.zero)
      : Size.zero;

  /// 取当前档位；未包 scope 时回退到原生标题栏。
  static VenireTitleBarStyle styleOf(BuildContext context) =>
      maybeOf(context)?.style ?? VenireTitleBarStyle.native;

  /// 实时切换标题栏档位：若上层挂载了 [VenireWindowChromeHost]，会同时更新
  /// 下发给子树的布局安全区并同步到原生窗口；否则仅直接同步到原生窗口。
  static Future<void> setStyleOf(
    BuildContext context,
    VenireTitleBarStyle style,
  ) async {
    final scope = context
        .getInheritedWidgetOfExactType<VenireWindowChromeScope>();
    final handler = scope?.onStyleChanged;
    if (handler != null) {
      await handler(style);
      return;
    }
    await VenireWindowChrome.apply(style);
  }

  @override
  bool updateShouldNotify(VenireWindowChromeScope oldWidget) =>
      style != oldWidget.style ||
      topInset != oldWidget.topInset ||
      trafficLightsArea != oldWidget.trafficLightsArea ||
      sidebarMaterialEnabled != oldWidget.sidebarMaterialEnabled ||
      onStyleChanged != oldWidget.onStyleChanged;
}

/// 按当前平台与档位算出 scope 需要的几何。
VenireWindowChromeScope buildVenireWindowChromeScope({
  required VenireTitleBarStyle style,
  required TargetPlatform platform,
  bool sidebarMaterialEnabled = false,
  Future<void> Function(VenireTitleBarStyle style)? onStyleChanged,
  wm.Window? Function()? resolveWindow,
  required Widget child,
}) {
  final reserve = style.reservesTrafficLightInset;
  final topInset = VenireWindowChromeMetrics.topInsetFor(
    platform,
    reserveTrafficLights: reserve,
  );
  return VenireWindowChromeScope(
    style: style,
    topInset: topInset,
    trafficLightsArea: topInset > 0
        ? VenireWindowChromeMetrics.trafficLightsArea
        : Size.zero,
    sidebarMaterialEnabled: sidebarMaterialEnabled,
    onStyleChanged: onStyleChanged,
    resolveWindow: resolveWindow,
    child: child,
  );
}
