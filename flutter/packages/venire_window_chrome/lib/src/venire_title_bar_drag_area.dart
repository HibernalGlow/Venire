import 'package:flutter/widgets.dart';
import 'package:window_manager/window_manager.dart' as wm;

import 'venire_title_bar_style.dart';

/// 可拖拽的标题栏区域。
///
/// 内嵌标题栏下，Flutter 视图盖住了原本由 AppKit 处理的标题栏，拖动窗口
/// 与双击标题栏的行为要由这里补回来：
/// - 拖动：`window.startDragging()`；
/// - 双击：`window.performTitleBarDoubleClick()`，由系统
///   `AppleActionOnDoubleClick` 偏好决定最小化还是缩放（与 FlClash
///   `title_bar.rs` 同一口径，不自己发明行为）。
///
/// 原生标题栏档位下这个组件是纯透传，不拦截任何手势。
class VenireTitleBarDragArea extends StatelessWidget {
  const VenireTitleBarDragArea({
    super.key,
    required this.child,
    this.window,
    this.enabled = true,
    this.doubleTapEnabled = true,
    this.behavior = HitTestBehavior.translucent,
  });

  final Widget child;

  /// 目标窗口；为空时按当前窗口处理。
  final wm.Window? window;

  /// 关掉后不接管手势（原生标题栏档位用）。
  final bool enabled;

  /// 是否接管双击标题栏动作；叠在可点击内容上方的透传拖拽条可关闭它，
  /// 避免双击识别器给单击按钮带来延迟。
  final bool doubleTapEnabled;

  /// 手势命中测试行为。独立空白条可用 [HitTestBehavior.opaque]。
  final HitTestBehavior behavior;

  @override
  Widget build(BuildContext context) {
    if (!enabled || !venireWindowChromeSupported) return child;

    wm.Window? resolve() {
      if (window != null) return window;
      try {
        return wm.WindowManager.instance.getCurrent();
      } catch (_) {
        return null;
      }
    }

    return GestureDetector(
      behavior: behavior,
      onPanStart: (_) => resolve()?.startDragging(),
      onDoubleTap: doubleTapEnabled
          ? () => resolve()?.performTitleBarDoubleClick()
          : null,
      child: child,
    );
  }
}

/// 透明 / 内嵌标题栏下，内容顶部为红绿灯让出的空白拖拽条。
///
/// 它同时是拖拽区：把这条空白做成可拖动，用户就能像拖原生标题栏一样
/// 拖动窗口或双击缩放/最小化。原生档位下不占高度。
class VenireTrafficLightsSpacer extends StatelessWidget {
  const VenireTrafficLightsSpacer({
    super.key,
    required this.height,
    this.window,
    this.child,
  });

  final double height;
  final wm.Window? window;

  /// 可选：在这条空白里放自己的内容（例如居中的应用名）。
  final Widget? child;

  @override
  Widget build(BuildContext context) {
    if (height <= 0) return const SizedBox.shrink();
    return VenireTitleBarDragArea(
      window: window,
      behavior: child == null
          ? HitTestBehavior.opaque
          : HitTestBehavior.translucent,
      child: SizedBox(
        height: height,
        width: double.infinity,
        child: child,
      ),
    );
  }
}
