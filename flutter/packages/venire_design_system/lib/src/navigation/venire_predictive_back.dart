import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../expressive_motion.dart';
import '../venire_motion_tier.dart';

/// Android 预测性返回（侧滑返回）页面转场 + 幂等手势记账状态机（参考 Fushi 实现）。
///
/// ## 为什么不用 Flutter 自带的 [PredictiveBackPageTransitionsBuilder]
///
/// Flutter 3.44–3.50 自带实现把平台的 `startBackGesture / commitBackGesture /
/// cancelBackGesture` 直接转成 [NavigatorState.didStartUserGesture] 与
/// [NavigatorState.didStopUserGesture] 的全局计数增减，缺乏状态机配对保护。
/// 实测在以下三种平台事件序列下会让全局计数失配，导致 `_ModalScope` 的
/// `IgnorePointer` 永久锁死全应用触控：
/// 1. OEM 重复派发 `startBackGesture`（计数 +2 而结束仅 -1）；
/// 2. 手势中途路由被程序化 `pop` / dispose（status listener 永不触发）；
/// 3. `commitBackGesture` 后重发 `cancelBackGesture`（计数变负）。
///
/// 本实现通过显式状态机 `_holdsGesture` 确保单次手势严格配对一次开始与一次结束，
/// 并在 `dispose` 时经由 post-frame 回调补齐计数释放；转场视觉沿用 Android 16 默认
/// [FadeForwardsPageTransitionsBuilder]。
class VenirePredictiveBackPageTransitionsBuilder
    extends PageTransitionsBuilder {
  const VenirePredictiveBackPageTransitionsBuilder({this.backgroundColor});

  final Color? backgroundColor;

  @override
  Duration get transitionDuration =>
      FadeForwardsPageTransitionsBuilder(backgroundColor: backgroundColor)
          .transitionDuration;

  @override
  DelegatedTransitionBuilder? get delegatedTransition =>
      FadeForwardsPageTransitionsBuilder(backgroundColor: backgroundColor)
          .delegatedTransition;

  @override
  Widget buildTransitions<T>(
    PageRoute<T> route,
    BuildContext context,
    Animation<double> animation,
    Animation<double> secondaryAnimation,
    Widget child,
  ) {
    return _VenirePredictiveBackRouteGestureDetector(
      route: route,
      child: FadeForwardsPageTransitionsBuilder(
        backgroundColor: backgroundColor,
      ).buildTransitions(route, context, animation, secondaryAnimation, child),
    );
  }
}

class _VenirePredictiveBackRouteGestureDetector extends StatefulWidget {
  const _VenirePredictiveBackRouteGestureDetector({
    required this.route,
    required this.child,
  });

  final PageRoute<dynamic> route;
  final Widget child;

  @override
  State<_VenirePredictiveBackRouteGestureDetector> createState() =>
      _VenirePredictiveBackRouteGestureDetectorState();
}

class _VenirePredictiveBackRouteGestureDetectorState
    extends State<_VenirePredictiveBackRouteGestureDetector>
    with WidgetsBindingObserver {
  bool _holdsGesture = false;
  NavigatorState? _gestureNavigator;

  bool get _canStartGesture =>
      widget.route.isCurrent && widget.route.popGestureEnabled;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
  }

  @override
  void dispose() {
    if (_holdsGesture) {
      _holdsGesture = false;
      _releaseNavigatorGesture();
    }
    WidgetsBinding.instance.removeObserver(this);
    super.dispose();
  }

  void _releaseNavigatorGesture() {
    final NavigatorState? navigator = _gestureNavigator;
    _gestureNavigator = null;
    if (navigator == null) return;
    final WidgetsBinding binding = WidgetsBinding.instance;
    binding.addPostFrameCallback((Duration _) {
      if (!navigator.mounted) return;
      if (!navigator.userGestureInProgress) return;
      navigator.didStopUserGesture();
    });
    binding.ensureVisualUpdate();
  }

  @override
  bool handleStartBackGesture(PredictiveBackEvent backEvent) {
    if (_holdsGesture) {
      widget.route.handleUpdateBackGestureProgress(
        progress: 1 - backEvent.progress,
      );
      return true;
    }
    if (backEvent.isButtonEvent || !_canStartGesture) {
      return false;
    }
    _holdsGesture = true;
    _gestureNavigator = widget.route.navigator;
    widget.route.handleStartBackGesture(progress: 1 - backEvent.progress);
    return true;
  }

  @override
  void handleUpdateBackGestureProgress(PredictiveBackEvent backEvent) {
    if (!_holdsGesture) return;
    widget.route.handleUpdateBackGestureProgress(
      progress: 1 - backEvent.progress,
    );
  }

  @override
  void handleCommitBackGesture() {
    if (!_holdsGesture) return;
    _holdsGesture = false;
    _gestureNavigator = null;
    widget.route.handleCommitBackGesture();
  }

  @override
  void handleCancelBackGesture() {
    if (!_holdsGesture) return;
    _holdsGesture = false;
    _gestureNavigator = null;
    widget.route.handleCancelBackGesture();
  }

  @override
  Widget build(BuildContext context) => widget.child;
}

