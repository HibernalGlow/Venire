import 'package:flutter/gestures.dart';
import 'package:flutter/widgets.dart';
import 'package:window_manager/window_manager.dart' as wm;

import 'venire_title_bar_style.dart';
import 'venire_window_chrome_scope.dart';

/// 可拖拽的标题栏区域。
///
/// 内嵌标题栏下，Flutter 视图盖住了原本由 AppKit 处理的标题栏，拖动窗口
/// 与双击标题栏的行为要由这里补回来：
/// - 拖动：`window.startDragging()`；
/// - 双击：`window.performTitleBarDoubleClick()`，由系统
///   `AppleActionOnDoubleClick` 偏好决定最小化还是缩放（与 FlClash
///   `title_bar.rs` 同一口径，不自己发明行为）。
///
/// 双击采用队尾被动识别（[_PassiveTitleBarTapRecognizer]）：在 `PointerDownEvent`
/// 的 global route 阶段才加入手势竞技场队尾（晚于所有下层控件的识别器），且抬起时
/// 不 `hold` 竞技场，因此：
/// - 下层按钮单击/双击永远排在前面、0ms 延迟直接胜出；
/// - 下层自带 `onDoubleTap`（如泳道标题重置宽度）优先接管；
/// - 空白区域无其他识别器竞争时自动胜出并累计双击，触发系统标题栏双击动作；
/// - 多层拖拽区叠放时竞技场仅放行唯一胜出者，不会重复缩放。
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
    this.onDragStart,
    this.onDoubleTap,
  });

  final Widget child;

  /// 目标窗口；为空时按当前窗口处理。
  final wm.Window? window;

  /// 关掉后不接管手势（原生标题栏档位用）。
  final bool enabled;

  /// 是否接管双击标题栏动作；仅在明确需要禁用窗口双击缩放的区域
  /// （如泳道标题栏自带双击重置宽度）关闭。
  final bool doubleTapEnabled;

  /// 手势命中测试行为。独立空白条可用 [HitTestBehavior.opaque]。
  final HitTestBehavior behavior;

  /// 可选拖动回调覆盖（测试或自定义窗口代理用）。
  final VoidCallback? onDragStart;

  /// 可选双击回调覆盖（测试或自定义窗口代理用）。
  final VoidCallback? onDoubleTap;

  @override
  Widget build(BuildContext context) {
    if (!enabled || !venireWindowChromeSupported) return child;

    final scoped = VenireWindowChromeScope.maybeOf(context)?.resolveWindow;
    wm.Window? resolve() {
      if (window != null) return window;
      if (scoped != null) return scoped();
      try {
        return wm.WindowManager.instance.getCurrent();
      } catch (_) {
        return null;
      }
    }

    final gestures = <Type, GestureRecognizerFactory>{
      PanGestureRecognizer:
          GestureRecognizerFactoryWithHandlers<PanGestureRecognizer>(
            () => PanGestureRecognizer(debugOwner: this),
            (PanGestureRecognizer instance) {
              instance.onStart = (_) {
                if (onDragStart != null) {
                  onDragStart!();
                } else {
                  resolve()?.startDragging();
                }
              };
            },
          ),
      if (doubleTapEnabled)
        _PassiveTitleBarTapRecognizer:
            GestureRecognizerFactoryWithHandlers<_PassiveTitleBarTapRecognizer>(
              () => _PassiveTitleBarTapRecognizer(debugOwner: this),
              (_PassiveTitleBarTapRecognizer instance) {
                instance.onDoubleTap = () {
                  if (onDoubleTap != null) {
                    onDoubleTap!();
                  } else {
                    resolve()?.performTitleBarDoubleClick();
                  }
                };
              },
            ),
    };

    return RawGestureDetector(
      behavior: behavior,
      gestures: gestures,
      child: child,
    );
  }
}

