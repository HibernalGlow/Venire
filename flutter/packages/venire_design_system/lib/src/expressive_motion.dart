import 'package:flutter/material.dart';
import 'package:flutter/physics.dart';

/// 基于真实 `SpringSimulation` 的物理弹簧曲线（用于驱动隐式动画与过渡）。
/// 与 Compose MD3E `MotionScheme.expressive()` 保持一致：支持轻微过冲与自然阻尼收尾。
class VenireSpringCurve extends Curve {
  VenireSpringCurve(
    this.spring, {
    this.initialVelocity = 0.0,
  }) : _simulation = SpringSimulation(spring, 0.0, 1.0, initialVelocity);

  final SpringDescription spring;
  final double initialVelocity;
  final SpringSimulation _simulation;

  @override
  double transformInternal(double t) {
    if (t <= 0.0) return 0.0;
    if (t >= 1.0) return 1.0;
    // 将 [0, 1] 映射到物理弹簧时间轴（约 0.55s 收敛窗口）
    return _simulation.x(t * 0.55);
  }
}

/// Material 3 Expressive 弹簧与过渡参数（对应 Compose `MotionScheme.expressive()`）。
/// 遵循无悬停弹跳、移动设置页轻量化原则。
abstract final class VenireMotion {
  static const SpringDescription defaultSpatial = SpringDescription(
    mass: 1.0,
    stiffness: 380.0,
    damping: 33.14, // dampingRatio = 0.85
  );

  static const SpringDescription fastSpatial = SpringDescription(
    mass: 1.0,
    stiffness: 620.0,
    damping: 40.84, // dampingRatio = 0.82
  );

  static const SpringDescription snappyPress = SpringDescription(
    mass: 1.0,
    stiffness: 780.0,
    damping: 49.15, // dampingRatio = 0.88
  );

  static const SpringDescription sheetSettle = SpringDescription(
    mass: 1.0,
    stiffness: 420.0,
    damping: 35.25, // dampingRatio = 0.86
  );

  static final Curve standardSpatialCurve = VenireSpringCurve(defaultSpatial);
  static final Curve fastSpatialCurve = VenireSpringCurve(fastSpatial);
  static final Curve snappyPressCurve = VenireSpringCurve(snappyPress);

  static const Duration fastEffects = Duration(milliseconds: 160);
  static const Duration defaultEffects = Duration(milliseconds: 240);
  static const Duration sidebarTransition = Duration(milliseconds: 300);
  static const Duration navMorphTransition = Duration(milliseconds: 260);
}

/// MD3E 表达力按压微缩反馈容器：
/// - 仅在真实按下时以物理弹簧微缩（默认 `0.975`），松手立即弹性回位；
/// - 严格遵守「无悬停弹跳」原则，鼠标悬停不缩放。
class VenireExpressiveTap extends StatefulWidget {
  const VenireExpressiveTap({
    super.key,
    required this.child,
    this.onTap,
    this.pressedScale = 0.975,
    this.borderRadius,
  });

  final Widget child;
  final VoidCallback? onTap;
  final double pressedScale;
  final BorderRadius? borderRadius;

  @override
  State<VenireExpressiveTap> createState() => _VenireExpressiveTapState();
}

class _VenireExpressiveTapState extends State<VenireExpressiveTap>
    with SingleTickerProviderStateMixin {
  late final AnimationController _controller;

  @override
  void initState() {
    super.initState();
    _controller = AnimationController.unbounded(vsync: this, value: 1.0);
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  void _animateTo(double target) {
    final sim = SpringSimulation(
      VenireMotion.snappyPress,
      _controller.value,
      target,
      0.0,
    );
    _controller.animateWith(sim);
  }

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      behavior: HitTestBehavior.translucent,
      onTapDown: widget.onTap == null
          ? null
          : (_) => _animateTo(widget.pressedScale),
      onTapUp: widget.onTap == null ? null : (_) => _animateTo(1.0),
      onTapCancel: widget.onTap == null ? null : () => _animateTo(1.0),
      child: AnimatedBuilder(
        animation: _controller,
        builder: (context, child) => Transform.scale(
          scale: _controller.value.clamp(0.92, 1.04),
          child: child,
        ),
        child: widget.child,
      ),
    );
  }
}