/// 面向非 Navigator 浮层与有状态组件（气泡工作区、展开气泡栏、便当详情、快捷中枢、评论子页等）的
/// 预测性返回容器：
/// - 采用与 [VenirePredictiveBackPageTransitionsBuilder] 同源的幂等 `_holdsGesture` 状态机，
///   过滤 OEM 重复 start / 孤立 cancel / 按键事件；
/// - 视觉严格对齐 Ptilo CMP `PtiloPredictiveBackContainer`（Pi Pixiv 规范）：
///   实时缩放 (`1.0 -> 0.90`)、沿侧滑边缘水平位移 (`±12dp * p`)、动态圆角裁剪 (`32dp * p`)、
///   目的地蒙层 (`onSurface * 0.18 * (1 - 0.5 * p)`) 与取消时平滑回弹。
class VenirePredictiveBackContainer extends StatefulWidget {
  const VenirePredictiveBackContainer({
    super.key,
    required this.enabled,
    required this.onBack,
    required this.child,
    this.predictiveEnabled = true,
    this.showDestinationScrim = true,
    this.interceptPopScope = false,
    this.background,
  });

  /// 返回后将显示的真实目的地（如详情页下方的列表与底栏）。
  ///
  /// 提供时始终绘制在缩放层之下且不随手势缩放，侧滑露出的区域即真实预览，
  /// 而不是黑底。调用方不得再在 [child] 内部重复绘制同一背景。
  final Widget? background;

  final bool enabled;
  final bool predictiveEnabled;
  final bool showDestinationScrim;

  /// 当外层没有统一 `PopScope` 负责普通返回键时（如独立子面板），置为 `true` 以承接非手势返回。
  final bool interceptPopScope;
  final VoidCallback onBack;
  final Widget child;

  @override
  State<VenirePredictiveBackContainer> createState() =>
      _VenirePredictiveBackContainerState();
}