/// 队尾被动标题栏双击识别器：
/// 在 `PointerDownEvent` 命中分发完毕后的 global route 阶段才把自身追加到
/// 手势竞技场队尾，保证任何叠在下层的可交互控件在 `sweep` 时天然优先。
class _PassiveTitleBarTapRecognizer extends PrimaryPointerGestureRecognizer {
  _PassiveTitleBarTapRecognizer({super.debugOwner});

  VoidCallback? onDoubleTap;

  PointerDownEvent? _deferredDown;
  bool _globalRouteRegistered = false;
  bool _acceptedBeforeUp = false;
  ({Duration timeStamp, Offset position})? _pendingTapUp;
  Duration? _lastTapTime;
  Offset? _lastTapPosition;

  @override
  String get debugDescription => 'passive title bar double tap';

  @override
  bool isPointerAllowed(PointerDownEvent event) {
    if (event.buttons != 0 && (event.buttons & kPrimaryButton) == 0) {
      return false;
    }
    return super.isPointerAllowed(event);
  }

  @override
  void addAllowedPointer(PointerDownEvent event) {
    _acceptedBeforeUp = false;
    _pendingTapUp = null;
    _deferredDown = event;
    _registerGlobalRoute();
  }

  void _handleGlobalDown(PointerEvent event) {
    final pendingDown = _deferredDown;
    if (pendingDown == null || event.pointer != pendingDown.pointer) return;
    _deferredDown = null;
    _clearGlobalRoute();
    if (event is PointerDownEvent) {
      super.addAllowedPointer(pendingDown);
    }
  }

  @override
  void handlePrimaryPointer(PointerEvent event) {
    if (event is PointerUpEvent) {
      if (_acceptedBeforeUp) {
        _acceptedBeforeUp = false;
        _recordAcceptedTap(event.timeStamp, event.position);
      } else {
        _pendingTapUp = (timeStamp: event.timeStamp, position: event.position);
      }
    } else if (event is PointerCancelEvent) {
      _acceptedBeforeUp = false;
      _pendingTapUp = null;
      _resetTapHistory();
    }
  }

  @override
  void acceptGesture(int pointer) {
    super.acceptGesture(pointer);
    final pending = _pendingTapUp;
    if (pending != null) {
      _pendingTapUp = null;
      _recordAcceptedTap(pending.timeStamp, pending.position);
    } else {
      _acceptedBeforeUp = true;
    }
  }

  @override
  void rejectGesture(int pointer) {
    _acceptedBeforeUp = false;
    _pendingTapUp = null;
    _resetTapHistory();
    super.rejectGesture(pointer);
  }

  void _registerGlobalRoute() {
    if (_globalRouteRegistered) return;
    GestureBinding.instance.pointerRouter.addGlobalRoute(_handleGlobalDown);
    _globalRouteRegistered = true;
  }

  void _clearGlobalRoute() {
    if (!_globalRouteRegistered) return;
    GestureBinding.instance.pointerRouter.removeGlobalRoute(_handleGlobalDown);
    _globalRouteRegistered = false;
  }

  void _recordAcceptedTap(Duration timeStamp, Offset position) {
    final lastTime = _lastTapTime;
    final lastPos = _lastTapPosition;
    if (lastTime != null &&
        lastPos != null &&
        (timeStamp - lastTime) <= kDoubleTapTimeout &&
        (position - lastPos).distance <= kDoubleTapSlop) {
      _resetTapHistory();
      invokeCallback<void>('onDoubleTap', () => onDoubleTap?.call());
      return;
    }
    _lastTapTime = timeStamp;
    _lastTapPosition = position;
  }

  void _resetTapHistory() {
    _lastTapTime = null;
    _lastTapPosition = null;
  }

  @override
  void dispose() {
    _deferredDown = null;
    _clearGlobalRoute();
    _pendingTapUp = null;
    _resetTapHistory();
    super.dispose();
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
      child: SizedBox(height: height, width: double.infinity, child: child),
    );
  }
}
