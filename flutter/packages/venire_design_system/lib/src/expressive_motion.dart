import 'package:flutter/material.dart';
import 'package:flutter/physics.dart';

/// 基于真实 `SpringSimulation` 的物理弹簧曲线（用于驱动隐式动画与过渡）。
/// 对齐原版 Ptilo CMP `PtiloGlobalMotionTest.kt`：采用临界阻尼（`dampingRatio = 1.0`），
/// 保证进度严格收敛于 `[0.0, 1.0]`、绝不发生过冲（Overshoot）。
class VenireSpringCurve extends Curve {
  VenireSpringCurve(
    this.spring, {
    this.initialVelocity = 0.0,
    this.seconds = 0.55,
  }) : _simulation = SpringSimulation(spring, 0.0, 1.0, initialVelocity);

  final SpringDescription spring;
  final double initialVelocity;
  final double seconds;
  final SpringSimulation _simulation;

  late final double _residual = 1.0 - _simulation.x(seconds);

  @override
  double transformInternal(double t) {
    if (t <= 0.0) return 0.0;
    if (t >= 1.0) return 1.0;
    return _simulation.x(t * seconds) + _residual * t;
  }
}

/// Material 3 Expressive 弹簧与过渡参数（对齐原版 Ptilo `PtiloExpressiveMotionScheme`）。
/// 遵循无悬停弹跳、临界阻尼零过冲（`damping = 2 * sqrt(stiffness * mass)`）原则：
/// - 刻意禁用原生 M3E 弹簧过冲（Overshoot），因为悬浮边栏与浮动工具栏在执行圆角形变动画时，
///   过冲会把插值圆角短暂推成负数，直接触发渲染管线负圆角异常（见 Ptilo `cf172e66f`）。
abstract final class VenireMotion {
  static const SpringDescription defaultSpatial = SpringDescription(
    mass: 1.0,
    stiffness: 380.0,
    damping: 39.0, // critically damped: dampingRatio >= 1.0 (2*sqrt(380)=38.987)
  );

  static const SpringDescription fastSpatial = SpringDescription(
    mass: 1.0,
    stiffness: 620.0,
    damping: 49.85, // critically damped: dampingRatio >= 1.0 (2*sqrt(620)=49.800)
  );

  static const SpringDescription snappyPress = SpringDescription(
    mass: 1.0,
    stiffness: 780.0,
    damping: 55.90, // critically damped: dampingRatio >= 1.0 (2*sqrt(780)=55.857)
  );

  static const SpringDescription sheetSettle = SpringDescription(
    mass: 1.0,
    stiffness: 420.0,
    damping: 41.0, // critically damped: dampingRatio >= 1.0 (2*sqrt(420)=40.988)
  );

  static final Curve standardSpatialCurve = VenireSpringCurve(defaultSpatial);
  static final Curve fastSpatialCurve = VenireSpringCurve(fastSpatial);
  static final Curve snappyPressCurve = VenireSpringCurve(snappyPress);

  static const Duration fastEffects = Duration(milliseconds: 160);
  static const Duration defaultEffects = Duration(milliseconds: 240);
  static const Duration sidebarTransition = Duration(milliseconds: 300);
  static const Duration navMorphTransition = Duration(milliseconds: 260);
}
