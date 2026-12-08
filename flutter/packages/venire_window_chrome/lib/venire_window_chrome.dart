/// Venire 桌面窗口外观原语。
///
/// 三档标题栏（[VenireTitleBarStyle]）：
/// - [VenireTitleBarStyle.native]：系统原生标题栏，占一行、有底色；
/// - [VenireTitleBarStyle.transparent]：透明标题栏，占一行、无底色，内容背景透上来；
/// - [VenireTitleBarStyle.fused]：内嵌标题栏，不占行，内容顶到窗口最上方，
///   红绿灯浮在内容之上。
///
/// 用法：在 `MaterialApp` 之上包一层 [VenireWindowChromeHost]，然后在自己的
/// 外壳里读 [VenireWindowChromeScope] 决定要不要为红绿灯让出顶部高度：
///
/// ```dart
/// VenireWindowChromeHost(
///   style: VenireTitleBarStyle.fused,
///   child: MyApp(),
/// );
/// ```
///
/// ```dart
/// final chrome = VenireWindowChromeScope.maybeOf(context);
/// final topInset = chrome?.topInset ?? 0;
/// ```
library;

export 'src/venire_title_bar_drag_area.dart';
export 'src/venire_title_bar_style.dart';
export 'src/venire_window_chrome.dart';
export 'src/venire_window_chrome_host.dart';
export 'src/venire_window_chrome_metrics.dart';
export 'src/venire_window_chrome_scope.dart';