class _VenirePredictiveBackContainerState
    extends State<VenirePredictiveBackContainer>
    with WidgetsBindingObserver, SingleTickerProviderStateMixin {
  late final AnimationController _cancelController;
  bool _holdsGesture = false;
  double _gestureProgress = 0.0;
  double _cancelStartProgress = 0.0;
  bool _isCancelling = false;
  bool _isEdgeLeft = true;

  @override
  void initState() {
    super.initState();
    _cancelController = AnimationController(
      vsync: this,
      duration: VenireMotion.fastEffects,
    )..addListener(_onCancelTick);
    WidgetsBinding.instance.addObserver(this);
  }

  @override
  void didUpdateWidget(covariant VenirePredictiveBackContainer oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (!widget.enabled && (_holdsGesture || _gestureProgress > 0)) {
      _resetGesture();
    }
  }

  @override
  void dispose() {
    _cancelController.removeListener(_onCancelTick);
    _cancelController.dispose();
    WidgetsBinding.instance.removeObserver(this);
    super.dispose();
  }

  void _onCancelTick() {
    if (!mounted) return;
    setState(() {
      final curved = Curves.easeOutCubic.transform(_cancelController.value);
      _gestureProgress = _cancelStartProgress * (1.0 - curved);
      if (_cancelController.isCompleted) {
        _isCancelling = false;
        _gestureProgress = 0.0;
      }
    });
  }

  void _resetGesture() {
    _cancelController.stop();
    _holdsGesture = false;
    _isCancelling = false;
    _gestureProgress = 0.0;
  }

  bool get _canHandlePredictiveGesture {
    if (!widget.enabled || !widget.predictiveEnabled || !mounted) return false;
    final route = ModalRoute.of(context);
    if (route != null && !route.isCurrent) return false;
    return true;
  }

  @override
  bool handleStartBackGesture(PredictiveBackEvent backEvent) {
    if (backEvent.isButtonEvent || !_canHandlePredictiveGesture) {
      return false;
    }
    if (_holdsGesture) {
      setState(() {
        _gestureProgress = backEvent.progress.clamp(0.0, 1.0);
      });
      return true;
    }
    _cancelController.stop();
    setState(() {
      _holdsGesture = true;
      _isCancelling = false;
      _isEdgeLeft = backEvent.swipeEdge == SwipeEdge.left;
      _gestureProgress = backEvent.progress.clamp(0.0, 1.0);
    });
    return true;
  }

  @override
  void handleUpdateBackGestureProgress(PredictiveBackEvent backEvent) {
    if (!_holdsGesture || !mounted) return;
    setState(() {
      _isEdgeLeft = backEvent.swipeEdge == SwipeEdge.left;
      _gestureProgress = backEvent.progress.clamp(0.0, 1.0);
    });
  }

  @override
  void handleCommitBackGesture() {
    if (!_holdsGesture) return;
    setState(_resetGesture);
    widget.onBack();
  }

  @override
  void handleCancelBackGesture() {
    if (!_holdsGesture) return;
    _holdsGesture = false;
    final start = _gestureProgress;
    if (start <= 0.001 || !mounted || VenireMotionScope.isOff(context)) {
      setState(_resetGesture);
      return;
    }
    _cancelStartProgress = start;
    _isCancelling = true;
    _cancelController.forward(from: 0.0);
  }

  @override
  Widget build(BuildContext context) {
    final reduceMotion = VenireMotionScope.isOff(context);
    final p = _gestureProgress.clamp(0.0, 1.0);
    final active =
        widget.enabled &&
        widget.predictiveEnabled &&
        !reduceMotion &&
        p > 0.001;

    if (widget.background == null) {
      return _wrapPopScope(_buildLegacy(context, active, p));
    }
    // 提供真实目的地时：树形在手势前后保持不变（静止时为恒等变换），
    // 避免手势开始时子树重新挂载导致详情页滚动位置/控制器状态丢失。
    final ap = active ? p : 0.0;
    final scheme = Theme.of(context).colorScheme;
    final direction = _isEdgeLeft ? 1.0 : -1.0;
    final Widget content = Stack(
      fit: StackFit.passthrough,
      children: [
        if (widget.background != null)
          Positioned.fill(
            child: IgnorePointer(
              ignoring: !active,
              child: widget.background!,
            ),
          ),
        if (widget.showDestinationScrim)
          Positioned.fill(
            child: IgnorePointer(
              child: ColoredBox(
                color: active
                    ? scheme.onSurface.withValues(alpha: 0.18 * (1.0 - ap * 0.5))
                    : const Color(0x00000000),
              ),
            ),
          ),
        Transform.translate(
          offset: Offset(direction * 12.0 * ap, 0),
          child: Transform.scale(
            scale: 1.0 - 0.1 * ap,
            child: ClipRRect(
              borderRadius: BorderRadius.circular(32.0 * ap),
              clipBehavior: active ? Clip.antiAlias : Clip.none,
              child: widget.child,
            ),
          ),
        ),
      ],
    );

    return _wrapPopScope(content);
  }

  Widget _wrapPopScope(Widget content) {
    if (!widget.interceptPopScope) return content;
    // 保活页面切到后台时只让出返回权，移除 PopScope 会重建下方的滚动列表。
    return PopScope(
      canPop: !widget.enabled,
      onPopInvokedWithResult: (didPop, _) {
        if (widget.enabled && !didPop) {
          if (_holdsGesture || _isCancelling) {
            setState(_resetGesture);
          }
          widget.onBack();
        }
      },
      child: content,
    );
  }

  /// 未提供 [VenirePredictiveBackContainer.background] 时的原始树形，
  /// 保证既有调用方（主 Feed、气泡、评论子页等）布局与挂载行为完全不变。
  Widget _buildLegacy(BuildContext context, bool active, double p) {
    if (!active) return widget.child;
    final scheme = Theme.of(context).colorScheme;
    final direction = _isEdgeLeft ? 1.0 : -1.0;
    return Stack(
      fit: StackFit.passthrough,
      children: [
        if (widget.showDestinationScrim)
          Positioned.fill(
            child: IgnorePointer(
              child: ColoredBox(
                color: scheme.onSurface.withValues(
                  alpha: 0.18 * (1.0 - p * 0.5),
                ),
              ),
            ),
          ),
        Transform.translate(
          offset: Offset(direction * 12.0 * p, 0),
          child: Transform.scale(
            scale: 1.0 - 0.1 * p,
            child: ClipRRect(
              borderRadius: BorderRadius.circular(32.0 * p),
              child: widget.child,
            ),
          ),
        ),
      ],
    );
  }
}
